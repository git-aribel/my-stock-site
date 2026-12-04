import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GUIDES, categoryOf, getGuide } from "@/lib/canva101";
import GuideCard, { GuideThumb } from "@/components/canva101/GuideCard";
import JsonLd from "@/components/JsonLd";
import { Icon, PageLabel, StatusBar, TopBar, Zoom } from "@/components/canva101/Editor";
import { SITE_URL } from "@/lib/site";

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) return {};
  return { title: guide.seoTitle, description: guide.intro };
}

// The URL is read inside <Suspense> so moving between pages stays instant
export default function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<section className="h-[600px]" />}>
      <GuideView params={params} />
    </Suspense>
  );
}

async function GuideView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) notFound();
  const cat = categoryOf(guide.category);

  // Same topic first, then the newest others
  const related = [...GUIDES]
    .filter((g) => g.slug !== guide.slug)
    .sort((a, b) => Number(b.category === guide.category) - Number(a.category === guide.category) || b.date.localeCompare(a.date))
    .slice(0, 3);

  return (
    <div>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "HowTo",
          name: guide.seoTitle,
          description: guide.intro,
          totalTime: `PT${guide.minutes}M`,
          url: `${SITE_URL}/canva-101/${guide.slug}`,
          step: guide.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.title, text: s.text })),
        }}
      />

      <section className="mx-auto max-w-7xl px-3 pt-6 sm:px-6 md:pt-10">
        <div className="overflow-hidden rounded-[14px] border border-cocoa/15 bg-(--paper) shadow-[0_30px_60px_-35px_rgba(54,33,27,0.45)]">
          <TopBar
            left={
              <Link href="/canva-101" className="rounded-[8px] px-2.5 py-1.5 text-sm text-white/95 transition hover:bg-white/15">
                ← Canva 101
              </Link>
            }
            center={guide.title}
            right={
              guide.template && (
                <Link
                  href={guide.template.href}
                  className="keep-colors rounded-[8px] bg-(--paper) px-3 py-1.5 text-sm font-medium text-denim transition hover:bg-cream"
                >
                  Use a template
                </Link>
              )
            }
          />

          <div className="flex flex-col md:flex-row">
            {/* Page navigator: jump to any step */}
            <nav
              aria-label="Steps"
              className="flex gap-2 overflow-x-auto border-b border-cocoa/10 bg-cream/70 p-2 md:w-[150px] md:shrink-0 md:flex-col md:overflow-visible md:border-b-0 md:border-r md:p-3"
            >
              <a href="#page-1" className="group shrink-0 text-center">
                <span className="keep-colors block h-12 w-20 rounded-[4px] border-2 border-transparent group-hover:border-denim md:w-full" style={{ background: cat.color }} />
                <span className="mt-1 block text-[0.6rem] text-cocoa/70">1 · Intro</span>
              </a>
              {guide.steps.map((s, i) => (
                <a key={s.title} href={`#page-${i + 2}`} className="group shrink-0 text-center">
                  <span className="flex h-12 w-20 items-center justify-center rounded-[4px] border-2 border-transparent bg-(--paper) font-script text-lg text-rose-deep shadow-sm group-hover:border-denim md:w-full">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="mt-1 block truncate text-[0.6rem] text-cocoa/70">
                    {i + 2} · {s.title}
                  </span>
                </a>
              ))}
            </nav>

            <article className="canva-workspace min-w-0 flex-1 px-4 py-6 sm:px-8 md:py-8">
              <div className="mx-auto max-w-[680px] space-y-10">
                {/* Page 1: the cover, with the video spot */}
                <div id="page-1" className="scroll-mt-24">
                  <PageLabel n={1} title="Intro" />
                  <div className="relative overflow-hidden rounded-[4px] shadow-[0_2px_10px_rgba(54,33,27,0.12)]">
                    <GuideThumb guide={guide} large />
                    <span className="absolute right-5 top-5 md:right-8 md:top-8" aria-hidden="true">
                      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#fbf7f0]/90 shadow-lg">
                        <svg width="20" height="20" viewBox="0 0 22 22"><path d="M6 3.5v15l12-7.5z" fill="#4a2f27" /></svg>
                      </span>
                    </span>
                  </div>
                  <div className="mt-4 rounded-[4px] bg-(--paper) p-6 shadow-[0_2px_10px_rgba(54,33,27,0.12)]">
                    <h1 className="text-balance font-script text-4xl leading-tight text-denim md:text-5xl">{guide.title}</h1>
                    <p className="mt-2 text-[0.65rem] uppercase tracking-[0.25em] text-cocoa/60">
                      {cat.label} · {guide.level} · {guide.minutes} min · video coming soon
                    </p>
                    <p className="mt-4 font-serif text-lg leading-relaxed text-ink/80">{guide.intro}</p>
                  </div>
                </div>

                {/* One page per step */}
                {guide.steps.map((s, i) => (
                  <div key={s.title} id={`page-${i + 2}`} className="scroll-mt-24">
                    <PageLabel n={i + 2} title={s.title} />
                    <div className="rounded-[4px] bg-(--paper) p-6 shadow-[0_2px_10px_rgba(54,33,27,0.12)] md:p-8">
                      <div className="flex items-baseline gap-4">
                        <span className="font-script text-5xl leading-none text-rose-deep">{String(i + 1).padStart(2, "0")}</span>
                        <h2 className="font-script text-3xl text-denim">{s.title}</h2>
                      </div>
                      <p className="mt-3 font-serif text-lg leading-relaxed text-ink/80">{s.text}</p>
                      {/* Screenshot spot */}
                      <div className="mt-5 flex aspect-[16/9] items-center justify-center rounded-[6px] border border-dashed border-cocoa/25 bg-cream">
                        <span className="text-[0.6rem] uppercase tracking-[0.25em] text-cocoa/45">Screenshot · step {i + 1}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </div>

          {/* Notes bar: the Bestie tip, like presenter notes */}
          <div className="border-t border-cocoa/10 bg-rose/20 px-5 py-4 md:px-8">
            <p className="flex items-center gap-2 text-xs font-semibold text-cocoa">
              <Icon d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5" size={16} /> Notes · Bestie tip
            </p>
            <p className="mt-1.5 font-serif text-lg leading-relaxed text-ink">{guide.tip}</p>
          </div>
          <StatusBar>
            <span>{guide.steps.length + 1} pages</span>
            <Zoom />
          </StatusBar>
        </div>

        {guide.template && (
          <div className="mx-auto mt-10 max-w-3xl rounded-[12px] bg-cocoa p-8 text-center">
            <p className="font-script text-4xl text-periwinkle">Try it on a template</p>
            <p className="mx-auto mt-3 max-w-md font-serif text-lg text-cream/80">
              Practise this guide on a ready-made Socials Bestie design, free to edit in Canva for members.
            </p>
            <Link
              href={guide.template.href}
              className="mt-6 inline-block bg-periwinkle px-6 py-3 text-[0.7rem] uppercase tracking-[0.25em] text-cocoa transition hover:bg-cream"
            >
              {guide.template.label}
            </Link>
          </div>
        )}
      </section>

      <section className="mt-16 border-t border-cocoa/15">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="text-center font-script text-4xl text-denim md:text-5xl">Keep learning</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((g) => (
              <GuideCard key={g.slug} guide={g} />
            ))}
          </div>
          <p className="mt-10 text-center">
            <Link href="/canva-101" className="text-[0.7rem] uppercase tracking-[0.25em] text-cocoa hover:text-denim">
              ← All Canva 101 guides
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
