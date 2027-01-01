import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { batchId } = await req.json();
  const batch = await prisma.inventoryBatch.update({
    where: { id: batchId },
    data: { status: "quarantined" },
  });
  return NextResponse.json(batch);
}
