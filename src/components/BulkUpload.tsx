"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { MAX_MB, uploadItem } from "@/lib/uploadItem";
import { canMakeClips, clipRange, makePreviewClip, makeStill, readVideoInfo, titleFromFilename } from "@/lib/videoPreview";

// Bulk upload for videos: drop in many files, check the titles, press Upload.
// Each video gets its preview image and hover clip made automatically, then
// they upload one after another. Failed ones can be retried.

type Collection = { id: string; name: string; category: string };
type RowState = "waiting" | "working" | "done" | "error";
type Row = {
  id: string;
  file: File;
  title: string;
  start: number; // where the hover clip starts, in seconds
  duration: number | null;
  thumb: string | null;
  state: RowState;
  step: string;
  pct: number;
  error: string | null;
};

const inputClass =
  "mt-2 w-full border border-cocoa/30 bg-cream px-4 py-3 font-serif text-lg text-cocoa outline-none focus:border-denim";
const labelClass = "text-[0.65rem] uppercase tracking-[0.25em] text-cocoa";

const isVideoFile = (f: File) => f.type.startsWith("video/") || /\.(mov|mp4|m4v|webm)$/i.test(f.name);

export default function BulkUpload() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [collectionId, setCollectionId] = useState("");
  const [tags, setTags] = useState("");
  const [description, setDescription] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [running, setRunning] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const rowsRef = useRef(rows);
  useEffect(() => {
    rowsRef.current = rows;
  }, [rows]);
  const thumbQueue = useRef(Promise.resolve());

  useEffect(() => {
    createClient()
      .from("collections")
      .select("id, name, category")
      .eq("category", "video")
      .order("name")
      .then(({ data }) => setCollections((data as Collection[]) ?? []));
    canMakeClips().then(setSupported);
  }, []);

  // Warn before closing the tab mid-upload
  useEffect(() => {
    if (!running) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [running]);

  const update = (id: string, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  function addFiles(list: FileList | File[]) {
    const all = Array.from(list);
    const videos = all.filter(isVideoFile).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    const skipped = all.length - videos.length;
    const tooBig = videos.filter((f) => f.size > MAX_MB * 1024 * 1024);
    const known = new Set(rowsRef.current.map((r) => `${r.file.name}:${r.file.size}`));
    const fresh = videos.filter((f) => !tooBig.includes(f) && !known.has(`${f.name}:${f.size}`));
    setNotice(
      [
        skipped && `${skipped} file${skipped > 1 ? "s weren't videos" : " wasn't a video"} and ${skipped > 1 ? "were" : "was"} skipped.`,
        tooBig.length && `${tooBig.map((f) => f.name).join(", ")} ${tooBig.length > 1 ? "are" : "is"} over ${MAX_MB} MB.`,
        videos.length - tooBig.length - fresh.length > 0 && "Videos already in the list were skipped.",
      ]
        .filter(Boolean)
        .join(" ") || null,
    );

    const added: Row[] = fresh.map((file) => ({
      id: crypto.randomUUID(),
      file,
      title: titleFromFilename(file.name),
      start: 0,
      duration: null,
      thumb: null,
      state: "waiting",
      step: "",
      pct: 0,
      error: null,
    }));
    setRows((rs) => [...rs, ...added]);

    // Small thumbnails, one at a time so the computer stays responsive
    for (const row of added) {
      thumbQueue.current = thumbQueue.current.then(async () => {
        if (!rowsRef.current.some((r) => r.id === row.id)) return;
        try {
          const info = await readVideoInfo(row.file);
          const still = await makeStill(row.file);
          update(row.id, { duration: info.duration, thumb: URL.createObjectURL(still) });
        } catch (err) {
          update(row.id, { error: err instanceof Error ? err.message : "Couldn't read this video." });
        }
      });
    }
  }

  function remove(id: string) {
    setRows((rs) => {
      const r = rs.find((x) => x.id === id);
      if (r?.thumb) URL.revokeObjectURL(r.thumb);
      return rs.filter((x) => x.id !== id);
    });
  }

  async function uploadAll() {
    setRunning(true);
    setNotice(null);
    const todo = rowsRef.current.filter((r) => r.state === "waiting" || r.state === "error");
    let failed = 0;
    for (const row of todo) {
      // Re-read in case the title or start changed, or it was removed
      const r = rowsRef.current.find((x) => x.id === row.id);
      if (!r) continue;
      update(r.id, { state: "working", error: null, step: "Making preview...", pct: 0 });
      try {
        const duration = r.duration ?? (await readVideoInfo(r.file)).duration;
        const range = clipRange(duration, r.start);
        const still = await makeStill(r.file, range.start + Math.min(1, (range.end - range.start) / 2));
        const clip = await makePreviewClip(r.file, range.start, (p) =>
          update(r.id, { step: "Making preview clip...", pct: Math.round(p * 100) }),
        );
        await uploadItem({
          category: "video",
          title: r.title.trim() || titleFromFilename(r.file.name),
          description,
          tags,
          collectionId,
          mainFile: r.file,
          previewImage: { blob: still, name: "still.jpg" },
          previewClip: { blob: clip, name: "preview.mp4" },
          onStatus: (step, pct) => update(r.id, { step, pct: pct ?? 0 }),
        });
        update(r.id, { state: "done", step: "Uploaded", pct: 100 });
      } catch (err) {
        failed++;
        update(r.id, { state: "error", step: "", error: err instanceof Error ? err.message : "Something went wrong." });
      }
    }
    setRunning(false);
    setNotice(failed ? `${failed} didn't upload. Press Upload again to retry ${failed > 1 ? "them" : "it"}.` : "All done!");
  }

  const done = rows.filter((r) => r.state === "done").length;
  const pending = rows.filter((r) => r.state === "waiting" || r.state === "error").length;

  return (
    <div className="space-y-8">
      {supported === false && (
        <p className="border border-red-800/40 bg-red-800/5 p-4 font-serif text-lg text-red-800">
          This browser can&apos;t make preview clips. Please use a recent Chrome or Safari for bulk upload.
        </p>
      )}

      <div className="space-y-5 border border-cocoa/25 bg-paper p-6">
        <div>
          <label className={labelClass} htmlFor="bulk-collection">
            Collection
          </label>
          <select id="bulk-collection" value={collectionId} onChange={(e) => setCollectionId(e.target.value)} className={inputClass} disabled={running}>
            <option value="">No collection</option>
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <p className="mt-2 font-serif text-base text-cocoa/60">
            Need a new one?{" "}
            <Link href="/admin/collections" className="text-denim underline">
              Create a collection
            </Link>{" "}
            first, then come back.
          </p>
        </div>
        <div>
          <label className={labelClass} htmlFor="bulk-tags">
            Tags for all of them (separated by commas)
          </label>
          <input id="bulk-tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="prague, travel, city" className={inputClass} disabled={running} />
        </div>
        <div>
          <label className={labelClass} htmlFor="bulk-description">
            Description for all of them (optional)
          </label>
          <textarea id="bulk-description" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} disabled={running} />
        </div>
      </div>

      {/* Drop zone */}
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (!running) addFiles(e.dataTransfer.files);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed px-6 py-10 text-center transition ${
          dragOver ? "border-denim bg-mist-deep/20" : "border-cocoa/30 bg-cream hover:border-denim"
        } ${running ? "pointer-events-none opacity-60" : ""}`}
      >
        <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true" className="text-denim">
          <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="font-script text-3xl text-denim">Drop your videos here</span>
        <span className="font-serif text-base text-cocoa/70">or click to choose them. Select as many as you like.</span>
        <input type="file" accept="video/*,.mov" multiple className="sr-only" disabled={running} onChange={(e) => {
          if (e.target.files) addFiles(e.target.files);
          e.target.value = "";
        }} />
      </label>

      {notice && <p className="font-serif text-lg text-denim" role="status">{notice}</p>}

      {rows.length > 0 && (
        <div>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-serif text-lg text-ink">
              {rows.length} video{rows.length > 1 ? "s" : ""}
              {done > 0 && <span className="text-cocoa/70"> · {done} uploaded</span>}
            </p>
            {!running && done > 0 && (
              <button type="button" className="text-[0.6rem] uppercase tracking-[0.2em] text-cocoa underline" onClick={() => setRows((rs) => rs.filter((r) => r.state !== "done"))}>
                Clear uploaded
              </button>
            )}
          </div>

          <ul className="divide-y divide-cocoa/15 border-y border-cocoa/15">
            {rows.map((r) => {
              const locked = running || r.state === "done";
              const maxStart = r.duration ? Math.max(0, r.duration - 5) : 0;
              return (
                <li key={r.id} className="flex gap-3 py-3">
                  <div className="h-24 w-[54px] shrink-0 overflow-hidden bg-rose/40">
                    {r.thumb && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.thumb} alt="" className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-2">
                      <input
                        aria-label={`Title for ${r.file.name}`}
                        value={r.title}
                        disabled={locked}
                        onChange={(e) => update(r.id, { title: e.target.value })}
                        className="min-w-0 flex-1 border border-cocoa/25 bg-cream px-2 py-1.5 font-serif text-lg text-ink outline-none focus:border-denim disabled:border-transparent disabled:bg-transparent"
                      />
                      {!locked && (
                        <button type="button" onClick={() => remove(r.id)} aria-label={`Remove ${r.file.name}`} className="px-2 py-1.5 text-cocoa/50 hover:text-red-800">
                          ✕
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-cocoa/60">
                      {r.file.name} · {(r.file.size / 1e6).toFixed(0)} MB{r.duration ? ` · ${r.duration.toFixed(1)}s` : ""}
                    </p>
                    {maxStart > 0 && !locked && (
                      <label className="mt-1 flex items-center gap-2 text-xs text-cocoa/70">
                        Clip starts at
                        <input
                          type="number"
                          min={0}
                          max={Math.floor(maxStart * 2) / 2}
                          step={0.5}
                          value={r.start}
                          onChange={(e) => update(r.id, { start: Math.max(0, Number(e.target.value) || 0) })}
                          className="w-16 border border-cocoa/25 bg-cream px-1.5 py-0.5 text-cocoa"
                        />
                        s
                      </label>
                    )}
                    {r.state === "working" && (
                      <div className="mt-2">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-cocoa/10">
                          <div className="h-full bg-denim transition-[width]" style={{ width: `${r.pct}%` }} />
                        </div>
                        <p className="mt-1 text-xs text-denim">{r.step}</p>
                      </div>
                    )}
                    {r.state === "done" && <p className="mt-1 text-xs font-semibold text-denim">✓ Uploaded</p>}
                    {r.error && <p className="mt-1 text-sm text-red-800">{r.error}</p>}
                  </div>
                </li>
              );
            })}
          </ul>

          <button
            type="button"
            onClick={uploadAll}
            disabled={running || pending === 0 || supported === false}
            className="mt-6 w-full bg-cocoa px-6 py-3 text-[0.7rem] uppercase tracking-[0.25em] text-periwinkle transition hover:bg-cocoa-deep disabled:opacity-60"
          >
            {running
              ? `Uploading... ${done} of ${rows.length} done. Keep this tab open`
              : pending === 0
                ? "Everything is uploaded"
                : `Upload ${pending} video${pending > 1 ? "s" : ""}`}
          </button>
        </div>
      )}
    </div>
  );
}
