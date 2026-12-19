const clampNum = (value, min, max) => Math.min(max, Math.max(min, value));

const num = (value, fallback, min, max) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? clampNum(parsed, min, max) : fallback;
};

/** Photo frame shown in the adjust dialog (3:4 portrait, like a pas foto). */
export const PHOTO_FRAME_RATIO = 3 / 4;

/** Extra scale needed so a rotated photo still covers its frame. */
export function photoRotationCover(rotate = 0, aspectW = 3, aspectH = 4) {
  const rad = (Number(rotate) || 0) * (Math.PI / 180);
  const c = Math.abs(Math.cos(rad));
  const s = Math.abs(Math.sin(rad));
  return Math.max(1, c + (aspectH / aspectW) * s, c + (aspectW / aspectH) * s);
}

export function normalizePhotoCrop(profile = {}) {
  return {
    zoom: num(profile.photoZoom, 1, 1, 3),
    rotate: num(profile.photoRotate, 0, -180, 180),
    x: num(profile.photoX, 0, -80, 80),
    y: num(profile.photoY, 0, -80, 80),
  };
}

/** Effective scale (user zoom × rotation cover) and allowed pan range in percent. */
export function photoCropMetrics(profile = {}) {
  const crop = normalizePhotoCrop(profile);
  const rotationScale = photoRotationCover(crop.rotate);
  const scale = crop.zoom * rotationScale;
  const maxOffset = Math.max(0, ((scale - 1) / 2) * 100);
  return {
    ...crop,
    rotationScale,
    scale,
    maxOffset,
    x: clampNum(crop.x, -maxOffset, maxOffset),
    y: clampNum(crop.y, -maxOffset, maxOffset),
  };
}

/** CSS variables consumed by .doc-photo and the editor preview. */
export function photoTransformStyle(profile = {}) {
  const metrics = photoCropMetrics(profile);
  return {
    '--ph-x': `${metrics.x.toFixed(2)}%`,
    '--ph-y': `${metrics.y.toFixed(2)}%`,
    '--ph-scale': metrics.scale.toFixed(4),
    '--ph-rotate': `${metrics.rotate}deg`,
  };
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Foto tidak bisa dibaca.'));
    img.src = src;
  });
}

/**
 * Apply the chosen crop (pan, zoom, rotate) to a canvas and return a JPEG data URL.
 * Used for DOCX export, where CSS transforms are not available.
 */
export async function renderCroppedPhotoDataUrl(profile = {}, width = 600, height = 800) {
  const src = String(profile.photo || '').trim();
  if (!src) return '';
  const crop = normalizePhotoCrop(profile);
  const rotationScale = photoRotationCover(crop.rotate, width, height);
  const scale = crop.zoom * rotationScale;
  const maxOffset = Math.max(0, ((scale - 1) / 2) * 100);
  const x = clampNum(crop.x, -maxOffset, maxOffset);
  const y = clampNum(crop.y, -maxOffset, maxOffset);
  if (crop.zoom === 1 && crop.rotate === 0 && Math.abs(x) < 0.01 && Math.abs(y) < 0.01) return src;
  try {
    const img = await loadImage(src);
    if (!img.naturalWidth || !img.naturalHeight) return src;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return src;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.translate(width / 2 + (x / 100) * width, height / 2 + (y / 100) * height);
    ctx.rotate((crop.rotate * Math.PI) / 180);
    ctx.scale(scale, scale);
    const base = Math.max(width / img.naturalWidth, height / img.naturalHeight);
    const drawW = img.naturalWidth * base;
    const drawH = img.naturalHeight * base;
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    return canvas.toDataURL('image/jpeg', 0.92);
  } catch {
    return src;
  }
}
