import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  Check,
  GraduationCap,
  Briefcase,
  Award,
  Languages,
  Sparkles,
  Camera,
  X,
  Info,
  UserRound,
  FileText,
  PenLine,
  Wand2,
  Mail,
  SlidersHorizontal,
  RotateCw,
  RotateCcw,
  ZoomIn,
} from 'lucide-react';
import {
  eduTitle,
  formatPeriod,
  formatYearRange,
  initials,
  resizeImageFile,
  splitParagraphs,
} from '../lib/helpers';
import { createNewItem, CLOSING_ALIGNS } from '../data/sample';
import { DRAFT_VERSIONS, generateCoverDraft } from '../lib/letter';
import { normalizePhotoCrop, photoCropMetrics, photoTransformStyle } from '../lib/photoCrop';
import ImportPanel from './ImportPanel';

const LIST_KEY = {
  education: 'education',
  experience: 'experience',
  certification: 'certifications',
  language: 'languages',
};

const LEVELS = ['Dasar', 'Menengah', 'Mahir', 'Native'];

const SKILL_SUGGESTIONS = [
  'Komunikasi',
  'Kerja Tim',
  'Manajemen Waktu',
  'Microsoft Office',
  'Pemecahan Masalah',
  'Ketelitian',
];

const DEGREE_OPTIONS = [
  { value: '', label: 'Pilih jenjang...' },
  'SD',
  'SMP',
  'SMA',
  'SMK',
  'MI',
  'MTs',
  'MA',
  'D3',
  'D4',
  'S1',
  'S2',
  'S3',
  'Lainnya',
];

/* ------------------------------------------------------------------ */
/* Small form controls                                                 */
/* ------------------------------------------------------------------ */

function TextField({ label, value, onChange, hint, className = '', disabled = false, ...rest }) {
  return (
    <label className={`field ${className}${disabled ? ' is-disabled' : ''}`}>
      <span className="field-label">{label}</span>
      <input
        className="input"
        type="text"
        value={value ?? ''}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        {...rest}
      />
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

function SelectField({ label, value, onChange, options, hint, className = '' }) {
  return (
    <label className={`field ${className}`}>
      <span className="field-label">{label}</span>
      <select className="input select" value={value ?? ''} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => {
          const item = typeof option === 'string' ? { value: option, label: option } : option;
          return (
            <option value={item.value} key={item.value}>
              {item.label}
            </option>
          );
        })}
      </select>
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

function TextAreaField({ label, value, onChange, hint, className = '', rows = 3, ...rest }) {
  return (
    <label className={`field ${className}`}>
      <span className="field-label">{label}</span>
      <textarea
        className="input textarea"
        rows={rows}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
        {...rest}
      />
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

/* ------------------------------------------------------------------ */
/* Photo upload                                                        */
/* ------------------------------------------------------------------ */

function PhotoField({ profile, updateProfile, notify, flushSave }) {
  const inputRef = useRef(null);
  const dragRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [draft, setDraft] = useState(() => normalizePhotoCrop(profile));
  const draftRef = useRef(draft);

  const setDraftNow = (next) => {
    draftRef.current = next;
    setDraft(next);
  };

  const openAdjust = () => {
    setDraftNow(normalizePhotoCrop(profile));
    setAdjustOpen(true);
  };

  const closeAdjust = () => {
    setAdjustOpen(false);
    dragRef.current = null;
  };

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await resizeImageFile(file);
      updateProfile({ photo: dataUrl, photoZoom: 1, photoRotate: 0, photoX: 0, photoY: 0 });
      setDraftNow({ zoom: 1, rotate: 0, x: 0, y: 0 });
      setAdjustOpen(true);
      notify?.('Foto berhasil diunggah. Atur posisi lalu klik Simpan posisi.', 'success');
    } catch (error) {
      notify?.(error?.message || 'Foto gagal diunggah. Coba file lain.', 'error');
    } finally {
      setBusy(false);
      event.target.value = '';
    }
  };

  const updateDraft = (patch) => {
    const previous = draftRef.current;
    const next = { ...previous, ...patch };
    const metrics = photoCropMetrics({ photoZoom: next.zoom, photoRotate: next.rotate, photoX: next.x, photoY: next.y });
    setDraftNow({ zoom: metrics.zoom, rotate: metrics.rotate, x: metrics.x, y: metrics.y });
  };

  const rotateBy = (delta) => {
    const next = Math.min(180, Math.max(-180, draftRef.current.rotate + delta));
    updateDraft({ rotate: next });
  };

  const resetDraft = () => {
    setDraftNow({ zoom: 1, rotate: 0, x: 0, y: 0 });
  };

  const saveAdjust = () => {
    const latest = draftRef.current;
    updateProfile({ photoZoom: latest.zoom, photoRotate: latest.rotate, photoX: latest.x, photoY: latest.y });
    // Write right away so a reload right after "Simpan posisi" keeps the new crop.
    window.setTimeout(() => flushSave?.(), 0);
    closeAdjust();
    notify?.('Posisi foto disimpan dan diterapkan ke pratinjau.', 'success');
  };

  const onDragStart = (event) => {
    if (!profile.photo) return;
    event.preventDefault();
    const frame = event.currentTarget;
    const rect = frame.getBoundingClientRect();
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: draftRef.current.x,
      originY: draftRef.current.y,
      width: rect.width || 1,
      height: rect.height || 1,
    };
    frame.setPointerCapture?.(event.pointerId);
  };

  const onDragMove = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = ((event.clientX - drag.startX) / drag.width) * 100;
    const dy = ((event.clientY - drag.startY) / drag.height) * 100;
    const base = draftRef.current;
    // At 1x the photo already fills the frame, so there is no room to pan.
    // Give a little overflow automatically as soon as the user starts dragging.
    const current = photoCropMetrics({ photoZoom: base.zoom, photoRotate: base.rotate });
    const moved = Math.abs(event.clientX - drag.startX) > 1.5 || Math.abs(event.clientY - drag.startY) > 1.5;
    const zoom = current.maxOffset < 1 && moved ? 1.35 : base.zoom;
    const metrics = photoCropMetrics({
      photoZoom: zoom,
      photoRotate: base.rotate,
      photoX: drag.originX + dx,
      photoY: drag.originY + dy,
    });
    setDraftNow({ zoom, rotate: base.rotate, x: metrics.x, y: metrics.y });
  };

  const onDragEnd = (event) => {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
  };

  const modalStyle = photoTransformStyle({
    photoZoom: draft.zoom,
    photoRotate: draft.rotate,
    photoX: draft.x,
    photoY: draft.y,
  });

  return (
    <div className="photo-field">
      <div className="photo-preview">
        {profile.photo ? (
          <img src={profile.photo} alt="Foto profil" style={photoTransformStyle(profile)} />
        ) : (
          <span aria-hidden="true">{initials(profile.fullName) || <UserRound size={24} />}</span>
        )}
      </div>
      <div className="photo-info">
        <strong>
          Foto profil <em>opsional</em>
        </strong>
        <p>JPG atau PNG, maks. 5 MB. Tampil di template Profesional, Modern, Kreatif, Generik, Klasik, dan Karir.</p>
        <div className="photo-actions">
          <button type="button" className="btn btn-soft btn-sm" onClick={() => inputRef.current?.click()} disabled={busy}>
            <Camera size={14} aria-hidden="true" />
            {busy ? 'Memproses...' : profile.photo ? 'Ganti foto' : 'Unggah foto'}
          </button>
          {profile.photo && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={openAdjust}>
              <SlidersHorizontal size={14} aria-hidden="true" /> Atur posisi
            </button>
          )}
          {profile.photo && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => updateProfile({ photo: '', photoZoom: 1, photoRotate: 0, photoX: 0, photoY: 0 })}>
              Hapus
            </button>
          )}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={handleFile}
      />

      {adjustOpen &&
        profile.photo &&
        createPortal(
          <div
            className="photo-modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeAdjust();
            }}
          >
            <div className="photo-modal" role="dialog" aria-modal="true" aria-labelledby="photo-modal-title">
              <div className="photo-modal-head">
                <div>
                  <h3 id="photo-modal-title">Atur posisi foto</h3>
                  <p>Seret foto untuk menggeser posisi. Atur putar dan perbesar sesuai keinginan.</p>
                </div>
                <button type="button" className="photo-modal-close" onClick={closeAdjust} aria-label="Tutup pengaturan foto">
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              <div className="photo-modal-body">
                <div
                  className="photo-adjust-frame"
                  onPointerDown={onDragStart}
                  onPointerMove={onDragMove}
                  onPointerUp={onDragEnd}
                  onPointerCancel={onDragEnd}
                  title="Seret untuk menggeser foto"
                >
                  <img className="photo-adjust-img" src={profile.photo} alt="Pratinjau posisi foto" style={modalStyle} draggable="false" />
                  <span className="photo-adjust-grid" aria-hidden="true" />
                </div>

                <div className="photo-adjust-controls">
                  <label className="photo-slider">
                    <span className="photo-slider-label">
                      <span>
                        <RotateCw size={14} aria-hidden="true" /> Putar
                      </span>
                      <em>{Math.round(draft.rotate)}°</em>
                    </span>
                    <input
                      type="range"
                      min="-180"
                      max="180"
                      step="5"
                      value={draft.rotate}
                      onChange={(event) => updateDraft({ rotate: Number(event.target.value) })}
                      aria-label="Putar foto"
                    />
                  </label>

                  <label className="photo-slider">
                    <span className="photo-slider-label">
                      <span>
                        <ZoomIn size={14} aria-hidden="true" /> Perbesar
                      </span>
                      <em>{draft.zoom.toFixed(2)}×</em>
                    </span>
                    <input
                      type="range"
                      min="1"
                      max="3"
                      step="0.05"
                      value={draft.zoom}
                      onChange={(event) => updateDraft({ zoom: Number(event.target.value) })}
                      aria-label="Perbesar foto"
                    />
                  </label>

                  <div className="photo-adjust-quick">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => rotateBy(-90)}>
                      <RotateCcw size={14} aria-hidden="true" /> Kiri 90°
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => rotateBy(90)}>
                      <RotateCw size={14} aria-hidden="true" /> Kanan 90°
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={resetDraft}>
                      Reset
                    </button>
                  </div>
                  <p className="photo-adjust-hint">Seret foto di bingkai untuk menggeser. Saat mulai digeser, foto otomatis diperbesar sedikit; atur slider Perbesar untuk menggeser lebih jauh.</p>
                </div>
              </div>

              <div className="photo-modal-foot">
                <button type="button" className="btn btn-ghost btn-sm" onClick={closeAdjust}>
                  Batal
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={saveAdjust}>
                  Simpan posisi
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Personal fields (shared by CV and cover letter)                     */
/* ------------------------------------------------------------------ */

function PersonalFields({ profile, updateProfile, notify, flushSave, compact = false }) {
  return (
    <>
      <PhotoField profile={profile} updateProfile={updateProfile} notify={notify} flushSave={flushSave} />
      <div className="field-grid">
        <TextField
          className="span-2"
          label="Nama lengkap"
          value={profile.fullName}
          onChange={(value) => updateProfile({ fullName: value })}
          placeholder="Contoh: Rizky Pratama"
          autoComplete="name"
          maxLength={60}
        />

        <TextField
          className="span-2"
          label="Posisi / judul profesional"
          value={profile.headline}
          onChange={(value) => updateProfile({ headline: value })}
          placeholder="Contoh: Teknisi Mesin & Operator Produksi"
          maxLength={70}
          hint={compact ? undefined : 'Tampil di bawah namamu. Gunakan posisi yang relevan dengan lowongan.'}
        />

        <TextField
          label="Email"
          type="email"
          value={profile.email}
          onChange={(value) => updateProfile({ email: value })}
          placeholder="nama@email.com"
          autoComplete="email"
        />
        <TextField
          label="No. telepon"
          type="tel"
          value={profile.phone}
          onChange={(value) => updateProfile({ phone: value })}
          placeholder="0812-3456-7890"
          autoComplete="tel"
        />

        <TextField
          label="Kota"
          value={profile.city}
          onChange={(value) => updateProfile({ city: value })}
          placeholder="Contoh: Sidoarjo"
          autoComplete="address-level2"
        />

        {!compact && (
          <TextField
            label="Kode pos"
            value={profile.postalCode}
            onChange={(value) => updateProfile({ postalCode: value })}
            placeholder="61257"
            inputMode="numeric"
            maxLength={8}
          />
        )}

        <TextField
          className="span-2"
          label="Alamat"
          value={profile.address}
          onChange={(value) => updateProfile({ address: value })}
          placeholder="Nama jalan, nomor rumah, RT/RW"
          autoComplete="street-address"
        />

        {!compact && (
          <>
            <TextField
              label="Tanggal lahir"
              type="date"
              value={profile.birthDate}
              onChange={(value) => updateProfile({ birthDate: value })}
            />
            <SelectField
              label="Jenis kelamin"
              value={profile.gender}
              onChange={(value) => updateProfile({ gender: value })}
              options={[
                { value: '', label: 'Pilih...' },
                { value: 'Laki-laki', label: 'Laki-laki' },
                { value: 'Perempuan', label: 'Perempuan' },
              ]}
            />
            <SelectField
              label="Status pernikahan"
              value={profile.maritalStatus}
              onChange={(value) => updateProfile({ maritalStatus: value })}
              options={[
                { value: '', label: 'Pilih...' },
                { value: 'Belum menikah', label: 'Belum menikah' },
                { value: 'Menikah', label: 'Menikah' },
                { value: 'Cerai hidup', label: 'Cerai hidup' },
                { value: 'Cerai mati', label: 'Cerai mati' },
              ]}
            />
            <TextField
              label="Kewarganegaraan"
              value={profile.nationality}
              onChange={(value) => updateProfile({ nationality: value })}
              placeholder="Indonesia"
              maxLength={30}
            />
            <SelectField
              label="Agama"
              value={profile.religion}
              onChange={(value) => updateProfile({ religion: value })}
              options={[
                { value: '', label: 'Pilih...' },
                { value: 'Islam', label: 'Islam' },
                { value: 'Kristen', label: 'Kristen' },
                { value: 'Katolik', label: 'Katolik' },
                { value: 'Hindu', label: 'Hindu' },
                { value: 'Buddha', label: 'Buddha' },
                { value: 'Konghucu', label: 'Konghucu' },
                { value: 'Kepercayaan lainnya', label: 'Kepercayaan lainnya' },
              ]}
              hint="Semua kolom pribadi bersifat opsional."
            />
            <TextField
              label="LinkedIn / portofolio"
              value={profile.linkedin}
              onChange={(value) => updateProfile({ linkedin: value })}
              placeholder="linkedin.com/in/namakamu"
            />
          </>
        )}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Accordion + item card                                               */
/* ------------------------------------------------------------------ */

function AccordionSection({ id, title, summary, icon: Icon, open, onToggle, count, children }) {
  return (
    <section className={`form-section${open ? ' is-open' : ''}`}>
      <button
        type="button"
        className="section-head"
        onClick={() => onToggle(id)}
        aria-expanded={open}
        aria-controls={`section-${id}`}
      >
        <span className="section-title-wrap">
          <span className="section-icon" aria-hidden="true">
            <Icon size={16} />
          </span>
          <span className="section-title">{title}</span>
          {count > 0 && <span className="section-count">{count}</span>}
          {summary && <span className="section-summary">{summary}</span>}
        </span>
        <span className="section-chev" aria-hidden="true">
          <ChevronDown size={18} />
        </span>
      </button>
      {open && (
        <div className="section-body" id={`section-${id}`}>
          {children}
        </div>
      )}
    </section>
  );
}

function ItemCard({
  icon: Icon,
  title,
  subtitle,
  editing,
  isFirst,
  isLast,
  onEdit,
  onDone,
  onDelete,
  onMove,
  children,
}) {
  return (
    <div className={`item-card${editing ? ' is-editing' : ''}`}>
      <div className="item-card-head">
        <div className="item-card-main">
          <span className="item-icon" aria-hidden="true">
            <Icon size={16} />
          </span>
          <div className="item-text">
            <strong>{title}</strong>
            {subtitle && <span>{subtitle}</span>}
          </div>
        </div>
        <div className="item-actions">
          {editing ? (
            <button type="button" className="mini-btn mini-done" onClick={onDone}>
              <Check size={14} aria-hidden="true" /> Selesai
            </button>
          ) : (
            <>
              <button type="button" className="icon-btn" onClick={onEdit} aria-label={`Edit ${title}`} title="Edit">
                <Pencil size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="icon-btn danger"
                onClick={onDelete}
                aria-label={`Hapus ${title}`}
                title="Hapus"
              >
                <Trash2 size={15} aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>

      {editing && (
        <div className="item-edit-body">
          {children}
          <div className="item-edit-foot">
            <div className="move-group">
              <button type="button" className="mini-btn" disabled={isFirst} onClick={() => onMove(-1)}>
                <ArrowUp size={14} aria-hidden="true" /> Naik
              </button>
              <button type="button" className="mini-btn" disabled={isLast} onClick={() => onMove(1)}>
                <ArrowDown size={14} aria-hidden="true" /> Turun
              </button>
            </div>
            <button type="button" className="mini-btn mini-danger" onClick={onDelete}>
              <Trash2 size={14} aria-hidden="true" /> Hapus
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function countText(count, noun) {
  return count > 0 ? `${count} ${noun}` : 'Belum ada';
}

/* ------------------------------------------------------------------ */
/* Main editor form                                                    */
/* ------------------------------------------------------------------ */

export default function EditorForm({ data, setData, docType, notify, onSwitchDoc, flushSave }) {
  const isCover = docType === 'cover';
  const [openSections, setOpenSections] = useState(
    () => new Set(isCover ? ['recipient', 'content'] : ['personal'])
  );
  const [editing, setEditing] = useState(null);
  const [skillInput, setSkillInput] = useState('');
  const [draftVersion, setDraftVersion] = useState('formal');

  useEffect(() => {
    setOpenSections(new Set(docType === 'cover' ? ['recipient', 'content'] : ['personal']));
    setEditing(null);
    setSkillInput('');
  }, [docType]);

  const profile = data.profile;
  const cover = data.cover;
  const settings = data.settings;

  const updateSettings = (patch) => {
    setData((previous) => ({ ...previous, settings: { ...previous.settings, ...patch } }));
  };

  const toggleSection = (id) => {
    setOpenSections((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const updateProfile = (patch) => {
    setData((previous) => ({ ...previous, profile: { ...previous.profile, ...patch } }));
  };

  const updateCover = (patch) => {
    setData((previous) => ({ ...previous, cover: { ...previous.cover, ...patch } }));
  };

  const updateSummary = (value) => {
    setData((previous) => ({ ...previous, summary: value }));
  };

  const addItem = (type) => {
    const key = LIST_KEY[type];
    const item = createNewItem(type);
    setData((previous) => ({ ...previous, [key]: [...previous[key], item] }));
    if (type !== 'language') setEditing({ type, id: item.id });
  };

  const updateItem = (type, id, patch) => {
    const key = LIST_KEY[type];
    setData((previous) => ({
      ...previous,
      [key]: previous[key].map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const removeItem = (type, id) => {
    const key = LIST_KEY[type];
    setData((previous) => ({ ...previous, [key]: previous[key].filter((item) => item.id !== id) }));
    setEditing((current) => (current && current.id === id ? null : current));
  };

  const moveItem = (type, id, direction) => {
    const key = LIST_KEY[type];
    setData((previous) => {
      const list = previous[key];
      const index = list.findIndex((item) => item.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= list.length) return previous;
      const next = [...list];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...previous, [key]: next };
    });
  };

  const addSkill = (raw) => {
    const value = String(raw ?? '').trim().replace(/\s+/g, ' ');
    if (!value) return;
    if (data.skills.some((skill) => skill.toLowerCase() === value.toLowerCase())) {
      notify?.('Keahlian itu sudah ada di daftar.', 'info');
      setSkillInput('');
      return;
    }
    if (data.skills.length >= 24) {
      notify?.('Maksimal 24 keahlian.', 'info');
      return;
    }
    setData((previous) => ({ ...previous, skills: [...previous.skills, value] }));
    setSkillInput('');
  };

  const removeSkill = (index) => {
    setData((previous) => ({ ...previous, skills: previous.skills.filter((_, i) => i !== index) }));
  };

  const handleDraft = () => {
    const draft = generateCoverDraft(data, draftVersion);
    const versionName = DRAFT_VERSIONS.find((item) => item.id === draftVersion)?.name || 'Formal';
    const previousCover = {
      body: cover.body,
      subject: cover.subject,
      greeting: cover.greeting,
      closing: cover.closing,
    };
    setData((previous) => ({ ...previous, cover: { ...previous.cover, ...draft } }));
    notify?.(`Draf surat versi ${versionName} berhasil disusun. Silakan sesuaikan dengan gayamu.`, 'success', {
      actionLabel: 'Urungkan',
      onAction: () => setData((previous) => ({ ...previous, cover: { ...previous.cover, ...previousCover } })),
    });
  };

  /* Completeness meter (CV only) */
  const checks = [
    Boolean(profile.fullName.trim()),
    Boolean(profile.headline.trim()),
    Boolean(profile.email.trim()),
    Boolean(profile.phone.trim()),
    Boolean(profile.city.trim()),
    Boolean(data.summary.trim()),
    data.education.some((item) => item.school.trim()),
    data.experience.some((item) => item.role.trim() && item.company.trim()),
    data.skills.length > 0,
    data.languages.some((item) => item.name.trim()),
  ];
  const completed = checks.filter(Boolean).length;
  const percent = Math.round((completed / checks.length) * 100);
  const progressNote =
    percent === 100
      ? 'Mantap! CV kamu sudah lengkap dan siap diunduh.'
      : percent >= 60
        ? 'Sedikit lagi lengkap. Tambahkan bagian yang masih kosong.'
        : 'Lengkapi data dasar agar CV makin kuat di mata perekrut.';

  const personalSummary = [profile.fullName.trim(), profile.city.trim()].filter(Boolean).join(' · ') || 'Belum diisi';
  const suggestions = SKILL_SUGGESTIONS.filter(
    (suggestion) => !data.skills.some((skill) => skill.toLowerCase() === suggestion.toLowerCase())
  ).slice(0, 4);

  const coverSummary = [cover.company.trim(), cover.position.trim()].filter(Boolean).join(' · ') || 'Belum diisi';
  const contentSummary = cover.body.trim() ? `${splitParagraphs(cover.body).length} paragraf` : 'Belum diisi';

  return (
    <div className="form-inner">
      <ImportPanel setData={setData} docType={docType} notify={notify} onSwitchDoc={onSwitchDoc} />

      {!isCover && (
        <div className="form-progress">
          <div className="form-progress-top">
            <span>
              <Sparkles size={14} aria-hidden="true" /> Kelengkapan CV
            </span>
            <strong>{percent}%</strong>
          </div>
          <div
            className="form-progress-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-label="Kelengkapan CV"
          >
            <span style={{ width: `${percent}%` }} />
          </div>
          <p>{progressNote}</p>
        </div>
      )}

      {!isCover ? (
        <>
          {/* ---------------------------- Personal ---------------------------- */}
          <AccordionSection
            id="personal"
            title="Detail pribadi"
            icon={UserRound}
            summary={personalSummary}
            open={openSections.has('personal')}
            onToggle={toggleSection}
          >
            <PersonalFields profile={profile} updateProfile={updateProfile} notify={notify} flushSave={flushSave} />
          </AccordionSection>

          {/* ---------------------------- Summary ----------------------------- */}
          <AccordionSection
            id="summary"
            title="Ringkasan profil"
            icon={FileText}
            summary={data.summary.trim() ? `${data.summary.trim().length} karakter` : 'Belum diisi'}
            open={openSections.has('summary')}
            onToggle={toggleSection}
          >
            <TextAreaField
              label="Ringkasan profil"
              value={data.summary}
              onChange={updateSummary}
              rows={5}
              maxLength={900}
              placeholder="Ceritakan singkat siapa kamu, pengalamanmu, dan nilai yang kamu bawa. Contoh: Teknisi mesin dengan pengalaman 5 tahun di industri manufaktur..."
              hint={`${data.summary.trim().length} karakter · 2–4 kalimat yang fokus pada kekuatan dan tujuan kariermu.`}
            />
          </AccordionSection>

          {/* ---------------------------- Education --------------------------- */}
          <AccordionSection
            id="education"
            title="Pendidikan"
            icon={GraduationCap}
            count={data.education.length}
            summary={countText(data.education.length, 'pendidikan')}
            open={openSections.has('education')}
            onToggle={toggleSection}
          >
            {data.education.length === 0 && (
              <p className="empty-note">Belum ada riwayat pendidikan. Tambahkan sekolah atau kuliah terakhir kamu.</p>
            )}
            <div className="item-list">
              {data.education.map((edu, index) => {
                const hasContent = Boolean(
                  edu.school || edu.major || edu.startYear || edu.endYear || edu.grade || edu.description
                );
                const title = hasContent ? eduTitle(edu) : 'Pendidikan baru';
                const period = formatYearRange(edu.startYear, edu.endYear);
                const subtitle = [edu.school, period].filter(Boolean).join(' · ') || 'Belum diisi';
                const isEditing = editing?.type === 'education' && editing.id === edu.id;
                return (
                  <ItemCard
                    key={edu.id}
                    icon={GraduationCap}
                    title={title}
                    subtitle={subtitle}
                    editing={isEditing}
                    isFirst={index === 0}
                    isLast={index === data.education.length - 1}
                    onEdit={() => setEditing({ type: 'education', id: edu.id })}
                    onDone={() => setEditing(null)}
                    onDelete={() => removeItem('education', edu.id)}
                    onMove={(direction) => moveItem('education', edu.id, direction)}
                  >
                    <div className="field-grid">
                      <SelectField
                        label="Jenjang"
                        value={edu.degree}
                        onChange={(value) => updateItem('education', edu.id, { degree: value })}
                        options={DEGREE_OPTIONS}
                      />
                      <TextField
                        label="Jurusan / program"
                        value={edu.major}
                        onChange={(value) => updateItem('education', edu.id, { major: value })}
                        placeholder="Contoh: Teknik Mesin"
                        maxLength={60}
                      />
                      <TextField
                        className="span-2"
                        label="Institusi / sekolah"
                        value={edu.school}
                        onChange={(value) => updateItem('education', edu.id, { school: value })}
                        placeholder="Contoh: SMK YPM 1 Taman"
                        maxLength={80}
                      />
                      <TextField
                        label="Tahun mulai"
                        value={edu.startYear}
                        onChange={(value) => updateItem('education', edu.id, { startYear: value.replace(/[^\d]/g, '').slice(0, 4) })}
                        placeholder="2013"
                        inputMode="numeric"
                        maxLength={4}
                      />
                      <TextField
                        label="Tahun selesai"
                        value={edu.endYear}
                        onChange={(value) => updateItem('education', edu.id, { endYear: value.replace(/[^\d]/g, '').slice(0, 4) })}
                        placeholder="2016"
                        inputMode="numeric"
                        maxLength={4}
                      />
                      <TextField
                        className="span-2"
                        label="Nilai / IPK (opsional)"
                        value={edu.grade}
                        onChange={(value) => updateItem('education', edu.id, { grade: value })}
                        placeholder="Contoh: 3.65/4.00 atau 84,5/100"
                        maxLength={30}
                      />
                      <TextAreaField
                        className="span-2"
                        label="Catatan tambahan (opsional)"
                        value={edu.description}
                        onChange={(value) => updateItem('education', edu.id, { description: value })}
                        rows={2}
                        placeholder="Prestasi, organisasi, atau mata pelajaran relevan"
                        maxLength={240}
                      />
                    </div>
                  </ItemCard>
                );
              })}
            </div>
            <button type="button" className="add-btn" onClick={() => addItem('education')}>
              <Plus size={16} aria-hidden="true" /> Tambah pendidikan
            </button>
          </AccordionSection>

          {/* ---------------------------- Experience -------------------------- */}
          <AccordionSection
            id="experience"
            title="Pengalaman kerja"
            icon={Briefcase}
            count={data.experience.length}
            summary={countText(data.experience.length, 'pengalaman')}
            open={openSections.has('experience')}
            onToggle={toggleSection}
          >
            {data.experience.length === 0 && (
              <p className="empty-note">
                Belum ada pengalaman kerja. Tambahkan pekerjaan, magang, atau proyek yang relevan.
              </p>
            )}
            <div className="item-list">
              {data.experience.map((exp, index) => {
                const title = exp.role.trim() || 'Pengalaman baru';
                const period = formatPeriod(exp.startMonth, exp.endMonth, exp.current);
                const subtitle = [exp.company.trim(), period].filter(Boolean).join(' · ') || 'Belum diisi';
                const isEditing = editing?.type === 'experience' && editing.id === exp.id;
                return (
                  <ItemCard
                    key={exp.id}
                    icon={Briefcase}
                    title={title}
                    subtitle={subtitle}
                    editing={isEditing}
                    isFirst={index === 0}
                    isLast={index === data.experience.length - 1}
                    onEdit={() => setEditing({ type: 'experience', id: exp.id })}
                    onDone={() => setEditing(null)}
                    onDelete={() => removeItem('experience', exp.id)}
                    onMove={(direction) => moveItem('experience', exp.id, direction)}
                  >
                    <div className="field-grid">
                      <TextField
                        label="Posisi"
                        value={exp.role}
                        onChange={(value) => updateItem('experience', exp.id, { role: value })}
                        placeholder="Contoh: Operator Produksi"
                        maxLength={70}
                      />
                      <TextField
                        label="Perusahaan"
                        value={exp.company}
                        onChange={(value) => updateItem('experience', exp.id, { company: value })}
                        placeholder="Contoh: PT Sinar Teknologi"
                        maxLength={80}
                      />
                      <TextField
                        className="span-2"
                        label="Lokasi (opsional)"
                        value={exp.location}
                        onChange={(value) => updateItem('experience', exp.id, { location: value })}
                        placeholder="Contoh: Sidoarjo"
                        maxLength={50}
                      />
                      <TextField
                        label="Mulai"
                        type="month"
                        value={exp.startMonth}
                        onChange={(value) => updateItem('experience', exp.id, { startMonth: value })}
                      />
                      <TextField
                        label="Selesai"
                        type="month"
                        value={exp.endMonth}
                        disabled={exp.current}
                        onChange={(value) => updateItem('experience', exp.id, { endMonth: value })}
                      />
                      <label className="check-field span-2">
                        <input
                          type="checkbox"
                          checked={Boolean(exp.current)}
                          onChange={(event) =>
                            updateItem('experience', exp.id, {
                              current: event.target.checked,
                              ...(event.target.checked ? { endMonth: '' } : {}),
                            })
                          }
                        />
                        <span className="check-box" aria-hidden="true">
                          <Check size={12} />
                        </span>
                        <span>Masih bekerja di sini</span>
                      </label>
                      <TextAreaField
                        className="span-2"
                        label="Deskripsi pekerjaan"
                        value={exp.description}
                        onChange={(value) => updateItem('experience', exp.id, { description: value })}
                        rows={4}
                        placeholder={'Satu poin per baris. Contoh:\n- Mengoperasikan mesin produksi sesuai standar\n- Menjaga target produksi harian'}
                        hint="Tiap baris ditampilkan sebagai poin di CV."
                        maxLength={1200}
                      />
                    </div>
                  </ItemCard>
                );
              })}
            </div>
            <button type="button" className="add-btn" onClick={() => addItem('experience')}>
              <Plus size={16} aria-hidden="true" /> Tambah pengalaman
            </button>
          </AccordionSection>

          {/* ---------------------------- Skills ------------------------------ */}
          <AccordionSection
            id="skills"
            title="Keahlian"
            icon={Sparkles}
            count={data.skills.length}
            summary={countText(data.skills.length, 'keahlian')}
            open={openSections.has('skills')}
            onToggle={toggleSection}
          >
            {data.skills.length > 0 ? (
              <div className="skill-chips">
                {data.skills.map((skill, index) => (
                  <span className="skill-chip" key={`${skill}-${index}`}>
                    {skill}
                    <button type="button" aria-label={`Hapus keahlian ${skill}`} onClick={() => removeSkill(index)}>
                      <X size={12} aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="empty-note">Belum ada keahlian. Tambahkan minimal 3 keahlian yang relevan dengan posisi yang dilamar.</p>
            )}
            <div className="skill-add">
              <input
                className="input"
                type="text"
                value={skillInput}
                onChange={(event) => setSkillInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    addSkill(skillInput);
                  }
                }}
                placeholder="Tambah keahlian, mis. Komunikasi"
                maxLength={48}
                aria-label="Tambah keahlian"
              />
              <button type="button" className="btn btn-soft btn-sm" onClick={() => addSkill(skillInput)} disabled={!skillInput.trim()}>
                <Plus size={15} aria-hidden="true" /> Tambah
              </button>
            </div>
            {suggestions.length > 0 && (
              <div className="skill-suggest">
                <span>Saran:</span>
                {suggestions.map((suggestion) => (
                  <button type="button" key={suggestion} onClick={() => addSkill(suggestion)}>
                    + {suggestion}
                  </button>
                ))}
              </div>
            )}
          </AccordionSection>

          {/* ---------------------------- Languages --------------------------- */}
          <AccordionSection
            id="languages"
            title="Bahasa"
            icon={Languages}
            count={data.languages.length}
            summary={countText(data.languages.length, 'bahasa')}
            open={openSections.has('languages')}
            onToggle={toggleSection}
          >
            {data.languages.length > 0 && (
              <div className="lang-list">
                {data.languages.map((lang) => (
                  <div className="lang-row" key={lang.id}>
                    <input
                      className="input"
                      type="text"
                      aria-label="Nama bahasa"
                      value={lang.name}
                      onChange={(event) => updateItem('language', lang.id, { name: event.target.value })}
                      placeholder="Contoh: Bahasa Inggris"
                      maxLength={40}
                    />
                    <select
                      className="input select lang-level"
                      aria-label="Tingkat kemampuan"
                      value={lang.level || 'Menengah'}
                      onChange={(event) => updateItem('language', lang.id, { level: event.target.value })}
                    >
                      {LEVELS.map((level) => (
                        <option value={level} key={level}>
                          {level}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="icon-btn danger"
                      aria-label={`Hapus ${lang.name || 'bahasa'}`}
                      title="Hapus"
                      onClick={() => removeItem('language', lang.id)}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button type="button" className="add-btn" onClick={() => addItem('language')}>
              <Plus size={16} aria-hidden="true" /> Tambah bahasa
            </button>
          </AccordionSection>

          {/* ---------------------------- Certifications ---------------------- */}
          <AccordionSection
            id="certifications"
            title="Sertifikasi & pelatihan"
            icon={Award}
            count={data.certifications.length}
            summary={countText(data.certifications.length, 'sertifikasi')}
            open={openSections.has('certifications')}
            onToggle={toggleSection}
          >
            {data.certifications.length === 0 && (
              <p className="empty-note">Belum ada sertifikasi. Tambahkan sertifikat, pelatihan, atau lisensi yang relevan.</p>
            )}
            <div className="item-list">
              {data.certifications.map((cert, index) => {
                const title = cert.name.trim() || 'Sertifikasi baru';
                const subtitle = [cert.issuer.trim(), cert.year.trim()].filter(Boolean).join(' · ') || 'Belum diisi';
                const isEditing = editing?.type === 'certification' && editing.id === cert.id;
                return (
                  <ItemCard
                    key={cert.id}
                    icon={Award}
                    title={title}
                    subtitle={subtitle}
                    editing={isEditing}
                    isFirst={index === 0}
                    isLast={index === data.certifications.length - 1}
                    onEdit={() => setEditing({ type: 'certification', id: cert.id })}
                    onDone={() => setEditing(null)}
                    onDelete={() => removeItem('certification', cert.id)}
                    onMove={(direction) => moveItem('certification', cert.id, direction)}
                  >
                    <div className="field-grid">
                      <TextField
                        className="span-2"
                        label="Nama sertifikasi / pelatihan"
                        value={cert.name}
                        onChange={(value) => updateItem('certification', cert.id, { name: value })}
                        placeholder="Contoh: Sertifikat Kompetensi Teknisi Mesin"
                        maxLength={90}
                      />
                      <TextField
                        label="Penerbit"
                        value={cert.issuer}
                        onChange={(value) => updateItem('certification', cert.id, { issuer: value })}
                        placeholder="Contoh: BNSP"
                        maxLength={60}
                      />
                      <TextField
                        label="Tahun"
                        value={cert.year}
                        onChange={(value) => updateItem('certification', cert.id, { year: value.replace(/[^\d]/g, '').slice(0, 4) })}
                        placeholder="2022"
                        inputMode="numeric"
                        maxLength={4}
                      />
                    </div>
                  </ItemCard>
                );
              })}
            </div>
            <button type="button" className="add-btn" onClick={() => addItem('certification')}>
              <Plus size={16} aria-hidden="true" /> Tambah sertifikasi
            </button>
          </AccordionSection>
        </>
      ) : (
        <>
          {/* ---------------------------- Recipient --------------------------- */}
          <AccordionSection
            id="recipient"
            title="Penerima & posisi"
            icon={Mail}
            summary={coverSummary}
            open={openSections.has('recipient')}
            onToggle={toggleSection}
          >
            <div className="field-grid">
              <TextField
                className="span-2"
                label="Perusahaan / instansi"
                value={cover.company}
                onChange={(value) => updateCover({ company: value })}
                placeholder="Contoh: PT Sinar Teknologi Nusantara"
                maxLength={80}
              />
              <TextField
                className="span-2"
                label="Posisi yang dilamar"
                value={cover.position}
                onChange={(value) => updateCover({ position: value })}
                placeholder="Contoh: Operator Produksi"
                maxLength={80}
              />
              <TextField
                label="Nama penerima (opsional)"
                value={cover.recipientName}
                onChange={(value) => updateCover({ recipientName: value })}
                placeholder="Contoh: Bapak Hendra Wijaya"
                maxLength={60}
              />
              <TextField
                label="Jabatan penerima (opsional)"
                value={cover.recipientTitle}
                onChange={(value) => updateCover({ recipientTitle: value })}
                placeholder="Contoh: Manajer HRD"
                maxLength={60}
              />
              <TextAreaField
                className="span-2"
                label="Alamat perusahaan (opsional)"
                value={cover.companyAddress}
                onChange={(value) => updateCover({ companyAddress: value })}
                rows={2}
                placeholder="Jl. Raya Industri No. 45, Sidoarjo, Jawa Timur 61252"
                maxLength={180}
              />
            </div>
            <p className="inline-hint">
              <Info size={14} aria-hidden="true" /> Jika nama penerima kosong, surat akan dialamatkan kepada “Bapak/Ibu Pimpinan”.
            </p>
          </AccordionSection>

          {/* ---------------------------- Letter content ---------------------- */}
          <AccordionSection
            id="content"
            title="Konten surat"
            icon={PenLine}
            summary={contentSummary}
            open={openSections.has('content')}
            onToggle={toggleSection}
          >
            <div className="draft-card">
              <span className="draft-icon" aria-hidden="true">
                <Wand2 size={18} />
              </span>
              <div className="draft-text">
                <strong>{cover.body.trim() ? 'Mau susun ulang dari awal?' : 'Bingung mulai dari mana?'}</strong>
                <p>Susun draf otomatis dari data profil, pendidikan, dan pengalamanmu. Setelah itu, edit bebas sesuai gayamu.</p>
              </div>
              <button type="button" className="btn btn-soft btn-sm draft-btn" onClick={handleDraft}>
                <Sparkles size={14} aria-hidden="true" />
                {cover.body.trim() ? 'Susun ulang' : 'Susun draf'}
              </button>
            </div>
            <div className="draft-options">
              <label className="draft-version-field">
                <span className="field-label">Versi draf</span>
                <select className="input select" value={draftVersion} onChange={(event) => setDraftVersion(event.target.value)}>
                  {DRAFT_VERSIONS.map((version) => (
                    <option key={version.id} value={version.id}>
                      {version.name}
                    </option>
                  ))}
                </select>
              </label>
              <p className="draft-version-desc">{DRAFT_VERSIONS.find((version) => version.id === draftVersion)?.desc}</p>
            </div>

            <div className="field-grid">
              <TextField
                label="Kota"
                value={cover.city}
                onChange={(value) => updateCover({ city: value })}
                placeholder="Contoh: Sidoarjo"
                maxLength={40}
              />
              <TextField
                label="Tanggal"
                type="date"
                value={cover.date}
                onChange={(value) => updateCover({ date: value })}
              />
              <TextField
                className="span-2"
                label="Subjek"
                value={cover.subject}
                onChange={(value) => updateCover({ subject: value })}
                placeholder="Permohonan Lamaran Pekerjaan sebagai Operator Produksi"
                maxLength={120}
              />
              <TextField
                className="span-2"
                label="Salam pembuka"
                value={cover.greeting}
                onChange={(value) => updateCover({ greeting: value })}
                placeholder="Dengan hormat,"
                maxLength={60}
              />
              <TextAreaField
                className="span-2"
                label="Isi surat"
                value={cover.body}
                onChange={(value) => updateCover({ body: value })}
                rows={14}
                placeholder={'Tulis surat lamaranmu di sini...\n\nPisahkan setiap paragraf dengan satu baris kosong.'}
                hint="Pisahkan paragraf dengan baris kosong."
                maxLength={4500}
              />
              <TextField
                className="span-2"
                label="Salam penutup"
                value={cover.closing}
                onChange={(value) => updateCover({ closing: value })}
                placeholder="Hormat saya,"
                maxLength={40}
              />
              <div className="field span-2">
                <span className="field-label">Posisi salam penutup &amp; tanda tangan</span>
                <div className="segmented" role="group" aria-label="Posisi salam penutup dan tanda tangan">
                  {CLOSING_ALIGNS.map((align) => {
                    const active = (settings.closingAlign || 'right') === align.id;
                    return (
                      <button
                        type="button"
                        key={align.id}
                        className={`segmented-btn${active ? ' is-active' : ''}`}
                        aria-pressed={active}
                        onClick={() => updateSettings({ closingAlign: align.id })}
                      >
                        {align.name}
                      </button>
                    );
                  })}
                </div>
                <span className="field-hint">Mengatur posisi teks “Hormat saya” dan nama tanda tangan, termasuk di CV template Generik dan Klasik.</span>
              </div>
            </div>
          </AccordionSection>

          {/* ---------------------------- Sender ------------------------------ */}
          <AccordionSection
            id="sender"
            title="Data pengirim"
            icon={UserRound}
            summary={personalSummary}
            open={openSections.has('sender')}
            onToggle={toggleSection}
          >
            <p className="inline-hint inline-hint-top">
              <Info size={14} aria-hidden="true" /> Data ini juga dipakai di CV, jadi kamu cukup mengisinya sekali.
            </p>
            <PersonalFields profile={profile} updateProfile={updateProfile} notify={notify} compact />
          </AccordionSection>
        </>
      )}

      <p className="form-footnote">
        <Info size={13} aria-hidden="true" /> Perubahan tersimpan otomatis di peramban perangkat ini.
      </p>
    </div>
  );
}
