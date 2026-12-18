import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
import { downloadBlob, formatAddress, formatBirthDate, formatDateLong, formatPeriod, formatYearRange, splitLines, splitParagraphs, slugify } from './helpers';

const INK = '1F2430';
const MUTED = '5B6475';
const SOFT = '7A8294';

const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const NO_BORDERS = {
  top: NO_BORDER,
  bottom: NO_BORDER,
  left: NO_BORDER,
  right: NO_BORDER,
  insideHorizontal: NO_BORDER,
  insideVertical: NO_BORDER,
};
const ZERO_MARGINS = { marginUnitType: WidthType.DXA, top: 0, bottom: 0, left: 0, right: 0 };

const clean = (value) => String(value ?? '').trim();

function resolveFont(data) {
  const template = data.settings?.template;
  if (template === 'generik') return 'Times New Roman';
  switch (data.settings?.font) {
    case 'serif':
      return 'Georgia';
    case 'inter':
      return 'Arial';
    default:
      return 'Calibri';
  }
}

function resolveAccent(data) {
  const template = data.settings?.template;
  if (template === 'generik') return '111111';
  const accent = String(data.settings?.accent || '#1E3A5F').replace('#', '').toUpperCase();
  return /^[0-9A-F]{6}$/.test(accent) ? accent : '1E3A5F';
}

function buildContext(data) {
  const template = data.settings?.template;
  const isClassic = template === 'generik';
  return {
    font: resolveFont(data),
    accent: resolveAccent(data),
    isClassic,
    size: isClassic ? 23 : 21,
    small: isClassic ? 20 : 18,
    heading: isClassic ? 24 : 23,
    line: isClassic ? 300 : 280,
  };
}

/* ------------------------------------------------------------------ */
/* Photos                                                              */
/* ------------------------------------------------------------------ */

async function fetchPhotoBytes(photo) {
  const src = clean(photo);
  if (!src) return null;
  try {
    const response = await fetch(src);
    if (!response.ok) return null;
    const blob = await response.blob();
    const buffer = await blob.arrayBuffer();
    const mime = blob.type || '';
    const isPng = mime.includes('png') || /^data:image\/png/i.test(src) || /\.png(\?|$)/i.test(src);
    let width = 0;
    let height = 0;
    try {
      if (typeof createImageBitmap === 'function') {
        const bitmap = await createImageBitmap(blob);
        width = bitmap.width;
        height = bitmap.height;
        bitmap.close?.();
      }
    } catch {
      width = 0;
      height = 0;
    }
    if (!width || !height) {
      width = 100;
      height = 125;
    }
    const boxW = 92;
    const boxH = 112;
    const ratio = Math.min(boxW / width, boxH / height, 1);
    return {
      data: new Uint8Array(buffer),
      type: isPng ? 'png' : 'jpg',
      width: Math.max(1, Math.round(width * ratio)),
      height: Math.max(1, Math.round(height * ratio)),
    };
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* DOCX building blocks                                                */
/* ------------------------------------------------------------------ */

function textRun(text, ctx, extra = {}) {
  return new TextRun({ text: String(text ?? ''), font: ctx.font, size: ctx.size, color: INK, ...extra });
}

function paragraph(runs, options = {}) {
  const opts = {
    spacing: { after: options.after ?? 100, before: options.before ?? 0, line: options.line ?? 280 },
    alignment: options.alignment,
    children: Array.isArray(runs) ? runs : [runs],
  };
  if (options.bullet) opts.bullet = { level: 0 };
  if (options.border) opts.border = options.border;
  if (options.keepNext) opts.keepNext = true;
  return new Paragraph(opts);
}

function spacer(after = 60) {
  return new Paragraph({
    spacing: { after, before: 0, line: 80 },
    children: [new TextRun({ text: '', size: 2, font: 'Calibri' })],
  });
}

function sectionHeading(text, ctx) {
  return new Paragraph({
    spacing: { before: 220, after: 110, line: 240 },
    keepNext: true,
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: ctx.accent, space: 4 } },
    children: [
      new TextRun({
        text: clean(text).toUpperCase(),
        bold: true,
        font: ctx.font,
        size: ctx.heading,
        color: ctx.accent,
        characterSpacing: 20,
      }),
    ],
  });
}

function twoColumnTable(leftChildren, rightChildren, widths = [78, 22], cantSplit = false) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: NO_BORDERS,
    margins: ZERO_MARGINS,
    rows: [
      new TableRow({
        cantSplit,
        children: [
          new TableCell({
            width: { size: widths[0], type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            margins: ZERO_MARGINS,
            children: leftChildren.length ? leftChildren : [spacer(0)],
          }),
          new TableCell({
            width: { size: widths[1], type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            margins: ZERO_MARGINS,
            verticalAlign: VerticalAlign.TOP,
            children: rightChildren.length ? rightChildren : [spacer(0)],
          }),
        ],
      }),
    ],
  });
}

function contactList(profile) {
  const items = [];
  const phone = clean(profile.phone);
  const email = clean(profile.email);
  const address = formatAddress(profile);
  const linkedin = clean(profile.linkedin).replace(/^https?:\/\//i, '');
  if (phone) items.push(phone);
  if (email) items.push(email);
  if (address) items.push(address);
  if (linkedin) items.push(linkedin);
  return items;
}

function buildHeader(data, ctx, photo) {
  const profile = data.profile || {};
  const contacts = contactList(profile);
  const fullName = clean(profile.fullName) || 'Nama Lengkap';
  const nameChildren = [
    paragraph([textRun(fullName, ctx, { bold: true, size: ctx.isClassic ? 40 : 44, color: INK })], { after: 30, line: 240 }),
  ];
  if (clean(profile.headline)) {
    nameChildren.push(
      paragraph([textRun(profile.headline, ctx, { bold: true, size: ctx.isClassic ? 22 : 24, color: ctx.accent })], { after: 40, line: 240 })
    );
  }
  if (contacts.length) {
    nameChildren.push(
      paragraph([textRun(contacts.join('  |  '), ctx, { size: ctx.small, color: MUTED })], { after: 60, line: 240 })
    );
  }

  let headerChildren;
  if (photo) {
    headerChildren = [
      twoColumnTable(
        nameChildren,
        [
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { after: 0, line: 240 },
            children: [
              new ImageRun({
                type: photo.type,
                data: photo.data,
                transformation: { width: photo.width, height: photo.height },
                altText: { name: 'Foto profil', description: clean(profile.fullName) ? `Foto ${profile.fullName}` : 'Foto profil' },
              }),
            ],
          }),
        ],
        [80, 20],
        true
      ),
      spacer(60),
    ];
  } else {
    headerChildren = nameChildren;
  }

  return [
    ...headerChildren,
    new Paragraph({
      spacing: { before: 40, after: 140, line: 120 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: ctx.accent, space: 1 } },
      children: [new TextRun({ text: '', size: 2 })],
    }),
  ];
}

function buildExperience(experience, ctx) {
  const children = [];
  experience.forEach((exp) => {
    const period = formatPeriod(exp.startMonth, exp.endMonth, exp.current);
    const left = [
      paragraph([textRun(clean(exp.role) || 'Posisi', ctx, { bold: true, size: ctx.size + 1, color: INK })], { after: 20, line: 250 }),
    ];
    const company = [clean(exp.company), clean(exp.location)].filter(Boolean).join(' · ');
    if (company) {
      left.push(paragraph([textRun(company, ctx, { bold: true, size: ctx.small, color: ctx.accent })], { after: 40, line: 250 }));
    }
    splitLines(exp.description).forEach((line) => {
      left.push(
        paragraph([textRun(line, ctx, { size: ctx.size, color: '333A48' })], { bullet: true, after: 30, line: 260 })
      );
    });
    const right = period
      ? [paragraph([textRun(period, ctx, { size: ctx.small, color: MUTED })], { alignment: AlignmentType.RIGHT, after: 0, line: 250 })]
      : [];
    children.push(twoColumnTable(left, right, [78, 22], true));
    children.push(spacer(80));
  });
  return children;
}

function buildEducation(education, ctx) {
  const children = [];
  education.forEach((edu) => {
    const period = formatYearRange(edu.startYear, edu.endYear);
    const title = [clean(edu.degree), clean(edu.major)].filter(Boolean).join(' ') || 'Pendidikan';
    const left = [
      paragraph([textRun(title, ctx, { bold: true, size: ctx.size + 1, color: INK })], { after: 20, line: 250 }),
    ];
    const sub = [clean(edu.school), clean(edu.grade)].filter(Boolean).join(' · ');
    if (sub) left.push(paragraph([textRun(sub, ctx, { size: ctx.small, color: MUTED })], { after: 20, line: 250 }));
    if (clean(edu.description)) {
      left.push(paragraph([textRun(edu.description, ctx, { size: ctx.size, color: '333A48' })], { after: 20, line: 260 }));
    }
    const right = period
      ? [paragraph([textRun(period, ctx, { size: ctx.small, color: MUTED })], { alignment: AlignmentType.RIGHT, after: 0, line: 250 })]
      : [];
    children.push(twoColumnTable(left, right, [78, 22], true));
    children.push(spacer(80));
  });
  return children;
}

function buildCertifications(certs, ctx) {
  const children = [];
  certs.forEach((cert) => {
    const left = [
      paragraph([textRun(clean(cert.name) || 'Sertifikasi', ctx, { bold: true, size: ctx.size + 1, color: INK })], { after: 10, line: 250 }),
    ];
    if (clean(cert.issuer)) left.push(paragraph([textRun(cert.issuer, ctx, { size: ctx.small, color: MUTED })], { after: 20, line: 250 }));
    const right = clean(cert.year)
      ? [paragraph([textRun(cert.year, ctx, { size: ctx.small, color: MUTED })], { alignment: AlignmentType.RIGHT, after: 0, line: 250 })]
      : [];
    children.push(twoColumnTable(left, right, [82, 18], true));
    children.push(spacer(60));
  });
  return children;
}

/* ------------------------------------------------------------------ */
/* CV document                                                         */
/* ------------------------------------------------------------------ */

async function buildCvChildren(data, ctx, photo) {
  const profile = data.profile || {};
  const children = [...buildHeader(data, ctx, photo)];

  if (clean(data.summary)) {
    children.push(sectionHeading('Profil Singkat', ctx));
    children.push(paragraph([textRun(data.summary, ctx, { color: '333A48' })], { after: 100, line: ctx.line }));
  }

  const experience = (data.experience || []).filter((item) => clean(item.role) || clean(item.company));
  if (experience.length) {
    children.push(sectionHeading('Pengalaman Kerja', ctx));
    children.push(...buildExperience(experience, ctx));
  }

  const education = (data.education || []).filter((item) => clean(item.degree) || clean(item.major) || clean(item.school));
  if (education.length) {
    children.push(sectionHeading('Pendidikan', ctx));
    children.push(...buildEducation(education, ctx));
  }

  const skills = (data.skills || []).map(clean).filter(Boolean);
  if (skills.length) {
    children.push(sectionHeading('Keahlian', ctx));
    children.push(paragraph([textRun(skills.join('   •   '), ctx, { color: '333A48' })], { after: 100, line: ctx.line }));
  }

  const languages = (data.languages || []).filter((item) => clean(item.name));
  if (languages.length) {
    children.push(sectionHeading('Bahasa', ctx));
    children.push(
      paragraph(
        [textRun(languages.map((lang) => `${clean(lang.name)}${clean(lang.level) ? ` (${clean(lang.level)})` : ''}`).join('   •   '), ctx, { color: '333A48' })],
        { after: 100, line: ctx.line }
      )
    );
  }

  const certs = (data.certifications || []).filter((item) => clean(item.name) || clean(item.issuer));
  if (certs.length) {
    children.push(sectionHeading('Sertifikasi & Pelatihan', ctx));
    children.push(...buildCertifications(certs, ctx));
  }

  return children;
}

/* ------------------------------------------------------------------ */
/* Cover letter document                                               */
/* ------------------------------------------------------------------ */

async function buildCoverChildren(data, ctx, photo) {
  const profile = data.profile || {};
  const cover = data.cover || {};
  const children = [...buildHeader(data, ctx, photo)];

  const placeDate = [clean(cover.city), formatDateLong(cover.date)].filter(Boolean).join(', ');
  if (placeDate) {
    children.push(paragraph([textRun(placeDate, ctx, { color: MUTED })], { alignment: AlignmentType.RIGHT, after: 140, line: 260 }));
  }

  const recipientName = clean(cover.recipientName);
  const recipientLines = [recipientName || 'Bapak/Ibu Pimpinan'];
  if (recipientName && clean(cover.recipientTitle)) recipientLines.push(clean(cover.recipientTitle));
  if (clean(cover.company)) recipientLines.push(clean(cover.company));
  splitLines(cover.companyAddress).forEach((line) => recipientLines.push(line));

  children.push(paragraph([textRun('Kepada Yth.', ctx)], { after: 20, line: 270 }));
  recipientLines.forEach((line, index) => {
    children.push(
      paragraph([textRun(line, ctx, index === recipientLines.length - 1 ? { bold: true } : {})], {
        after: index === recipientLines.length - 1 ? 160 : 10,
        line: 265,
      })
    );
  });

  if (clean(cover.subject)) {
    children.push(
      paragraph([textRun('Hal:', ctx, { bold: true }), textRun(` ${clean(cover.subject)}`, ctx, { bold: true, color: ctx.accent })], {
        after: 140,
        line: 265,
      })
    );
  }

  if (clean(cover.greeting)) {
    splitLines(cover.greeting.replace(/\n+/g, '\n')).forEach((line) => {
      children.push(paragraph([textRun(line, ctx)], { after: 20, line: 270 }));
    });
    children.push(spacer(80));
  }

  const paragraphs = splitParagraphs(cover.body);
  if (paragraphs.length) {
    paragraphs.forEach((text) => {
      children.push(paragraph([textRun(text, ctx, { color: '2C3342' })], { alignment: AlignmentType.JUSTIFIED, after: 140, line: 300 }));
    });
  } else {
    children.push(paragraph([textRun('Tulis isi surat lamaran di editor Lamarin.', ctx, { color: SOFT, italics: true })], { after: 140 }));
  }

  const closing = clean(cover.closing) || 'Hormat saya,';
  children.push(paragraph([textRun(closing, ctx)], { before: 100, after: 60, line: 270, keepNext: true }));
  children.push(spacer(700));

  const name = clean(profile.fullName) || 'Nama Lengkap';
  children.push(
    paragraph([textRun(name, ctx, { bold: true })], {
      after: 40,
      line: 260,
      border: ctx.isClassic ? { top: { style: BorderStyle.SINGLE, size: 4, color: '111111', space: 2 } } : undefined,
    })
  );

  return children;
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

export async function downloadDocx(data, docType, title = 'Dokumen') {
  const ctx = buildContext(data);
  const template = data.settings?.template;
  const hidesPhoto = template === 'minimalis' || template === 'eksekutif';
  const photo = hidesPhoto ? null : await fetchPhotoBytes(data.profile?.photo);
  const isCover = docType === 'cover';

  const children = isCover ? await buildCoverChildren(data, ctx, photo) : await buildCvChildren(data, ctx, photo);
  const margins = ctx.isClassic
    ? { top: 1200, right: 1440, bottom: 1134, left: 1440 }
    : { top: 1020, right: 1080, bottom: 1020, left: 1080 };

  const doc = new Document({
    creator: 'Lamarin',
    title: title || (isCover ? 'Surat Lamaran' : 'CV'),
    description: isCover ? 'Surat lamaran kerja dibuat dengan Lamarin' : 'Curriculum vitae dibuat dengan Lamarin',
    styles: {
      default: {
        document: {
          run: { font: ctx.font, size: ctx.size, color: INK },
          paragraph: { spacing: { line: ctx.line, after: 100 } },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: margins,
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = `${slugify(title, isCover ? 'surat-lamaran' : 'cv')}.docx`;
  downloadBlob(blob, filename, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  return { filename, size: blob.size };
}
