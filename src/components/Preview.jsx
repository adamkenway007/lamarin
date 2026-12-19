import { useCallback, useEffect, useRef, useState } from 'react';
import {
  LayoutTemplate,
  ChevronDown,
  AlignJustify,
  Minus,
  Plus,
  Check,
  Eye,
  Type,
} from 'lucide-react';
import DocPage from './Documents';
import { ACCENTS, TEMPLATES, FONTS, DENSITIES, TYPO_SECTIONS, SECTION_FONTS, getTemplate } from '../data/sample';
import { clamp } from '../lib/helpers';
import { Dropdown } from './ui';

const FONT_FAMILY = {
  jakarta: "'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', sans-serif",
  inter: "'Inter Variable', Inter, Arial, sans-serif",
  serif: "'Source Serif 4 Variable', 'Source Serif 4', Georgia, serif",
};

const ZOOM_MIN = 0.4;
const ZOOM_MAX = 1.4;
const PAGE_WIDTH = 794;

export default function Preview({ data, docType, updateSettings }) {
  const viewportRef = useRef(null);
  const [fitZoom, setFitZoom] = useState(0.8);
  const [zoomMode, setZoomMode] = useState('fit');

  const settings = data.settings;
  const activeTemplate = getTemplate(settings.template);
  const activeFont = FONTS.find((f) => f.id === settings.font) || FONTS[0];
  const activeDensity = DENSITIES.find((d) => d.id === settings.density) || DENSITIES[1];

  const recomputeFit = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    const width = el.clientWidth;
    if (!width) return;
    const horizontalPadding = width < 640 ? 28 : 64;
    const next = clamp((width - horizontalPadding) / PAGE_WIDTH, 0.34, 1);
    setFitZoom(Math.round(next * 100) / 100);
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return undefined;
    recomputeFit();
    const observer = new ResizeObserver(recomputeFit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [recomputeFit]);

  const zoom = zoomMode === 'fit' ? fitZoom : zoomMode;

  const zoomBy = (delta) => {
    const next = clamp(Math.round((zoom + delta) * 100) / 100, ZOOM_MIN, ZOOM_MAX);
    setZoomMode(next);
  };

  const selectTemplate = (template) => {
    updateSettings({
      template: template.id,
      accent: template.accent,
      ...(template.font ? { font: template.font } : {}),
    });
  };

  const fontLabel = activeFont.short;

  const updateTypography = (key, patch) => {
    const current = settings.typography || {};
    const item = { font: 'inherit', size: '', ...(current[key] || {}), ...patch };
    updateSettings({ typography: { ...current, [key]: item } });
  };

  const resetTypography = () => {
    updateSettings({ typography: Object.fromEntries(TYPO_SECTIONS.map(({ key }) => [key, { font: 'inherit', size: '' }])) });
  };

  return (
    <section className="preview-pane" aria-label="Pratinjau dokumen">
      <div className="preview-scroll" ref={viewportRef}>
        <div className="preview-canvas">
          <div className="page-zoom" style={{ zoom }}>
            <DocPage data={data} docType={docType} />
          </div>
        </div>
      </div>

      <div className="preview-toolbar-wrap">
        <div className="preview-toolbar" role="toolbar" aria-label="Pengaturan tampilan dokumen">
          <Dropdown
            direction="up"
            panelClass="dd-toolbar dd-template-menu"
            trigger={(props) => (
              <button type="button" className="tool-btn" {...props}>
                <LayoutTemplate size={15} aria-hidden="true" />
                <span className="tool-btn-label">Template</span>
                <ChevronDown size={13} className="tool-chev" aria-hidden="true" />
              </button>
            )}
          >
            {(close) => (
              <>
                <p className="dd-title">Pilih template</p>
                <div className="tpl-option-list">
                  {TEMPLATES.map((template) => {
                    const active = template.id === settings.template;
                    return (
                      <button
                        type="button"
                        key={template.id}
                        role="menuitemradio"
                        aria-checked={active}
                        className={`tpl-option${active ? ' is-active' : ''}`}
                        onClick={() => {
                          selectTemplate(template);
                          close();
                        }}
                      >
                        <span className="tpl-option-swatch" style={{ background: template.swatch }} aria-hidden="true" />
                        <span className="tpl-option-text">
                          <strong>{template.name}</strong>
                          <small>{template.short}</small>
                        </span>
                        {active && <Check size={16} className="tpl-option-check" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </Dropdown>

          <Dropdown
            direction="up"
            panelClass="dd-toolbar dd-font-menu"
            trigger={(props) => (
              <button type="button" className="tool-btn" {...props} aria-label={`Font: ${activeFont.name}`}>
                <span className="tool-aa" aria-hidden="true">
                  Aa
                </span>
                <span className="tool-btn-label">{fontLabel}</span>
                <ChevronDown size={13} className="tool-chev" aria-hidden="true" />
              </button>
            )}
          >
            {(close) => (
              <>
                <p className="dd-title">Pilih font</p>
                {FONTS.map((font) => {
                  const active = font.id === settings.font;
                  return (
                    <button
                      type="button"
                      key={font.id}
                      role="menuitemradio"
                      aria-checked={active}
                      className={`menu-option font-option${active ? ' is-active' : ''}`}
                      onClick={() => {
                        updateSettings({ font: font.id });
                        close();
                      }}
                    >
                      <span className="font-aa" style={{ fontFamily: FONT_FAMILY[font.id] }} aria-hidden="true">
                        Aa
                      </span>
                      <span className="menu-option-text">
                        <strong>{font.name}</strong>
                        <small>{font.desc}</small>
                      </span>
                      {active && <Check size={15} className="menu-check" aria-hidden="true" />}
                    </button>
                  );
                })}
              </>
            )}
          </Dropdown>

          <Dropdown
            direction="up"
            panelClass="dd-toolbar dd-typo-menu"
            trigger={(props) => (
              <button type="button" className="tool-btn" {...props} aria-label="Font dan ukuran per bagian">
                <Type size={15} aria-hidden="true" />
                <span className="tool-btn-label tool-btn-secondary">Teks</span>
                <ChevronDown size={13} className="tool-chev" aria-hidden="true" />
              </button>
            )}
          >
            {() => (
              <>
                <p className="dd-title">Font &amp; ukuran per bagian</p>
                <p className="dd-hint">Pilih font dan ukuran untuk tiap bagian. Kosongkan ukuran untuk memakai bawaan template.</p>
                <div className="typo-list">
                  {TYPO_SECTIONS.map(({ key, label }) => {
                    const item = (settings.typography || {})[key] || { font: 'inherit', size: '' };
                    return (
                      <div className="typo-row" key={key}>
                        <span className="typo-row-label">{label}</span>
                        <div className="typo-row-controls">
                          <select
                            className="typo-select"
                            value={item.font || 'inherit'}
                            onChange={(event) => updateTypography(key, { font: event.target.value })}
                            aria-label={`Font ${label}`}
                          >
                            {SECTION_FONTS.map((font) => (
                              <option key={font.id} value={font.id}>
                                {font.name}
                              </option>
                            ))}
                          </select>
                          <input
                            className="typo-size"
                            type="number"
                            min="6"
                            max="40"
                            step="0.5"
                            placeholder="Auto"
                            value={item.size ?? ''}
                            onChange={(event) => {
                              const raw = event.target.value;
                              if (raw === '') {
                                updateTypography(key, { size: '' });
                                return;
                              }
                              const next = Number(raw);
                              if (Number.isFinite(next)) updateTypography(key, { size: Math.round(next * 10) / 10 });
                            }}
                            aria-label={`Ukuran ${label} dalam pt`}
                          />
                          <span className="typo-unit">pt</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <button type="button" className="typo-reset" onClick={resetTypography}>
                  Reset semua ke bawaan
                </button>
              </>
            )}
          </Dropdown>

          <Dropdown
            direction="up"
            panelClass="dd-toolbar dd-density-menu"
            trigger={(props) => (
              <button type="button" className="tool-btn" {...props} aria-label={`Spasi: ${activeDensity.name}`}>
                <AlignJustify size={15} aria-hidden="true" />
                <span className="tool-btn-label tool-btn-secondary">Spasi</span>
                <ChevronDown size={13} className="tool-chev" aria-hidden="true" />
              </button>
            )}
          >
            {(close) => (
              <>
                <p className="dd-title">Jarak &amp; spasi</p>
                {DENSITIES.map((density) => {
                  const active = density.id === settings.density;
                  return (
                    <button
                      type="button"
                      key={density.id}
                      role="menuitemradio"
                      aria-checked={active}
                      className={`menu-option density-option${active ? ' is-active' : ''}`}
                      onClick={() => {
                        updateSettings({ density: density.id });
                        close();
                      }}
                    >
                      <span className={`density-icon density-icon-${density.id}`} aria-hidden="true">
                        <i />
                        <i />
                        <i />
                      </span>
                      <span className="menu-option-text">
                        <strong>{density.name}</strong>
                        <small>{density.desc}</small>
                      </span>
                      {active && <Check size={15} className="menu-check" aria-hidden="true" />}
                    </button>
                  );
                })}
              </>
            )}
          </Dropdown>

          <Dropdown
            direction="up"
            align="end"
            panelClass="dd-toolbar dd-color-menu"
            trigger={(props) => (
              <button type="button" className="tool-btn" {...props} aria-label="Warna aksen">
                <span className="tool-color-dot" style={{ background: settings.accent }} aria-hidden="true" />
                <span className="tool-btn-label tool-btn-secondary">Warna</span>
                <ChevronDown size={13} className="tool-chev" aria-hidden="true" />
              </button>
            )}
          >
            {(close) => (
              <>
                <p className="dd-title">Warna aksen</p>
                <div className="color-grid">
                  {ACCENTS.map((color) => {
                    const active = color.hex.toLowerCase() === String(settings.accent).toLowerCase();
                    return (
                      <button
                        type="button"
                        key={color.hex}
                        role="menuitemradio"
                        aria-checked={active}
                        className={`color-option${active ? ' is-active' : ''}`}
                        onClick={() => {
                          updateSettings({ accent: color.hex });
                          close();
                        }}
                      >
                        <span className="color-circle" style={{ background: color.hex }}>
                          {active && <Check size={15} aria-hidden="true" />}
                        </span>
                        <span>{color.name}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </Dropdown>

          <span className="toolbar-divider" aria-hidden="true" />

          <div className="zoom-group" role="group" aria-label="Ukuran pratinjau">
            <button type="button" className="tool-btn tool-icon" onClick={() => zoomBy(-0.1)} aria-label="Perkecil pratinjau" title="Perkecil">
              <Minus size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="zoom-value"
              onClick={() => setZoomMode('fit')}
              title="Sesuaikan dengan lebar layar"
              aria-label={`Zoom ${Math.round(zoom * 100)} persen. Klik untuk menyesuaikan lebar.`}
            >
              {Math.round(zoom * 100)}%
            </button>
            <button type="button" className="tool-btn tool-icon" onClick={() => zoomBy(0.1)} aria-label="Perbesar pratinjau" title="Perbesar">
              <Plus size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={`tool-btn tool-icon tool-fit${zoomMode === 'fit' ? ' is-active' : ''}`}
              onClick={() => setZoomMode('fit')}
              aria-label="Sesuaikan ke lebar layar"
              title="Sesuaikan ke lebar layar"
            >
              <Eye size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
