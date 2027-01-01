import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { batchIds } = await req.json();

  if (!batchIds || !Array.isArray(batchIds) || batchIds.length === 0) {
    return NextResponse.json({ error: "No batches provided" }, { status: 400 });
  }

  const batches = await prisma.inventoryBatch.findMany({
    where: { id: { in: batchIds }, status: "active" },
    include: { ingredient: true },
  });

  let totalCost = 0;
  let totalItems = 0;

  for (const batch of batches) {
    await prisma.wasteRecord.create({
      data: {
        ingredientId: batch.ingredientId,
        quantity: batch.quantity,
        unit: batch.unit,
        category: "expired",
        reason: "Batch disposal",
        costEstimate: batch.purchasePrice > 0 && batch.initialQuantity > 0
          ? (batch.purchasePrice / batch.initialQuantity) * batch.quantity
          : 0,
      },
    });

    await prisma.inventoryBatch.update({
      where: { id: batch.id },
      data: { status: "quarantined", quantity: 0 },
    });

    totalCost += batch.purchasePrice > 0 && batch.initialQuantity > 0
      ? (batch.purchasePrice / batch.initialQuantity) * batch.quantity
      : 0;
    totalItems++;
  }

  return NextResponse.json({
    ok: true,
    disposed: totalItems,
    totalCost: Math.round(totalCost * 100) / 100,
  });
}
