import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const updated = await prisma.ingredient.update({
    where: { id: body.id },
    data: {
      parLevel: body.parLevel ?? undefined,
      typicalShelfDays: body.typicalShelfDays ?? undefined,
    },
  });
  return NextResponse.json(updated);
}
