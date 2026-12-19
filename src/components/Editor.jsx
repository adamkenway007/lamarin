import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  Cloud,
  CloudOff,
  Download,
  FileDown,
  FileText,
  LoaderCircle,
  Mail,
  MoreVertical,
  RotateCcw,
  Trash2,
  Upload,
  Braces,
  Eye,
  PencilLine,
} from 'lucide-react';
import DocPage from './Documents';
import EditorForm from './EditorForm';
import Preview from './Preview';
import { ConfirmDialog, Dropdown, Logo, ToastStack } from './ui';
import {
  STORAGE_KEY,
  createEmptyData,
  createSampleData,
  normalizeData,
} from '../data/sample';
import { downloadBlob, slugify, uid } from '../lib/helpers';

export default function Editor({ data, setData, docType, onSwitchDoc, onGoHome }) {
  const isCover = docType === 'cover';
  const titleKey = isCover ? 'coverTitle' : 'cvTitle';
  const fallbackTitle = isCover ? 'Surat Lamaran Tanpa Judul' : 'CV Tanpa Judul';
  const title = data[titleKey] ?? '';

  const [mobileView, setMobileView] = useState('edit');
  const [saveState, setSaveState] = useState('saved');
  const [toasts, setToasts] = useState([]);
  const [confirm, setConfirm] = useState(null);
  const [exporting, setExporting] = useState(null);
  const [portalMode, setPortalMode] = useState('single');
  const fileInputRef = useRef(null);
  const printRef = useRef(null);
  const firstSave = useRef(true);
  const dataRef = useRef(data);
  dataRef.current = data;

  const flushSave = useCallback(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(dataRef.current));
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
  }, []);

  /* Auto-save to local storage */
  useEffect(() => {
    if (firstSave.current) {
      firstSave.current = false;
      return undefined;
    }
    setSaveState('saving');
    const timer = window.setTimeout(flushSave, 350);
    return () => window.clearTimeout(timer);
  }, [data, flushSave]);

  /* Never lose pending changes when the tab is closed or reloaded */
  useEffect(() => {
    const handleFlush = () => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(dataRef.current));
      } catch {
        /* ignore storage errors on unload */
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') handleFlush();
    };
    window.addEventListener('pagehide', handleFlush);
    window.addEventListener('beforeunload', handleFlush);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('pagehide', handleFlush);
      window.removeEventListener('beforeunload', handleFlush);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  /* Tab title doubles as the suggested PDF filename */
  useEffect(() => {
    document.title = title.trim() || fallbackTitle;
  }, [title, fallbackTitle]);

  const notify = useCallback((message, type = 'success', action = null) => {
    const id = uid();
    setToasts((previous) => [...previous.slice(-2), { id, message, type, ...(action || {}) }]);
    window.setTimeout(
      () => {
        setToasts((previous) => previous.filter((toast) => toast.id !== id));
      },
      action ? 6500 : 3400
    );
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id));
  }, []);

  const updateSettings = (patch) => {
    setData((previous) => ({ ...previous, settings: { ...previous.settings, ...patch } }));
  };

  const setTitle = (value) => {
    setData((previous) => ({ ...previous, [titleKey]: value }));
  };

  const combinedTitle =
    [data.coverTitle?.trim(), data.cvTitle?.trim()].filter(Boolean).join(' + ') || 'Paket Lamaran';

  const handleDownloadPdf = async (both = false) => {
    if (exporting) return;
    setExporting(both ? 'pdf-both' : 'pdf');
    notify(both ? 'Menyiapkan PDF 2 halaman...' : 'Menyiapkan file PDF...', 'info');
    try {
      if (both) {
        setPortalMode('both');
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }
      const { downloadPdfFromPortal } = await import('../lib/exportPdf');
      const result = await downloadPdfFromPortal(printRef.current, both ? combinedTitle : title.trim() || fallbackTitle);
      notify(
        result.pages > 1 ? `PDF ${result.pages} halaman berhasil diunduh.` : 'PDF berhasil diunduh.',
        'success'
      );
    } catch (error) {
      console.error('PDF export failed', error);
      notify(error?.message || 'PDF gagal dibuat. Coba lagi ya.', 'error');
    } finally {
      setPortalMode('single');
      setExporting(null);
    }
  };

  const handleDownloadDocx = async (both = false) => {
    if (exporting) return;
    setExporting(both ? 'docx-both' : 'docx');
    notify(both ? 'Menyiapkan DOCX 2 halaman...' : 'Menyiapkan file DOCX...', 'info');
    try {
      const { downloadDocx } = await import('../lib/exportDocx');
      await downloadDocx(data, both ? 'both' : docType, both ? combinedTitle : title.trim() || fallbackTitle);
      notify('DOCX berhasil diunduh. Bisa diedit di Word, WPS, atau Google Docs.', 'success');
    } catch (error) {
      console.error('DOCX export failed', error);
      notify(error?.message || 'DOCX gagal dibuat. Coba lagi ya.', 'error');
    } finally {
      setExporting(null);
    }
  };

  const handleExport = () => {
    downloadBlob(JSON.stringify(data, null, 2), `${slugify(title, 'lamarin')}.json`);
    notify('Data berhasil diekspor sebagai file JSON.', 'success');
  };

  const handleImportFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || !('profile' in parsed || 'cover' in parsed)) {
        throw new Error('Format tidak dikenali');
      }
      setData(normalizeData(parsed));
      notify('Data berhasil diimpor. Dokumenmu sudah diperbarui.', 'success');
    } catch {
      notify('File tidak bisa dibaca. Gunakan file JSON hasil ekspor Lamarin.', 'error');
    } finally {
      event.target.value = '';
    }
  };

  const askLoadSample = () => {
    setConfirm({
      title: 'Muat data contoh?',
      message: 'Semua isian saat ini akan diganti dengan data contoh Rizky Pratama. Tindakan ini tidak bisa dibatalkan.',
      confirmLabel: 'Muat contoh',
      danger: false,
      action: () => {
        setData(createSampleData());
        setConfirm(null);
        notify('Data contoh berhasil dimuat.', 'success');
      },
    });
  };

  const askStartEmpty = () => {
    setConfirm({
      title: 'Mulai dari kosong?',
      message: 'Semua isian CV dan surat lamaran saat ini akan dihapus. Tindakan ini tidak bisa dibatalkan.',
      confirmLabel: 'Ya, kosongkan',
      danger: true,
      action: () => {
        setData(createEmptyData());
        setConfirm(null);
        setMobileView('edit');
        notify('Dokumen dikosongkan. Mulai isi data di panel kiri.', 'info');
      },
    });
  };

  const displayTitle = title.trim() || fallbackTitle;
  const titleWidth = Math.min(Math.max(displayTitle.length + 2, 14), 36);

  const saveLabel =
    saveState === 'saving' ? 'Menyimpan...' : saveState === 'error' ? 'Gagal menyimpan' : 'Tersimpan di perangkat';

  return (
    <div className="editor-shell">
      <header className="editor-topbar">
        <div className="tb-left">
          <button type="button" className="tb-home" onClick={onGoHome} aria-label="Kembali ke beranda Lamarin" title="Ke beranda">
            <Logo dark />
          </button>
          <span className="tb-sep" aria-hidden="true" />
          <div className="doc-switch" role="group" aria-label="Jenis dokumen">
            <button
              type="button"
              className={`doc-tab${!isCover ? ' is-active' : ''}`}
              aria-pressed={!isCover}
              onClick={() => onSwitchDoc('cv')}
            >
              <FileText size={14} aria-hidden="true" />
              <span>CV</span>
            </button>
            <button
              type="button"
              className={`doc-tab${isCover ? ' is-active' : ''}`}
              aria-pressed={isCover}
              onClick={() => onSwitchDoc('cover')}
            >
              <Mail size={14} aria-hidden="true" />
              <span className="doc-tab-long">Surat Lamaran</span>
              <span className="doc-tab-short">Surat</span>
            </button>
          </div>
        </div>

        <div className="tb-center">
          <input
            className="tb-title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={fallbackTitle}
            aria-label="Nama dokumen"
            title="Klik untuk mengganti nama dokumen"
            maxLength={60}
            spellCheck="false"
            style={{ width: `${titleWidth}ch` }}
          />
          <span className={`tb-save tb-save-${saveState}`} role="status" aria-live="polite">
            {saveState === 'saving' && <LoaderCircle size={12} className="spin" aria-hidden="true" />}
            {saveState === 'error' && <CloudOff size={12} aria-hidden="true" />}
            {saveState === 'saved' && <Cloud size={12} aria-hidden="true" />}
            <span>{saveLabel}</span>
          </span>
        </div>

        <div className="tb-right">
          <Dropdown
            align="end"
            panelClass="dd-header dd-download-menu"
            panelStyle={{ width: 292 }}
            trigger={(props) => (
              <button
                type="button"
                className="tb-download"
                {...props}
                disabled={Boolean(exporting)}
                aria-busy={Boolean(exporting)}
              >
                {exporting ? (
                  <LoaderCircle size={15} className="spin" aria-hidden="true" />
                ) : (
                  <Download size={15} aria-hidden="true" />
                )}
                <span>{exporting ? 'Menyiapkan...' : 'Unduh'}</span>
                {!exporting && <ChevronDown size={13} className="tb-download-chev" aria-hidden="true" />}
              </button>
            )}
          >
            {(close) => (
              <>
                <p className="dd-title">Unduh dokumen</p>
                <button
                  type="button"
                  role="menuitem"
                  className="menu-item"
                  disabled={exporting === 'pdf'}
                  onClick={() => {
                    close();
                    handleDownloadPdf();
                  }}
                >
                  <span className="menu-item-icon">
                    <FileDown size={17} aria-hidden="true" />
                  </span>
                  <span className="menu-item-text">
                    <strong>Unduh PDF (.pdf)</strong>
                    <small>Langsung terunduh. Ukuran A4, siap dikirim atau dicetak.</small>
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="menu-item"
                  disabled={exporting === 'docx'}
                  onClick={() => {
                    close();
                    handleDownloadDocx();
                  }}
                >
                  <span className="menu-item-icon">
                    <FileText size={17} aria-hidden="true" />
                  </span>
                  <span className="menu-item-text">
                    <strong>Unduh DOCX (.docx)</strong>
                    <small>Bisa diedit di Word, WPS, atau Google Docs.</small>
                  </span>
                </button>
                <span className="menu-separator" role="separator" />
                <p className="menu-section-label">Paket 2 halaman (surat lamaran + CV)</p>
                <button
                  type="button"
                  role="menuitem"
                  className="menu-item"
                  disabled={exporting === 'pdf-both'}
                  onClick={() => {
                    close();
                    handleDownloadPdf(true);
                  }}
                >
                  <span className="menu-item-icon">
                    <FileDown size={17} aria-hidden="true" />
                  </span>
                  <span className="menu-item-text">
                    <strong>Unduh PDF (Surat + CV)</strong>
                    <small>Dua halaman dalam satu file: surat lamaran lalu CV.</small>
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="menu-item"
                  disabled={exporting === 'docx-both'}
                  onClick={() => {
                    close();
                    handleDownloadDocx(true);
                  }}
                >
                  <span className="menu-item-icon">
                    <FileText size={17} aria-hidden="true" />
                  </span>
                  <span className="menu-item-text">
                    <strong>Unduh DOCX (Surat + CV)</strong>
                    <small>Dua halaman dalam satu file Word, siap diedit.</small>
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="menu-item"
                  onClick={() => {
                    close();
                    handleExport();
                  }}
                >
                  <span className="menu-item-icon">
                    <Braces size={17} aria-hidden="true" />
                  </span>
                  <span className="menu-item-text">
                    <strong>Ekspor data (.json)</strong>
                    <small>Simpan semua isian untuk dicadangkan atau dipindahkan.</small>
                  </span>
                </button>
              </>
            )}
          </Dropdown>

          <Dropdown
            align="end"
            panelClass="dd-header dd-more-menu"
            panelStyle={{ width: 246 }}
            trigger={(props) => (
              <button type="button" className="tb-more" {...props} aria-label="Menu lainnya">
                <MoreVertical size={18} aria-hidden="true" />
              </button>
            )}
          >
            {(close) => (
              <>
                <button
                  type="button"
                  role="menuitem"
                  className="menu-row"
                  onClick={() => {
                    close();
                    askLoadSample();
                  }}
                >
                  <RotateCcw size={15} aria-hidden="true" /> Muat data contoh
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="menu-row"
                  onClick={() => {
                    close();
                    fileInputRef.current?.click();
                  }}
                >
                  <Upload size={15} aria-hidden="true" /> Impor data (.json)
                </button>
                <span className="menu-separator" aria-hidden="true" />
                <button
                  type="button"
                  role="menuitem"
                  className="menu-row menu-row-danger"
                  onClick={() => {
                    close();
                    askStartEmpty();
                  }}
                >
                  <Trash2 size={15} aria-hidden="true" /> Mulai dari kosong
                </button>
              </>
            )}
          </Dropdown>
        </div>
      </header>

      <div className="mobile-tabs" role="tablist" aria-label="Tampilan editor">
        <button
          type="button"
          role="tab"
          aria-selected={mobileView === 'edit'}
          className={`mobile-tab${mobileView === 'edit' ? ' is-active' : ''}`}
          onClick={() => setMobileView('edit')}
        >
          <PencilLine size={15} aria-hidden="true" /> Isi data
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileView === 'preview'}
          className={`mobile-tab${mobileView === 'preview' ? ' is-active' : ''}`}
          onClick={() => setMobileView('preview')}
        >
          <Eye size={15} aria-hidden="true" /> Pratinjau
        </button>
      </div>

      <main className="editor-main" data-view={mobileView}>
        <section className="form-pane" aria-label="Formulir dokumen">
          <EditorForm
            data={data}
            setData={setData}
            docType={docType}
            notify={notify}
            onSwitchDoc={onSwitchDoc}
            flushSave={flushSave}
          />
        </section>
        <Preview data={data} docType={docType} updateSettings={updateSettings} />
      </main>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={handleImportFile}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.title}
        message={confirm?.message}
        confirmLabel={confirm?.confirmLabel}
        danger={confirm?.danger}
        onConfirm={() => confirm?.action?.()}
        onCancel={() => setConfirm(null)}
      />

      {createPortal(
        <div className={`print-portal${portalMode === 'both' ? ' is-both' : ''}`} aria-hidden="true" ref={printRef}>
          {portalMode === 'both' ? (
            <>
              <DocPage data={data} docType="cover" />
              <DocPage data={data} docType="cv" />
            </>
          ) : (
            <DocPage data={data} docType={docType} />
          )}
        </div>,
        document.body
      )}
    </div>
  );
}
