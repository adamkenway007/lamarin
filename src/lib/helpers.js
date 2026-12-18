export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const MONTHS_LONG = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const pad2 = (n) => String(n).padStart(2, '0');

export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function formatMonth(value) {
  if (!value) return '';
  const parts = String(value).split('-');
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  if (!year || !month || month < 1 || month > 12) return value;
  return `${MONTHS_SHORT[month - 1]} ${year}`;
}

export function formatPeriod(start, end, current) {
  const from = formatMonth(start);
  const to = current ? 'Sekarang' : formatMonth(end);
  if (from && to) return `${from} – ${to}`;
  if (to) return to;
  return from || '';
}

export function formatYearRange(start, end) {
  if (start && end) return `${start} – ${end}`;
  return start || end || '';
}

export function formatDateLong(iso) {
  if (!iso) return '';
  const parts = String(iso).split('-');
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!year || !month || !day || month < 1 || month > 12) return iso;
  return `${day} ${MONTHS_LONG[month - 1]} ${year}`;
}

export function formatBirthDate(iso) {
  return formatDateLong(iso);
}

export function initials(name) {
  const clean = String(name || '').trim();
  if (!clean) return '';
  return clean
    .split(/\s+/)
    .filter((part) => !/^(m|mr|mrs|ms|dr|ir|prof|h|hj)\.?$/i.test(part))
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return '30, 58, 95';
  return `${parseInt(full.slice(0, 2), 16)}, ${parseInt(full.slice(2, 4), 16)}, ${parseInt(full.slice(4, 6), 16)}`;
}

export function splitLines(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[-•*]\s*/, '').trim())
    .filter(Boolean);
}

export function splitParagraphs(text) {
  return String(text || '')
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
    .filter(Boolean);
}

export function formatAddress(profile) {
  const address = String(profile.address || '').trim();
  const city = String(profile.city || '').trim();
  const postal = String(profile.postalCode || '').trim();
  const cityLine = [city, postal].filter(Boolean).join(' ').trim();
  if (!address) return cityLine;
  if (city && address.toLowerCase().includes(city.toLowerCase())) {
    return postal && !address.includes(postal) ? `${address} ${postal}` : address;
  }
  return [address, cityLine].filter(Boolean).join(', ');
}

export function eduTitle(item) {
  const title = [item?.degree, item?.major].filter(Boolean).join(' ').trim();
  return title || String(item?.school || '').trim() || 'Pendidikan';
}

export function slugify(text, fallback = 'dokumen') {
  const slug = String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || fallback;
}

export function lowerFirst(text) {
  const s = String(text || '').trim();
  if (!s) return '';
  if (s.length > 1 && s[1] === s[1].toUpperCase() && /[A-Z]/.test(s[1])) return s;
  return s[0].toLowerCase() + s.slice(1);
}

/**
 * Resize and compress an uploaded photo so it stays small enough for localStorage.
 */
export function resizeImageFile(file, maxSize = 640) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('Pilih foto terlebih dahulu.'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Ukuran foto terlalu besar. Gunakan foto di bawah 5 MB.'));
      return;
    }
    if (file.type && !file.type.startsWith('image/')) {
      reject(new Error('File harus berupa gambar JPG atau PNG.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Foto tidak bisa dibaca. Coba file lain.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung. Gunakan JPG atau PNG.'));
      img.onload = () => {
        const ratio = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * ratio));
        const height = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        try {
          resolve(canvas.toDataURL('image/jpeg', 0.86));
        } catch {
          reject(new Error('Foto tidak bisa diproses. Coba file lain.'));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function downloadBlob(content, filename, type = 'application/json') {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
