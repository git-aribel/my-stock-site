import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AccountSettings from "@/components/AccountSettings";

export const metadata: Metadata = {
  title: "Account settings",
  robots: { index: false, follow: false },
};

async function Settings() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return <AccountSettings email={user.email ?? ""} pendingEmail={user.new_email ?? null} />;
}

export default function AccountSettingsPage() {
  return (
    <div>
      <section className="linen">
        <div className="mx-auto max-w-3xl px-6 py-14 text-center">
          <Link
            href="/account"
            className="text-[0.7rem] font-light uppercase tracking-[0.3em] text-periwinkle/80 hover:text-periwinkle"
          >
            ← Your account
          </Link>
          <h1 className="mt-4 font-script text-7xl text-periwinkle md:text-8xl">Settings</h1>
        </div>
      </section>

      <section className="mx-auto max-w-xl px-6 py-14">
        <Suspense fallback={<p className="text-center font-serif text-lg text-cocoa/70">Loading...</p>}>
          <Settings />
        </Suspense>
      </section>
    </div>
  );
}
