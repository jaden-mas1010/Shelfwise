import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { ingredientId, quantity, unit, category, reason } = body;

  const batches = await prisma.inventoryBatch.findMany({
    where: { ingredientId, status: "active", quantity: { gt: 0 } },
    orderBy: { expiryDate: "asc" },
  });

  const avgPrice = batches.length > 0
    ? batches.reduce((s, b) => s + (b.initialQuantity > 0 ? b.purchasePrice / b.initialQuantity : 0), 0) / batches.length
    : 0;
  const costEstimate = quantity * avgPrice;

  const record = await prisma.wasteRecord.create({
    data: {
      ingredientId,
      quantity,
      unit,
      category,
      reason,
      costEstimate: Math.round(costEstimate * 100) / 100,
    },
  });

  return NextResponse.json(record);
}

export async function DELETE(req: NextRequest) {
  const { id } = await req.json();
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await prisma.wasteRecord.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
