// ============================================================
//  mediaUpload — safe image validation, compression, Firebase
//  Storage upload (loaded lazily on demand, with graceful compact
//  inline fallback when Storage isn't enabled yet), and byte-size utilities.
// ============================================================

export const MAX_RAW_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB input cap
export const MAX_INLINE_IMAGE_BYTES = 240 * 1024;    // 240 KB safety cap for inline data URLs
export const FIRESTORE_SAFE_DOC_BYTES = 920 * 1024;  // keep below Firestore's 1 MiB limit

const ALLOWED_IMAGE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
  "image/svg+xml",
]);

function slug(s) {
  return String(s || "draft")
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48) || "draft";
}

export function isSafeImageUrl(url) {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,/i.test(trimmed)) return true;
  return false;
}

export function estimateJsonBytes(value) {
  try {
    const str = typeof value === "string" ? value : JSON.stringify(value);
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(str).length;
    }
    return str.length * 2;
  } catch (_) {
    return 0;
  }
}

export function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not decode image file. Try PNG, JPG, WebP, or SVG."));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas, mime, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read compressed image."));
    reader.readAsDataURL(blob);
  });
}

async function compressRasterImage(file, maxDim = 1280, quality = 0.84) {
  const img = await loadImageElement(file);
  const srcW = img.naturalWidth || img.width || 1;
  const srcH = img.naturalHeight || img.height || 1;
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const targetW = Math.max(1, Math.round(srcW * scale));
  const targetH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, targetW, targetH);

  // WebP gives the sharpest diagrams at the smallest byte size on modern browsers.
  let blob = await canvasToBlob(canvas, "image/webp", quality);
  if (!blob || blob.type !== "image/webp") {
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetW, targetH);
    blob = await canvasToBlob(canvas, "image/jpeg", quality);
  }
  return blob || file;
}

function extensionForMime(mime) {
  if (mime === "image/webp") return "webp";
  if (mime === "image/png") return "png";
  if (mime === "image/gif") return "gif";
  if (mime === "image/svg+xml") return "svg";
  return "jpg";
}

function withTimeout(promise, ms, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(label)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * Validates, compresses, and uploads a question/option/explanation image.
 * Uploads to Firebase Storage first; if Storage isn't enabled/reachable,
 * falls back to a compact compressed base64 data URL with a clear warning.
 */
export async function uploadQuestionImage(file, paperId = "draft") {
  if (!file) throw new Error("No image file selected.");
  const mime = String(file.type || "").toLowerCase();
  const nameExt = String(file.name || "").split(".").pop()?.toLowerCase() || "";
  const isImage = ALLOWED_IMAGE_MIMES.has(mime) || ["png", "jpg", "jpeg", "webp", "gif", "svg"].includes(nameExt);
  if (!isImage) {
    throw new Error("Unsupported file type. Upload a PNG, JPG, WebP, GIF, or SVG image.");
  }
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error(`Image is too large (${formatBytes(file.size)}). Max allowed is 10 MB.`);
  }

  const isSvg = mime === "image/svg+xml" || nameExt === "svg";
  const isGif = mime === "image/gif" || nameExt === "gif";
  const processedBlob = (isSvg || isGif)
    ? file
    : await compressRasterImage(file, 1280, 0.84);

  const finalMime = processedBlob.type || mime || "image/webp";
  const firebaseApp = typeof window !== "undefined" ? window._firebaseApp : null;

  if (firebaseApp || (typeof window !== "undefined" && window._firebaseStorage)) {
    try {
      const storageMod = await import("firebase/storage");
      const storage = window._firebaseStorage || (window._firebaseStorage = storageMod.getStorage(firebaseApp));
      const ext = extensionForMime(finalMime);
      const path = `paper-images/${slug(paperId)}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const storageRef = storageMod.ref(storage, path);
      await withTimeout(
        storageMod.uploadBytes(storageRef, processedBlob, {
          contentType: finalMime,
          cacheControl: "public,max-age=31536000,immutable",
        }),
        10_000,
        "Storage upload timed out"
      );
      const url = await withTimeout(storageMod.getDownloadURL(storageRef), 6_000, "Could not fetch image URL");
      return { url, source: "storage", bytes: processedBlob.size, path, warning: null };
    } catch (err) {
      console.warn("[mediaUpload] Firebase Storage unavailable, falling back to inline image:", err?.message || err);
    }
  }

  // Inline data URL fallback (compressed tighter to preserve Firestore's 1 MiB doc limit)
  const compactBlob = (isSvg || isGif)
    ? file
    : await compressRasterImage(file, 960, 0.72);
  if (compactBlob.size > MAX_INLINE_IMAGE_BYTES) {
    throw new Error(
      `Compressed image is ${formatBytes(compactBlob.size)} (over ${formatBytes(MAX_INLINE_IMAGE_BYTES)} inline limit). Enable Firebase Storage or paste a hosted image URL.`
    );
  }
  const url = await blobToDataUrl(compactBlob);
  return {
    url,
    source: "inline",
    bytes: compactBlob.size,
    warning: "Saved inline (Storage unavailable). Keep total paper size under 920 KB or deploy Firebase Storage for unlimited images.",
  };
}
