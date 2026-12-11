"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { MAX_CLIP_MB, uploadItem } from "@/lib/uploadItem";
import { CLIP_SECONDS, canMakeClips, clipRange, makePreviewClip, makeStill, readVideoInfo } from "@/lib/videoPreview";

type Collection = { id: string; name: string; category: string };
type Auto =
  | { state: "idle" }
  | { state: "making"; pct: number }
  | { state: "ready"; still: Blob; clip: Blob; stillUrl: string; clipUrl: string }
  | { state: "unsupported" | "error"; message: string };

const inputClass =
  "mt-2 w-full border border-cocoa/30 bg-cream px-4 py-3 font-serif text-lg text-cocoa outline-none focus:border-denim";
const labelClass = "text-[0.65rem] uppercase tracking-[0.25em] text-cocoa";
const fileClass = "mt-2 block w-full font-serif text-base text-cocoa";

export default function UploadForm() {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("video");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [previewClip, setPreviewClip] = useState<File | null>(null);
  const [mainFile, setMainFile] = useState<File | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [collectionId, setCollectionId] = useState("");

  // Automatic preview for videos
  const isVideo = category === "video";
  const [duration, setDuration] = useState(0);
  const [start, setStart] = useState(0);
  const [auto, setAuto] = useState<Auto>({ state: "idle" });
  const [ownPreviews, setOwnPreviews] = useState(false);
  const job = useRef(0);

  useEffect(() => {
    createClient()
      .from("collections")
      .select("id, name, category")
      .order("name")
      .then(({ data }) => setCollections((data as Collection[]) ?? []));
  }, []);

  // Make the clip and still whenever the video or the start point changes
  useEffect(() => {
    if (!isVideo || !mainFile) return;
    const mine = ++job.current;
    const timer = window.setTimeout(async () => {
      try {
        if (!(await canMakeClips())) {
          setAuto({ state: "unsupported", message: "This browser can't make preview clips. Use Chrome or Safari, or add your own below." });
          setOwnPreviews(true);
          return;
        }
        setAuto({ state: "making", pct: 0 });
        const info = await readVideoInfo(mainFile);
        if (mine !== job.current) return;
        setDuration(info.duration);
        const range = clipRange(info.duration, start);
        const still = await makeStill(mainFile, range.start + Math.min(1, (range.end - range.start) / 2));
        const clip = await makePreviewClip(mainFile, range.start, (p) => {
          if (mine === job.current) setAuto({ state: "making", pct: Math.round(p * 100) });
        });
        if (mine !== job.current) return;
        setAuto({ state: "ready", still, clip, stillUrl: URL.createObjectURL(still), clipUrl: URL.createObjectURL(clip) });
      } catch (err) {
        if (mine === job.current)
          setAuto({ state: "error", message: err instanceof Error ? err.message : "Couldn't make the preview." });
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [isVideo, mainFile, start]);

  // Free the old preview URLs
  useEffect(() => {
    if (auto.state !== "ready") return;
    return () => {
      URL.revokeObjectURL(auto.stillUrl);
      URL.revokeObjectURL(auto.clipUrl);
    };
  }, [auto]);

  function chooseMain(file: File | null) {
    setMainFile(file);
    setStart(0);
    setDuration(0);
    setAuto({ state: "idle" });
    if (file && !title) setTitle(file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").replace(/^./, (c) => c.toUpperCase()));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus(null);
    if (!mainFile) return setError("Please choose the main file.");

    const ready = auto.state === "ready" ? auto : null;
    const image = previewFile
      ? { blob: previewFile as Blob, name: previewFile.name }
      : isVideo && ready
        ? { blob: ready.still, name: "still.jpg" }
        : null;
    if (!image)
      return setError(
        isVideo && auto.state === "making"
          ? "The preview is still being made. One moment..."
          : "Please choose a preview image.",
      );
    const clip = !isVideo
      ? null
      : previewClip
        ? { blob: previewClip as Blob, name: previewClip.name }
        : ready
          ? { blob: ready.clip, name: "preview.mp4" }
          : null;

    setBusy(true);
    try {
      await uploadItem({ category, title, description, tags, collectionId, mainFile, previewImage: image, previewClip: clip, onStatus: setStatus });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStatus(null);
      setBusy(false);
      return;
    }

    setStatus(`Uploaded "${title}" successfully!`);
    setTitle("");
    setDescription("");
    setTags("");
    setPreviewFile(null);
    setPreviewClip(null);
    chooseMain(null);
    setOwnPreviews(false);
    setFormKey((k) => k + 1);
    setBusy(false);
  }

  const maxStart = Math.max(0, duration - CLIP_SECONDS);

  return (
    <form key={formKey} onSubmit={handleSubmit} className="space-y-5">
      <p className="font-serif text-base text-cocoa/70">
        Uploading lots of videos?{" "}
        <Link href="/admin/upload/bulk" className="text-denim underline">
          Use bulk upload
        </Link>
      </p>

      <div>
        <label className={labelClass}>Category</label>
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setCollectionId("");
          }}
          className={inputClass}
        >
          <option value="video">Video</option>
          <option value="template">Canva template</option>
          <option value="image">Image</option>
          <option value="sticker">Sticker</option>
        </select>
      </div>

      <div>
        <label className={labelClass}>{isVideo ? "Video (full quality)" : "Main file"}</label>
        <input
          type="file"
          required
          accept={isVideo ? "video/*" : undefined}
          onChange={(e) => chooseMain(e.target.files?.[0] ?? null)}
          className={fileClass}
        />
      </div>

      {/* Automatic preview clip + still */}
      {isVideo && mainFile && !ownPreviews && (
        <div className="border border-cocoa/20 bg-cream p-4">
          <p className={labelClass}>Preview (made for you)</p>
          {auto.state === "making" && (
            <p className="mt-3 font-serif text-lg text-cocoa/80">Making the preview clip... {auto.pct}%</p>
          )}
          {(auto.state === "error" || auto.state === "unsupported") && (
            <p className="mt-3 font-serif text-lg text-red-800">{auto.message}</p>
          )}
          {auto.state === "ready" && (
            <div className="mt-3 flex gap-3">
              <figure className="w-1/2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={auto.stillUrl} alt="Preview image" className="aspect-[9/16] w-full bg-cocoa/10 object-cover" />
                <figcaption className="mt-1 text-xs text-cocoa/60">Preview image</figcaption>
              </figure>
              <figure className="w-1/2">
                <video src={auto.clipUrl} muted loop autoPlay playsInline className="aspect-[9/16] w-full bg-cocoa/10 object-cover" />
                <figcaption className="mt-1 text-xs text-cocoa/60">
                  Hover clip · {(auto.clip.size / 1e6).toFixed(1)} MB
                </figcaption>
              </figure>
            </div>
          )}
          {maxStart > 0 && (
            <label className="mt-4 block">
              <span className="text-xs text-cocoa/70">
                Clip starts at {start.toFixed(1)}s of {duration.toFixed(1)}s
              </span>
              <input
                type="range"
                min={0}
                max={maxStart}
                step={0.5}
                value={start}
                onChange={(e) => setStart(Number(e.target.value))}
                className="mt-1 block w-full accent-[var(--denim)]"
              />
            </label>
          )}
          <button type="button" onClick={() => setOwnPreviews(true)} className="mt-3 font-serif text-base text-denim underline">
            Use my own preview image or clip instead
          </button>
        </div>
      )}

      <div>
        <label className={labelClass}>Title</label>
        <input required value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
      </div>

      <div>
        <label className={labelClass}>Collection (optional)</label>
        <select value={collectionId} onChange={(e) => setCollectionId(e.target.value)} className={inputClass}>
          <option value="">No collection</option>
          {collections
            .filter((c) => c.category === category)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </select>
      </div>

      <div>
        <label className={labelClass}>Description (optional)</label>
        <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} />
      </div>

      <div>
        <label className={labelClass}>Tags (separated by commas)</label>
        <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="floral, vintage, soft" className={inputClass} />
      </div>

      {(!isVideo || ownPreviews) && (
        <div>
          <label className={labelClass}>Preview image{isVideo ? " (optional, replaces the automatic one)" : ""}</label>
          <input
            type="file"
            accept="image/*"
            required={!isVideo}
            onChange={(e) => setPreviewFile(e.target.files?.[0] ?? null)}
            className={fileClass}
          />
        </div>
      )}

      {isVideo && ownPreviews && (
        <div>
          <label className={labelClass}>Preview clip (optional, plays on hover, max {MAX_CLIP_MB} MB)</label>
          <input
            type="file"
            accept="video/*"
            onChange={(e) => setPreviewClip(e.target.files?.[0] ?? null)}
            className={fileClass}
          />
          <p className="mt-2 font-serif text-base text-cocoa/60">
            Keep it short (3 to 8 seconds), 720p or smaller, and a few MB. This clip is public, so don&apos;t use the
            full-quality video. Leave empty to use the automatic one.
          </p>
        </div>
      )}

      {error && <p className="font-serif text-lg text-red-800">{error}</p>}
      {status && !error && <p className="font-serif text-lg text-denim">{status}</p>}

      <button
        type="submit"
        disabled={busy}
        className="w-full bg-cocoa px-6 py-3 text-[0.7rem] uppercase tracking-[0.25em] text-periwinkle transition hover:bg-cocoa-deep disabled:opacity-60"
      >
        {busy ? "Working..." : "Upload"}
      </button>
    </form>
  );
}
