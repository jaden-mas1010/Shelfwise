import { prisma } from "@/lib/db";
import { SupplierManager } from "./SupplierManager";

export const dynamic = "force-dynamic";

export default async function SuppliersPage() {
  const suppliers = await prisma.supplier.findMany({ orderBy: { name: "asc" } });

  const deliveries = await prisma.delivery.findMany({
    include: { items: true },
    orderBy: { deliveredAt: "desc" },
  });

  const supplierStats = suppliers.map((s) => {
    const dels = deliveries.filter((d) => d.supplierId === s.id);
    const totalSpend = dels.reduce((sum, d) => sum + d.items.reduce((s2, i) => s2 + i.purchasePrice, 0), 0);
    return {
      id: s.id,
      name: s.name,
      phone: s.phone || "",
      email: s.email || "",
      notes: s.notes || "",
      deliveryCount: dels.length,
      totalSpend: Math.round(totalSpend * 100) / 100,
      lastDelivery: dels[0]?.deliveredAt.toISOString().split("T")[0] || null,
    };
  });

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Suppliers</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">{suppliers.length} supplier{suppliers.length !== 1 ? "s" : ""} on file</p>
      </div>

      <SupplierManager suppliers={supplierStats} />
    </div>
  );
}
