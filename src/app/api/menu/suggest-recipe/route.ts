import { prisma } from "@/lib/db";
import { suggestRecipe } from "@/lib/recipe-suggest";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { dishName } = await req.json();
  const suggested = suggestRecipe(dishName);

  const ingredients = [];
  for (const s of suggested) {
    let ingredient = await prisma.ingredient.findFirst({ where: { name: s.name } });
    if (!ingredient) {
      ingredient = await prisma.ingredient.create({
        data: { name: s.name, category: s.category, unit: s.unit },
      });
    }
    ingredients.push({
      ingredientId: ingredient.id,
      name: ingredient.name,
      quantity: s.quantity,
      unit: s.unit,
    });
  }

  return NextResponse.json({ ingredients });
}
