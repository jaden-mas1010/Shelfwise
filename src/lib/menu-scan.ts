import { prisma } from "./db";

export interface ScannedIngredient {
  name: string;
  quantity: number;
  unit: string;
  category: string;
}

export interface ScannedDish {
  name: string;
  price: number;
  category: string;
  description: string;
  ingredients: ScannedIngredient[];
}

export async function scanMenuImage(
  base64Image: string,
  mimeType: string
): Promise<ScannedDish[]> {
  const settings = await prisma.appSettings.findUnique({ where: { id: "singleton" } });
  if (!settings?.aiApiKey) {
    throw new Error("No AI API key configured. Go to Settings to add one.");
  }

  const provider = settings.aiProvider || "openai";

  if (provider === "openai") {
    return scanWithOpenAI(settings.aiApiKey, settings.aiModel, base64Image, mimeType);
  }
  if (provider === "anthropic") {
    return scanWithAnthropic(settings.aiApiKey, settings.aiModel, base64Image, mimeType);
  }
  throw new Error(`Unsupported AI provider: ${provider}`);
}

const SYSTEM_PROMPT = `You extract restaurant menu items AND their ingredients from photos of menus.

IMPORTANT: Menus often have descriptions under each dish like "tender chicken in rich tomato cream sauce with kasuri methi" or "cottage cheese cubes in spinach gravy". READ these descriptions carefully — they tell you exactly what the dish contains. Use those words to build the ingredient list accurately. Only fall back to your own knowledge of the cuisine when no description is visible.

Return ONLY valid JSON — an array of objects with these fields:
- name (string): dish name exactly as written on the menu
- price (number): price as a number in ₹, 0 if not visible
- category (string): one of "Starters", "Mains", "Sides", "Desserts", "Drinks", "Other"
- description (string): the description text from the menu (copy it as-is), empty string if none
- ingredients (array): list of ingredients a kitchen needs for one serving, each with:
  - name (string): ingredient name (e.g. "Chicken", "Basmati Rice", "Paneer", "Kasuri Methi")
  - quantity (number): estimated quantity per serving in a restaurant
  - unit (string): one of "g", "ml", "units"
  - category (string): one of "Protein", "Dairy", "Vegetables", "Grains", "Spices", "Herbs", "Lentils", "Oils", "Baking", "Fruits", "Sauces", "Other"

Example: [{"name":"Butter Chicken","price":320,"category":"Mains","description":"Tender chicken in rich tomato cream sauce with butter and kasuri methi","ingredients":[{"name":"Chicken","quantity":200,"unit":"g","category":"Protein"},{"name":"Tomatoes","quantity":100,"unit":"g","category":"Vegetables"},{"name":"Cream","quantity":50,"unit":"ml","category":"Dairy"},{"name":"Butter","quantity":30,"unit":"g","category":"Dairy"},{"name":"Kasuri Methi","quantity":3,"unit":"g","category":"Herbs"},{"name":"Onions","quantity":60,"unit":"g","category":"Vegetables"},{"name":"Garam Masala","quantity":5,"unit":"g","category":"Spices"},{"name":"Oil","quantity":15,"unit":"ml","category":"Oils"}]}]

Extract every dish you can see. No markdown, no explanation, just the JSON array.`;

async function scanWithOpenAI(
  apiKey: string,
  model: string,
  base64Image: string,
  mimeType: string
): Promise<ScannedDish[]> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: model || "gpt-4o-mini",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: [
            { type: "text", text: "Extract all menu items from this photo." },
            { type: "image_url", image_url: { url: `data:${mimeType};base64,${base64Image}` } },
          ],
        },
      ],
      max_tokens: 4096,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenAI API error: ${err}`);
  }

  const data = await res.json();
  const text = data.choices?.[0]?.message?.content || "[]";
  return parseResponse(text);
}

async function scanWithAnthropic(
  apiKey: string,
  model: string,
  base64Image: string,
  mimeType: string
): Promise<ScannedDish[]> {
  const mediaType = mimeType as "image/jpeg" | "image/png" | "image/gif" | "image/webp";
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: model || "claude-sonnet-4-20250514",
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: base64Image } },
            { type: "text", text: "Extract all menu items from this photo." },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Anthropic API error: ${err}`);
  }

  const data = await res.json();
  const text = data.content?.[0]?.text || "[]";
  return parseResponse(text);
}

function parseResponse(text: string): ScannedDish[] {
  const jsonMatch = text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) return [];
  try {
    const parsed = JSON.parse(jsonMatch[0]);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item: Record<string, unknown>) => ({
      name: String(item.name || ""),
      price: Number(item.price) || 0,
      category: String(item.category || "Other"),
      description: String(item.description || ""),
      ingredients: Array.isArray(item.ingredients)
        ? (item.ingredients as Record<string, unknown>[]).map((ing) => ({
            name: String(ing.name || ""),
            quantity: Number(ing.quantity) || 0,
            unit: String(ing.unit || "g"),
            category: String(ing.category || "Other"),
          }))
        : [],
    }));
  } catch {
    return [];
  }
}
