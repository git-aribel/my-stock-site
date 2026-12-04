// Pieces that make Canva 101 look like a design editor: a gradient top bar,
// a rail of tool icons, "pages" on a soft workspace and a bottom status bar.
// Inspired by design-app layouts, drawn in the Socials Bestie palette.
import type { CategoryKey } from "@/lib/canva101";

export const EDITOR_GRADIENT = "linear-gradient(100deg, #46608a 0%, #8ea7bf 48%, #c79f9b 100%)";

export function TopBar({ left, center, right }: { left?: React.ReactNode; center?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="keep-colors flex h-14 items-center gap-3 px-3 text-white sm:px-4" style={{ background: EDITOR_GRADIENT }}>
      <div className="flex min-w-0 flex-1 items-center gap-1 text-sm">{left}</div>
      <div className="hidden min-w-0 shrink truncate text-sm font-medium md:block">{center}</div>
      <div className="flex flex-1 items-center justify-end gap-2">{right}</div>
    </div>
  );
}

export function BarButton({ children }: { children: React.ReactNode }) {
  return <span className="rounded-[8px] px-2.5 py-1.5 text-sm text-white/95 transition hover:bg-white/15">{children}</span>;
}

// Rounded tool icon in the left rail
export function RailItem({
  label,
  icon,
  active,
  onClick,
  href,
}: {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
  href?: string;
}) {
  const inner = (
    <>
      <span
        className={`flex h-10 w-10 items-center justify-center rounded-[10px] transition ${
          active ? "bg-(--paper) text-denim shadow-sm" : "text-cocoa/70 group-hover:bg-(--paper)/70 group-hover:text-cocoa"
        }`}
      >
        {icon}
      </span>
      <span className={`mt-1 text-center text-[0.6rem] leading-tight ${active ? "font-semibold text-denim" : "text-cocoa/70"}`}>{label}</span>
    </>
  );
  const cls = "group flex w-[64px] shrink-0 flex-col items-center py-1.5";
  if (href)
    return (
      <a href={href} className={cls}>
        {inner}
      </a>
    );
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={cls}>
      {inner}
    </button>
  );
}

// "Page 2 – Title" label above a page, with the little page tools on the right
export function PageLabel({ n, title }: { n: number; title: string }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-3 text-xs text-cocoa/60">
      <span className="min-w-0 truncate">
        <span className="font-semibold text-cocoa/80">Page {n}</span> – {title}
      </span>
      <span className="flex shrink-0 items-center gap-2 opacity-70" aria-hidden="true">
        <Icon d="M8 3h8a2 2 0 0 1 2 2v12M6 7h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z" />
        <Icon d="M12 5v14M5 12h14" />
      </span>
    </div>
  );
}

export function StatusBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-11 items-center justify-between gap-4 border-t border-cocoa/10 bg-(--paper) px-4 text-xs text-cocoa/70">
      {children}
    </div>
  );
}

export function Zoom({ value = "100%" }: { value?: string }) {
  return (
    <span className="hidden items-center gap-2 sm:flex" aria-hidden="true">
      <span className="relative h-1 w-24 rounded-full bg-cocoa/15">
        <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-denim bg-(--paper)" />
      </span>
      {value}
    </span>
  );
}

export function Icon({ d, size = 18, className = "" }: { d: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// One icon per topic, for the rail
export const TOPIC_ICONS: Record<CategoryKey | "all", string> = {
  all: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  basics: "M4 20h16M6 16l6-12 6 12M8.5 11h7",
  "brand-kit": "M12 3a9 9 0 1 0 0 18c1.1 0 1.5-.8 1.5-1.5 0-1.4-1-1.8-1-3 0-1 .8-1.5 2-1.5h2A4.5 4.5 0 0 0 21 10.5C21 6.4 17 3 12 3zM7.5 11.5h.01M10 7.5h.01M15 7.5h.01",
  reels: "M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM10 9l5 3-5 3z",
  carousels: "M3 7h3v10H3zM8 5h8v14H8zM18 7h3v10h-3z",
  templates: "M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v4H4zM4 11h7v9H5a1 1 0 0 1-1-1zM13 11h7v8a1 1 0 0 1-1 1h-6z",
  shortcuts: "M13 3 5 14h6l-1 7 8-11h-6z",
};
