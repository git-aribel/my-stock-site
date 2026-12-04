"use client";

import { useRef, useState } from "react";

export type OrderItem = { id: string; title: string; previewUrl: string | null };

// A list you can drag into order (mouse or finger). Grab the dotted handle,
// move the row and let go: the new order is saved right away. With the
// keyboard, focus a handle and use the up and down arrows.
// The parent gives it a `key` made from the item ids so it resets when items change.
export default function CollectionOrder({
  items,
  onSave,
}: {
  items: OrderItem[];
  onSave: (ids: string[]) => Promise<string | null>;
}) {
  const [order, setOrder] = useState(items);
  const [dragId, setDragId] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const rows = useRef(new Map<string, HTMLLIElement>());
  const before = useRef<string[]>([]);

  async function save(next: OrderItem[]) {
    const ids = next.map((i) => i.id);
    if (ids.join() === before.current.join()) return;
    setStatus("saving");
    const err = await onSave(ids);
    setError(err);
    setStatus(err ? "error" : "saved");
  }

  function move(from: number, to: number, list = order) {
    if (to < 0 || to >= list.length || from === to) return list;
    const next = [...list];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    setOrder(next);
    return next;
  }

  function onDown(e: React.PointerEvent, id: string) {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    before.current = order.map((i) => i.id);
    setDragId(id);
  }

  function onMove(e: React.PointerEvent) {
    if (!dragId) return;
    const from = order.findIndex((i) => i.id === dragId);
    // New spot = how many of the other rows have their middle above the pointer
    let to = 0;
    for (const it of order) {
      if (it.id === dragId) continue;
      const r = rows.current.get(it.id)?.getBoundingClientRect();
      if (r && e.clientY > r.top + r.height / 2) to++;
    }
    if (to !== from) move(from, to);
  }

  function onUp() {
    if (!dragId) return;
    setDragId(null);
    save(order);
  }

  function onKey(e: React.KeyboardEvent, index: number) {
    const to = e.key === "ArrowUp" ? index - 1 : e.key === "ArrowDown" ? index + 1 : null;
    if (to === null) return;
    e.preventDefault();
    before.current = order.map((i) => i.id);
    const next = move(index, to);
    save(next);
    // keep focus on the handle that moved
    requestAnimationFrame(() =>
      rows.current.get(order[index].id)?.querySelector<HTMLButtonElement>("button")?.focus(),
    );
  }

  if (order.length === 0) return <p className="font-serif text-base text-cocoa/60">No items in this collection yet.</p>;

  return (
    <div>
      <ul className="space-y-1.5">
        {order.map((it, i) => {
          const lifted = dragId === it.id;
          return (
            <li
              key={it.id}
              ref={(el) => {
                if (el) rows.current.set(it.id, el);
                else rows.current.delete(it.id);
              }}
              className={`flex items-center gap-3 border bg-cream px-2 py-1.5 transition-shadow ${
                lifted ? "relative z-10 border-denim shadow-[0_10px_24px_-10px_rgba(54,33,27,0.5)]" : "border-cocoa/15"
              }`}
            >
              <button
                type="button"
                aria-label={`Move ${it.title}. Use the up and down arrows.`}
                onPointerDown={(e) => onDown(e, it.id)}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                onKeyDown={(e) => onKey(e, i)}
                className={`flex h-9 w-7 shrink-0 touch-none items-center justify-center text-cocoa/50 hover:text-cocoa ${
                  lifted ? "cursor-grabbing" : "cursor-grab"
                }`}
              >
                <svg width="12" height="18" viewBox="0 0 12 18" aria-hidden="true" fill="currentColor">
                  {[3, 9, 15].map((y) => (
                    <g key={y}>
                      <circle cx="3" cy={y} r="1.6" />
                      <circle cx="9" cy={y} r="1.6" />
                    </g>
                  ))}
                </svg>
              </button>
              <span className="w-5 shrink-0 text-right text-xs text-cocoa/50">{i + 1}</span>
              <span className="h-10 w-8 shrink-0 overflow-hidden bg-rose/40">
                {it.previewUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.previewUrl} alt="" draggable={false} className="h-full w-full object-cover" />
                )}
              </span>
              <span className="min-w-0 truncate font-serif text-base text-ink">{it.title}</span>
            </li>
          );
        })}
      </ul>
      <p className={`mt-2 text-[0.6rem] uppercase tracking-[0.2em] ${status === "error" ? "text-red-800" : "text-cocoa/60"}`} aria-live="polite">
        {status === "saving"
          ? "Saving..."
          : status === "saved"
            ? "Order saved"
            : status === "error"
              ? `Couldn't save: ${error}`
              : "Drag the dots to change the order"}
      </p>
    </div>
  );
}
