import { prisma } from "@/lib/db";
import { suggestRecipe } from "@/lib/recipe-suggest";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { dishes } = await req.json();
  const created = [];

  for (const dish of dishes) {
    const menuItem = await prisma.menuItem.create({
      data: {
        name: dish.name,
        category: dish.category || "Other",
        price: dish.price || 0,
        description: dish.description || "",
      },
    });

    // Use AI-provided ingredients if available, fall back to static lookup
    const ingredients = dish.ingredients?.length > 0
      ? dish.ingredients
      : suggestRecipe(dish.name);

    for (const ing of ingredients) {
      let ingredient = await prisma.ingredient.findFirst({ where: { name: ing.name } });
      if (!ingredient) {
        ingredient = await prisma.ingredient.create({
          data: { name: ing.name, category: ing.category || "Other", unit: ing.unit || "g" },
        });
      }
      await prisma.recipeIngredient.create({
        data: {
          menuItemId: menuItem.id,
          ingredientId: ingredient.id,
          quantity: ing.quantity || 0,
          unit: ing.unit || "g",
        },
      });
    }

    created.push(menuItem);
  }

  return NextResponse.json({ created });
}
