import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { items } = await req.json();

  const stockTake = await prisma.stockTake.create({
    data: {
      items: {
        create: items.map((i: { ingredientId: string; systemQty: number; actualQty: number; unit: string }) => ({
          ingredientId: i.ingredientId,
          systemQty: i.systemQty,
          actualQty: i.actualQty,
          unit: i.unit,
          difference: Math.round((i.actualQty - i.systemQty) * 10) / 10,
        })),
      },
    },
  });

  return NextResponse.json(stockTake);
}
