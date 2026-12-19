import { useEffect, useState } from 'react';
import {
  Phone,
  Mail,
  MapPin,
  Linkedin,
  CalendarDays,
  UserRound,
  Heart,
  Flag,
  BookOpen,
  FileText,
  PenLine,
} from 'lucide-react';
import { TYPO_SECTIONS } from '../data/sample';
import { photoTransformStyle } from '../lib/photoCrop';
import {
  formatMonth,
  formatPeriod,
  formatYearRange,
  formatDateLong,
  formatBirthDate,
  initials,
  hexToRgb,
  splitLines,
  splitParagraphs,
  formatAddress,
  eduTitle,
} from '../lib/helpers';

const clean = (value) => String(value ?? '').trim();
const nonEmpty = (value) => clean(value).length > 0;

function getContacts(profile) {
  const items = [];
  const phone = clean(profile.phone);
  const email = clean(profile.email);
  const city = [clean(profile.city), clean(profile.postalCode)].filter(Boolean).join(' ');
  const address = formatAddress(profile);
  const linkedin = clean(profile.linkedin).replace(/^https?:\/\//, '').replace(/\/$/, '');

  if (phone) items.push({ key: 'phone', icon: Phone, value: phone, short: phone });
  if (email) items.push({ key: 'email', icon: Mail, value: email, short: email });
  if (address) items.push({ key: 'address', icon: MapPin, value: address, short: city || address });
  if (linkedin) items.push({ key: 'linkedin', icon: Linkedin, value: linkedin, short: linkedin });
  return items;
}

function getPersonal(profile) {
  const items = [];
  if (nonEmpty(profile.birthDate)) {
    items.push({ key: 'birth', icon: CalendarDays, label: 'Lahir', value: formatBirthDate(profile.birthDate) });
  }
  if (nonEmpty(profile.gender)) items.push({ key: 'gender', icon: UserRound, label: 'Gender', value: clean(profile.gender) });
  if (nonEmpty(profile.maritalStatus)) {
    items.push({ key: 'marital', icon: Heart, label: 'Status', value: clean(profile.maritalStatus) });
  }
  if (nonEmpty(profile.nationality)) items.push({ key: 'nationality', icon: Flag, label: 'Warga', value: clean(profile.nationality) });
  if (nonEmpty(profile.religion)) items.push({ key: 'religion', icon: BookOpen, label: 'Agama', value: clean(profile.religion) });
  return items;
}

const LEVEL_ORDER = ['Dasar', 'Menengah', 'Mahir', 'Native'];

const SECTION_FONT_CSS = {
  jakarta: "'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', 'Segoe UI', sans-serif",
  inter: "'Inter Variable', Inter, Arial, sans-serif",
  serif: "'Source Serif 4 Variable', 'Source Serif 4', Georgia, serif",
  arial: 'Arial, Helvetica, sans-serif',
  times: "'Times New Roman', Times, serif",
};

function DocAvatar({ photo, name, className = '', crop }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    setBroken(false);
  }, [photo]);

  if (photo && !broken) {
    return (
      <span className={`${className} doc-photo-frame`}>
        <img
          className="doc-photo-img"
          style={photoTransformStyle(crop || {})}
          src={photo}
          alt={name ? `Foto ${name}` : 'Foto profil'}
          draggable="false"
          onError={() => setBroken(true)}
        />
      </span>
    );
  }
  const ini = initials(name);
  return (
    <div className={`${className} doc-avatar-fallback`} aria-hidden="true">
      {ini || <UserRound />}
    </div>
  );
}

function ExperienceList({ items }) {
  return (
    <div className="exp-list">
      {items.map((exp) => {
        const period = formatPeriod(exp.startMonth, exp.endMonth, exp.current);
        const lines = splitLines(exp.description);
        const sub = [clean(exp.company), clean(exp.location)].filter(Boolean).join(' · ');
        return (
          <article className="exp-item" key={exp.id}>
            <div className="exp-top">
              <h3 className="exp-role">{clean(exp.role) || 'Posisi'}</h3>
              {period && <span className="exp-period">{period}</span>}
            </div>
            {sub && <p className="exp-company">{sub}</p>}
            {lines.length > 0 && (
              <ul className="exp-desc">
                {lines.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            )}
          </article>
        );
      })}
    </div>
  );
}

function EducationList({ items }) {
  return (
    <div className="edu-list">
      {items.map((edu) => {
        const period = formatYearRange(edu.startYear, edu.endYear);
        return (
          <article className="edu-item" key={edu.id}>
            <div className="edu-top">
              <h3 className="edu-degree">{eduTitle(edu)}</h3>
              {period && <span className="edu-period">{period}</span>}
            </div>
            {(nonEmpty(edu.school) || nonEmpty(edu.grade)) && (
              <p className="edu-school">
                {clean(edu.school)}
                {nonEmpty(edu.grade) && <span className="edu-grade"> · {clean(edu.grade)}</span>}
              </p>
            )}
            {nonEmpty(edu.description) && <p className="item-desc">{clean(edu.description)}</p>}
          </article>
        );
      })}
    </div>
  );
}

function CertificationList({ items }) {
  return (
    <div className="cert-list">
      {items.map((cert) => (
        <article className="cert-item" key={cert.id}>
          <div className="cert-top">
            <h3 className="cert-name">{clean(cert.name) || 'Sertifikasi'}</h3>
            {clean(cert.year) && <span className="cert-year">{clean(cert.year)}</span>}
          </div>
          {clean(cert.issuer) && <p className="cert-meta">{clean(cert.issuer)}</p>}
        </article>
      ))}
    </div>
  );
}

function LetterBody({ data, variant = 'default' }) {
  const profile = data.profile || {};
  const cover = data.cover || {};
  const paragraphs = splitParagraphs(cover.body);
  const name = clean(profile.fullName) || 'Nama Lengkap';

  const recipientName = clean(cover.recipientName);
  const recipientLines = [];
  recipientLines.push(recipientName || 'Bapak/Ibu Pimpinan');
  if (recipientName && nonEmpty(cover.recipientTitle)) recipientLines.push(clean(cover.recipientTitle));
  if (nonEmpty(cover.company)) recipientLines.push(clean(cover.company));
  splitLines(cover.companyAddress).forEach((line) => recipientLines.push(line));

  const dateText = formatDateLong(cover.date);
  const placeDate = [clean(cover.city), dateText].filter(Boolean).join(', ');

  return (
    <div className={`letter-body letter-${variant}`}>
      <div className="letter-meta">
        <div className="letter-recipient">
          <span className="letter-kepada">Kepada Yth.</span>
          {recipientLines.map((line, i) => (
            <span key={i}>{line}</span>
          ))}
        </div>
        {placeDate && <div className="letter-date">{placeDate}</div>}
      </div>

      {nonEmpty(cover.subject) && (
        <p className="letter-subject">
          <span>Hal:</span> {clean(cover.subject)}
        </p>
      )}

      {nonEmpty(cover.greeting) && <p className="letter-greeting">{clean(cover.greeting)}</p>}

      <div className="letter-paragraphs">
        {paragraphs.length > 0 ? (
          paragraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)
        ) : (
          <p className="letter-placeholder">
            Isi surat akan muncul di sini. Tulis konten surat di panel kiri, atau gunakan tombol “Susun draf otomatis”.
          </p>
        )}
      </div>

      {nonEmpty(cover.closing) && <p className="letter-closing">{clean(cover.closing)}</p>}
      <div className="letter-sign">
        <span className="letter-sign-space" aria-hidden="true" />
        <strong>{name}</strong>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Template 1 — Profesional                                            */
/* ------------------------------------------------------------------ */

function Profesional({ data, profile, isCover, common }) {
  const contacts = getContacts(profile);
  const personal = getPersonal(profile);
  const firstEdu = common.education[0];

  return (
    <>
      <aside className="p-side">
        <div className="p-side-head">
          <DocAvatar photo={profile.photo} name={profile.fullName} className="p-avatar" crop={profile} />
          <h1 className="p-name">{clean(profile.fullName) || 'Nama Lengkap'}</h1>
          {nonEmpty(profile.headline) && <p className="p-role">{clean(profile.headline)}</p>}
        </div>

        {contacts.length > 0 && (
          <section className="p-side-block">
            <h2 className="p-side-title">Kontak</h2>
            <ul className="p-contact">
              {contacts.map((c) => {
                const Icon = c.icon;
                return (
                  <li key={c.key}>
                    <Icon size={13} strokeWidth={2.2} aria-hidden="true" />
                    <span>{c.value}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {!isCover && personal.length > 0 && (
          <section className="p-side-block">
            <h2 className="p-side-title">Data Pribadi</h2>
            <ul className="p-contact p-personal">
              {personal.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.key}>
                    <Icon size={13} strokeWidth={2.2} aria-hidden="true" />
                    <span>{item.value}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {isCover && firstEdu && (
          <section className="p-side-block">
            <h2 className="p-side-title">Pendidikan</h2>
            <div className="p-side-edu">
              <strong>{eduTitle(firstEdu)}</strong>
              {nonEmpty(firstEdu.school) && <span>{clean(firstEdu.school)}</span>}
              {formatYearRange(firstEdu.startYear, firstEdu.endYear) && (
                <em>{formatYearRange(firstEdu.startYear, firstEdu.endYear)}</em>
              )}
            </div>
          </section>
        )}

        {common.skills.length > 0 && (
          <section className="p-side-block">
            <h2 className="p-side-title">Keahlian</h2>
            <ul className="p-skills">
              {common.skills.map((skill, i) => (
                <li key={i}>{skill}</li>
              ))}
            </ul>
          </section>
        )}

        {common.languages.length > 0 && (
          <section className="p-side-block">
            <h2 className="p-side-title">Bahasa</h2>
            <ul className="p-langs">
              {common.languages.map((lang) => (
                <li key={lang.id}>
                  <span className="p-lang-name">{clean(lang.name) || 'Bahasa'}</span>
                  {nonEmpty(lang.level) && <span className="p-lang-level">{clean(lang.level)}</span>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>

      {isCover ? (
        <main className="p-main p-letter">
          <LetterBody data={data} variant="profesional" />
        </main>
      ) : (
        <main className="p-main">
          {nonEmpty(data.summary) && (
            <section className="p-section">
              <h2 className="p-heading">Profil Singkat</h2>
              <p className="p-summary">{clean(data.summary)}</p>
            </section>
          )}

          {common.experience.length > 0 && (
            <section className="p-section">
              <h2 className="p-heading">Pengalaman Kerja</h2>
              <ExperienceList items={common.experience} />
            </section>
          )}

          {common.education.length > 0 && (
            <section className="p-section">
              <h2 className="p-heading">Pendidikan</h2>
              <EducationList items={common.education} />
            </section>
          )}

          {common.certifications.length > 0 && (
            <section className="p-section">
              <h2 className="p-heading">Sertifikasi &amp; Pelatihan</h2>
              <CertificationList items={common.certifications} />
            </section>
          )}
        </main>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Template 2 — Modern                                                 */
/* ------------------------------------------------------------------ */

function ModernHeader({ profile, isCover }) {
  const contacts = getContacts(profile);
  return (
    <header className={`m-header${isCover ? ' m-header-cover' : ''}`}>
      <div className="m-head-text">
        <h1 className="m-name">{clean(profile.fullName) || 'Nama Lengkap'}</h1>
        {nonEmpty(profile.headline) && <p className="m-role">{clean(profile.headline)}</p>}
        {contacts.length > 0 && (
          <div className="m-contact">
            {contacts.map((c) => {
              const Icon = c.icon;
              return (
                <span className="m-contact-item" key={c.key}>
                  <Icon size={11} strokeWidth={2.3} aria-hidden="true" />
                  {c.short}
                </span>
              );
            })}
          </div>
        )}
      </div>
      {nonEmpty(profile.photo) && <DocAvatar photo={profile.photo} name={profile.fullName} className="m-photo" crop={profile} />}
    </header>
  );
}

function Modern({ data, profile, isCover, common }) {
  return (
    <>
      <ModernHeader profile={profile} isCover={isCover} />

      {isCover ? (
        <div className="m-letter">
          <LetterBody data={data} variant="modern" />
        </div>
      ) : (
        <div className="m-body">
          {nonEmpty(data.summary) && (
            <section className="m-section">
              <h2 className="m-section-title">Profil Singkat</h2>
              <p className="m-summary">{clean(data.summary)}</p>
            </section>
          )}

          {common.experience.length > 0 && (
            <section className="m-section">
              <h2 className="m-section-title">Pengalaman Kerja</h2>
              <div className="m-timeline">
                <ExperienceList items={common.experience} />
              </div>
            </section>
          )}

          {common.education.length > 0 && (
            <section className="m-section">
              <h2 className="m-section-title">Pendidikan</h2>
              <EducationList items={common.education} />
            </section>
          )}

          {(common.skills.length > 0 || common.languages.length > 0) && (
            <div className="m-split">
              {common.skills.length > 0 && (
                <section className="m-section">
                  <h2 className="m-section-title">Keahlian</h2>
                  <div className="m-skills">
                    {common.skills.map((skill, i) => (
                      <span className="m-skill" key={i}>
                        {skill}
                      </span>
                    ))}
                  </div>
                </section>
              )}
              {common.languages.length > 0 && (
                <section className="m-section">
                  <h2 className="m-section-title">Bahasa</h2>
                  <div className="m-langs">
                    {common.languages.map((lang) => (
                      <div className="m-lang" key={lang.id}>
                        <strong>{clean(lang.name) || 'Bahasa'}</strong>
                        {nonEmpty(lang.level) && <span>{clean(lang.level)}</span>}
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {common.certifications.length > 0 && (
            <section className="m-section">
              <h2 className="m-section-title">Sertifikasi &amp; Pelatihan</h2>
              <CertificationList items={common.certifications} />
            </section>
          )}
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Template 3 — Minimalis                                              */
/* ------------------------------------------------------------------ */

function Minimalis({ data, profile, isCover, common }) {
  const contacts = getContacts(profile);
  return (
    <>
      <header className="mn-header">
        <h1 className="mn-name">{clean(profile.fullName) || 'Nama Lengkap'}</h1>
        {nonEmpty(profile.headline) && <p className="mn-role">{clean(profile.headline)}</p>}
        {contacts.length > 0 && (
          <div className="mn-contact">
            {contacts.map((c) => (
              <span key={c.key}>{c.short}</span>
            ))}
          </div>
        )}
      </header>

      {isCover ? (
        <div className="mn-letter">
          <LetterBody data={data} variant="minimalis" />
        </div>
      ) : (
        <div className="mn-body">
          {nonEmpty(data.summary) && (
            <section className="mn-section">
              <h2 className="mn-section-title">Profil Singkat</h2>
              <p className="mn-summary">{clean(data.summary)}</p>
            </section>
          )}

          {common.experience.length > 0 && (
            <section className="mn-section">
              <h2 className="mn-section-title">Pengalaman Kerja</h2>
              <ExperienceList items={common.experience} />
            </section>
          )}

          {common.education.length > 0 && (
            <section className="mn-section">
              <h2 className="mn-section-title">Pendidikan</h2>
              <EducationList items={common.education} />
            </section>
          )}

          {common.skills.length > 0 && (
            <section className="mn-section">
              <h2 className="mn-section-title">Keahlian</h2>
              <div className="mn-skills">
                {common.skills.map((skill, i) => (
                  <span key={i}>{skill}</span>
                ))}
              </div>
            </section>
          )}

          {common.languages.length > 0 && (
            <section className="mn-section">
              <h2 className="mn-section-title">Bahasa</h2>
              <div className="mn-langs">
                {common.languages.map((lang) => (
                  <span key={lang.id}>
                    {clean(lang.name) || 'Bahasa'}
                    {nonEmpty(lang.level) ? ` (${clean(lang.level)})` : ''}
                  </span>
                ))}
              </div>
            </section>
          )}

          {common.certifications.length > 0 && (
            <section className="mn-section">
              <h2 className="mn-section-title">Sertifikasi &amp; Pelatihan</h2>
              <CertificationList items={common.certifications} />
            </section>
          )}
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Template 4 — Kreatif                                                */
/* ------------------------------------------------------------------ */

function Kreatif({ data, profile, isCover, common }) {
  const contacts = getContacts(profile);
  return (
    <>
      <aside className="k-aside">
        <div className="k-photo-wrap">
          <DocAvatar photo={profile.photo} name={profile.fullName} className="k-photo" crop={profile} />
        </div>

        {isCover && (
          <div className="k-cover-head">
            <h1 className="k-side-name">{clean(profile.fullName) || 'Nama Lengkap'}</h1>
            {nonEmpty(profile.headline) && <p className="k-side-role">{clean(profile.headline)}</p>}
          </div>
        )}

        {contacts.length > 0 && (
          <section className="k-side-block">
            <h2 className="k-side-title">Kontak</h2>
            <ul className="k-contact">
              {contacts.map((c) => {
                const Icon = c.icon;
                return (
                  <li key={c.key}>
                    <Icon size={13} strokeWidth={2.2} aria-hidden="true" />
                    <span>{c.value}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {common.skills.length > 0 && (
          <section className="k-side-block">
            <h2 className="k-side-title">Keahlian</h2>
            <div className="k-skills">
              {common.skills.map((skill, i) => (
                <span key={i}>{skill}</span>
              ))}
            </div>
          </section>
        )}

        {common.languages.length > 0 && (
          <section className="k-side-block">
            <h2 className="k-side-title">Bahasa</h2>
            <ul className="k-langs">
              {common.languages.map((lang) => (
                <li key={lang.id}>
                  <span className="k-lang-name">{clean(lang.name) || 'Bahasa'}</span>
                  {nonEmpty(lang.level) && <span className="k-lang-level">{clean(lang.level)}</span>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>

      {isCover ? (
        <main className="k-main k-letter">
          <LetterBody data={data} variant="kreatif" />
        </main>
      ) : (
        <main className="k-main">
          <header className="k-head">
            <h1 className="k-name">{clean(profile.fullName) || 'Nama Lengkap'}</h1>
            {nonEmpty(profile.headline) && <p className="k-role">{clean(profile.headline)}</p>}
            <div className="k-rule" />
          </header>

          {nonEmpty(data.summary) && (
            <section className="k-section">
              <h2 className="k-section-title">Tentang Saya</h2>
              <p className="k-summary">{clean(data.summary)}</p>
            </section>
          )}

          {common.experience.length > 0 && (
            <section className="k-section">
              <h2 className="k-section-title">Pengalaman Kerja</h2>
              <ExperienceList items={common.experience} />
            </section>
          )}

          {common.education.length > 0 && (
            <section className="k-section">
              <h2 className="k-section-title">Pendidikan</h2>
              <EducationList items={common.education} />
            </section>
          )}

          {common.certifications.length > 0 && (
            <section className="k-section">
              <h2 className="k-section-title">Sertifikasi &amp; Pelatihan</h2>
              <CertificationList items={common.certifications} />
            </section>
          )}
        </main>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Template 5 — Generik (format surat resmi Indonesia)                 */
/* ------------------------------------------------------------------ */

function genericPeriod(period) {
  const value = clean(period);
  if (!value) return '';
  return /^(?:19|20)\d{2}(?:\s*[–-]\s*(?:(?:19|20)\d{2}|Sekarang))?$/.test(value) ? `Tahun ${value}` : value;
}

function GenericLetter({ data, profile }) {
  const cover = data.cover || {};
  const paragraphs = splitParagraphs(cover.body);
  const name = clean(profile.fullName) || 'Nama Lengkap';
  const recipientName = clean(cover.recipientName);
  const recipientLines = [recipientName || 'Bapak/Ibu Pimpinan'];
  if (recipientName && nonEmpty(cover.recipientTitle)) recipientLines.push(clean(cover.recipientTitle));
  if (nonEmpty(cover.company)) recipientLines.push(clean(cover.company));
  splitLines(cover.companyAddress).forEach((line) => recipientLines.push(line));
  const dateText = formatDateLong(cover.date);
  const placeDate = [clean(cover.city), dateText].filter(Boolean).join(', ');

  return (
    <div className="g-letter">
      <div className="g-letter-head">
        <div className="g-letter-recipient">
          <p className="g-letter-kepada">Kepada Yth.</p>
          {recipientLines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
        <div className="g-letter-side">
          {nonEmpty(profile.photo) && <DocAvatar photo={profile.photo} name={profile.fullName} className="g-photo" crop={profile} />}
          {placeDate && <p className="g-letter-date">{placeDate}</p>}
        </div>
      </div>

      {nonEmpty(cover.subject) && <p className="g-letter-subject">Hal : {clean(cover.subject)}</p>}
      {nonEmpty(cover.greeting) && <p className="g-letter-greeting">{clean(cover.greeting)}</p>}

      <div className="g-letter-body">
        {paragraphs.length > 0 ? (
          paragraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)
        ) : (
          <p className="g-placeholder">Isi surat akan muncul di sini. Tulis konten surat di panel kiri, atau gunakan tombol “Susun draf otomatis”.</p>
        )}
      </div>

      <div className="g-letter-sign">
        <p>{clean(cover.closing) || 'Hormat saya,'}</p>
        <span className="g-sign-space" aria-hidden="true" />
        <strong>( {name} )</strong>
      </div>
    </div>
  );
}

function GenericCv({ data, profile, common }) {
  const rows = [];
  if (nonEmpty(profile.fullName)) rows.push(['Nama', clean(profile.fullName)]);
  const ttl = [clean(profile.city), clean(profile.birthDate) ? formatBirthDate(profile.birthDate) : ''].filter(Boolean).join(', ');
  if (ttl) rows.push(['Tempat, Tanggal Lahir', ttl]);
  const address = formatAddress(profile);
  if (address) rows.push(['Alamat', address]);
  if (nonEmpty(profile.gender)) rows.push(['Jenis Kelamin', clean(profile.gender)]);
  if (nonEmpty(profile.religion)) rows.push(['Agama', clean(profile.religion)]);
  if (nonEmpty(profile.maritalStatus)) rows.push(['Status Perkawinan', clean(profile.maritalStatus)]);
  if (nonEmpty(profile.nationality)) rows.push(['Kewarganegaraan', clean(profile.nationality)]);
  if (nonEmpty(profile.phone)) rows.push(['No. Telepon', clean(profile.phone)]);
  if (nonEmpty(profile.email)) rows.push(['Email', clean(profile.email)]);
  if (nonEmpty(profile.linkedin)) rows.push(['LinkedIn', clean(profile.linkedin)]);
  if (nonEmpty(profile.postalCode) && !address.includes(clean(profile.postalCode))) rows.push(['Kode Pos', clean(profile.postalCode)]);

  const name = clean(profile.fullName) || 'Nama Lengkap';

  return (
    <div className="g-cv">
      <header className="g-cv-head">
        <h1 className="g-cv-title">Daftar Riwayat Hidup</h1>
        {nonEmpty(profile.photo) && <DocAvatar photo={profile.photo} name={profile.fullName} className="g-photo g-photo-cv" crop={profile} />}
      </header>

      {rows.length > 0 && (
        <section className="g-block">
          <h2 className="g-heading">Data Pribadi</h2>
          <div className="g-rows">
            {rows.map(([label, value]) => (
              <div className="g-row" key={label}>
                <span className="g-label">{label}</span>
                <span className="g-colon">:</span>
                <span className="g-value">{value}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {nonEmpty(data.summary) && (
        <section className="g-block">
          <h2 className="g-heading">Profil Singkat</h2>
          <p className="g-paragraph">{clean(data.summary)}</p>
        </section>
      )}

      {common.education.length > 0 && (
        <section className="g-block">
          <h2 className="g-heading">Riwayat Pendidikan</h2>
          <div className="g-list">
            {common.education.map((edu, index) => {
              const major = clean(edu.major);
              let main = clean(edu.school) || eduTitle(edu);
              if (major && !main.toLowerCase().includes(major.toLowerCase())) main += ` – ${major}`;
              const period = genericPeriod(formatYearRange(edu.startYear, edu.endYear));
              return (
                <div className="g-item" key={edu.id}>
                  <div className="g-line">
                    <span className="g-num">{index + 1}.</span>
                    <span className="g-main">{main}</span>
                    {period && <span className="g-period">{period}</span>}
                  </div>
                  {(nonEmpty(edu.grade) || nonEmpty(edu.description)) && (
                    <p className="g-item-note">{[clean(edu.grade), clean(edu.description)].filter(Boolean).join(' · ')}</p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {common.experience.length > 0 && (
        <section className="g-block">
          <h2 className="g-heading">Pengalaman Kerja</h2>
          <div className="g-list">
            {common.experience.map((exp, index) => {
              const period = genericPeriod(formatPeriod(exp.startMonth, exp.endMonth, exp.current));
              const main = [clean(exp.role) || 'Posisi', clean(exp.company) ? `di ${clean(exp.company)}` : ''].filter(Boolean).join(' ');
              const lines = splitLines(exp.description);
              return (
                <div className="g-item" key={exp.id}>
                  <div className="g-line">
                    <span className="g-num">{index + 1}.</span>
                    <span className="g-main">{main}</span>
                    {period && <span className="g-period">{period}</span>}
                  </div>
                  {lines.length > 0 && (
                    <ul className="g-desc">
                      {lines.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {common.skills.length > 0 && (
        <section className="g-block">
          <h2 className="g-heading">Keahlian</h2>
          <p className="g-paragraph">{common.skills.join(', ')}</p>
        </section>
      )}

      {common.languages.length > 0 && (
        <section className="g-block">
          <h2 className="g-heading">Bahasa</h2>
          <p className="g-paragraph">
            {common.languages.map((lang) => `${clean(lang.name) || 'Bahasa'}${nonEmpty(lang.level) ? ` (${clean(lang.level)})` : ''}`).join(', ')}
          </p>
        </section>
      )}

      {common.certifications.length > 0 && (
        <section className="g-block">
          <h2 className="g-heading">Sertifikasi &amp; Pelatihan</h2>
          <div className="g-list">
            {common.certifications.map((cert, index) => (
              <div className="g-item" key={cert.id}>
                <div className="g-line">
                  <span className="g-num">{index + 1}.</span>
                  <span className="g-main">{[clean(cert.name) || 'Sertifikasi', clean(cert.issuer)].filter(Boolean).join(' – ')}</span>
                  {nonEmpty(cert.year) && <span className="g-period">Tahun {clean(cert.year)}</span>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="g-cv-sign">
        <p>Demikian daftar riwayat hidup ini saya buat dengan sebenar-benarnya. Atas perhatiannya saya sampaikan terima kasih.</p>
        <div className="g-cv-sign-name">
          <span>Hormat saya,</span>
          <i aria-hidden="true" />
          <strong>( {name} )</strong>
        </div>
      </div>
    </div>
  );
}

function Generik({ data, profile, isCover, common }) {
  if (isCover) return <GenericLetter data={data} profile={profile} />;
  return <GenericCv data={data} profile={profile} common={common} />;
}

/* ------------------------------------------------------------------ */
/* Template 6 — Eksekutif                                              */
/* ------------------------------------------------------------------ */

function Eksekutif({ data, profile, isCover, common }) {
  const contacts = getContacts(profile);
  const name = clean(profile.fullName) || 'Nama Lengkap';

  const header = (
    <header className="e-header">
      <h1 className="e-name">{name}</h1>
      {nonEmpty(profile.headline) && <p className="e-role">{clean(profile.headline)}</p>}
      {contacts.length > 0 && (
        <div className="e-contact">
          {contacts.map((c) => (
            <span key={c.key}>{c.value}</span>
          ))}
        </div>
      )}
      <div className="e-rule" aria-hidden="true" />
    </header>
  );

  if (isCover) {
    return (
      <>
        {header}
        <div className="e-letter">
          <LetterBody data={data} variant="eksekutif" />
        </div>
      </>
    );
  }

  return (
    <>
      {header}
      <div className="e-body">
        {nonEmpty(data.summary) && (
          <section className="e-section">
            <h2 className="e-section-title">Profil Singkat</h2>
            <p className="e-summary">{clean(data.summary)}</p>
          </section>
        )}

        {common.experience.length > 0 && (
          <section className="e-section">
            <h2 className="e-section-title">Pengalaman Kerja</h2>
            {common.experience.map((exp) => {
              const period = formatPeriod(exp.startMonth, exp.endMonth, exp.current);
              const sub = [clean(exp.company), clean(exp.location)].filter(Boolean).join(' · ');
              const lines = splitLines(exp.description);
              return (
                <article className="e-row" key={exp.id}>
                  <div className="e-period">{period || '—'}</div>
                  <div className="e-row-main">
                    <h3 className="e-item-title">{clean(exp.role) || 'Posisi'}</h3>
                    {sub && <p className="e-item-sub">{sub}</p>}
                    {lines.length > 0 && (
                      <ul className="e-desc">
                        {lines.map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {common.education.length > 0 && (
          <section className="e-section">
            <h2 className="e-section-title">Pendidikan</h2>
            {common.education.map((edu) => {
              const period = formatYearRange(edu.startYear, edu.endYear);
              const sub = [clean(edu.school), clean(edu.grade)].filter(Boolean).join(' · ');
              return (
                <article className="e-row" key={edu.id}>
                  <div className="e-period">{period || '—'}</div>
                  <div className="e-row-main">
                    <h3 className="e-item-title">{eduTitle(edu)}</h3>
                    {sub && <p className="e-item-sub">{sub}</p>}
                    {nonEmpty(edu.description) && <p className="e-item-desc">{clean(edu.description)}</p>}
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {(common.skills.length > 0 || common.languages.length > 0) && (
          <div className="e-cols">
            {common.skills.length > 0 && (
              <section className="e-section e-col">
                <h2 className="e-section-title">Keahlian</h2>
                <div className="e-tags">
                  {common.skills.map((skill, i) => (
                    <span key={i}>{skill}</span>
                  ))}
                </div>
              </section>
            )}
            {common.languages.length > 0 && (
              <section className="e-section e-col">
                <h2 className="e-section-title">Bahasa</h2>
                <ul className="e-langs">
                  {common.languages.map((lang) => (
                    <li key={lang.id}>
                      <span>{clean(lang.name) || 'Bahasa'}</span>
                      {nonEmpty(lang.level) && <em>{clean(lang.level)}</em>}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}

        {common.certifications.length > 0 && (
          <section className="e-section">
            <h2 className="e-section-title">Sertifikasi &amp; Pelatihan</h2>
            {common.certifications.map((cert) => (
              <article className="e-row" key={cert.id}>
                <div className="e-period">{clean(cert.year) || '—'}</div>
                <div className="e-row-main">
                  <h3 className="e-item-title">{clean(cert.name) || 'Sertifikasi'}</h3>
                  {nonEmpty(cert.issuer) && <p className="e-item-sub">{clean(cert.issuer)}</p>}
                </div>
              </article>
            ))}
          </section>
        )}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Page wrapper                                                        */
/* ------------------------------------------------------------------ */

const hasEduContent = (e) =>
  nonEmpty(e?.major) || nonEmpty(e?.school) || nonEmpty(e?.startYear) || nonEmpty(e?.endYear) || nonEmpty(e?.grade) || nonEmpty(e?.description);

const hasExpContent = (e) =>
  nonEmpty(e?.role) || nonEmpty(e?.company) || nonEmpty(e?.location) || nonEmpty(e?.description) || nonEmpty(e?.startMonth);

export default function DocPage({ data, docType = 'cv' }) {
  const profile = data?.profile || {};
  const cover = data?.cover || {};
  const settings = data?.settings || {};
  const template = ['profesional', 'modern', 'minimalis', 'kreatif', 'generik', 'eksekutif', 'klasik', 'karir'].includes(settings.template)
    ? settings.template
    : 'profesional';
  const baseTemplate = template === 'klasik' ? 'generik' : template === 'karir' ? 'modern' : template;
  const font = ['jakarta', 'inter', 'serif'].includes(settings.font) ? settings.font : 'jakarta';
  const density = ['rapat', 'normal', 'lega'].includes(settings.density) ? settings.density : 'normal';
  const closingAlign = ['left', 'center', 'right'].includes(settings.closingAlign) ? settings.closingAlign : 'right';
  const accent = /^#[0-9a-fA-F]{6}$/.test(settings.accent || '') ? settings.accent : '#1E3A5F';
  const style = { '--accent': accent, '--accent-rgb': hexToRgb(accent) };
  const typoClasses = [];
  const typography = settings.typography && typeof settings.typography === 'object' ? settings.typography : {};
  TYPO_SECTIONS.forEach(({ key }) => {
    const item = typography[key];
    if (!item) return;
    if (item.font && item.font !== 'inherit' && SECTION_FONT_CSS[item.font]) {
      typoClasses.push(`ov-${key}-font`);
      style[`--ov-${key}-font`] = SECTION_FONT_CSS[item.font];
    }
    const size = Number(item.size);
    if (Number.isFinite(size) && size >= 6 && size <= 40) {
      typoClasses.push(`ov-${key}-size`);
      style[`--ov-${key}-size`] = `${size}pt`;
    }
  });
  const isCover = docType === 'cover';

  const common = {
    education: (data?.education || []).filter((e) => e && (nonEmpty(e.degree) || nonEmpty(e.major) || nonEmpty(e.school))),
    experience: (data?.experience || []).filter((e) => e && (nonEmpty(e.role) || nonEmpty(e.company))),
    skills: (data?.skills || []).map((s) => clean(s)).filter(Boolean),
    languages: (data?.languages || []).filter((l) => nonEmpty(l?.name)),
    certifications: (data?.certifications || []).filter((c) => nonEmpty(c?.name) || nonEmpty(c?.issuer)),
  };

  const hasBase =
    [profile.fullName, profile.headline, profile.email, profile.phone, profile.city, profile.address, profile.linkedin, profile.birthDate, profile.photo].some(nonEmpty) ||
    nonEmpty(data?.summary);
  const hasLists =
    (data?.education || []).some(hasEduContent) ||
    (data?.experience || []).some(hasExpContent) ||
    common.skills.length > 0 ||
    common.languages.length > 0 ||
    common.certifications.length > 0;
  const hasCover =
    [cover.company, cover.position, cover.recipientName, cover.recipientTitle, cover.companyAddress, cover.subject, cover.body].some(nonEmpty);

  const isEmpty = isCover ? !hasBase && !hasCover : !hasBase && !hasLists;

  if (isEmpty) {
    return (
      <article className="doc-page doc-blank-page" style={style}>
        <div className="doc-blank">
          {isCover ? <PenLine size={34} strokeWidth={1.6} aria-hidden="true" /> : <FileText size={34} strokeWidth={1.6} aria-hidden="true" />}
          <strong>{isCover ? 'Surat lamaran masih kosong' : 'CV kamu masih kosong'}</strong>
          <p>
            {isCover
              ? 'Isi penerima dan konten surat di panel kiri. Hasilnya akan muncul di sini secara langsung.'
              : 'Mulai isi data diri, pendidikan, atau pengalaman kerja di panel kiri. Pratinjau akan muncul di sini.'}
          </p>
        </div>
      </article>
    );
  }

  return (
    <article
      className={`doc-page tpl-${baseTemplate}${baseTemplate !== template ? ` tpl-${template}` : ''} font-${font} density-${density} sign-${closingAlign} doc-${isCover ? 'cover' : 'cv'}${typoClasses.length ? ` ${typoClasses.join(' ')}` : ''}`}
      style={style}
    >
      {template === 'profesional' && <Profesional data={data} profile={profile} isCover={isCover} common={common} />}
      {template === 'modern' && <Modern data={data} profile={profile} isCover={isCover} common={common} />}
      {template === 'minimalis' && <Minimalis data={data} profile={profile} isCover={isCover} common={common} />}
      {template === 'kreatif' && <Kreatif data={data} profile={profile} isCover={isCover} common={common} />}
      {template === 'generik' && <Generik data={data} profile={profile} isCover={isCover} common={common} />}
      {template === 'eksekutif' && <Eksekutif data={data} profile={profile} isCover={isCover} common={common} />}
      {template === 'klasik' && <Generik data={data} profile={profile} isCover={isCover} common={common} />}
      {template === 'karir' && <Modern data={data} profile={profile} isCover={isCover} common={common} />}
    </article>
  );
}
