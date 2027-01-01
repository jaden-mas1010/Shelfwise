import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { daysUntilExpiry } from "@/lib/recommendations";

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type");

  if (type === "inventory") {
    const ingredients = await prisma.ingredient.findMany({
      include: { batches: { where: { status: "active", quantity: { gt: 0 } } } },
      orderBy: { name: "asc" },
    });

    const header = "Ingredient,Category,Unit,In Stock,Batches,Earliest Expiry,Days Left\n";
    const rows = ingredients.map((ing) => {
      const usable = ing.batches.filter((b) => daysUntilExpiry(b.expiryDate) > 0);
      const totalQty = usable.reduce((s, b) => s + b.quantity, 0);
      const earliest = usable.sort((a, b) => a.expiryDate.getTime() - b.expiryDate.getTime())[0];
      const daysLeft = earliest ? daysUntilExpiry(earliest.expiryDate) : "";
      const expiryStr = earliest ? earliest.expiryDate.toISOString().split("T")[0] : "";
      return `"${ing.name}","${ing.category}","${ing.unit}",${totalQty.toFixed(1)},${usable.length},${expiryStr},${daysLeft}`;
    });

    return new NextResponse(header + rows.join("\n"), {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="inventory-${new Date().toISOString().split("T")[0]}.csv"`,
      },
    });
  }

  if (type === "waste") {
    const records = await prisma.wasteRecord.findMany({
      include: { ingredient: true },
      orderBy: { recordedAt: "desc" },
    });

    const header = "Date,Ingredient,Category,Quantity,Unit,Waste Category,Cost,Reason\n";
    const rows = records.map((r) => {
      const date = r.recordedAt.toISOString().split("T")[0];
      return `${date},"${r.ingredient.name}","${r.ingredient.category}",${r.quantity},"${r.unit}","${r.category}",${r.costEstimate.toFixed(2)},"${(r.reason || "").replace(/"/g, '""')}"`;
    });

    return new NextResponse(header + rows.join("\n"), {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="waste-${new Date().toISOString().split("T")[0]}.csv"`,
      },
    });
  }

  if (type === "menu") {
    const items = await prisma.menuItem.findMany({
      include: { recipeItems: { include: { ingredient: true } } },
      orderBy: { name: "asc" },
    });

    const header = "Dish,Category,Price,Ingredients,Ingredient Count\n";
    const rows = items.map((item) => {
      const ingList = item.recipeItems.map((ri) => `${ri.ingredient.name} (${ri.quantity} ${ri.unit})`).join("; ");
      return `"${item.name}","${item.category}",${item.price.toFixed(2)},"${ingList}",${item.recipeItems.length}`;
    });

    return new NextResponse(header + rows.join("\n"), {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="menu-${new Date().toISOString().split("T")[0]}.csv"`,
      },
    });
  }

  if (type === "trends") {
    const records = await prisma.wasteRecord.findMany({
      include: { ingredient: true },
      orderBy: { recordedAt: "asc" },
    });

    const byWeek = new Map<string, { cost: number; count: number; topItem: string; topCost: number }>();
    for (const r of records) {
      const d = new Date(r.recordedAt);
      const ws = new Date(d);
      ws.setDate(d.getDate() - d.getDay());
      const key = ws.toISOString().split("T")[0];
      const entry = byWeek.get(key) || { cost: 0, count: 0, topItem: "", topCost: 0 };
      entry.cost += r.costEstimate;
      entry.count++;
      if (r.costEstimate > entry.topCost) { entry.topItem = r.ingredient.name; entry.topCost = r.costEstimate; }
      byWeek.set(key, entry);
    }

    const header = "Week Starting,Total Cost,Entries,Top Wasted Item\n";
    const rows = [...byWeek.entries()].sort().map(([week, d]) =>
      `${week},${d.cost.toFixed(2)},${d.count},"${d.topItem}"`
    );

    return new NextResponse(header + rows.join("\n"), {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="waste-trends-${new Date().toISOString().split("T")[0]}.csv"`,
      },
    });
  }

  return NextResponse.json({ error: "Invalid type. Use ?type=inventory|waste|menu|trends" }, { status: 400 });
}
