import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function PUT(req: NextRequest) {
  const { batchId, location } = await req.json();
  if (!batchId) return NextResponse.json({ error: "Missing batchId" }, { status: 400 });

  const updated = await prisma.inventoryBatch.update({
    where: { id: batchId },
    data: { storageLocation: location || null },
  });
  return NextResponse.json(updated);
}
