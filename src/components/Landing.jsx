import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Download,
  Eye,
  LayoutTemplate,
  Mail,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { Logo } from './ui';
import DocPage from './Documents';
import { TEMPLATES, createSampleData } from '../data/sample';

const SHOWCASE = createSampleData();

const HERO_CV = {
  ...SHOWCASE,
  settings: { ...SHOWCASE.settings, template: 'profesional', accent: '#1E3A5F', font: 'jakarta', density: 'normal' },
};

const HERO_COVER = {
  ...SHOWCASE,
  settings: { ...SHOWCASE.settings, template: 'modern', accent: '#4F46E5', font: 'jakarta', density: 'normal' },
};

const GALLERY_DOCS = Object.fromEntries(
  TEMPLATES.map((template) => [
    template.id,
    {
      ...SHOWCASE,
      settings: { ...SHOWCASE.settings, template: template.id, accent: template.accent, font: template.font || 'jakarta', density: 'normal' },
    },
  ])
);

const FEATURES = [
  {
    icon: Eye,
    tone: 'violet',
    title: 'Pratinjau langsung',
    desc: 'Setiap ketikan langsung tampil di halaman A4. Kamu tidak perlu klik simpan untuk melihat hasilnya.',
  },
  {
    icon: LayoutTemplate,
    tone: 'lime',
    title: 'Delapan template, font per bagian',
    desc: 'Profesional, Modern, Minimalis, Kreatif, Generik, Eksekutif, Klasik, dan Karir. Atur posisi foto, rata tanda tangan, serta jenis dan ukuran font tiap bagian.',
  },
  {
    icon: Mail,
    tone: 'coral',
    title: 'CV + surat lamaran',
    desc: 'Buat dua dokumen dari data yang sama, lengkap dengan empat versi draf surat otomatis. Bisa diunduh terpisah atau dalam satu paket 2 halaman.',
  },
  {
    icon: Download,
    tone: 'sky',
    title: 'Unduh PDF & DOCX',
    desc: 'PDF A4 langsung jadi untuk dikirim, atau DOCX yang bisa diedit di Word, WPS, dan Google Docs.',
  },
  {
    icon: Upload,
    tone: 'amber',
    title: 'Unggah CV lama',
    desc: 'Punya file .docx atau .pdf? Teks dan foto dibaca otomatis untuk mengisi formulir, lalu bisa diedit manual.',
  },
  {
    icon: Save,
    tone: 'mint',
    title: 'Simpan di perangkat',
    desc: 'Data tersimpan otomatis di peramban. Tanpa daftar akun dan tanpa mengirim data ke server.',
  },
];

const STEPS = [
  {
    title: 'Pilih dokumen',
    desc: 'Mulai dari CV atau langsung tulis surat lamaran. Data diri dipakai bersama, jadi cukup diisi sekali.',
  },
  {
    title: 'Isi dan sesuaikan',
    desc: 'Masukkan pengalaman dan keahlian, lalu pilih template, font, serta warna favoritmu. Hasilnya langsung terlihat.',
  },
  {
    title: 'Unduh PDF atau DOCX',
    desc: 'Cek sekali lagi, lalu unduh PDF A4 langsung jadi atau DOCX yang bisa diedit di Word, WPS, dan Google Docs.',
  },
];

const FAQS = [
  {
    q: 'Apakah Lamarin gratis?',
    a: 'Ya. Semua template, fitur editor, unggah file, serta unduh PDF dan DOCX bisa dipakai gratis tanpa daftar akun.',
  },
  {
    q: 'Apakah data saya aman?',
    a: 'Data dan file yang kamu unggah dibaca serta disimpan hanya di peramban perangkatmu. Tidak ada yang dikirim ke server. Kamu juga bisa mengekspor data ke file JSON sebagai cadangan.',
  },
  {
    q: 'Bagaimana cara mengunduh PDF atau DOCX?',
    a: 'Klik tombol Unduh di editor, lalu pilih “Unduh PDF” untuk file siap kirim atau “Unduh DOCX” untuk file yang bisa diedit di Word, WPS, atau Google Docs.',
  },
  {
    q: 'Bisakah mengunggah CV atau surat lamaran lama?',
    a: 'Bisa. Klik “Unggah & isi otomatis” di panel kiri editor, lalu pilih file .docx atau .pdf. Teks dan foto akan dibaca untuk mengisi data pribadi, pendidikan, pengalaman, dan surat lamaran. Semua isian bisa kamu ubah manual. PDF harus berisi teks yang bisa dipilih, bukan hasil scan gambar.',
  },
  {
    q: 'Apakah template Minimalis dan Generik ramah ATS?',
    a: 'Ya. Template Minimalis, Generik, dan Eksekutif memakai satu kolom dengan teks asli dan urutan bagian yang standar, sehingga mudah dibaca sistem pelacak lamaran dan bisa diedit di Word.',
  },
  {
    q: 'Bisakah membuat CV dan surat lamaran sekaligus?',
    a: 'Bisa. Ganti jenis dokumen lewat tombol CV / Surat Lamaran di bagian atas editor. Data diri, pendidikan, pengalaman, dan keahlian dipakai bersama.',
  },
  {
    q: 'Apakah bisa dipakai di HP?',
    a: 'Bisa. Di layar kecil, gunakan tab “Isi data” dan “Pratinjau” untuk berganti tampilan. Hasil unduhan PDF tetap berukuran A4.',
  },
];

function SectionHeading({ kicker, title, desc, center = false }) {
  return (
    <div className={`section-heading${center ? ' is-center' : ''}`}>
      <span className="kicker">{kicker}</span>
      <h2>{title}</h2>
      {desc && <p>{desc}</p>}
    </div>
  );
}

export default function Landing({ onStart }) {
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    document.title = 'Lamarin — Bikin CV & Surat Lamaran yang Siap Dilirik';
  }, []);

  return (
    <div className="landing" id="top">
      <header className="site-header">
        <div className="container header-inner">
          <a className="brand" href="#top" aria-label="Lamarin — kembali ke atas">
            <Logo />
          </a>
          <nav className="site-nav" aria-label="Navigasi utama">
            <a href="#template">Template</a>
            <a href="#fitur">Fitur</a>
            <a href="#cara-kerja">Cara kerja</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="header-actions">
            <button type="button" className="btn btn-primary btn-sm header-cta" onClick={() => onStart('cv')}>
              Buat dokumen <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* ------------------------------- Hero ------------------------------- */}
        <section className="hero">
          <div className="container hero-inner">
            <div className="hero-copy">
              <span className="eyebrow">
                <Sparkles size={14} aria-hidden="true" /> CV &amp; surat lamaran dalam satu tempat
              </span>
              <h1>
                Susun CV dan surat lamaran yang <em>siap dilirik.</em>
              </h1>
              <p className="hero-lead">
                Isi data sekali, lihat hasilnya langsung di sebelahmu. Pilih template, sesuaikan warna, lalu unduh PDF atau
                DOCX — tanpa daftar akun.
              </p>
              <div className="hero-actions">
                <button type="button" className="btn btn-primary btn-lg" onClick={() => onStart('cv')}>
                  Buat CV sekarang <ArrowRight size={18} aria-hidden="true" />
                </button>
                <button type="button" className="btn btn-secondary btn-lg" onClick={() => onStart('cover')}>
                  <Mail size={17} aria-hidden="true" /> Tulis surat lamaran
                </button>
              </div>
              <ul className="hero-trust">
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" /> Gratis 100%
                </li>
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" /> Tanpa akun
                </li>
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" /> Tersimpan di perangkatmu
                </li>
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" /> Impor .docx / .pdf
                </li>
              </ul>
            </div>

            <div className="hero-art" aria-hidden="true">
              <div className="hero-blob" />
              <div className="hero-dots" />
              <div className="hero-doc hero-doc-back">
                <DocPage data={HERO_COVER} docType="cover" />
              </div>
              <div className="hero-doc hero-doc-main">
                <DocPage data={HERO_CV} docType="cv" />
              </div>
              <div className="float-chip chip-live">
                <span className="live-dot" /> Pratinjau langsung
              </div>
              <div className="float-chip chip-pdf">
                <Download size={14} /> PDF siap kirim
              </div>
              <div className="float-chip chip-ats">
                <CheckCircle2 size={14} /> ATS-friendly
              </div>
            </div>
          </div>
        </section>

        {/* ----------------------------- Templates ---------------------------- */}
        <section className="section templates-section" id="template">
          <div className="container">
            <SectionHeading
              center
              kicker="Pilih gayamu"
              title="Delapan template, satu tujuan: terlihat profesional."
              desc="Semua template bisa dipakai untuk CV maupun surat lamaran, termasuk gaya Generik dan Klasik resmi Indonesia. Ganti kapan saja tanpa mengisi ulang data."
            />
            <div className="tpl-grid">
              {TEMPLATES.map((template) => (
                <button
                  type="button"
                  className="tpl-card"
                  key={template.id}
                  onClick={() => onStart('cv', template.id)}
                  aria-label={`Gunakan template ${template.name}`}
                >
                  <div className={`tpl-preview tpl-preview-${template.id}`}>
                    {template.badge && (
                      <span className={`tpl-badge${template.id === 'minimalis' ? ' tpl-badge-ats' : ''}`}>
                        {template.badge}
                      </span>
                    )}
                    <div className="tpl-thumb-clip" aria-hidden="true">
                      <div className="tpl-thumb">
                        <DocPage data={GALLERY_DOCS[template.id]} docType="cv" />
                      </div>
                    </div>
                  </div>
                  <div className="tpl-meta">
                    <div className="tpl-meta-text">
                      <h3>{template.name}</h3>
                      <p>{template.tagline}</p>
                    </div>
                    <span className="tpl-go" aria-hidden="true">
                      <ArrowUpRight size={18} />
                    </span>
                  </div>
                </button>
              ))}
            </div>
            <p className="tpl-note">
              <Sparkles size={14} aria-hidden="true" /> Klik salah satu template untuk langsung membuka editor dengan gaya
              tersebut.
            </p>
          </div>
        </section>

        {/* ------------------------------ Features ---------------------------- */}
        <section className="section features-section" id="fitur">
          <div className="container">
            <SectionHeading
              center
              kicker="Kenapa Lamarin"
              title="Semua yang kamu butuhkan untuk kirim lamaran."
              desc="Dari mengunggah CV lama hingga mengunduh PDF atau DOCX, semuanya ada di satu halaman. Tanpa ribet, tanpa biaya."
            />
            <div className="feature-grid">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article className="feature-card" key={feature.title}>
                    <span className={`feature-icon feature-icon-${feature.tone}`} aria-hidden="true">
                      <Icon size={20} />
                    </span>
                    <h3>{feature.title}</h3>
                    <p>{feature.desc}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ----------------------------- How it works ------------------------- */}
        <section className="section steps-section" id="cara-kerja">
          <div className="container">
            <div className="steps-panel">
              <div className="steps-glow" aria-hidden="true" />
              <div className="steps-heading">
                <span className="kicker kicker-light">Cara kerja</span>
                <h2>Dari data kosong ke lamaran siap kirim.</h2>
                <p>Tiga langkah sederhana. Tanpa aplikasi tambahan, tanpa ribet.</p>
              </div>
              <div className="steps-grid">
                {STEPS.map((step, index) => (
                  <article className="step-card" key={step.title}>
                    <span className="step-num">0{index + 1}</span>
                    <h3>{step.title}</h3>
                    <p>{step.desc}</p>
                  </article>
                ))}
              </div>
              <div className="steps-foot">
                <button type="button" className="btn btn-lime btn-lg" onClick={() => onStart('cv')}>
                  Mulai buat sekarang <ArrowRight size={18} aria-hidden="true" />
                </button>
                <span>Gratis 100%, tanpa akun.</span>
              </div>
            </div>
          </div>
        </section>

        {/* -------------------------------- FAQ ------------------------------- */}
        <section className="section faq-section" id="faq">
          <div className="container faq-layout">
            <div className="faq-intro">
              <SectionHeading
                kicker="Pertanyaan umum"
                title="Masih ada yang ingin ditanyakan?"
                desc="Jawaban singkat untuk pertanyaan yang paling sering muncul tentang Lamarin."
              />
              <div className="faq-note">
                <ShieldCheck size={20} aria-hidden="true" />
                <div>
                  <strong>Data tetap milikmu.</strong>
                  <p>Semua isian tersimpan lokal di perangkat ini dan tidak dikirim ke mana pun.</p>
                </div>
              </div>
            </div>
            <div className="faq-list">
              {FAQS.map((faq, index) => {
                const open = openFaq === index;
                return (
                  <div className={`faq-item${open ? ' is-open' : ''}`} key={faq.q}>
                    <button
                      type="button"
                      className="faq-question"
                      aria-expanded={open}
                      aria-controls={`faq-answer-${index}`}
                      onClick={() => setOpenFaq(open ? -1 : index)}
                    >
                      <span>{faq.q}</span>
                      <span className="faq-icon" aria-hidden="true">
                        <Plus size={17} />
                      </span>
                    </button>
                    <div className="faq-answer" id={`faq-answer-${index}`} hidden={!open}>
                      <p>{faq.a}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ------------------------------ Final CTA --------------------------- */}
        <section className="section cta-section">
          <div className="container">
            <div className="cta-panel">
              <div className="cta-shape cta-shape-a" aria-hidden="true" />
              <div className="cta-shape cta-shape-b" aria-hidden="true" />
              <div className="cta-copy">
                <span className="kicker">Mulai sekarang</span>
                <h2>Siap bikin lamaran yang siap dilirik?</h2>
                <p>Buat CV pertamamu dalam hitungan menit. Kalau sudah siap, lanjutkan dengan surat lamaran. Gratis 100%, tanpa daftar akun.</p>
              </div>
              <div className="cta-actions">
                <button type="button" className="btn btn-dark btn-lg" onClick={() => onStart('cv')}>
                  Buat CV sekarang <ArrowRight size={18} aria-hidden="true" />
                </button>
                <button type="button" className="btn btn-white btn-lg" onClick={() => onStart('cover')}>
                  <Mail size={17} aria-hidden="true" /> Tulis surat lamaran
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <a className="brand" href="#top" aria-label="Lamarin — kembali ke atas">
              <Logo />
            </a>
            <p>CV dan surat lamaran yang rapi, siap dikirim.</p>
          </div>
          <nav className="footer-nav" aria-label="Navigasi footer">
            <a href="#template">Template</a>
            <a href="#fitur">Fitur</a>
            <a href="#cara-kerja">Cara kerja</a>
            <a href="#faq">FAQ</a>
          </nav>
          <p className="footer-copy">© {new Date().getFullYear()} Lamarin. Dibuat untuk para pencari kerja di Indonesia.</p>
        </div>
      </footer>
    </div>
  );
}
