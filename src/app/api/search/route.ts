import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const [ingredients, menuItems, suppliers, batches] = await Promise.all([
    prisma.ingredient.findMany({
      where: { name: { contains: q } },
      take: 5,
      select: { id: true, name: true, category: true },
    }),
    prisma.menuItem.findMany({
      where: { name: { contains: q } },
      take: 5,
      select: { id: true, name: true, category: true, price: true },
    }),
    prisma.supplier.findMany({
      where: { name: { contains: q } },
      take: 3,
      select: { id: true, name: true, phone: true },
    }),
    prisma.inventoryBatch.findMany({
      where: {
        ingredient: { name: { contains: q } },
        status: "active",
        quantity: { gt: 0 },
      },
      take: 5,
      include: { ingredient: true },
    }),
  ]);

  const results: { type: string; label: string; sub: string; href: string }[] = [];

  for (const ing of ingredients) {
    results.push({
      type: "ingredient",
      label: ing.name,
      sub: ing.category,
      href: "/inventory",
    });
  }

  for (const mi of menuItems) {
    results.push({
      type: "dish",
      label: mi.name,
      sub: `₹${mi.price.toFixed(0)} · ${mi.category}`,
      href: "/menu",
    });
  }

  for (const sup of suppliers) {
    results.push({
      type: "supplier",
      label: sup.name,
      sub: sup.phone || "No phone",
      href: "/settings",
    });
  }

  for (const b of batches) {
    const days = Math.ceil((b.expiryDate.getTime() - Date.now()) / 86400000);
    results.push({
      type: "batch",
      label: `${b.ingredient.name} — ${b.quantity} ${b.unit}`,
      sub: days <= 0 ? "Expired" : `${days}d left`,
      href: "/inventory",
    });
  }

  return NextResponse.json({ results: results.slice(0, 12) });
}
