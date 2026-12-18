import { lowerFirst, splitLines } from './helpers';

/**
 * Compose a natural Indonesian cover letter draft from the profile data.
 * It is a deterministic template (no AI service), so it works offline.
 */
export function generateCoverDraft(data) {
  const profile = data.profile || {};
  const cover = data.cover || {};
  const education = (data.education || []).filter((e) => e.degree || e.school || e.major);
  const experience = (data.experience || []).filter((e) => e.role || e.company);
  const skills = (data.skills || []).map((s) => String(s).trim()).filter(Boolean);

  const position = (cover.position || '').trim();
  const company = (cover.company || '').trim();
  const positionLabel = position || 'posisi yang Bapak/Ibu tawarkan';
  const companyLabel = company || 'perusahaan Bapak/Ibu';

  const edu = education[0];
  const exp = experience[0];

  const eduProgram = edu ? [edu.degree, edu.major].filter(Boolean).join(' ').trim() : '';
  const eduPhrase = edu
    ? [eduProgram, edu.school].filter(Boolean).join(' dari ')
    : '';

  let opening = '';
  if (exp?.role) {
    const expText = `sebagai ${exp.role}${exp.company ? ` di ${exp.company}` : ''}`;
    if (eduPhrase) {
      opening = `Saya merupakan lulusan ${eduPhrase}. ${
        exp.current ? 'Saat ini saya bekerja' : 'Sebelumnya saya bekerja'
      } ${expText}.`;
    } else {
      opening = `Saya memiliki pengalaman bekerja ${expText}.`;
    }
  } else if (eduPhrase) {
    opening = `Saya merupakan lulusan ${eduPhrase} yang memiliki minat besar untuk berkembang di bidang ini.`;
  } else {
    opening = 'Saya memiliki semangat belajar yang tinggi dan siap memberikan kontribusi terbaik untuk tim Bapak/Ibu.';
  }

  const firstParagraph = `${opening} Melalui surat ini, saya mengajukan lamaran untuk posisi ${positionLabel} di ${companyLabel}.`;

  const highlights = exp?.description ? splitLines(exp.description) : [];
  let secondParagraph = 'Saya terbiasa bekerja secara teliti, disiplin, dan mampu bekerja sama dalam tim.';
  if (highlights.length) {
    const first = lowerFirst(highlights[0].replace(/[.!?]+$/, ''));
    secondParagraph = `Salah satu tanggung jawab saya adalah ${first}.`;
  }
  if (skills.length) {
    const top = skills.slice(0, 3);
    const skillText = top.length > 1 ? `${top.slice(0, -1).join(', ')}, dan ${top[top.length - 1]}` : top[0];
    secondParagraph += ` Saya juga menguasai ${skillText}.`;
  }
  secondParagraph += ' Saya percaya kombinasi pengalaman dan keterampilan ini dapat membantu perusahaan mencapai target.';

  const thirdParagraph = `Saya yakin pengalaman dan keterampilan yang saya miliki dapat memberikan kontribusi positif bagi ${companyLabel}. Saya bersedia mengikuti proses seleksi dan wawancara sesuai jadwal yang Bapak/Ibu tentukan.`;

  const fourthParagraph =
    'Demikian surat lamaran ini saya sampaikan. Terima kasih atas waktu dan perhatian Bapak/Ibu. Saya berharap dapat segera bertemu untuk menjelaskan kemampuan saya lebih lanjut.';

  const body = [firstParagraph, secondParagraph, thirdParagraph, fourthParagraph].join('\n\n');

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
