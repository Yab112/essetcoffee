"use client";

import { signUpload } from "@/server/content-actions";

// Browser → Cloudinary upload. Our server only signs the request; the photo
// goes straight to Cloudinary, which returns its permanent URL. That URL is
// what gets saved in the database with the coffee, region, post or person.

const MAX_INPUT = 40 * 1024 * 1024; // what we accept from the laptop
const MAX_SEND = 9 * 1024 * 1024; // Cloudinary's free plan caps images at 10 MB
const MAX_EDGE = 3200; // px: plenty for a full-width hero on a retina screen

export type UploadResult = { url: string; width: number; height: number };

/** Large phone photos are re-encoded to a sensible size before upload. */
async function shrinkIfNeeded(file: File): Promise<Blob> {
  if (file.size <= MAX_SEND && file.type !== "image/heic") {
    // Still check the pixel size: a 6,000 px photo is wasteful even if small.
    const bmp = await createImageBitmap(file).catch(() => null);
    if (!bmp || Math.max(bmp.width, bmp.height) <= MAX_EDGE) {
      bmp?.close();
      return file;
    }
    bmp.close();
  }
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not process this image."))), "image/jpeg", 0.88),
  );
}

export async function uploadPhoto(file: File, onProgress: (fraction: number) => void): Promise<UploadResult> {
  if (!file.type.startsWith("image/")) throw new Error(`${file.name} is not an image.`);
  if (file.size > MAX_INPUT) throw new Error(`${file.name} is larger than 40 MB.`);

  const sig = await signUpload();
  if (!sig.ok) throw new Error(sig.error);

  const blob = await shrinkIfNeeded(file);
  if (blob.size > MAX_SEND + 1024 * 1024) throw new Error(`${file.name} is still too large after resizing.`);

  const body = new FormData();
  body.set("file", blob, file.name);
  body.set("api_key", sig.key);
  body.set("timestamp", sig.timestamp);
  body.set("folder", sig.folder);
  body.set("signature", sig.signature);

  // XMLHttpRequest, because fetch() cannot report upload progress.
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${sig.cloud}/image/upload`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onerror = () => reject(new Error("Network error while uploading. Check the connection and try again."));
    xhr.onload = () => {
      const out = JSON.parse(xhr.responseText || "{}") as {
        secure_url?: string;
        width?: number;
        height?: number;
        error?: { message?: string };
      };
      if (xhr.status >= 200 && xhr.status < 300 && out.secure_url) {
        resolve({ url: out.secure_url, width: out.width ?? 0, height: out.height ?? 0 });
      } else reject(new Error(out.error?.message ?? `Upload failed (${xhr.status}).`));
    };
    xhr.send(body);
  });
}
