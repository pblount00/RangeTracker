export type CompressOpts = {
  maxSide?: number;     // cap the longest side (default 1600)
  quality?: number;     // starting quality (default 0.78)
  minQuality?: number;  // floor when shrinking to target (default 0.68)
  maxBytes?: number;    // optional byte target, e.g., 240_000
  preferWebP?: boolean; // try WebP before JPEG (default true)
};

type Candidate = { blob: Blob; type: "image/webp" | "image/jpeg"; ext: "webp" | "jpg" };

export async function compressImage(
  file: File,
  opts: CompressOpts = {}
): Promise<{ file: File; previewDataUrl: string }> {
  const {
    maxSide = 1600,
    quality = 0.78,
    minQuality = 0.68,
    maxBytes,
    preferWebP = true,
  } = opts;

  // Decode reliably (works well on iPad/Safari)
  const img = await loadImg(file);
  const [w, h] = fitBox(img.naturalWidth, img.naturalHeight, maxSide);

  // Draw (no grayscale, no contrast tweaks)
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext("2d", { alpha: false })!;
  (ctx as any).imageSmoothingEnabled = true;
  (ctx as any).imageSmoothingQuality = "high";
  // Fill white to ensure opaque background → smaller JPEG
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  // Encode helpers
  const order: Array<Candidate["type"]> = preferWebP
    ? ["image/webp", "image/jpeg"]
    : ["image/jpeg", "image/webp"];

  const toBlob = (mime: Candidate["type"], q: number) =>
    new Promise<Blob>((res, rej) =>
      canvas.toBlob((b) => (b ? res(b) : rej(new Error("toBlob failed"))), mime, q)
    );

  async function encodeAt(q: number): Promise<Candidate | null> {
    let best: Candidate | null = null;
    for (const mime of order) {
      try {
        const b = await toBlob(mime, q);
        const cand: Candidate = { blob: b, type: mime, ext: mime === "image/webp" ? "webp" : "jpg" };
        if (!best || cand.blob.size < best.blob.size) best = cand;
      } catch {}
    }
    return best;
  }

  // Encode once at start quality; if too big, step down
  let best = await encodeAt(quality);
  if (!best) {
    // fallback to original
    return { file, previewDataUrl: await blobToDataURL(file) };
  }

  if (typeof maxBytes === "number" && best.blob.size > maxBytes) {
    let q = quality;
    while (q > minQuality) {
      q = Math.max(minQuality, +(q - 0.04).toFixed(2));
      const next = await encodeAt(q);
      if (next && next.blob.size < best.blob.size) best = next;
      if (best.blob.size <= maxBytes || q === minQuality) break;
    }
  }

  // Pick final and return
  const out = new File([best.blob], replaceExt(file.name, best.ext), {
    type: best.type,
    lastModified: Date.now(),
  });
  return { file: out, previewDataUrl: await blobToDataURL(best.blob) };
}

/* ------------- helpers ------------- */
function loadImg(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    (img.style as any).imageOrientation = "from-image"; // honor EXIF where supported
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
    img.src = url;
  });
}

function fitBox(w: number, h: number, maxSide: number): [number, number] {
  const CAP = 4096; // iPad-safe canvas cap
  const s = Math.min(1, maxSide / Math.max(w, h), CAP / Math.max(w, h));
  return [Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s))];
}

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

function blobToDataURL(b: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = rej;
    r.readAsDataURL(b);
  });
}

function replaceExt(name: string, ext: "webp" | "jpg") {
  return name.replace(/\.[^.]+$/i, "") + "." + ext;
}
