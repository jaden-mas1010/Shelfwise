import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST() {
  const expired = await prisma.inventoryBatch.findMany({
    where: { status: "active", expiryDate: { lt: new Date() }, quantity: { gt: 0 } },
    include: { ingredient: true },
  });

  if (expired.length === 0) {
    return NextResponse.json({ disposed: 0 });
  }

  for (const batch of expired) {
    await prisma.$transaction([
      prisma.inventoryBatch.update({
        where: { id: batch.id },
        data: { status: "disposed", quantity: 0 },
      }),
      prisma.wasteRecord.create({
        data: {
          ingredientId: batch.ingredientId,
          quantity: batch.quantity,
          unit: batch.unit,
          category: "expired",
          reason: "Bulk disposed — past expiry date",
          costEstimate: batch.purchasePrice > 0 && batch.initialQuantity > 0
            ? (batch.purchasePrice / batch.initialQuantity) * batch.quantity
            : 0,
        },
      }),
    ]);
  }

  return NextResponse.json({ disposed: expired.length });
}
