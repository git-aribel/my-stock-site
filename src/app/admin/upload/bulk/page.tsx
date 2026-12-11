import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import BulkUpload from "@/components/BulkUpload";

export const metadata: Metadata = {
  title: "Bulk upload",
  robots: { index: false, follow: false },
};

async function AdminGate() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();

  if (!profile?.is_admin) redirect("/");

  return <BulkUpload />;
}

export default function BulkUploadPage() {
  return (
    <div>
      <section className="linen">
        <div className="mx-auto max-w-3xl px-6 py-14 text-center">
          <Link
            href="/admin/upload"
            className="text-[0.7rem] font-light uppercase tracking-[0.3em] text-periwinkle/80 hover:text-periwinkle"
          >
            ← Single upload
          </Link>
          <h1 className="mt-3 font-script text-7xl text-periwinkle md:text-8xl">Bulk upload</h1>
          <p className="mx-auto mt-4 max-w-md font-serif text-lg text-cream/80">
            Drop in your videos. Each one gets its preview image and hover clip made for you.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-2xl px-6 py-14">
        <Suspense fallback={<p className="font-serif text-lg text-cocoa/70">Loading...</p>}>
          <AdminGate />
        </Suspense>
      </section>
    </div>
  );
}
