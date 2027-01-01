import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function PUT(req: NextRequest) {
  const { ingredientId, notes, tags } = await req.json();

  const tagList = (tags as string)
    .split(",")
    .map((t: string) => t.trim())
    .filter(Boolean)
    .join(",");

  const updated = await prisma.ingredient.update({
    where: { id: ingredientId },
    data: { notes: notes || null, tags: tagList },
  });

  return NextResponse.json(updated);
}
