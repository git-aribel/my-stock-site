// Uploads one library item, used by both the single and the bulk upload forms:
// 1. preview image -> Supabase "previews" (public)
// 2. preview clip  -> Supabase "previews" (public, optional, videos only)
// 3. main file     -> R2 (private, via a signed URL from /api/upload/sign)
// 4. a row in content_items
// If anything fails, the public previews it already uploaded are removed.
import { createClient } from "@/lib/supabase/client";

export const MAX_MB = 2000;
export const MAX_CLIP_MB = 20;

export function cleanName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "-");
}

function putWithProgress(url: string, file: Blob, contentType: string, onProgress: (pct: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", contentType);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status})`)));
    xhr.onerror = () => reject(new Error("Upload failed. Check the R2 CORS settings."));
    xhr.send(file);
  });
}

export type UploadInput = {
  category: string;
  title: string;
  description?: string;
  tags?: string; // comma separated
  collectionId?: string;
  mainFile: File;
  previewImage: { blob: Blob; name: string };
  previewClip?: { blob: Blob; name: string } | null;
  onStatus?: (text: string, pct?: number) => void;
};

export async function uploadItem(input: UploadInput) {
  const { category, mainFile, previewImage, previewClip, onStatus = () => {} } = input;
  if (mainFile.size > MAX_MB * 1024 * 1024) throw new Error(`The main file is over ${MAX_MB} MB.`);
  if (previewClip && previewClip.blob.size > MAX_CLIP_MB * 1024 * 1024)
    throw new Error(`The preview clip is over ${MAX_CLIP_MB} MB. Please compress it (a few MB is ideal).`);

  const supabase = createClient();
  const id = crypto.randomUUID();
  const previewPath = `${category}/${id}-${cleanName(previewImage.name)}`;
  const clipPath = previewClip ? `${category}/${id}-clip-${cleanName(previewClip.name)}` : null;
  const uploaded: string[] = [];

  try {
    onStatus("Uploading preview image...");
    const { error: previewError } = await supabase.storage
      .from("previews")
      .upload(previewPath, previewImage.blob, { contentType: previewImage.blob.type || undefined });
    if (previewError) throw new Error(`Preview upload failed: ${previewError.message}`);
    uploaded.push(previewPath);

    if (previewClip && clipPath) {
      onStatus("Uploading preview clip...");
      const { error: clipError } = await supabase.storage
        .from("previews")
        .upload(clipPath, previewClip.blob, { contentType: previewClip.blob.type || "video/mp4" });
      if (clipError) throw new Error(`Preview clip upload failed: ${clipError.message}`);
      uploaded.push(clipPath);
    }

    onStatus("Preparing upload...");
    const signRes = await fetch("/api/upload/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category, filename: mainFile.name, contentType: mainFile.type }),
    });
    const sign = await signRes.json();
    if (!signRes.ok) throw new Error(sign.error ?? "Could not prepare upload");

    await putWithProgress(sign.url, mainFile, sign.contentType, (pct) => onStatus(`Uploading file... ${pct}%`, pct));

    onStatus("Saving details...");
    const { error: dbError } = await supabase.from("content_items").insert({
      title: input.title,
      category,
      description: input.description || null,
      tags: (input.tags ?? "")
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
      file_path: sign.key,
      preview_path: previewPath,
      preview_video_path: clipPath,
      collection_id: input.collectionId || null,
    });
    if (dbError) throw new Error(`Saving failed: ${dbError.message}`);
  } catch (err) {
    if (uploaded.length) await supabase.storage.from("previews").remove(uploaded);
    throw err;
  }
}
