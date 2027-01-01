import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { ingredientId, quantity, expiryDays, purchasePrice } = await req.json();

  if (!ingredientId || !quantity || quantity <= 0) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const ingredient = await prisma.ingredient.findUnique({ where: { id: ingredientId } });
  if (!ingredient) {
    return NextResponse.json({ error: "Ingredient not found" }, { status: 404 });
  }

  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + (expiryDays || ingredient.typicalShelfDays));

  const batch = await prisma.inventoryBatch.create({
    data: {
      ingredientId,
      quantity,
      initialQuantity: quantity,
      unit: ingredient.unit,
      expiryDate,
      purchasePrice: purchasePrice || 0,
      status: "active",
    },
  });

  return NextResponse.json({ ok: true, batch: { id: batch.id, quantity, unit: ingredient.unit } });
}
