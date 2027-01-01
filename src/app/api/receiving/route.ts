import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { supplierId, items } = await req.json();

  const delivery = await prisma.delivery.create({
    data: {
      supplierId,
      items: {
        create: items.map((item: { ingredientId: string; quantity: number; unit: string; expiryDate: string; purchasePrice: number }) => ({
          ingredientId: item.ingredientId,
          quantity: item.quantity,
          unit: item.unit,
          expiryDate: new Date(item.expiryDate),
          purchasePrice: item.purchasePrice,
        })),
      },
    },
  });

  for (const item of items) {
    const ingredient = await prisma.ingredient.findUnique({ where: { id: item.ingredientId } });
    if (!ingredient) continue;
    await prisma.inventoryBatch.create({
      data: {
        ingredientId: item.ingredientId,
        quantity: item.quantity,
        initialQuantity: item.quantity,
        unit: item.unit,
        expiryDate: new Date(item.expiryDate),
        purchasePrice: item.purchasePrice,
        supplier: supplierId || null,
      },
    });
  }

  return NextResponse.json(delivery);
}
