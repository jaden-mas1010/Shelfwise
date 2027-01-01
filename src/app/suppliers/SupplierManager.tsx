"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useToast } from "@/components/Toast";

type Supplier = {
  id: string;
  name: string;
  phone: string;
  email: string;
  notes: string;
  deliveryCount: number;
  totalSpend: number;
  lastDelivery: string | null;
};

export function SupplierManager({ suppliers }: { suppliers: Supplier[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", notes: "" });
  const [saving, setSaving] = useState(false);

  function startEdit(s: Supplier) {
    setEditing(s.id);
    setForm({ name: s.name, phone: s.phone, email: s.email, notes: s.notes });
    setAdding(false);
  }

  function startAdd() {
    setAdding(true);
    setEditing(null);
    setForm({ name: "", phone: "", email: "", notes: "" });
  }

  function cancel() {
    setEditing(null);
    setAdding(false);
    setForm({ name: "", phone: "", email: "", notes: "" });
  }

  async function save() {
    if (!form.name.trim()) return;
    setSaving(true);
    if (adding) {
      await fetch("/api/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
    } else if (editing) {
      await fetch("/api/suppliers", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editing, ...form }),
      });
    }
    setSaving(false);
    toast(adding ? `Added supplier "${form.name}"` : "Supplier updated");
    cancel();
    router.refresh();
  }

  async function remove(id: string, name: string) {
    if (!confirm(`Delete supplier "${name}"?`)) return;
    await fetch("/api/suppliers", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    toast(`Deleted supplier "${name}"`);
    router.refresh();
  }

  return (
    <div>
      <div className="flex justify-end mb-4">
        <button onClick={startAdd} className="btn-primary text-sm">+ Add Supplier</button>
      </div>

      {(adding || editing) && (
        <div className="card p-5 mb-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">{adding ? "New Supplier" : "Edit Supplier"}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
            <div>
              <label className="label">Name *</label>
              <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Supplier name" />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1 555-0123" />
            </div>
            <div>
              <label className="label">Email</label>
              <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="orders@supplier.com" />
            </div>
            <div>
              <label className="label">Notes</label>
              <input className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Min order, delivery days..." />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={save} disabled={saving || !form.name.trim()} className="btn-primary text-sm">{saving ? "Saving..." : "Save"}</button>
            <button onClick={cancel} className="btn-secondary text-sm">Cancel</button>
          </div>
        </div>
      )}

      {suppliers.length === 0 && !adding && (
        <div className="card p-12 text-center">
          <p className="text-4xl mb-3">🏭</p>
          <p className="font-medium text-gray-900 dark:text-white">No suppliers yet</p>
          <p className="text-sm text-gray-400 mt-1">Add your first supplier to track deliveries and spending.</p>
        </div>
      )}

      {suppliers.length > 0 && (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-800/50">
              <tr>
                <th className="table-header">Supplier</th>
                <th className="table-header">Contact</th>
                <th className="table-header">Deliveries</th>
                <th className="table-header">Total Spend</th>
                <th className="table-header">Last Delivery</th>
                <th className="table-header"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {suppliers.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50">
                  <td className="table-cell">
                    <Link href={`/suppliers/${s.id}`} className="font-medium text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400">{s.name}</Link>
                    {s.notes && <p className="text-xs text-gray-400 mt-0.5">{s.notes}</p>}
                  </td>
                  <td className="table-cell">
                    <div className="flex flex-col gap-0.5">
                      {s.phone && (
                        <a href={`tel:${s.phone}`} className="text-xs text-blue-600 dark:text-blue-400 hover:underline">{s.phone}</a>
                      )}
                      {s.email && (
                        <a href={`mailto:${s.email}`} className="text-xs text-purple-600 dark:text-purple-400 hover:underline">{s.email}</a>
                      )}
                      {!s.phone && !s.email && <span className="text-xs text-gray-400">—</span>}
                    </div>
                  </td>
                  <td className="table-cell">{s.deliveryCount}</td>
                  <td className="table-cell font-medium text-gray-900 dark:text-white">{s.totalSpend > 0 ? `₹${s.totalSpend.toFixed(2)}` : "—"}</td>
                  <td className="table-cell text-sm text-gray-500 dark:text-gray-400">{s.lastDelivery || "—"}</td>
                  <td className="table-cell">
                    <div className="flex gap-2">
                      <button onClick={() => startEdit(s)} className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">Edit</button>
                      <button onClick={() => remove(s.id, s.name)} className="text-xs text-red-500 hover:text-red-700">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
