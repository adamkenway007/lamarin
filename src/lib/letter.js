import { lowerFirst, splitLines } from './helpers';

export const DRAFT_VERSIONS = [
  { id: 'formal', name: 'Formal', desc: 'Bahasa sopan dan lengkap, cocok untuk instansi dan perusahaan.' },
  { id: 'ringkas', name: 'Ringkas', desc: 'Tiga paragraf padat, langsung ke inti lamaran.' },
  { id: 'percaya-diri', name: 'Percaya diri', desc: 'Menyoroti pengalaman dan kontribusi yang bisa diberikan.' },
  { id: 'hangat', name: 'Hangat', desc: 'Nada ramah dan rendah hati, tetap profesional.' },
];

const DEGREE_RANK = {
  S3: 9,
  S2: 8,
  S1: 7,
  D4: 6,
  D3: 5,
  D2: 4,
  D1: 3,
  SMA: 2,
  SMK: 2,
  MA: 2,
  MTs: 1,
  SMP: 1,
  SD: 0,
  MI: 0,
};

function pickTopEducation(education) {
  if (!education.length) return null;
  let best = education[0];
  let bestRank = NUMBER_RANK(best);
  education.forEach((item) => {
    const rank = NUMBER_RANK(item);
    if (rank > bestRank) {
      best = item;
      bestRank = rank;
    }
  });
  return best;
}

function NUMBER_RANK(edu) {
  const key = String(edu?.degree || '').trim().toUpperCase();
  return Object.prototype.hasOwnProperty.call(DEGREE_RANK, key) ? DEGREE_RANK[key] : 1;
}

function educationLabel(edu) {
  if (!edu) return '';
  const degree = String(edu.degree || '').trim();
  const major = String(edu.major || '').trim();
  const school = String(edu.school || '').trim();
  const program = [degree, major].filter(Boolean).join(' ');
  if (degree && school) {
    const schoolStartsDegree = school.toLowerCase().startsWith(`${degree.toLowerCase()} `) || school.toLowerCase() === degree.toLowerCase();
    if (schoolStartsDegree) return major ? `${major} ${school}` : school;
  }
  if (program && school) return `${program} dari ${school}`;
  return program || school || '';
}

function joinSkills(skills) {
  const top = skills.slice(0, 3);
  if (!top.length) return '';
  if (top.length === 1) return top[0];
  return `${top.slice(0, -1).join(', ')}, dan ${top[top.length - 1]}`;
}

function firstResponsibility(exp) {
  const highlights = exp?.description ? splitLines(exp.description) : [];
  if (!highlights.length) return '';
  return lowerFirst(highlights[0].replace(/[.!?]+$/, '').trim());
}

/**
 * Compose a natural Indonesian cover letter draft from the profile data.
 * It is a deterministic template (no AI service), so it works offline.
 * `version` picks one of DRAFT_VERSIONS: formal, ringkas, percaya-diri, hangat.
 */
export function generateCoverDraft(data, version = 'formal') {
  const profile = data.profile || {};
  const cover = data.cover || {};
  const education = (data.education || []).filter((e) => e.degree || e.school || e.major);
  const experience = (data.experience || []).filter((e) => e.role || e.company);
  const skills = (data.skills || []).map((s) => String(s).trim()).filter(Boolean);

  const position = (cover.position || '').trim();
  const company = (cover.company || '').trim();
  const positionPhrase = position ? `posisi ${position}` : 'posisi yang Bapak/Ibu tawarkan';
  const companyPhrase = company || 'perusahaan Bapak/Ibu';

  const edu = pickTopEducation(education);
  const eduLabel = educationLabel(edu);
  const exp = experience[0];
  const expText = exp ? [exp.role, exp.company ? `di ${exp.company}` : ''].filter(Boolean).join(' ') : '';
  const expWithPrefix = expText ? `sebagai ${expText}` : '';
  const responsibility = firstResponsibility(exp);
  const skillText = joinSkills(skills);
  const workStatus = exp?.current ? 'saat ini' : 'sebelumnya';

  let paragraphs;

  if (version === 'ringkas') {
    const p1 = `Melalui surat ini, saya mengajukan lamaran untuk ${positionPhrase} di ${companyPhrase}. ${
      eduLabel ? `Latar belakang pendidikan ${eduLabel}` : 'Bekal pendidikan yang dimiliki'
    }${expText ? ` serta pengalaman ${expText}` : ''} menjadi dasar utama lamaran ini.`;
    const p2Parts = [];
    if (responsibility) p2Parts.push(`Tanggung jawab utama ${workStatus === 'saat ini' ? 'yang sedang dijalani' : 'yang pernah diemban'} mencakup ${responsibility}.`);
    if (skillText) p2Parts.push(`Keahlian ${skillText} mendukung kinerja tersebut.`);
    if (!p2Parts.length) p2Parts.push('Ketelitian, kedisiplinan, dan kerja sama tim menjadi bekal untuk mendukung target perusahaan.');
    const p2 = p2Parts.join(' ');
    const p3 = `Besar harapan mendapat kesempatan wawancara untuk menjelaskan kemampuan lebih lanjut. Terima kasih atas perhatian Bapak/Ibu.`;
    paragraphs = [p1, p2, p3];
  } else if (version === 'percaya-diri') {
    const p1 = `Saya mengajukan lamaran untuk ${positionPhrase} di ${companyPhrase} dengan bekal ${expText ? `pengalaman ${expText}` : 'pengalaman kerja yang relevan'}${
      eduLabel ? ` serta pendidikan ${eduLabel}` : ''
    }.`;
    const p2Parts = [];
    if (responsibility) p2Parts.push(`Selama bekerja, ${responsibility} menjadi salah satu tanggung jawab utama.`);
    else p2Parts.push('Ketelitian dan kedisiplinan menjadi ciri kerja yang konsisten dijaga.');
    if (skillText) p2Parts.push(`Keahlian ${skillText} siap diterapkan untuk mendukung target perusahaan.`);
    const p2 = p2Parts.join(' ');
    const p3 = `Kombinasi pengalaman lapangan dan keterampilan tersebut diyakini mampu memberikan kontribusi nyata bagi ${companyPhrase}. Proses seleksi dan wawancara sesuai jadwal yang Bapak/Ibu tentukan siap diikuti.`;
    const p4 = `Kesempatan wawancara akan menjadi ajang untuk menunjukkan kemampuan secara langsung. Terima kasih atas perhatian Bapak/Ibu.`;
    paragraphs = [p1, p2, p3, p4];
  } else if (version === 'hangat') {
    const p1 = `Dengan rendah hati, saya mengajukan lamaran untuk ${positionPhrase} di ${companyPhrase}. ${
      eduLabel ? `Sebagai lulusan ${eduLabel}` : 'Berbekal pendidikan yang relevan'
    }${expText ? ` dengan pengalaman ${expText}` : ''}, saya tertarik untuk tumbuh bersama perusahaan Bapak/Ibu.`;
    const p2Parts = [];
    if (responsibility) p2Parts.push(`Pengalaman kerja ${exp?.current ? 'saat ini' : 'sebelumnya'} mengajarkan pentingnya ${responsibility}.`);
    if (skillText) p2Parts.push(`Keahlian ${skillText} menjadi bekal yang senantiasa dikembangkan.`);
    if (!p2Parts.length) p2Parts.push('Ketelitian, kedisiplinan, dan kerja sama tim menjadi kebiasaan kerja yang terus dikembangkan.');
    const p2 = p2Parts.join(' ');
    const p3 = `Besar harapan diberi kesempatan untuk menunjukkan semangat dan kemampuan di ${companyPhrase}. Terima kasih telah meluangkan waktu membaca surat ini.`;
    paragraphs = [p1, p2, p3];
  } else {
    // formal (default)
    let opening;
    if (exp && eduLabel) {
      opening = `Sebagai lulusan ${eduLabel}, ${workStatus} saya bekerja ${expWithPrefix}.`;
    } else if (exp) {
      opening = `Pengalaman ${expText} menjadi bekal utama yang saya miliki.`;
    } else if (eduLabel) {
      opening = `Sebagai lulusan ${eduLabel}, saya memiliki minat besar untuk berkembang di bidang ini.`;
    } else {
      opening = 'Semangat belajar yang tinggi menjadi bekal saya untuk memberikan kontribusi terbaik bagi tim Bapak/Ibu.';
    }
    const p1 = `${opening} Melalui surat ini, saya mengajukan lamaran untuk ${positionPhrase} di ${companyPhrase}.`;

    const p2Parts = [];
    if (responsibility) {
      p2Parts.push(`Salah satu tanggung jawab yang pernah saya emban adalah ${responsibility}.`);
    } else {
      p2Parts.push('Ketelitian, kedisiplinan, dan kerja sama tim menjadi kebiasaan kerja yang saya jaga.');
    }
    if (skillText) p2Parts.push(`Keahlian ${skillText} turut menunjang kinerja di lapangan.`);
    p2Parts.push('Kombinasi pengalaman dan keterampilan tersebut diyakini dapat membantu perusahaan mencapai target.');
    const p2 = p2Parts.join(' ');

    const p3 = `Pengalaman dan keterampilan tersebut diharapkan dapat memberikan kontribusi positif bagi ${companyPhrase}. Proses seleksi dan wawancara sesuai jadwal yang Bapak/Ibu tentukan siap saya ikuti.`;
    const p4 = `Demikian surat lamaran ini saya sampaikan. Terima kasih atas waktu dan perhatian Bapak/Ibu. Besar harapan dapat segera bertemu untuk menjelaskan kemampuan lebih lanjut.`;
    paragraphs = [p1, p2, p3, p4];
  }

  const body = paragraphs.join('\n\n');

  let subject = (cover.subject || '').trim();
  if (!subject) {
    subject = position
      ? `Permohonan Lamaran Pekerjaan sebagai ${position}`
      : 'Permohonan Lamaran Pekerjaan';
  }

  let greeting = (cover.greeting || '').trim();
  if (!greeting) {
    greeting = cover.recipientName?.trim() ? `Yth. ${cover.recipientName.trim()},` : 'Dengan hormat,';
  }

  const closing = (cover.closing || '').trim() || 'Hormat saya,';

  return { body, subject, greeting, closing };
}
