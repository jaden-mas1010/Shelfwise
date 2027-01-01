import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";
import { ThemeProvider } from "@/components/ThemeProvider";
import { KeyboardNav } from "@/components/KeyboardNav";
import { ToastProvider } from "@/components/Toast";
import { MobileFAB } from "@/components/MobileFAB";

export const metadata: Metadata = {
  title: "ShelfWise",
  description: "Stop throwing money in the bin",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
        <ThemeProvider>
          <ToastProvider>
            <KeyboardNav />
            <Sidebar />
            <MobileFAB />
            <main className="flex-1 overflow-y-auto pt-14 pb-20 md:pt-0 md:pb-0">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-6">
                {children}
              </div>
            </main>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
