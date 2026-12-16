import { Suspense } from "react";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { getAdminSession } from "@/lib/auth";

async function AdminGate() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }
  return (
    <AdminDashboardClient
      adminEmail={session.email}
      adminName={session.name}
    />
  );
}

export default function AdminPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Suspense
          fallback={
            <div className="py-20 text-center text-sm text-[#111111]/60">
              Verifying admin session…
            </div>
          }
        >
          <AdminGate />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
