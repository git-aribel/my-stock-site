"use client";

import { useState } from "react";
import Link from "next/link";
import { CATEGORIES, GUIDES, TIP_OF_THE_WEEK, categoryOf, type CategoryKey } from "@/lib/canva101";
import { GuideThumb } from "@/components/canva101/GuideCard";
import { BarButton, Icon, PageLabel, RailItem, StatusBar, TOPIC_ICONS, TopBar, Zoom } from "@/components/canva101/Editor";

// Canva 101 laid out like a design editor: topics in the left rail, a side
// panel with search, the tip of the week and "Start here", and every guide
// as a page on the workspace.
export default function GuideBrowser() {
  const [cat, setCat] = useState<CategoryKey | "all">("all");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const guides = [...GUIDES]
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter((g) => cat === "all" || g.category === cat)
    .filter((g) => !q || `${g.title} ${g.intro} ${categoryOf(g.category).label}`.toLowerCase().includes(q));
  const startHere = GUIDES.filter((g) => g.startHere);
  const topic = cat === "all" ? "All guides" : categoryOf(cat).label;

  return (
    <div className="overflow-hidden rounded-[14px] border border-cocoa/15 bg-(--paper) shadow-[0_30px_60px_-35px_rgba(54,33,27,0.45)]">
      <TopBar
        left={
          <>
            <BarButton>
              <Icon d="M4 7h16M4 12h16M4 17h16" />
            </BarButton>
            <BarButton>Home</BarButton>
            <span className="hidden sm:inline">
              <BarButton>File</BarButton>
            </span>
            <span className="hidden sm:inline">
              <BarButton>Resize</BarButton>
            </span>
          </>
        }
        center="Canva 101 · tips & how-tos"
        right={
          <>
            <span className="keep-colors hidden h-8 w-8 items-center justify-center rounded-full bg-cocoa text-[0.6rem] font-semibold text-cream sm:flex" aria-hidden="true">
              SB
            </span>
            <Link
              href="/templates"
              className="keep-colors rounded-[8px] bg-(--paper) px-3 py-1.5 text-sm font-medium text-denim transition hover:bg-cream"
            >
              Templates
            </Link>
          </>
        }
      />

      <div className="flex flex-col md:flex-row">
        {/* Tool rail */}
        <nav
          aria-label="Topics"
          className="flex gap-1 overflow-x-auto border-b border-cocoa/10 bg-cream/70 px-2 py-2 md:w-[80px] md:shrink-0 md:flex-col md:items-center md:overflow-visible md:border-b-0 md:border-r md:px-0 md:py-3"
        >
          <RailItem label="All" icon={<Icon d={TOPIC_ICONS.all} size={20} />} active={cat === "all"} onClick={() => setCat("all")} />
          {CATEGORIES.map((c) => (
            <RailItem
              key={c.key}
              label={c.label.replace(" & hacks", "").replace(" & video", "")}
              icon={<Icon d={TOPIC_ICONS[c.key]} size={20} />}
              active={cat === c.key}
              onClick={() => setCat(c.key)}
            />
          ))}
        </nav>

        {/* Side panel */}
        <aside className="border-b border-cocoa/10 bg-(--paper) p-4 md:w-[300px] md:shrink-0 md:border-b-0 md:border-r md:p-5">
          <h1 className="font-script text-4xl text-denim">Canva 101</h1>
          <p className="mt-1 font-serif text-base leading-relaxed text-ink/75">
            Short, step-by-step guides to design scroll-stopping posts in Canva.
          </p>

          <label className="mt-4 flex items-center gap-2 rounded-[10px] border border-cocoa/20 bg-cream px-3 py-2.5 text-cocoa/60 focus-within:border-denim">
            <Icon d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-3.5-3.5" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search guides"
              className="w-full bg-transparent font-serif text-base text-ink outline-none placeholder:text-cocoa/50"
            />
          </label>

          {/* Tip of the week, like an in-app "did you know?" card */}
          <div className="mt-5 rounded-[12px] p-4 text-white" style={{ background: "linear-gradient(135deg, #46608a, #8ea7bf)" }}>
            <p className="text-[0.6rem] font-semibold uppercase tracking-[0.2em] opacity-90">✦ Tip of the week</p>
            <p className="mt-1.5 font-script text-xl leading-tight">{TIP_OF_THE_WEEK.title}</p>
            <p className="mt-1 text-sm leading-relaxed opacity-90">{TIP_OF_THE_WEEK.text}</p>
          </div>

          <p className="mt-6 text-xs font-semibold text-cocoa">Start here</p>
          <ul className="mt-2 space-y-1">
            {startHere.map((g) => (
              <li key={g.slug}>
                <Link href={`/canva-101/${g.slug}`} className="flex items-center gap-3 rounded-[10px] p-1.5 transition hover:bg-cream">
                  <span className="keep-colors h-10 w-14 shrink-0 rounded-[6px]" style={{ background: categoryOf(g.category).color }} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-ink">{g.title.replace(/^How to /, "").replace(/^./, (c) => c.toUpperCase())}</span>
                    <span className="block text-xs text-cocoa/60">
                      {g.level} · {g.minutes} min
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </aside>

        {/* Workspace: every guide is a page */}
        <div className="canva-workspace min-w-0 flex-1 px-4 py-6 sm:px-8 md:py-8">
          <p className="mb-5 text-sm font-semibold text-cocoa">
            {topic} <span className="font-normal text-cocoa/60">· {guides.length} {guides.length === 1 ? "guide" : "guides"}</span>
          </p>
          <div className="mx-auto max-w-[640px] space-y-8">
            {guides.map((g, i) => (
              <div key={g.slug}>
                <PageLabel n={i + 1} title={g.title} />
                <Link
                  href={`/canva-101/${g.slug}`}
                  className="block overflow-hidden rounded-[4px] shadow-[0_2px_10px_rgba(54,33,27,0.12)] outline-offset-4 transition hover:outline hover:outline-2 hover:outline-denim"
                >
                  <GuideThumb guide={g} large />
                </Link>
              </div>
            ))}
            {guides.length === 0 && (
              <p className="py-16 text-center font-serif text-lg text-ink/70">No guides match that yet.</p>
            )}
            <div className="flex items-center justify-center gap-2 rounded-[6px] border border-dashed border-cocoa/30 py-4 text-sm text-cocoa/60">
              <Icon d="M12 5v14M5 12h14" /> More guides coming soon
            </div>
          </div>
        </div>
      </div>

      <StatusBar>
        <span className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <Icon d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5" size={16} /> Notes
          </span>
          <span>
            {guides.length} {guides.length === 1 ? "page" : "pages"}
          </span>
        </span>
        <Zoom />
      </StatusBar>
    </div>
  );
}
