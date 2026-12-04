import type { Metadata } from "next";
import Link from "next/link";
import GuideBrowser from "@/components/canva101/GuideBrowser";

export const metadata: Metadata = {
  title: "Canva 101: Canva Tips and How-Tos for Social Media",
  description:
    "Free, step-by-step Canva tips and how-tos for creators and small businesses: brand kits, carousels, Reels, resizing, templates and shortcuts.",
};

export default function Canva101Page() {
  return (
    <div>
      <section className="mx-auto max-w-7xl px-3 pb-16 pt-6 sm:px-6 md:pt-10">
        <p className="mb-4 text-center text-[0.65rem] uppercase tracking-[0.3em] text-rose-deep">
          Free Canva tips & how-tos
        </p>
        <GuideBrowser />
      </section>

      {/* Nudge to the templates */}
      <section className="panel-denim">
        <div className="mx-auto max-w-3xl px-6 py-14 text-center">
          <h2 className="font-script text-5xl text-cream md:text-6xl">Skip the blank page</h2>
          <p className="mx-auto mt-4 max-w-xl font-serif text-xl text-cream/85">
            Start from a ready-made Socials Bestie template and use these guides to make it yours.
          </p>
          <Link
            href="/templates"
            className="mt-8 inline-block bg-cream px-6 py-3 text-[0.7rem] uppercase tracking-[0.25em] text-cocoa transition hover:bg-periwinkle"
          >
            Browse templates
          </Link>
        </div>
      </section>
    </div>
  );
}
