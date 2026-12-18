import { useRef, useState } from 'react';
import { Check, Info, LoaderCircle, Sparkles, Upload } from 'lucide-react';
import { IMPORT_ACCEPT, importResumeFile } from '../lib/importFile';
import { mergeImportedData } from '../lib/importMerge';

function resultSummary(result) {
  if (!result) return '';
  const bits = [];
  if (result.profileFields) bits.push(`${result.profileFields} data pribadi`);
  if (result.education) bits.push(`${result.education} pendidikan`);
  if (result.experience) bits.push(`${result.experience} pengalaman`);
  if (result.skills) bits.push(`${result.skills} keahlian`);
  if (result.languages) bits.push(`${result.languages} bahasa`);
  if (result.certifications) bits.push(`${result.certifications} sertifikasi`);
  if (result.hasCover) bits.push('surat lamaran');
  if (result.hasPhoto) bits.push('foto profil');
  return bits.length ? `Terisi otomatis: ${bits.join(', ')}. Periksa dan sesuaikan bila perlu.` : 'Periksa kembali isian di bawah.';
}

export default function ImportPanel({ setData, docType, notify, onSwitchDoc }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const processFile = async (file) => {
    if (!file || busy) return;
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const imported = await importResumeFile(file);
      setData((previous) => mergeImportedData(previous, imported));
      const both = imported.hasCv && imported.hasCover;
      const targetDoc = both ? docType : imported.hasCover ? 'cover' : imported.hasCv ? 'cv' : docType;
      if (targetDoc !== docType) onSwitchDoc?.(targetDoc);
      setResult({ fileName: file.name, ...(imported.stats || {}) });
      notify?.('File berhasil dibaca. Data sudah diisi — silakan ubah manual bila ada yang kurang tepat.', 'success');
    } catch (err) {
      const message = err?.message || 'File gagal dibaca. Coba file .docx atau .pdf lain.';
      setError(message);
      notify?.(message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    processFile(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragOver(false);
    const file = event.dataTransfer?.files?.[0];
    processFile(file);
  };

  return (
    <div
      className={`import-card${dragOver ? ' is-drag' : ''}${busy ? ' is-busy' : ''}`}
      onDragOver={(event) => {
        event.preventDefault();
        if (!busy) setDragOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setDragOver(false);
      }}
      onDrop={handleDrop}
    >
      <div className="import-top">
        <span className="import-icon" aria-hidden="true">
          <Upload size={17} />
        </span>
        <div className="import-copy">
          <strong>Punya CV atau surat lamaran lama?</strong>
          <p>
            Unggah file <b>.docx</b> atau <b>.pdf</b>. Teks dan foto dibaca otomatis untuk mengisi data pribadi, pendidikan,
            pengalaman, dan surat lamaran.
          </p>
        </div>
      </div>

      <div className="import-actions">
        <button
          type="button"
          className="btn btn-primary btn-sm import-btn"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
        >
          {busy ? <LoaderCircle size={14} className="spin" aria-hidden="true" /> : <Sparkles size={14} aria-hidden="true" />}
          {busy ? 'Membaca file...' : 'Unggah & isi otomatis'}
        </button>
        <span className="import-drop-hint">atau seret file ke kotak ini</span>
      </div>

      <p className="import-note">
        <Info size={12} aria-hidden="true" /> Semua hasilnya bisa diedit manual. PDF harus berisi teks yang bisa dipilih
        (bukan hasil scan). Maks. 15 MB.
      </p>

      {result && (
        <div className="import-result" role="status">
          <span className="import-result-icon" aria-hidden="true">
            <Check size={13} strokeWidth={2.6} />
          </span>
          <div>
            <strong>Berhasil membaca {result.fileName}</strong>
            <p>{resultSummary(result)}</p>
          </div>
        </div>
      )}

      {error && (
        <p className="import-error" role="alert">
          {error}
        </p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={IMPORT_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={handleChange}
      />
    </div>
  );
}
