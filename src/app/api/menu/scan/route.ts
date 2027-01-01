import { scanMenuImage } from "@/lib/menu-scan";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { image, mimeType } = await req.json();
    const dishes = await scanMenuImage(image, mimeType);
    return NextResponse.json({ dishes });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Scan failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
