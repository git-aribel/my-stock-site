// Makes the public previews for a video right in the browser, so the admin
// only has to pick the full-quality file:
// - a short, silent, 720p MP4 clip that plays on hover
// - a still JPG used as the preview image
// Uses the browser's own video decoder/encoder (WebCodecs) via Mediabunny.
// Nothing leaves the computer until it's uploaded.
import {
  ALL_FORMATS,
  BlobSource,
  BufferTarget,
  CanvasSink,
  Conversion,
  Input,
  Mp4OutputFormat,
  Output,
  QUALITY_MEDIUM,
  canEncodeVideo,
} from "mediabunny";

export const CLIP_SECONDS = 5;
const CLIP_SHORT_SIDE = 720;
const STILL_SHORT_SIDE = 1080;

export type VideoInfo = { duration: number; width: number; height: number };

function openInput(file: Blob) {
  return new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
}

async function videoTrackOf(input: Input) {
  const track = await input.getPrimaryVideoTrack();
  if (!track) throw new Error("This file doesn't have a video track.");
  if (!(await track.canDecode())) throw new Error("This browser can't read this video format. Try Chrome or Safari.");
  return track;
}

// Scale so the shorter side is `short` px (never upscale), keeping even sizes
function fit(width: number, height: number, short: number) {
  const scale = Math.min(1, short / Math.min(width, height));
  const even = (n: number) => Math.max(2, Math.round((n * scale) / 2) * 2);
  return { width: even(width), height: even(height) };
}

// Can this browser make clips at all? (Used to fall back to a manual clip.)
export async function canMakeClips() {
  if (typeof window === "undefined" || !("VideoEncoder" in window)) return false;
  try {
    return await canEncodeVideo("avc", { width: 720, height: 1280 });
  } catch {
    return false;
  }
}

export async function readVideoInfo(file: Blob): Promise<VideoInfo> {
  const input = openInput(file);
  try {
    const track = await videoTrackOf(input);
    return { duration: await input.computeDuration(), width: track.displayWidth, height: track.displayHeight };
  } finally {
    input.dispose();
  }
}

// The clip starts at `start` seconds and lasts up to CLIP_SECONDS
export function clipRange(duration: number, start = 0) {
  const length = Math.min(CLIP_SECONDS, duration);
  const s = Math.max(0, Math.min(start, duration - length));
  return { start: s, end: s + length };
}

export async function makePreviewClip(file: Blob, start = 0, onProgress?: (p: number) => void): Promise<Blob> {
  const input = openInput(file);
  try {
    const track = await videoTrackOf(input);
    const duration = await input.computeDuration();
    const size = fit(track.displayWidth, track.displayHeight, CLIP_SHORT_SIDE);
    const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() });

    const conversion = await Conversion.init({
      input,
      output,
      tracks: "primary",
      trim: clipRange(duration, start),
      video: {
        codec: "avc",
        ...size,
        fit: "contain",
        frameRate: 30,
        quality: QUALITY_MEDIUM,
        // bake the phone's rotation into the pixels so every browser shows it upright
        allowTransformationMetadata: false,
      },
      audio: { discard: true },
      showWarnings: false,
    });
    if (!conversion.isValid) throw new Error("This video couldn't be turned into a preview clip.");
    if (onProgress) conversion.onProgress = onProgress;
    await conversion.execute();

    const buffer = (output.target as BufferTarget).buffer;
    if (!buffer) throw new Error("The preview clip came out empty.");
    return new Blob([buffer], { type: "video/mp4" });
  } finally {
    input.dispose();
  }
}

// A still from the video, at `at` seconds (defaults to 1s in, or the middle of very short clips)
export async function makeStill(file: Blob, at?: number): Promise<Blob> {
  const input = openInput(file);
  try {
    const track = await videoTrackOf(input);
    const duration = await input.computeDuration();
    const t = Math.max(0, Math.min(at ?? Math.min(1, duration / 2), duration - 0.05));
    const sink = new CanvasSink(track, { ...fit(track.displayWidth, track.displayHeight, STILL_SHORT_SIDE), fit: "fill" });
    const frame = (await sink.getCanvas(t)) ?? (await sink.getCanvas(0));
    if (!frame) throw new Error("Couldn't grab a still from this video.");
    const canvas = frame.canvas;
    const blob =
      "convertToBlob" in canvas
        ? await canvas.convertToBlob({ type: "image/jpeg", quality: 0.9 })
        : await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.9));
    if (!blob) throw new Error("Couldn't save the still.");
    return blob;
  } finally {
    input.dispose();
  }
}

// "cozy-latte_pour 2.mov" -> "Cozy latte pour 2"
export function titleFromFilename(name: string) {
  const base = name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
  return base.charAt(0).toUpperCase() + base.slice(1);
}
