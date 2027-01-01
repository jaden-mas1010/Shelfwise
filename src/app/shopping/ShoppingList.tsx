"use client";

import { useState } from "react";

interface ShoppingItem {
  name: string;
  unit: string;
  orderQty: number;
  lastPrice: number;
  status: string;
  supplier?: string | null;
}

export function ShoppingList({ items }: { items: ShoppingItem[] }) {
  const [copied, setCopied] = useState(false);

  if (items.length === 0) return null;

  const listText = items
    .map((i) => `${i.name} — order ${i.orderQty} ${i.unit}${i.lastPrice > 0 ? ` (last ₹${i.lastPrice.toFixed(2)})` : ""}`)
    .join("\n");

  const handleCopy = async () => {
    await navigator.clipboard.writeText(listText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    const totalEst = items.reduce((s, i) => s + (i.lastPrice > 0 ? i.lastPrice : 0), 0);
    const html = `<!DOCTYPE html>
<html><head><title>Shopping List — ShelfWise</title>
<style>
  body { font-family: system-ui, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; }
  h1 { font-size: 20px; margin-bottom: 4px; }
  .date { color: #888; font-size: 13px; margin-bottom: 20px; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: 11px; text-transform: uppercase; color: #888; padding: 6px 8px; border-bottom: 2px solid #eee; }
  td { padding: 8px; border-bottom: 1px solid #f0f0f0; font-size: 14px; }
  .status { font-size: 11px; padding: 2px 6px; border-radius: 4px; }
  .out { background: #fee; color: #c00; }
  .low { background: #fff3e0; color: #c65d00; }
  .below_par { background: #fffde7; color: #9e6d00; }
  .total { font-weight: bold; text-align: right; padding-top: 12px; font-size: 15px; }
  .checkbox { width: 16px; height: 16px; border: 1.5px solid #ccc; border-radius: 3px; }
  @media print { body { padding: 0; } }
</style></head><body>
<h1>Shopping List</h1>
<p class="date">${new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
<table>
  <thead><tr><th></th><th>Item</th><th>Order</th><th>Last Price</th><th>Status</th></tr></thead>
  <tbody>
    ${items.map((i) => `<tr>
      <td><div class="checkbox"></div></td>
      <td>${i.name}</td>
      <td>${i.orderQty} ${i.unit}</td>
      <td>${i.lastPrice > 0 ? "₹" + i.lastPrice.toFixed(2) : "—"}</td>
      <td><span class="status ${i.status}">${i.status === "out" ? "Out" : i.status === "low" ? "Low" : "Below par"}</span></td>
    </tr>`).join("")}
  </tbody>
</table>
<p class="total">Estimated total: ₹${totalEst.toFixed(2)}</p>
</body></html>`;
    const win = window.open("", "_blank");
    if (win) {
      win.document.write(html);
      win.document.close();
      win.print();
    }
  };

  const handlePO = () => {
    const bySupplier = new Map<string, ShoppingItem[]>();
    for (const i of items) {
      const sup = i.supplier || "No Supplier";
      if (!bySupplier.has(sup)) bySupplier.set(sup, []);
      bySupplier.get(sup)!.push(i);
    }
    const totalEst = items.reduce((s, i) => s + (i.lastPrice > 0 ? i.lastPrice : 0), 0);
    const poNum = `PO-${Date.now().toString(36).toUpperCase()}`;

    const html = `<!DOCTYPE html>
<html><head><title>Purchase Order ${poNum}</title>
<style>
  body { font-family: system-ui, sans-serif; max-width: 700px; margin: 0 auto; padding: 32px; color: #111; }
  h1 { font-size: 22px; margin-bottom: 2px; }
  .po-num { font-size: 14px; color: #666; font-weight: 600; }
  .date { color: #888; font-size: 13px; margin-bottom: 24px; }
  .supplier-block { margin-bottom: 24px; }
  .supplier-name { font-size: 16px; font-weight: 700; margin-bottom: 8px; padding: 6px 10px; background: #f5f5f5; border-radius: 6px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
  th { text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: #888; padding: 6px 8px; border-bottom: 2px solid #eee; }
  td { padding: 8px; border-bottom: 1px solid #f0f0f0; font-size: 13px; }
  .subtotal { text-align: right; font-size: 13px; font-weight: 600; color: #333; padding: 4px 8px; }
  .grand-total { font-weight: bold; text-align: right; padding-top: 16px; font-size: 16px; border-top: 2px solid #333; margin-top: 8px; }
  .footer { margin-top: 48px; border-top: 1px solid #eee; padding-top: 16px; font-size: 11px; color: #999; }
  .sig-line { margin-top: 48px; border-top: 1px solid #ccc; width: 200px; }
  .sig-label { font-size: 11px; color: #999; margin-top: 4px; }
  @media print { body { padding: 0; } }
</style></head><body>
<h1>Purchase Order</h1>
<p class="po-num">${poNum}</p>
<p class="date">${new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
${[...bySupplier.entries()].map(([sup, sitems]) => {
  const supTotal = sitems.reduce((s, i) => s + (i.lastPrice > 0 ? i.lastPrice : 0), 0);
  return `<div class="supplier-block">
  <div class="supplier-name">${sup}</div>
  <table>
    <thead><tr><th>Item</th><th>Qty</th><th>Unit</th><th>Est. Price</th></tr></thead>
    <tbody>
      ${sitems.map((i) => `<tr><td>${i.name}</td><td>${i.orderQty}</td><td>${i.unit}</td><td>${i.lastPrice > 0 ? "₹" + i.lastPrice.toFixed(2) : "—"}</td></tr>`).join("")}
    </tbody>
  </table>
  <p class="subtotal">Subtotal: ₹${supTotal.toFixed(2)}</p>
</div>`;
}).join("")}
<p class="grand-total">Estimated Total: ₹${totalEst.toFixed(2)}</p>
<div class="footer">
  <div class="sig-line"></div>
  <p class="sig-label">Authorized by</p>
  <p style="margin-top: 24px;">Generated by ShelfWise</p>
</div>
</body></html>`;
    const win = window.open("", "_blank");
    if (win) { win.document.write(html); win.document.close(); win.print(); }
  };

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={handleCopy}
        className="btn-primary text-sm flex items-center gap-2"
      >
        {copied ? "Copied!" : `Copy List (${items.length})`}
      </button>
      <button
        onClick={handlePO}
        className="text-sm px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
      >
        Purchase Order
      </button>
      <button
        onClick={handlePrint}
        className="text-sm px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
      >
        Print
      </button>
    </div>
  );
}
