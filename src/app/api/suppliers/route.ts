import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const supplier = await prisma.supplier.create({
    data: {
      name: body.name,
      phone: body.phone || null,
      email: body.email || null,
      notes: body.notes || null,
    },
  });
  return NextResponse.json(supplier);
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const supplier = await prisma.supplier.update({
    where: { id: body.id },
    data: {
      name: body.name,
      phone: body.phone || null,
      email: body.email || null,
      notes: body.notes || null,
    },
  });
  return NextResponse.json(supplier);
}

export async function DELETE(req: NextRequest) {
  const { id } = await req.json();
  await prisma.supplier.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
