import { createEmptyData, createNewItem } from '../data/sample';
import { todayISO, uid } from './helpers';

/* ------------------------------------------------------------------ */
/* Text helpers                                                        */
/* ------------------------------------------------------------------ */

const MONTHS = {
  januari: 1,
  jan: 1,
  january: 1,
  februari: 2,
  pebruari: 2,
  feb: 2,
  february: 2,
  maret: 3,
  mar: 3,
  march: 3,
  april: 4,
  apr: 4,
  mei: 5,
  may: 5,
  juni: 6,
  jun: 6,
  june: 6,
  juli: 7,
  jul: 7,
  july: 7,
  agustus: 8,
  agu: 8,
  agt: 8,
  aug: 8,
  august: 8,
  september: 9,
  sep: 9,
  sept: 9,
  oktober: 10,
  okt: 10,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  nop: 11,
  desember: 12,
  des: 12,
  december: 12,
  dec: 12,
};

const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

export function normalizeLine(value) {
  return String(value ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u2018\u2019\u00b4`]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

const pad2 = (value) => String(value).padStart(2, '0');

function smartCase(text) {
  const value = clean(text);
  if (!value) return '';
  const letters = value.replace(/[^A-Za-z]/g, '');
  const upper = (letters.match(/[A-Z]/g) || []).length;
  if (letters.length <= 1 || upper / letters.length < 0.85) return value;
  const keep = new Set(['PT', 'CV', 'UD', 'PD', 'TBK', 'SMK', 'SMP', 'SMA', 'MI', 'SD', 'MTS', 'MA', 'HRD', 'IT', 'QC', 'K3', 'BNSP', 'RT', 'RW', 'TK']);
  return value
    .split(' ')
    .map((word) => {
      const core = word.replace(/[^A-Za-z]/g, '').toUpperCase();
      if (!core) return word;
      if (keep.has(core) || core.length === 1) return word.toUpperCase();
      return word
        .toLowerCase()
        .replace(/^([a-z])/, (m) => m.toUpperCase())
        .replace(/([-'(][a-z])/g, (m) => m.toUpperCase());
    })
    .join(' ');
}

const stripBullet = (line) => line.replace(/^\s*(?:\d+[.)]|[-•●▪◦*])\s+/, '').trim();

const looksLikePersonalKey = (key) => {
  const k = key.toLowerCase().replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim();
  return (
    /^nama( lengkap)?$/.test(k) ||
    /^full ?name$/.test(k) ||
    k.includes('lahir') ||
    /^(alamat|alamat lengkap|alamat rumah|alamat domisili|domisili|address)$/.test(k) ||
    k.includes('jenis kelamin') ||
    k === 'kelamin' ||
    k === 'gender' ||
    k === 'agama' ||
    k === 'religion' ||
    (k.includes('status') && /(perkawinan|pernikahan|kawin|marital)/.test(k)) ||
    k === 'status' ||
    k.includes('kewarganegaraan') ||
    k.includes('kewanegaraan') ||
    k.includes('nationality') ||
    /^(no\.? ?(telp|telpon|telepon|hp)|nomor (tlp|telp|hp|telepon)|telepon|telp|phone|mobile|whatsapp|wa|kontak)$/.test(k) ||
    k.includes('email') ||
    k === 'e mail' ||
    k.includes('surel') ||
    k.includes('linkedin') ||
    k.includes('portofolio') ||
    k.includes('website') ||
    k.includes('kode pos') ||
    k === 'postal code' ||
    /^pendidikan( terakhir)?$/.test(k)
  );
};

function parseKeyValue(line) {
  const match = line.match(/^([A-Za-z][A-Za-z .,&/()'-]{1,36}?)\s*[:：]\s*(.+)$/);
  if (!match) return null;
  const key = match[1].trim();
  const value = match[2].trim();
  if (!value || /^(hal|perihal|subjek|subject|kepada|yth|kepada yth)$/i.test(key)) return null;
  return { key, value };
}

function parseDateISO(text) {
  const value = String(text || '');
  // ISO 1996-01-08
  let match = value.match(/\b((?:19|20)\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
  if (match) {
    const [, y, m, d] = match;
    const iso = `${y}-${pad2(Number(m))}-${pad2(Number(d))}`;
    return { iso, match: match[0], index: match.index };
  }
  // 08 Januari 1996
  match = value.match(/\b(\d{1,2})[\s.,/-]+([A-Za-z]{3,10})[\s.,/-]+((?:19|20)\d{2})\b/);
  if (match) {
    const month = MONTHS[match[2].toLowerCase()];
    const day = Number(match[1]);
    if (month && day >= 1 && day <= 31) {
      const iso = `${match[3]}-${pad2(month)}-${pad2(day)}`;
      return { iso, match: match[0], index: match.index };
    }
  }
  // 08-01-1996
  match = value.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.]((?:19|20)\d{2})\b/);
  if (match) {
    const day = Number(match[1]);
    const month = Number(match[2]);
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      return { iso: `${match[3]}-${pad2(month)}-${pad2(day)}`, match: match[0], index: match.index };
    }
  }
  return null;
}

function parseBirthPlace(value) {
  const date = parseDateISO(value);
  if (!date) return { birthDate: '', city: '' };
  const rest = (value.slice(0, date.index) + ' ' + value.slice(date.index + date.match.length))
    .replace(/[,.;:\-–—]+/g, ' ')
    .replace(/\b(tempat|tanggal|lahir|tgl)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return { birthDate: date.iso, city: smartCase(rest) };
}

function normalizeGender(value) {
  const v = String(value || '').toLowerCase();
  if (/perempuan|wanita|female/.test(v)) return 'Perempuan';
  if (/laki|pria|male/.test(v)) return 'Laki-laki';
  return '';
}

function normalizeMarital(value) {
  const v = String(value || '').toLowerCase();
  if (!v) return '';
  if (/belum/.test(v)) return 'Belum menikah';
  if (/cerai\s*hidup|cerai\s*mati|cerai/.test(v)) return /mati/.test(v) ? 'Cerai mati' : 'Cerai hidup';
  if (/kawin|menikah|married/.test(v)) return 'Menikah';
  return smartCase(value);
}

function normalizeReligion(value) {
  const v = String(value || '').toLowerCase();
  if (/islam|muslim/.test(v)) return 'Islam';
  if (/kristen|protestan|christian/.test(v)) return 'Kristen';
  if (/katolik|katholik|catholic/.test(v)) return 'Katolik';
  if (/hindu/.test(v)) return 'Hindu';
  if (/buddha|budha/.test(v)) return 'Buddha';
  if (/konghucu|khonghucu/.test(v)) return 'Konghucu';
  return smartCase(value);
}

function normalizeNationality(value) {
  const v = String(value || '').toLowerCase();
  if (/^(wni|indonesia|indonesian)$/.test(v)) return 'Indonesia';
  if (/^wna$/.test(v)) return 'Warga Negara Asing';
  return smartCase(value);
}

function normalizePhone(value) {
  return String(value || '').replace(/[^\d+\-() ]/g, '').replace(/\s+/g, ' ').trim();
}

function normalizeLinkedin(value) {
  let v = String(value || '').trim().replace(/[.,;]+$/, '');
  v = v.replace(/^https?:\/\//i, '').replace(/^www\./i, '');
  return v.replace(/\/$/, '');
}

function normalizeAddress(value) {
  return clean(value)
    .replace(/\bRt\.?\s*(\d+)/gi, 'RT $1')
    .replace(/\bRw\.?\s*(\d+)/gi, 'RW $1');
}

/* ------------------------------------------------------------------ */
/* Section headings                                                    */
/* ------------------------------------------------------------------ */

const HEADING_RULES = [
  { key: 'personal', re: /^(data pribadi|informasi pribadi|biodata|data diri|identitas diri|personal data|personal details|personal information)$/i },
  { key: 'summary', re: /^(profil singkat|ringkasan profil|ringkasan|tentang saya|profil|summary|profile|professional summary|career summary|objective|tujuan karier)$/i },
  { key: 'education', re: /^(riwayat pendidikan|pendidikan|education|educational background|latar belakang pendidikan|academic background)$/i },
  { key: 'experience', re: /^(pengalaman kerja|pengalaman|riwayat pekerjaan|pengalaman profesional|work experience|experience|employment|employment history|work history)$/i },
  { key: 'skills', re: /^(keahlian|keterampilan|kemampuan|kompetensi|skills|skill|technical skills|hard skills|soft skills|keahlian & keterampilan)$/i },
  { key: 'languages', re: /^(bahasa|languages|language|kemampuan bahasa|bahasa yang dikuasai)$/i },
  { key: 'certifications', re: /^(sertifikasi|sertifikat|pelatihan|pendidikan non formal|pendidikan non-formal|certifications?|certificates?|training|courses?|kursus|sertifikasi & pelatihan|sertifikat & pelatihan|penghargaan & sertifikasi)$/i },
];

function detectHeading(line) {
  const value = stripBullet(clean(line)).replace(/[:\s]+$/, '').trim();
  if (!value || value.length > 60) return null;
  for (const rule of HEADING_RULES) {
    if (rule.re.test(value)) return rule.key;
  }
  return null;
}

const isCvMarker = (line) =>
  /^(daftar riwayat hidup|curriculum vitae|curriculum vitae \(cv\)|cv|resume|biodata|data pribadi|informasi pribadi)$/i.test(
    clean(line).replace(/[:\s]+$/, '')
  );

/* ------------------------------------------------------------------ */
/* Cover letter                                                        */
/* ------------------------------------------------------------------ */

const isRecipientStart = (line) =>
  /^(kepada\s*(yth\.?|yang terhormat)|yth\.?(\s|,|$)|dear\s|dengan hormat\b)/i.test(line);

const isGreetingLine = (line) =>
  /^(assalamu.?alaikum|assalamualaikum|dengan hormat|salam sejahtera|salam hormat|halo\b|hai\b|hi\b|dear\b)/i.test(line);

const isClosingLine = (line) =>
  /^(hormat saya|hormat kami|sincerely|best regards|kind regards|regards|wassalamu.?alaikum|wassalam|terima kasih,?|thanks)/i.test(line);

const GENERIC_RECIPIENT = /^(bapak\s*\/\s*ibu|bpk\s*\/\s*ibu|pimpinan|hrd|manajer|manager|bagian|kepada|di tempat|di sana|disana|di\s*sini|indonesia)$/i;

const GENERIC_ROLES = /^(karyawan|karyawati|pegawai|staf|staff|pekerja|tenaga kerja|bagian|salah satu bagian|calon karyawan)$/i;

function extractPosition(text) {
  const patterns = [
    /\bsebagai\s+([A-Za-zÀ-ÿ0-9][A-Za-zÀ-ÿ0-9 /&+.-]{2,42}?)(?=\s+(?:di|pada|yang)\b|[.,;:\n]|$)/i,
    /\bposisi\s+(?:sebagai\s+)?([A-Za-zÀ-ÿ0-9][A-Za-zÀ-ÿ0-9 /&+.-]{2,42}?)(?=\s+(?:di|pada|yang)\b|[.,;:\n]|$)/i,
    /\blowongan\s+(?:kerja\s+)?(?:sebagai\s+)?([A-Za-zÀ-ÿ0-9][A-Za-zÀ-ÿ0-9 /&+.-]{2,42}?)(?=\s+(?:di|pada|yang)\b|[.,;:\n]|$)/i,
  ];
  for (const pattern of patterns) {
    const match = String(text || '').match(pattern);
    if (!match) continue;
    const value = smartCase(match[1].replace(/\b(yang|untuk|dengan)$/i, '').trim());
    if (value.length >= 3 && value.length <= 42 && !GENERIC_ROLES.test(value.toLowerCase())) return value;
  }
  return '';
}

function extractCompany(text) {
  const match = String(text || '').match(
    /\b(?:di|pada)\s+((?:PT|CV|UD|PD|Perum|Perusahaan|Bank|Koperasi|Yayasan|Dinas|Instansi|Rumah Sakit|Universitas|Group|Grup|Corp|Inc\.?|Ltd\.?)[A-Za-z0-9&.,'()\- ]{2,55}?)(?=\s+(?:yang|sebagai|dengan|untuk|dan|adalah|ini)\b|[.,;\n]|$)/i
  );
  if (match) return clean(match[1]).replace(/[.,;]+$/, '');
  const direct = String(text || '').match(/\b(PT\.?\s+[A-Z][A-Za-z0-9&.' -]{1,48}?)(?=\s+(?:yang|sebagai|dengan|untuk|dan|adalah)\b|[.,;\n]|$)/);
  return direct ? clean(direct[1]).replace(/[.,;]+$/, '') : '';
}

function parseCoverSegment(segmentLines) {
  const cover = {
    company: '',
    position: '',
    recipientName: '',
    recipientTitle: '',
    companyAddress: '',
    city: '',
    date: todayISO(),
    subject: '',
    greeting: '',
    body: '',
    closing: '',
  };
  const lines = segmentLines.map(normalizeLine);

  let subjectIndex = -1;
  for (let i = 0; i < lines.length; i += 1) {
    const match = lines[i].match(/^(?:hal|perihal|subjek|subject)\s*[:：.]\s*(.+)$/i);
    if (match) {
      cover.subject = clean(match[1]);
      subjectIndex = i;
      break;
    }
  }

  // Recipient block: after "Kepada Yth." until subject / greeting / body.
  const recipientLines = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (subjectIndex >= 0 && i >= subjectIndex) break;
    const line = lines[i];
    if (!line) continue;
    if (i === 0 && /^kepada\s*(yth\.?|yang terhormat)/i.test(line)) continue;
    if (/^(yth\.?|kepada yth\.?|yang terhormat)\s*,?$/i.test(line)) continue;
    if (isGreetingLine(line)) break;
    if (/^(hal|perihal|subjek|subject)\s*[:：.]/i.test(line)) break;
    recipientLines.push(line);
    if (recipientLines.length > 8) break;
  }

  for (const rawLine of recipientLines) {
    const line = clean(rawLine).replace(/^kepada\s+/i, '');
    if (!line) continue;
    if (GENERIC_RECIPIENT.test(line)) continue;
    if (/^(bapak\s*\/\s*ibu|bpk\s*\/\s*ibu|bapak|ibu)\s+(pimpinan|c?pimpinan|hrd|manajer|manager|direktur|kepala)\b/i.test(line)) {
      if (!cover.recipientTitle && !/pimpinan/i.test(line)) cover.recipientTitle = smartCase(line);
      continue;
    }
    if (/^(bapak\s*\/\s*ibu|ibu\s*\/\s*bapak|bapak|ibu|bpk|sdr)\b/i.test(line)) {
      const rest = line.replace(/^(bapak\s*\/\s*ibu|ibu\s*\/\s*bapak|bapak|ibu|bpk|sdr)\s*/i, '').trim();
      if (rest && !GENERIC_RECIPIENT.test(rest)) {
        if (/\b(direktur|manajer|manager|hrd|pimpinan|kepala|kepsek)\b/i.test(rest) && !/^[A-Z][a-z]/.test(rest.replace(/^(direktur|manajer|hrd|pimpinan|kepala)\b/i, ''))) {
          if (!cover.recipientTitle) cover.recipientTitle = smartCase(line);
        } else if (!cover.recipientName) {
          cover.recipientName = smartCase(line);
        }
      }
      continue;
    }
    if (/^(jl\.?|jalan|kav\.?|komp\.?|perum|kel\.?|kec\.?|kab\.?|kota|no\.?\s*\d)/i.test(line) || /\bno\.?\s*\d+/i.test(line)) {
      cover.companyAddress = [cover.companyAddress, line].filter(Boolean).join(', ');
      continue;
    }
    if (/\b(PT|CV|UD|PD|Tbk|Perusahaan|Instansi|Bank|Kantor|Dinas|Rumah Sakit|Universitas|Koperasi|Yayasan|Group|Grup|Toko|Hotel|Restoran|Pabrik)\b/i.test(line)) {
      if (!cover.company) cover.company = smartCase(line);
      continue;
    }
    if (!cover.recipientTitle && /\b(direktur|manajer|manager|hrd|pimpinan|kepala|kepala bagian)\b/i.test(line)) {
      cover.recipientTitle = smartCase(line);
      continue;
    }
    if (!cover.company && !/^(di\s+)/i.test(line) && line.split(/\s+/).length <= 7) {
      cover.company = smartCase(line);
    }
  }

  // Greeting lines.
  const greetingLines = [];
  let greetingStart = -1;
  for (let i = Math.max(0, subjectIndex + 1); i < lines.length; i += 1) {
    const line = lines[i];
    if (!line) continue;
    if (isGreetingLine(line)) {
      if (greetingStart < 0) greetingStart = i;
      greetingLines.push(line);
      if (greetingLines.length >= 3) break;
    } else if (greetingStart >= 0) {
      break;
    } else if (i > 8) {
      break;
    }
  }
  cover.greeting = greetingLines.join('\n');

  // Locate the body start: first meaningful line after greeting.
  let bodyStart = greetingStart >= 0 ? greetingStart + greetingLines.length : Math.max(0, subjectIndex + 1);
  while (bodyStart < lines.length) {
    const line = lines[bodyStart];
    if (!line) {
      bodyStart += 1;
      continue;
    }
    if (isGreetingLine(line) || /^(hal|perihal|subjek|subject)\s*[:：.]/i.test(line)) {
      bodyStart += 1;
      continue;
    }
    break;
  }
  if (greetingStart < 0) {
    // No greeting found; start after recipient block.
    bodyStart = 0;
    for (let i = 0; i < lines.length; i += 1) {
      if (subjectIndex >= 0 && i <= subjectIndex) {
        bodyStart = i + 1;
        continue;
      }
      if (isRecipientStart(lines[i]) || (recipientLines.length && i < recipientLines.length)) {
        bodyStart = i + 1;
        continue;
      }
      break;
    }
  }

  // Closing: prefer "Hormat saya" etc.
  let closingIndex = -1;
  for (let i = lines.length - 1; i >= bodyStart; i -= 1) {
    if (!lines[i]) continue;
    if (/^(hormat saya|hormat kami|sincerely|best regards|kind regards|regards)\b/i.test(lines[i])) {
      closingIndex = i;
      break;
    }
    if (closingIndex < 0 && /^(wassalamu.?alaikum|wassalam)\b/i.test(lines[i])) {
      closingIndex = i;
    }
  }
  if (closingIndex >= 0) {
    let closing = clean(lines[closingIndex]).replace(/[,.\s]+$/, '');
    if (/^(hormat|sincerely|best|kind)/i.test(closing)) closing += ',';
    cover.closing = closing;
  } else {
    cover.closing = 'Hormat saya,';
    closingIndex = lines.length;
  }

  // Body paragraphs.
  const bodyLines = [];
  for (let i = bodyStart; i < closingIndex; i += 1) {
    const line = lines[i];
    if (!line) {
      bodyLines.push('');
      continue;
    }
    if (/^\(.*\)$/.test(line)) continue; // signature line
    if (/^(wassalamu.?alaikum|wassalam)\b/i.test(line)) {
      bodyLines.push(smartCase(line));
      continue;
    }
    const kv = parseKeyValue(line);
    if (kv && looksLikePersonalKey(kv.key)) continue;
    if (!bodyLines.length || bodyLines[bodyLines.length - 1] === '') {
      if (/^(di tempat|di sana|di\s*sana)$/i.test(line)) continue;
    }
    bodyLines.push(smartCase(line));
  }
  while (bodyLines.length && bodyLines[bodyLines.length - 1] === '') bodyLines.pop();

  const paragraphs = [];
  let current = '';
  const flush = () => {
    const text = clean(current);
    if (text && !/^(hal|perihal)\s*[:：]/i.test(text)) paragraphs.push(text);
    current = '';
  };
  for (const line of bodyLines) {
    if (!line) {
      flush();
      continue;
    }
    if (current && current.length >= 70 && /^(bermaksud|besar harapan|demikian|atas perhatian|wassalamu|oleh karena itu|untuk itu|saya yakin|saya percaya|bersama surat ini)\b/i.test(line)) {
      flush();
    }
    current = current ? `${current} ${line}` : line;
  }
  flush();
  cover.body = paragraphs.join('\n\n').slice(0, 4500);

  const fullText = [cover.subject, ...paragraphs].join('\n');
  cover.position = extractPosition(cover.subject) || extractPosition(fullText);
  if (!cover.company) cover.company = extractCompany(fullText);

  return { cover, hasCover: paragraphs.length > 0 || (Boolean(cover.subject) && greetingLines.length > 0) };
}

/* ------------------------------------------------------------------ */
/* CV sections                                                         */
/* ------------------------------------------------------------------ */

const YEAR_TOKEN = '(?:19[5-9]\\d|20[0-3]\\d)';
const RANGE_RE = new RegExp(
  `(?:tahun\\s*)?(${YEAR_TOKEN})\\s*(?:-|s\\/d|sampai|hingga|to|\\/)\\s*(${YEAR_TOKEN}|sekarang|now|present|saat ini)`,
  'i'
);
const SINGLE_YEAR_RE = new RegExp(`(?:tahun\\s+)?(${YEAR_TOKEN})\\b`, 'i');
const MONTH_PATTERN = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join('|');
const MONTH_RANGE_RE = new RegExp(
  `(?:bulan\\s+)?\\b(${MONTH_PATTERN})\\b\\.?\\s*(${YEAR_TOKEN})?\\s*(?:-|s\\/d|sampai|hingga|to|\\/)\\s*(?:(sekarang|now|present|saat ini)|\\b(${MONTH_PATTERN})\\b\\.?\\s*(${YEAR_TOKEN})?)`,
  'i'
);
const MONTH_YEAR_RE = new RegExp(`(?:bulan\\s+)?\\b(${MONTH_PATTERN})\\b\\.?\\s+(${YEAR_TOKEN})\\b`, 'i');

function parseYearRange(line) {
  const value = String(line || '');
  const monthRange = value.match(MONTH_RANGE_RE);
  if (monthRange) {
    const startMonth = MONTHS[monthRange[1].toLowerCase()];
    const current = Boolean(monthRange[3]);
    const endMonth = current ? 0 : MONTHS[String(monthRange[4] || '').toLowerCase()];
    const startYear = monthRange[2] || monthRange[5];
    const endYear = monthRange[5] || monthRange[2];
    if (startMonth && (current || endMonth) && startYear) {
      return {
        start: `${startYear}-${pad2(startMonth)}`,
        end: current ? '' : `${endYear}-${pad2(endMonth)}`,
        current,
        raw: monthRange[0],
        index: monthRange.index,
      };
    }
  }
  const monthYear = value.match(MONTH_YEAR_RE);
  if (monthYear) {
    const month = MONTHS[monthYear[1].toLowerCase()];
    if (month) {
      return { start: `${monthYear[2]}-${pad2(month)}`, end: '', current: false, raw: monthYear[0], index: monthYear.index, single: true };
    }
  }
  const range = value.match(RANGE_RE);
  if (range) {
    const current = /sekarang|now|present|saat ini/i.test(range[2]);
    return { start: range[1], end: current ? '' : range[2], current, raw: range[0], index: range.index };
  }
  const single = value.match(SINGLE_YEAR_RE);
  if (single) {
    return { start: single[1], end: '', current: false, raw: single[0], index: single.index, single: true };
  }
  return null;
}

function parseDegreeToken(text) {
  const match = text.match(/\b(D4|D3|D2|D1|S3|S2|S1|Diploma\s*(?:IV|III|II|I|\d)|Strata\s*(?:III|II|I|\d)|Sarjana|Magister|Doktor|Madrasah Aliyah|MTs|MA|SMK|SMA|SMP|SD|MI)\b/i);
  if (!match) return null;
  const raw = match[1].replace(/\s+/g, ' ').toUpperCase();
  let degree = raw;
  if (raw.startsWith('DIPLOMA')) {
    const tail = raw.replace('DIPLOMA', '').trim();
    degree = tail === 'IV' || tail === '4' ? 'D4' : tail === 'III' || tail === 'I' || tail === 'II' ? 'D3' : 'D3';
  } else if (raw.startsWith('STRATA')) {
    const tail = raw.replace('STRATA', '').trim();
    degree = tail === 'II' || tail === '2' ? 'S2' : tail === 'III' || tail === '3' ? 'S3' : 'S1';
  } else if (raw === 'SARJANA') degree = 'S1';
  else if (raw === 'MAGISTER') degree = 'S2';
  else if (raw === 'DOKTOR') degree = 'S3';
  else if (raw === 'MADRASAH ALIYAH') degree = 'MA';
  else if (raw === 'MTS') degree = 'MTs';
  return { degree, raw: match[0] };
}

const HIGHER_EDU = new Set(['D1', 'D2', 'D3', 'D4', 'S1', 'S2', 'S3']);
const UNI_RE = /\b(universitas|university|institut|politeknik|sekolah tinggi|akademi|stie|stikom|stikes|stik|uin|iain|poltek|college)\b/i;

function buildEducation(text, years) {
  let value = clean(text)
    .replace(/\b(tahun|thn?\.)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s:;,.|\-–—]+|[\s:;,.|\-–—]+$/g, '')
    .trim();
  const gradeMatch = value.match(/\b(IPK|GPA|Nilai(?:\s+Rata-rata)?)\s*[:=]?\s*([0-9.,]+\s*(?:\/\s*[0-9.,]+)?)/i);
  const grade = gradeMatch ? `${smartCase(gradeMatch[1])} ${gradeMatch[2].trim()}` : '';
  if (gradeMatch) value = value.replace(gradeMatch[0], ' ').replace(/\s+/g, ' ').replace(/[\s,;|\-–—]+$/g, '').trim();

  let majorMatch = value.match(/\b(?:jurusan|program studi|prodi|konsentrasi|peminatan)\s*[:：]?\s*([A-Za-zÀ-ÿ0-9 /&+-]{2,45})$/i);
  let major = majorMatch ? smartCase(majorMatch[1]) : '';
  if (majorMatch) value = value.replace(majorMatch[0], ' ').replace(/\s+/g, ' ').replace(/[\s,;|\-–—]+$/g, '').trim();

  const deg = parseDegreeToken(value);
  let degree = '';
  let school = '';
  if (deg) {
    degree = deg.degree;
    if (HIGHER_EDU.has(degree) || UNI_RE.test(value)) {
      let rest = value.replace(deg.raw, ' ').replace(/\s+/g, ' ').replace(/^[\s,;|\-–—]+|[\s,;|\-–—]+$/g, '').trim();
      const idx = rest.search(UNI_RE);
      if (idx > 0 && !major) {
        major = major || smartCase(rest.slice(0, idx).replace(/[\s,;|\-–—]+$/g, ''));
        school = rest.slice(idx).trim();
      } else if (idx === 0) {
        const parts = rest.split(/\s*[|]\s*|\s*,\s*|\s+-\s+|\s+–\s+|\s+—\s+/).map((p) => p.trim()).filter(Boolean);
        school = parts[0] || rest;
        if (parts.length > 1 && !major) major = smartCase(parts.slice(1).join(' '));
      } else {
        const parts = rest.split(/\s*[|]\s*|\s*,\s*|\s+-\s+|\s+–\s+|\s+—\s+/).map((p) => p.trim()).filter(Boolean);
        if (parts.length >= 2) {
          const uniPart = parts.find((p) => UNI_RE.test(p));
          if (uniPart) {
            school = uniPart;
            if (!major) major = smartCase(parts.filter((p) => p !== uniPart).join(' '));
          } else {
            school = smartCase(parts[0]);
            if (!major) major = smartCase(parts.slice(1).join(' '));
          }
        } else {
          school = rest;
        }
      }
      // Separate "Universitas X - Teknik Y" when university part still has trailing major.
      if (school && major && school.toLowerCase().includes(major.toLowerCase())) {
        school = school.replace(new RegExp(`[\\s,|–—-]*${major.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'), '').trim();
      }
      school = smartCase(school || rest);
    } else {
      // School-level education: keep full school name.
      school = smartCase(value.replace(/\s+/g, ' ').trim());
      if (!major) {
        const m2 = school.match(/\b(?:jurusan|program keahlian|kompetensi keahlian)\s+([A-Za-zÀ-ÿ0-9 /&+-]{2,45})$/i);
        if (m2) {
          major = smartCase(m2[1]);
          school = school.replace(m2[0], '').trim();
        }
      }
    }
  } else if (UNI_RE.test(value)) {
    let rest = value;
    const idx = rest.search(UNI_RE);
    if (idx > 0) {
      major = major || smartCase(rest.slice(0, idx).replace(/[\s,;|\-–—]+$/g, ''));
      school = rest.slice(idx).trim();
    } else {
      const parts = rest.split(/\s*[|]\s*|\s*,\s*|\s+-\s+|\s+–\s+|\s+—\s+/).map((p) => p.trim()).filter(Boolean);
      school = smartCase(parts[0] || rest);
      if (parts.length > 1 && !major) major = smartCase(parts.slice(1).join(' '));
    }
    school = smartCase(school);
  } else {
    school = smartCase(value);
  }

  const item = createNewItem('education');
  item.id = uid();
  item.degree = degree;
  item.major = major;
  item.school = school;
  item.startYear = years?.start || '';
  item.endYear = years?.end || '';
  item.grade = grade;
  return item;
}

function parseEducationItems(rawLines) {
  const items = [];
  let pending = [];
  let pendingYears = null;

  const pushPending = (years = null) => {
    if (pending.length) {
      items.push(buildEducation(pending.join(' '), years || pendingYears));
      pending = [];
      pendingYears = null;
    }
  };

  for (const line0 of rawLines) {
    const original = clean(line0);
    if (!original) continue;
    const numbered = /^\s*\d+[.)]/.test(original);
    const raw = stripBullet(original);
    if (!raw) continue;
    if (/^(formal|informal|non formal|non-formal|pendidikan formal|pendidikan informal)$/i.test(raw)) continue;
    const yr = parseYearRange(raw);
    let mainText = raw;
    if (yr) mainText = raw.replace(yr.raw, ' ');
    mainText = mainText
      .replace(/\s*[:;,|]\s*$/g, '')
      .replace(/\s+[-–—]\s*$/g, '')
      .replace(/^tahun\b/i, '')
      .replace(/^[\s:;,.|\-–—]+/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!mainText) {
      if (yr) pendingYears = yr;
      else pushPending();
      continue;
    }
    if (yr) {
      if (numbered && pending.length) pushPending();
      const text = pending.length ? [...pending, mainText].join(' ') : mainText;
      const years = yr.single && pendingYears && !pendingYears.single ? pendingYears : yr;
      items.push(buildEducation(text, years));
      pending = [];
      pendingYears = null;
    } else {
      if (numbered && pending.length) pushPending();
      pending.push(mainText);
      if (pending.length >= 4) pushPending();
    }
  }
  pushPending();
  return items;
}

function splitRoleCompany(text) {
  const value = clean(text);
  const di = value.match(/\s+(di|at|pada)\s+/i);
  if (di && di.index > 0) {
    const role = value.slice(0, di.index).trim();
    const company = value.slice(di.index + di[0].length).trim();
    if (role && company) return { role: smartCase(role), company: smartCase(company) };
  }
  const parts = value.split(/\s+[-–—]\s+|\s*\|\s*|\s*;\s*|,\s+/).map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    const companyIdx = parts.findIndex((p) => /(?:^|\s)(PT|CV|UD|PD|Tbk|Perusahaan|Group|Grup|Corp|Inc|Ltd|Bank|Yayasan|Dinas|Toko|Koperasi)\b/i.test(p));
    if (companyIdx > 0) {
      return { role: smartCase(parts.slice(0, companyIdx).join(' ')), company: smartCase(parts.slice(companyIdx).join(' ')) };
    }
    return { role: smartCase(parts[0]), company: smartCase(parts.slice(1).join(' ')) };
  }
  return { role: smartCase(value), company: '' };
}

function parseExperienceItems(rawLines) {
  const result = [];
  let current = null;
  let pendingYears = null;

  for (const line0 of rawLines) {
    const trimmed = clean(line0);
    if (!trimmed) continue;
    if (/^(demikian|atas perhatian|hormat\s+(saya|kami)\b|wassalamu|saya yang bertanda tangan)/i.test(trimmed) || /^\(.*\)$/.test(trimmed)) {
      current = null;
      continue;
    }
    if (detectHeading(trimmed)) continue;
    const isBullet = /^[-•●▪◦*]\s+/.test(trimmed);
    const numbered = /^\d+[.)]\s+/.test(trimmed);
    let raw = stripBullet(trimmed);
    if (!raw) continue;
    const yr = parseYearRange(raw);
    const hasCompanyWord = /(?:^|\s)(PT|CV|UD|PD|Tbk|Perusahaan|Group|Grup|Corp|Inc|Ltd|Bank|Koperasi|Yayasan|Dinas|Toko)\b/i.test(raw);
    const hasCompanyJoin = /\s+(di|at|pada)\s+/i.test(raw);

    if (current && (isBullet || (!numbered && !yr && !hasCompanyJoin && !hasCompanyWord && raw.length > 32))) {
      current.descLines.push(smartCase(raw));
      continue;
    }
    if (current && !numbered && !yr && !hasCompanyJoin && !hasCompanyWord) {
      current.descLines.push(smartCase(raw));
      continue;
    }

    let main = raw;
    if (yr) main = raw.replace(yr.raw, ' ');
    main = main
      .replace(/\s*[:;,|]\s*$/g, '')
      .replace(/\s+[-–—]\s*$/g, '')
      .replace(/^tahun\b/i, '')
      .replace(/^[\s:;,.|\-–—]+/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!main) {
      if (yr) {
        if (current && !current.startMonth) {
          current.startMonth = yr.start;
          current.endMonth = yr.end;
          current.current = yr.current;
        } else {
          pendingYears = yr;
        }
      }
      continue;
    }

    const split = splitRoleCompany(main);
    const item = createNewItem('experience');
    item.id = uid();
    item.role = split.role;
    item.company = split.company;
    item.startMonth = '';
    item.endMonth = '';
    item.current = false;
    const years = yr || pendingYears;
    if (years) {
      item.startMonth = years.start;
      item.endMonth = years.end;
      item.current = Boolean(years.current);
    }
    pendingYears = null;
    item._desc = [];
    item.descLines = item._desc;
    result.push(item);
    current = item;
  }

  return result.map((item) => {
    const desc = (item._desc || []).filter(Boolean).join('\n');
    return {
      id: item.id,
      role: item.role,
      company: item.company,
      location: '',
      startMonth: item.startMonth,
      endMonth: item.current ? '' : item.endMonth,
      current: item.current,
      description: desc.slice(0, 1200),
    };
  });
}

function addSkillList(target, text) {
  String(text || '')
    .split(/[,;|•·\n]|\s{2,}/)
    .map((part) => part.replace(/^[\s\-–—*]+/, '').replace(/^(dan|and)\s+/i, '').replace(/[.\s]+$/, '').trim())
    .filter((part) => part.length >= 2 && part.length <= 48 && !/^(keahlian|keterampilan|skills?|kompetensi)$/i.test(part))
    .forEach((part) => {
      const normalized = smartCase(part);
      if (!target.some((item) => item.toLowerCase() === normalized.toLowerCase()) && target.length < 24) target.push(normalized);
    });
}

function normalizeLanguageLevel(raw) {
  const value = String(raw || '').toLowerCase();
  if (/native|ibu|asli/.test(value)) return 'Native';
  if (/mahir|fluen|advanced|profesional|professional|excellent|sangat baik|aktif/.test(value)) return 'Mahir';
  if (/dasar|basic|beginner|pemula|elementary|pasif/.test(value)) return 'Dasar';
  if (/menengah|intermediate|conversational|baik|average|cukup/.test(value)) return 'Menengah';
  return '';
}

function parseLanguageSegment(target, segment) {
  const raw = clean(segment)
    .replace(/^\d+[.)]\s*/, '')
    .replace(/^[-•●▪◦*]\s*/, '')
    .replace(/^(bahasa|language)\s*:\s*/i, '')
    .trim();
  if (!raw) return;
  let name = raw;
  let level = '';
  const paren = raw.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (paren) {
    name = paren[1].trim();
    level = normalizeLanguageLevel(paren[2]);
  } else {
    const dash = raw.match(/^(.+?)\s*[-–—:]\s*([A-Za-z ]+)$/);
    if (dash && normalizeLanguageLevel(dash[2])) {
      name = dash[1].trim();
      level = normalizeLanguageLevel(dash[2]);
    } else if (/^(bahasa\s+)?(indonesia|inggris|jepang|korea|mandarin|arab|jerman|prancis|belanda|spanyol|jawa|sunda)\b/i.test(raw) && /native|mahir|menengah|dasar|fluent|aktif|pasif/i.test(raw)) {
      const lvl = raw.match(/native|mahir|menengah|dasar|fluent|aktif|pasif/i);
      name = raw.replace(lvl[0], '').replace(/[()\-–—:]/g, ' ').replace(/\s+/g, ' ').trim();
      level = normalizeLanguageLevel(lvl[0]);
    }
  }
  name = smartCase(name.replace(/^[-–—:]\s*/, '').trim());
  if (!name || name.length > 40) return;
  if (target.some((item) => item.name.toLowerCase() === name.toLowerCase())) return;
  target.push({ ...createNewItem('language'), id: uid(), name, level: level || 'Menengah' });
}

function parseCertificationLines(rawLines) {
  const result = [];
  for (const line0 of rawLines) {
    const raw = stripBullet(clean(line0));
    if (!raw) continue;
    let value = raw;
    let year = '';
    const years = [...value.matchAll(new RegExp(`\\b(${YEAR_TOKEN})\\b`, 'g'))];
    if (years.length) {
      year = years[years.length - 1][1];
      value = value.replace(years[years.length - 1][0], ' ').replace(/\s+/g, ' ').trim();
    }
    value = value.replace(/^[\s,;|–—-]+|[\s,;|–—-]+$/g, '').trim();
    if (!value) continue;
    const parts = value.split(/\s+[-–—]\s+|\s*\|\s*|\s*,\s*/).map((p) => p.trim()).filter(Boolean);
    let name = parts[0] || value;
    let issuer = parts.length > 1 ? parts.slice(1).join(', ') : '';
    if (!issuer) {
      const by = value.match(/\b(?:oleh|by|dari)\s+(.+)$/i);
      if (by) {
        issuer = by[1].trim();
        name = value.slice(0, by.index).trim();
      }
    }
    const item = { ...createNewItem('certification'), id: uid(), name: smartCase(name), issuer: smartCase(issuer), year };
    if (item.name && !result.some((c) => c.name.toLowerCase() === item.name.toLowerCase())) result.push(item);
  }
  return result;
}

/* ------------------------------------------------------------------ */
/* Main parser                                                         */
/* ------------------------------------------------------------------ */

export function parseResumeLines(rawLines, options = {}) {
  const lines = (rawLines || []).map((line) => normalizeLine(line));
  const nonEmpty = lines.map((line, index) => ({ line, index })).filter((item) => item.line);

  const cvMarkerIndex = nonEmpty.find((item) => isCvMarker(item.line) && item.index > 0)?.index ?? -1;
  const firstNonEmptyIndex = nonEmpty[0]?.index ?? 0;
  const cvMarkerAtStart = nonEmpty[0] && isCvMarker(nonEmpty[0].line) ? nonEmpty[0].index : -1;

  const coverStart = nonEmpty.find((item) => {
    if (cvMarkerIndex >= 0 && item.index >= cvMarkerIndex) return false;
    return isRecipientStart(item.line);
  })?.index;

  let coverResult = { cover: {}, hasCover: false };
  if (coverStart !== undefined && coverStart !== null) {
    const coverEnd = cvMarkerIndex > coverStart ? cvMarkerIndex : lines.length;
    coverResult = parseCoverSegment(lines.slice(coverStart, coverEnd));
  }

  /* ----- split CV sections ----- */
  const sections = { personal: [], summary: [], education: [], experience: [], skills: [], languages: [], certifications: [] };
  const before = [];
  let current = null;

  for (const line of lines) {
    if (!line) {
      if (current) sections[current].push('');
      continue;
    }
    const inlineSkill = line.match(/^(keahlian|skills|keterampilan|kompetensi)\s*[:：]\s*(.+)$/i);
    if (inlineSkill) {
      sections.skills.push(inlineSkill[2]);
      continue;
    }
    const inlineLang = line.match(/^(bahasa|languages?)\s*[:：]\s*(.+)$/i);
    if (inlineLang) {
      sections.languages.push(inlineLang[2]);
      continue;
    }
    // Closing statements and signatures belong to the letter, not to CV lists.
    if (current && (/^(demikian|atas perhatian|hormat\s+(saya|kami)\b|wassalamu|saya yang bertanda tangan)/i.test(line) || /^\(.*\)$/.test(line))) {
      current = null;
      continue;
    }
    const heading = detectHeading(line);
    if (heading) {
      current = heading;
      continue;
    }
    if (current) sections[current].push(line);
    else before.push(line);
  }

  /* ----- profile fields ----- */
  const base = createEmptyData();
  const profile = { ...base.profile, nationality: '' };
  let coverEducation = '';
  for (const { line } of nonEmpty) {
    const kv = parseKeyValue(line);
    if (!kv) continue;
    const key = kv.key.toLowerCase().replace(/[._]/g, ' ').replace(/\s+/g, ' ').trim();
    const value = kv.value.trim();
    if (!value) continue;

    if (/^(nama|nama lengkap|full ?name)$/.test(key)) {
      if (!/panggilan|sekolah|perusahaan|ayah|ibu|orang tua|instansi|kampus/.test(key)) profile.fullName = smartCase(value);
    } else if (key.includes('lahir')) {
      if (/tempat/.test(key) && !/tanggal|tgl/.test(key)) {
        profile.city = smartCase(value.replace(/[,.]/g, ' '));
      } else if (/tanggal|tgl/.test(key) && !/tempat/.test(key)) {
        const parsedDate = parseDateISO(value);
        if (parsedDate) profile.birthDate = parsedDate.iso;
      } else {
        const parsedBirth = parseBirthPlace(value);
        if (parsedBirth.birthDate) profile.birthDate = parsedBirth.birthDate;
        if (parsedBirth.city) profile.city = parsedBirth.city;
      }
    } else if (/^(alamat|alamat lengkap|alamat rumah|alamat domisili|domisili|address)$/.test(key)) {
      profile.address = normalizeAddress(value);
    } else if (key.includes('jenis kelamin') || key === 'kelamin' || key === 'gender') {
      const gender = normalizeGender(value);
      if (gender) profile.gender = gender;
    } else if (key === 'agama' || key === 'religion') {
      profile.religion = normalizeReligion(value);
    } else if ((key.includes('status') && /(perkawinan|pernikahan|kawin|marital)/.test(key)) || key === 'status') {
      profile.maritalStatus = normalizeMarital(value);
    } else if (key.includes('kewarganegaraan') || key.includes('kewanegaraan') || key.includes('nationality') || key.includes('warganegara')) {
      profile.nationality = normalizeNationality(value);
    } else if (/^(no ?(telp|telpon|telepon|hp)|nomor (tlp|telp|hp|telepon)|telepon|telp|phone|mobile|whatsapp|wa|kontak)$/.test(key)) {
      const phone = normalizePhone(value);
      if (phone) profile.phone = phone;
    } else if (key.includes('email') || key === 'e mail' || key.includes('surel')) {
      const email = value.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
      if (email) profile.email = email[0];
    } else if (key.includes('linkedin') || key.includes('portofolio') || key.includes('website')) {
      profile.linkedin = normalizeLinkedin(value);
    } else if (key.includes('kode pos') || key === 'postal code') {
      const postal = value.match(/\b\d{5}\b/);
      if (postal) profile.postalCode = postal[0];
    } else if (/^pendidikan( terakhir)?$/.test(key)) {
      coverEducation = value;
    }
  }

  // Fallback contact extraction.
  const fullText = nonEmpty.map((item) => item.line).join('\n');
  if (!profile.email) {
    const email = fullText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    if (email) profile.email = email[0];
  }
  if (!profile.linkedin) {
    const linkedin = fullText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/[^\s,;)]+/i);
    if (linkedin) profile.linkedin = normalizeLinkedin(linkedin[0]);
  }
  if (!profile.phone) {
    const phone = fullText.match(/(?:\+62|62|0)8[1-9][0-9\s\-]{6,14}\d/);
    if (phone) profile.phone = normalizePhone(phone[0]);
  }

  // Name fallback from signature or top lines.
  if (!profile.fullName) {
    const signature = nonEmpty.map((item) => item.line).find((line) => /^\((.{2,60})\)$/.test(line));
    if (signature) profile.fullName = smartCase(signature.replace(/^\(|\)$/g, '').trim());
  }
  let headlineFromTop = '';
  if (!profile.fullName || !profile.headline) {
    const candidates = before
      .filter((line) => line && !isRecipientStart(line) && !isGreetingLine(line) && !/[:：]/.test(line))
      .filter((line) => !isCvMarker(line) && !/^@|@|https?:\/\/|www\./i.test(line))
      .filter((line) => !/(?:\+62|62|0)8\d|linkedin\.com/i.test(line));
    const nameCandidate = candidates.find((line) => {
      const words = line.split(/\s+/);
      const letters = line.replace(/[^A-Za-z]/g, '');
      return letters.length >= 3 && words.length >= 2 && words.length <= 6 && line.length <= 45 && !/(Sidoarjo|Indonesia|Jl\.|Jalan|RT|RW)/i.test(line) && /^[A-Za-z][A-Za-z .,'()-]+$/.test(line);
    });
    if (!profile.fullName && nameCandidate) profile.fullName = smartCase(nameCandidate);
    const idx = nameCandidate ? candidates.indexOf(nameCandidate) : -1;
    if (idx >= 0) {
      const next = candidates.slice(idx + 1).find((line) => line.length >= 3 && line.length <= 60 && !looksLikePersonalKey(line.split(/\s+/)[0] || ''));
      if (next) headlineFromTop = smartCase(next);
    }
  }

  /* ----- summary ----- */
  const summaryText = clean(sections.summary.filter(Boolean).join(' ')).replace(/^[-•●▪◦*]\s*/, '');
  const summary = summaryText.slice(0, 900);

  /* ----- education ----- */
  const education = parseEducationItems(sections.education);
  if (coverEducation) {
    const deg = parseDegreeToken(coverEducation);
    if (deg) {
      const rest = clean(coverEducation.replace(deg.raw, ' ').replace(/^[\s,.:\-–—]+/g, ''));
      if (deg.degree && coverEducation) {
        const target = education.find((item) => item.degree === deg.degree && !item.major) || education.find((item) => item.degree === deg.degree);
        if (target && rest && !target.major) target.major = smartCase(rest);
        else if (!target && rest) {
          const item = createNewItem('education');
          item.id = uid();
          item.degree = deg.degree;
          item.major = smartCase(rest);
          education.push(item);
        }
      }
    }
  }

  /* ----- experience ----- */
  const experience = parseExperienceItems(sections.experience);
  // Sort newest first if years exist, keeping current jobs at the top.
  const scoreExp = (exp) => {
    if (exp.current) return 999999;
    const end = Number(exp.endMonth) || 0;
    const start = Number(exp.startMonth) || 0;
    return end * 10000 + start;
  };
  if (experience.length > 1) experience.sort((a, b) => scoreExp(b) - scoreExp(a));

  /* ----- skills ----- */
  const skills = [];
  for (const line of sections.skills) {
    if (!line) continue;
    const value = line.replace(/^\d+[.)]\s*/, '').replace(/^[-•●▪◦*]\s*/, '').replace(/^(keahlian|skills?|keterampilan|kompetensi)\s*[:：]\s*/i, '');
    addSkillList(skills, value);
  }

  /* ----- languages ----- */
  const languages = [];
  for (const line of sections.languages) {
    if (!line) continue;
    const cleaned = line.replace(/^\d+[.)]\s*/, '').replace(/^[-•●▪◦*]\s*/, '');
    cleaned.split(/[,;|•·]|\s{2,}/).forEach((segment) => parseLanguageSegment(languages, segment));
  }

  /* ----- certifications ----- */
  const certifications = parseCertificationLines(sections.certifications);

  /* ----- derived fields ----- */
  if (!profile.headline) {
    const latest = experience.find((exp) => exp.current) || experience[0];
    if (latest?.role) profile.headline = latest.role;
    else if (headlineFromTop) profile.headline = headlineFromTop;
    else if (education[0]) profile.headline = clean([education[0].degree, education[0].major].filter(Boolean).join(' ')) || education[0].school;
  }
  if (profile.city && !coverResult.cover.city) coverResult.cover.city = profile.city;

  const hasSections =
    education.length > 0 ||
    experience.length > 0 ||
    skills.length > 0 ||
    languages.length > 0 ||
    certifications.length > 0 ||
    Boolean(summary);
  const cvMarker = cvMarkerIndex >= 0 || cvMarkerAtStart >= 0 || before.some((line) => isCvMarker(line));
  const hasCv = cvMarker || hasSections;
  const hasCover = Boolean(coverResult.hasCover);
  const nameFound = Boolean(profile.fullName);

  // Profile fields that belong to a CV when there is no explicit CV marker.
  const profileFieldCount = [
    profile.fullName,
    profile.email,
    profile.phone,
    profile.address,
    profile.birthDate,
    profile.gender,
    profile.maritalStatus,
    profile.religion,
    profile.nationality,
    profile.linkedin,
    profile.city,
    profile.headline,
  ].filter(Boolean).length;

  const hasAnyData = hasCv || hasCover || profileFieldCount > 0 || Boolean(options.photo);
  void firstNonEmptyIndex;

  const data = createEmptyData();
  data.profile = {
    ...data.profile,
    ...profile,
    photo: options.photo || '',
    fullName: profile.fullName || '',
    headline: profile.headline || '',
    nationality: profile.nationality || '',
  };
  data.summary = summary;
  data.education = education;
  data.experience = experience;
  data.skills = skills;
  data.languages = languages;
  data.certifications = certifications;
  data.cover = {
    ...data.cover,
    ...Object.fromEntries(Object.entries(coverResult.cover || {}).filter(([, value]) => Boolean(value))),
  };
  if (!data.cover.date) data.cover.date = todayISO();

  const stats = {
    profileFields: profileFieldCount,
    education: education.length,
    experience: experience.length,
    skills: skills.length,
    languages: languages.length,
    certifications: certifications.length,
    hasCover,
    hasCv,
    hasPhoto: Boolean(options.photo),
  };

  return {
    ...data,
    hasCv: hasCv || (!hasCover && nameFound),
    hasCover,
    hasPhoto: Boolean(options.photo),
    hasAnyData,
    stats,
    source: options.source || '',
    fileName: options.fileName || '',
  };
}
