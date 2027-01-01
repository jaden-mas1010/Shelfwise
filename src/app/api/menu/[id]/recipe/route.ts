import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { items } = await req.json();

  await prisma.recipeIngredient.deleteMany({ where: { menuItemId: id } });

  for (const item of items) {
    if (item.quantity > 0) {
      await prisma.recipeIngredient.create({
        data: {
          menuItemId: id,
          ingredientId: item.ingredientId,
          quantity: item.quantity,
          unit: item.unit,
        },
      });
    }
  }

  return NextResponse.json({ ok: true });
}
