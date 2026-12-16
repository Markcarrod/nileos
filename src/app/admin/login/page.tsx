import { Suspense } from "react";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AdminLoginClient } from "@/components/AdminLoginClient";
import { getAdminSession } from "@/lib/auth";

async function AdminLoginGate() {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }
  return <AdminLoginClient />;
}

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
        <Suspense fallback={<div className="py-20 text-center text-sm">Loading…</div>}>
          <AdminLoginGate />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
