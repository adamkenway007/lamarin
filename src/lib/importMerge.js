import { createEmptyData } from '../data/sample';

const hasText = (value) => (typeof value === 'string' ? value.trim().length > 0 : Boolean(value));

const nonEmptyFields = (object) =>
  Object.fromEntries(Object.entries(object || {}).filter(([, value]) => hasText(value)));

/**
 * Put imported CV / cover letter data into the app state.
 * Existing template, font, colour and spacing are kept.
 */
export function mergeImportedData(current, imported) {
  const base = createEmptyData();
  const next = { ...current, settings: { ...current.settings } };
  const name = imported.profile?.fullName?.trim();

  if (imported.hasCv) {
    next.profile = { ...base.profile, ...imported.profile, photo: imported.profile?.photo || '' };
    next.summary = imported.summary || '';
    next.education = imported.education || [];
    next.experience = imported.experience || [];
    next.skills = imported.skills || [];
    next.languages = imported.languages || [];
    next.certifications = imported.certifications || [];
    if (name) next.cvTitle = `CV ${name}`.slice(0, 60);
  } else {
    const incoming = nonEmptyFields(imported.profile);
    if (!incoming.photo) {
      delete incoming.photoZoom;
      delete incoming.photoRotate;
      delete incoming.photoX;
      delete incoming.photoY;
    }
    next.profile = { ...current.profile, ...incoming };
  }

  if (imported.hasCover) {
    const coverBase = imported.hasCv ? base.cover : current.cover;
    next.cover = {
      ...coverBase,
      ...base.cover,
      ...nonEmptyFields(imported.cover),
      date: imported.cover?.date || base.cover.date,
    };
    if (name) next.coverTitle = `Surat Lamaran ${name}`.slice(0, 60);
  }

  return next;
}
