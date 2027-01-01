import { prisma } from "@/lib/db";
import { SettingsForm } from "./SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  let settings = await prisma.appSettings.findUnique({ where: { id: "singleton" } });
  if (!settings) {
    settings = await prisma.appSettings.create({ data: { id: "singleton" } });
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Configure your restaurant and AI features.</p>
      </div>

      <SettingsForm
        initial={{
          restaurantName: settings.restaurantName,
          cuisineType: settings.cuisineType,
          aiProvider: settings.aiProvider,
          aiApiKey: settings.aiApiKey,
          aiModel: settings.aiModel,
          weeklyWasteBudget: settings.weeklyWasteBudget,
        }}
      />
    </div>
  );
}
