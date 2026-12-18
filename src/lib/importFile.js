import { resizeImageFile } from './helpers';
import { parseResumeLines } from './parseResume';

const MAX_PAGES = 12;

/* ------------------------------------------------------------------ */
/* Image helpers                                                       */
/* ------------------------------------------------------------------ */

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gambar tidak bisa dibaca.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
}

function loadImageInfo(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || img.width, height: img.naturalHeight || img.height });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = dataUrl;
  });
}

async function preparePhoto(blob, name = 'photo.jpg') {
  try {
    const mime = blob.type || 'image/jpeg';
    if (!/^image\/(jpeg|jpg|png|webp|gif|bmp)$/i.test(mime) && !/\.(jpe?g|png|webp|bmp|gif)$/i.test(name)) return null;
    const file = new File([blob], name, { type: mime.startsWith('image/') ? mime : 'image/jpeg' });
    const info = await loadImageInfo(await blobToDataUrl(blob));
    if (!info.width || !info.height) return null;
    const dataUrl = await resizeImageFile(file, 640);
    return { dataUrl, width: info.width, height: info.height };
  } catch {
    return null;
  }
}

function pickPhotoCandidate(candidates) {
  const usable = (candidates || []).filter(
    (item) => item && item.width >= 110 && item.height >= 140 && item.width / item.height >= 0.52 && item.width / item.height <= 1.08
  );
  if (!usable.length) return null;
  // Prefer a normal ID-photo shape and a moderate size. Certificates / scanned
  // documents are usually much larger than a profile photo.
  const photoLike = usable.find((item) => {
    const ratio = item.width / item.height;
    const area = item.width * item.height;
    return ratio >= 0.58 && ratio <= 0.92 && area >= 25000 && area <= 1300000;
  });
  if (photoLike) return photoLike;
  return usable.slice().sort((a, b) => a.width * a.height - b.width * b.height)[0];
}

/* ------------------------------------------------------------------ */
/* DOCX                                                                */
/* ------------------------------------------------------------------ */

function wordParagraphText(paragraph, nsW) {
  let text = '';
  const walk = (node) => {
    if (node.nodeType !== 1) return;
    const local = node.localName || node.nodeName.split(':').pop();
    const isWord = node.namespaceURI === nsW;
    // Ignore drawings, images and text boxes so shape coordinates or alt text
    // never leak into the readable document text.
    if (isWord && (local === 'drawing' || local === 'pict' || local === 'object' || local === 'p')) return;
    if (isWord && local === 't') {
      text += node.textContent || '';
      return;
    }
    if (isWord && local === 'tab') {
      text += ' ';
      return;
    }
    if (isWord && (local === 'br' || local === 'cr')) {
      text += '\n';
      return;
    }
    for (const child of Array.from(node.childNodes)) walk(child);
  };
  for (const child of Array.from(paragraph.childNodes)) walk(child);
  return text;
}

function relsTargetToZipPath(target) {
  if (!target) return '';
  let path = String(target).replace(/\\/g, '/');
  if (path.startsWith('/')) path = path.slice(1);
  if (path.startsWith('word/')) return path;
  if (path.startsWith('../')) return path.replace(/^(\.\.\/)+/, '');
  return `word/${path}`;
}

const MIME_BY_EXT = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  bmp: 'image/bmp',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  emf: 'image/emf',
  wmf: 'image/wmf',
};

async function extractDocx(file) {
  const JSZipModule = await import('jszip');
  const JSZip = JSZipModule.default || JSZipModule;
  let zip;
  try {
    zip = await JSZip.loadAsync(await file.arrayBuffer());
  } catch {
    throw new Error('File DOCX tidak bisa dibuka. Pastikan file tidak rusak atau terenkripsi.');
  }
  const documentFile = zip.file('word/document.xml');
  if (!documentFile) throw new Error('File bukan dokumen Word yang valid (.docx).');

  const xmlText = await documentFile.async('string');
  const parser = new DOMParser();
  const xml = parser.parseFromString(xmlText, 'application/xml');
  if (xml.getElementsByTagName('parsererror').length) throw new Error('Struktur DOCX tidak bisa dibaca.');

  const nsW = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const nsA = 'http://schemas.openxmlformats.org/drawingml/2006/main';
  const nsR = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

  const lines = [];
  const paragraphs = Array.from(xml.getElementsByTagNameNS(nsW, 'p'));
  for (const paragraph of paragraphs) {
    const raw = wordParagraphText(paragraph, nsW);
    const parts = raw.split(/\r?\n/);
    parts.forEach((part) => lines.push(part));
  }

  // Image relationships in document order.
  const relsFile = zip.file('word/_rels/document.xml.rels');
  const relMap = {};
  if (relsFile) {
    const relXml = parser.parseFromString(await relsFile.async('string'), 'application/xml');
    for (const rel of Array.from(relXml.getElementsByTagName('Relationship'))) {
      relMap[rel.getAttribute('Id')] = rel.getAttribute('Target');
    }
  }
  const blips = Array.from(xml.getElementsByTagNameNS(nsA, 'blip'));
  const imageEntries = [];
  const seenRids = new Set();
  for (const blip of blips) {
    const rid = blip.getAttributeNS(nsR, 'embed') || blip.getAttribute('r:embed');
    if (!rid || seenRids.has(rid)) continue;
    seenRids.add(rid);
    const target = relMap[rid];
    if (!target) continue;
    const zipPath = relsTargetToZipPath(target);
    const media = zip.file(zipPath) || zip.file(decodeURIComponent(zipPath));
    if (!media) continue;
    const ext = (zipPath.split('.').pop() || '').toLowerCase();
    const mime = MIME_BY_EXT[ext];
    if (!mime || mime === 'image/svg+xml' || mime === 'image/emf' || mime === 'image/wmf') continue;
    try {
      const bytes = await media.async('uint8array');
      const blob = new Blob([bytes], { type: mime });
      const dataUrl = await blobToDataUrl(blob);
      const info = await loadImageInfo(dataUrl);
      if (info.width && info.height) {
        imageEntries.push({ blob, name: `foto.${ext === 'jpeg' ? 'jpg' : ext}`, width: info.width, height: info.height, dataUrl });
      }
    } catch {
      // Skip an unreadable image and continue with the next one.
    }
  }

  let photo = '';
  const best = pickPhotoCandidate(imageEntries);
  if (best) {
    try {
      const resized = await resizeImageFile(new File([best.blob], best.name, { type: best.blob.type }), 640);
      photo = resized;
    } catch {
      photo = '';
    }
  }

  return { lines, photo, source: 'docx' };
}

/* ------------------------------------------------------------------ */
/* PDF                                                                 */
/* ------------------------------------------------------------------ */

function pdfItemsToLines(items) {
  const parts = [];
  for (const item of items || []) {
    if (!item || typeof item.str !== 'string' || !item.str.trim()) continue;
    const transform = item.transform || [1, 0, 0, 1, 0, 0];
    const height = Math.abs(transform[3]) || item.height || 10;
    parts.push({ str: item.str, x: transform[4], y: transform[5], width: item.width || 0, height });
  }
  if (!parts.length) return [];

  const rows = [];
  for (const part of parts) {
    const tolerance = Math.max(2, part.height * 0.42);
    let row = rows.find((candidate) => Math.abs(candidate.y - part.y) <= tolerance);
    if (!row) {
      row = { y: part.y, height: part.height, items: [] };
      rows.push(row);
    }
    row.items.push(part);
  }
  rows.sort((a, b) => b.y - a.y);

  const lines = [];
  let previous = null;
  for (const row of rows) {
    row.items.sort((a, b) => a.x - b.x);
    let text = '';
    let prev = null;
    for (const part of row.items) {
      if (!text) {
        text = part.str;
      } else {
        const gap = part.x - ((prev?.x || 0) + (prev?.width || 0));
        const needsSpace = gap > Math.max(1.2, row.height * 0.14) || /\s$/.test(text) || /^\s/.test(part.str);
        text += `${needsSpace ? ' ' : ''}${part.str}`;
      }
      prev = part;
    }
    text = text.replace(/\s+/g, ' ').trim();
    if (!text) continue;
    if (previous) {
      const gap = previous.y - row.y;
      const lineGap = Math.max(previous.height, row.height, 8);
      if (gap > lineGap * 1.75) lines.push('');
    }
    lines.push(text);
    previous = { y: row.y, height: row.height };
  }
  return lines;
}

function readJpegAt(bytes, start) {
  if (bytes[start] !== 0xff || bytes[start + 1] !== 0xd8) return null;
  let i = start + 2;
  let width = 0;
  let height = 0;
  while (i < bytes.length - 1) {
    if (bytes[i] !== 0xff) {
      i += 1;
      continue;
    }
    let marker = bytes[i + 1];
    if (marker === 0xff) {
      i += 1;
      continue;
    }
    i += 2;
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (marker === 0xd9) return { end: i, width, height };
    if (i + 2 > bytes.length) return null;
    const length = (bytes[i] << 8) | bytes[i + 1];
    if (length < 2) return null;
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      if (i + 7 <= bytes.length) {
        height = (bytes[i + 3] << 8) | bytes[i + 4];
        width = (bytes[i + 5] << 8) | bytes[i + 6];
      }
    }
    if (marker === 0xda) {
      let j = i + length;
      while (j < bytes.length - 1) {
        if (bytes[j] === 0xff) {
          const next = bytes[j + 1];
          if (next === 0xd9) return { end: j + 2, width, height };
          if (next === 0x00 || (next >= 0xd0 && next <= 0xd7)) {
            j += 2;
            continue;
          }
          if (next === 0xff) {
            j += 1;
            continue;
          }
          return { end: j, width, height };
        }
        j += 1;
      }
      return { end: bytes.length, width, height };
    }
    i += length;
  }
  return null;
}

async function extractPdfPhoto(bytes) {
  const candidates = [];
  let i = 0;
  while (i < bytes.length - 3) {
    if (bytes[i] === 0xff && bytes[i + 1] === 0xd8 && bytes[i + 2] === 0xff) {
      const info = readJpegAt(bytes, i);
      if (info && info.end > i + 200 && info.width >= 100 && info.height >= 120) {
        candidates.push({
          width: info.width,
          height: info.height,
          blob: new Blob([bytes.slice(i, info.end)], { type: 'image/jpeg' }),
        });
        i = Math.max(info.end, i + 2);
        continue;
      }
    }
    i += 1;
  }
  const best = pickPhotoCandidate(candidates);
  if (!best) return '';
  try {
    const res = await preparePhoto(best.blob, 'foto.jpg');
    return res && res.dataUrl ? res.dataUrl : '';
  } catch {
    return '';
  }
}

async function extractPdf(file) {
  let pdfjs;
  let workerUrl;
  try {
    [pdfjs, workerUrl] = await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]);
  } catch {
    throw new Error('Pembaca PDF gagal dimuat. Coba lagi atau gunakan file .docx.');
  }
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl.default || workerUrl;
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const photoBytes = bytes.slice(); // pdf.js may detach `bytes` after parsing
  let pdf;
  try {
    pdf = await pdfjs.getDocument({ data: bytes }).promise;
  } catch {
    throw new Error('PDF tidak bisa dibuka. Pastikan file tidak rusak atau tidak terkunci kata sandi.');
  }

  const lines = [];
  const pageCount = Math.min(pdf.numPages || 1, MAX_PAGES);
  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    try {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const pageLines = pdfItemsToLines(content.items);
      if (pageLines.length) lines.push(...pageLines, '');
    } catch {
      // Skip a page that cannot be read and try the next one.
    }
  }

  if (!lines.some((line) => String(line).trim())) {
    throw new Error(
      'PDF ini tidak berisi teks yang bisa dibaca. Kemungkinan PDF berupa hasil scan gambar. Gunakan file .docx, atau PDF yang teksnya bisa dipilih dan disalin.'
    );
  }

  let photo = '';
  try {
    photo = await extractPdfPhoto(photoBytes);
  } catch {
    photo = '';
  }

  return { lines, photo, source: 'pdf' };
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

export const IMPORT_ACCEPT = '.docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export async function importResumeFile(file) {
  if (!file) throw new Error('Pilih file terlebih dahulu.');
  const name = String(file.name || '').toLowerCase();
  const isDocx = name.endsWith('.docx');
  const isPdf = name.endsWith('.pdf') || file.type === 'application/pdf';
  if (!isDocx && !isPdf) {
    throw new Error('Format tidak didukung. Gunakan file .docx atau .pdf.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Ukuran file terlalu besar. Gunakan file di bawah 15 MB.');
  }
  const extracted = isDocx ? await extractDocx(file) : await extractPdf(file);
  const parsed = parseResumeLines(extracted.lines, {
    photo: extracted.photo,
    source: extracted.source,
    fileName: file.name,
  });
  if (!parsed.hasAnyData) {
    throw new Error('Tidak menemukan data CV atau surat lamaran di file ini. Pastikan file berisi teks lamaran.');
  }
  return parsed;
}
