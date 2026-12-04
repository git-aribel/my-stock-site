import Link from "next/link";
import { categoryOf, type Guide } from "@/lib/canva101";

// A guide's card: a colored "design" thumbnail, then the title and details
export default function GuideCard({ guide }: { guide: Guide }) {
  const cat = categoryOf(guide.category);
  return (
    <Link href={`/canva-101/${guide.slug}`} className="lift group flex flex-col overflow-hidden rounded-[12px] border border-cocoa/15 bg-paper">
      <GuideThumb guide={guide} />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2 text-[0.6rem] uppercase tracking-[0.2em] text-cocoa/70">
          <span>{cat.label}</span>
          <span aria-hidden="true">·</span>
          <span>{guide.level}</span>
          <span aria-hidden="true">·</span>
          <span>{guide.minutes} min</span>
        </div>
        <h3 className="mt-2 flex-1 font-script text-2xl leading-tight text-denim">{guide.title}</h3>
        <p className="mt-4 text-[0.6rem] uppercase tracking-[0.25em] text-cocoa group-hover:text-denim">Read the guide →</p>
      </div>
    </Link>
  );
}

export function GuideThumb({ guide, large = false }: { guide: Guide; large?: boolean }) {
  const cat = categoryOf(guide.category);
  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden ${large ? "aspect-[16/9] rounded-[12px] p-8 md:p-12" : "aspect-[4/3] p-5"}`}
      style={{ background: cat.color, color: cat.ink }}
      aria-hidden="true"
    >
      {/* A soft "canvas" frame, like a design in the editor */}
      <span className="absolute inset-3 rounded-[6px] border border-current opacity-20" />
      <span className="relative text-[0.6rem] uppercase tracking-[0.3em] opacity-80">Canva 101 · {cat.label}</span>
      <span className={`relative font-script font-bold leading-[1.02] tracking-tight ${large ? "text-4xl md:text-6xl" : "text-[1.9rem]"}`}>
        {guide.title.replace(/^How to /, "").replace(/^./, (c) => c.toUpperCase())}
      </span>
      <span className="relative flex items-center gap-2 text-[0.6rem] uppercase tracking-[0.25em] opacity-80">
        <span className="rounded-full border border-current px-2 py-0.5">{guide.level}</span>
        {guide.minutes} min
      </span>
    </div>
  );
}
