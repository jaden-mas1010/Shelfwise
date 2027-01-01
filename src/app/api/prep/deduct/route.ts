import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { menuItemId, portions } = await req.json();

  if (!menuItemId || !portions || portions < 1) {
    return NextResponse.json({ error: "Missing menuItemId or portions" }, { status: 400 });
  }

  const recipe = await prisma.recipeIngredient.findMany({
    where: { menuItemId },
    include: { ingredient: true },
  });

  if (recipe.length === 0) {
    return NextResponse.json({ error: "No recipe found" }, { status: 404 });
  }

  const deductions: { ingredient: string; needed: number; deducted: number; unit: string }[] = [];

  for (const item of recipe) {
    const totalNeeded = item.quantity * portions;
    let remaining = totalNeeded;

    const batches = await prisma.inventoryBatch.findMany({
      where: {
        ingredientId: item.ingredientId,
        status: "active",
        quantity: { gt: 0 },
      },
      orderBy: { expiryDate: "asc" },
    });

    for (const batch of batches) {
      if (remaining <= 0) break;
      const take = Math.min(batch.quantity, remaining);
      await prisma.inventoryBatch.update({
        where: { id: batch.id },
        data: { quantity: batch.quantity - take },
      });
      remaining -= take;
    }

    deductions.push({
      ingredient: item.ingredient.name,
      needed: totalNeeded,
      deducted: totalNeeded - remaining,
      unit: item.unit,
    });
  }

  return NextResponse.json({ ok: true, portions, deductions });
}
