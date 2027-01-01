import { prisma } from "./db";

export type ExpiryStatus = "fresh" | "watch" | "urgent" | "expired";

export function getExpiryStatus(expiryDate: Date): ExpiryStatus {
  const now = new Date();
  const diff = expiryDate.getTime() - now.getTime();
  const days = diff / (1000 * 60 * 60 * 24);
  if (days < 0) return "expired";
  if (days < 2) return "urgent";
  if (days < 5) return "watch";
  return "fresh";
}

export function daysUntilExpiry(expiryDate: Date): number {
  const now = new Date();
  const diff = expiryDate.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export interface DishRecommendation {
  menuItem: { id: string; name: string; category: string; price: number };
  expiringIngredients: {
    name: string;
    availableQty: number;
    unit: string;
    daysLeft: number;
    status: ExpiryStatus;
    requiredQty: number;
    wasteRisk: number;
  }[];
  ingredientCost: number;
  margin: number;
  foodCostPercent: number;
  portionsPossible: number;
  urgencyScore: number;
  expiringCount: number;
  sellTarget: number;
  wasteAtRisk: number;
  savingsIfSold: number;
}

export async function getRecommendations(): Promise<DishRecommendation[]> {
  const activeBatches = await prisma.inventoryBatch.findMany({
    where: { status: "active", quantity: { gt: 0 } },
    include: { ingredient: true },
  });

  const usableBatches = activeBatches.filter((b) => daysUntilExpiry(b.expiryDate) > 0);

  const expiringBatches = usableBatches.filter((b) => {
    const days = daysUntilExpiry(b.expiryDate);
    return days > 0 && days <= 5;
  });

  if (expiringBatches.length === 0) return [];

  const expiringIngredientIds = [
    ...new Set(expiringBatches.map((b) => b.ingredientId)),
  ];

  const menuItems = await prisma.menuItem.findMany({
    where: {
      isAvailable: true,
      recipeItems: { some: { ingredientId: { in: expiringIngredientIds } } },
    },
    include: { recipeItems: { include: { ingredient: true } } },
  });

  const stockByIngredient = new Map<string, { qty: number; minDays: number; unit: string; name: string }>();
  for (const batch of usableBatches) {
    if (batch.quantity <= 0) continue;
    const days = daysUntilExpiry(batch.expiryDate);
    const existing = stockByIngredient.get(batch.ingredientId);
    if (existing) {
      existing.qty += batch.quantity;
      existing.minDays = Math.min(existing.minDays, days);
    } else {
      stockByIngredient.set(batch.ingredientId, {
        qty: batch.quantity,
        minDays: days,
        unit: batch.unit,
        name: batch.ingredient.name,
      });
    }
  }

  const expiringQtyByIngredient = new Map<string, number>();
  for (const batch of expiringBatches) {
    expiringQtyByIngredient.set(
      batch.ingredientId,
      (expiringQtyByIngredient.get(batch.ingredientId) || 0) + batch.quantity
    );
  }

  const avgPriceByIngredient = new Map<string, number>();
  for (const batch of usableBatches) {
    if (batch.purchasePrice > 0 && batch.initialQuantity > 0) {
      if (!avgPriceByIngredient.has(batch.ingredientId)) {
        avgPriceByIngredient.set(batch.ingredientId, batch.purchasePrice / batch.initialQuantity);
      }
    }
  }

  const recommendations: DishRecommendation[] = [];

  for (const item of menuItems) {
    const expiringUsed: DishRecommendation["expiringIngredients"] = [];
    let canMake = Infinity;
    let totalCost = 0;

    for (const ri of item.recipeItems) {
      const stock = stockByIngredient.get(ri.ingredientId);
      if (!stock || stock.qty <= 0) {
        canMake = 0;
        break;
      }
      const portions = Math.floor(stock.qty / ri.quantity);
      canMake = Math.min(canMake, portions);

      const unitPrice = avgPriceByIngredient.get(ri.ingredientId) || 0;
      totalCost += ri.quantity * unitPrice;

      if (expiringIngredientIds.includes(ri.ingredientId)) {
        const expQty = expiringQtyByIngredient.get(ri.ingredientId) || 0;
        const wasteRisk = expQty * unitPrice;
        expiringUsed.push({
          name: ri.ingredient.name,
          availableQty: stock.qty,
          unit: ri.unit,
          daysLeft: stock.minDays,
          status: getExpiryStatus(new Date(Date.now() + stock.minDays * 86400000)),
          requiredQty: ri.quantity,
          wasteRisk: Math.round(wasteRisk * 100) / 100,
        });
      }
    }

    if (canMake <= 0 || expiringUsed.length === 0) continue;

    const margin = item.price > 0 ? ((item.price - totalCost) / item.price) * 100 : 0;
    const foodCostPercent = item.price > 0 ? (totalCost / item.price) * 100 : 0;

    const totalWasteAtRisk = expiringUsed.reduce((s, e) => s + e.wasteRisk, 0);

    const maxPortionsToSave = expiringUsed.reduce((min, e) => {
      const expQty = expiringQtyByIngredient.get(
        activeBatches.find((b) => b.ingredient.name === e.name)?.ingredientId || ""
      ) || e.availableQty;
      return Math.min(min, Math.ceil(expQty / e.requiredQty));
    }, canMake);

    const sellTarget = Math.min(maxPortionsToSave, canMake);
    const savingsIfSold = Math.min(totalWasteAtRisk, sellTarget * totalCost);

    const urgencyScore =
      (expiringUsed.reduce((s, e) => s + (6 - e.daysLeft), 0) / expiringUsed.length) *
      (1 + expiringUsed.length * 0.3) *
      (1 + margin / 100);

    recommendations.push({
      menuItem: { id: item.id, name: item.name, category: item.category, price: item.price },
      expiringIngredients: expiringUsed,
      ingredientCost: Math.round(totalCost * 100) / 100,
      margin: Math.round(margin),
      foodCostPercent: Math.round(foodCostPercent),
      portionsPossible: canMake,
      urgencyScore: Math.round(urgencyScore * 10) / 10,
      expiringCount: expiringUsed.length,
      sellTarget,
      wasteAtRisk: Math.round(totalWasteAtRisk * 100) / 100,
      savingsIfSold: Math.round(savingsIfSold * 100) / 100,
    });
  }

  recommendations.sort((a, b) => {
    if (a.expiringCount !== b.expiringCount) return b.expiringCount - a.expiringCount;
    return b.urgencyScore - a.urgencyScore;
  });

  return recommendations;
}

export async function getDashboardStats() {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 86400000);

  const batches = await prisma.inventoryBatch.findMany({
    where: { status: "active", quantity: { gt: 0 } },
    include: { ingredient: true },
  });

  let expiringCount = 0;
  let expiredCount = 0;
  let totalStockValue = 0;

  for (const b of batches) {
    const days = daysUntilExpiry(b.expiryDate);
    if (days <= 0) expiredCount++;
    else if (days <= 5) expiringCount++;
    const unitPrice = b.initialQuantity > 0 ? b.purchasePrice / b.initialQuantity : 0;
    if (days > 0) totalStockValue += b.quantity * unitPrice;
  }

  const topWasteIngredients = await prisma.wasteRecord.groupBy({
    by: ["ingredientId"],
    where: { recordedAt: { gte: weekAgo } },
    _sum: { costEstimate: true },
    orderBy: { _sum: { costEstimate: "desc" } },
    take: 3,
  });
  const topWasteNames: string[] = [];
  for (const tw of topWasteIngredients) {
    const ing = await prisma.ingredient.findUnique({ where: { id: tw.ingredientId } });
    if (ing) topWasteNames.push(`${ing.name} (₹${(tw._sum.costEstimate || 0).toFixed(0)})`);
  }

  const wasteThisWeek = await prisma.wasteRecord.findMany({
    where: { recordedAt: { gte: weekAgo } },
  });
  const wasteLastWeek = await prisma.wasteRecord.findMany({
    where: { recordedAt: { gte: new Date(weekAgo.getTime() - 7 * 86400000), lt: weekAgo } },
  });

  const wasteCostThisWeek = wasteThisWeek.reduce((s, w) => s + w.costEstimate, 0);
  const wasteCostLastWeek = wasteLastWeek.reduce((s, w) => s + w.costEstimate, 0);

  return {
    expiringCount,
    expiredCount,
    totalStockValue: Math.round(totalStockValue * 100) / 100,
    wasteCostThisWeek: Math.round(wasteCostThisWeek * 100) / 100,
    wasteCostLastWeek: Math.round(wasteCostLastWeek * 100) / 100,
    wasteChangePercent: wasteCostLastWeek > 0
      ? Math.round(((wasteCostThisWeek - wasteCostLastWeek) / wasteCostLastWeek) * 100)
      : 0,
    totalIngredients: await prisma.ingredient.count(),
    totalDishes: await prisma.menuItem.count(),
    topWasteReasons: topWasteNames,
  };
}
