import { downloadBlob, slugify } from './helpers';

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const A4_PX_WIDTH = 794;
const A4_PX_HEIGHT = 1123;

function waitForImages(root) {
  const images = Array.from(root.querySelectorAll('img'));
  return Promise.all(
    images.map(
      (img) =>
        new Promise((resolve) => {
          if (img.complete) {
            resolve();
            return;
          }
          img.addEventListener('load', resolve, { once: true });
          img.addEventListener('error', resolve, { once: true });
          window.setTimeout(resolve, 2500);
        })
    )
  );
}

/**
 * Capture the hidden A4 print page and download it as a real PDF file.
 */
export async function downloadPdfFromPortal(portalEl, title = 'Dokumen') {
  const portal = portalEl;
  if (!portal) throw new Error('Halaman dokumen belum siap.');
  portal.classList.add('is-capturing');

  try {
    if (document.fonts?.ready) await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    const pages = Array.from(portal.querySelectorAll('.doc-page'));
    if (!pages.length) throw new Error('Dokumen belum siap untuk diunduh.');
    await Promise.all(pages.map((page) => waitForImages(page)));

    const [{ default: html2canvas }, jsPdfModule] = await Promise.all([
      import('html2canvas-pro'),
      import('jspdf'),
    ]);
    const jsPDF = jsPdfModule.jsPDF || jsPdfModule.default;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
    let addedPages = 0;

    for (const page of pages) {
      const pageHeight = Math.max(A4_PX_HEIGHT, page.scrollHeight);
      const scale = 2;
      const canvas = await html2canvas(page, {
        scale,
        backgroundColor: '#ffffff',
        useCORS: true,
        allowTaint: false,
        logging: false,
        width: A4_PX_WIDTH,
        height: pageHeight,
        windowWidth: A4_PX_WIDTH,
        windowHeight: pageHeight,
        scrollX: 0,
        scrollY: 0,
      });
      if (!canvas || !canvas.width || !canvas.height) throw new Error('Halaman tidak bisa diproses.');

      const pageCount = Math.max(1, Math.ceil((pageHeight - 5) / A4_PX_HEIGHT));
      const pxPerCss = canvas.height / pageHeight;
      const sliceHeightPx = Math.round(A4_PX_HEIGHT * pxPerCss);

      for (let i = 0; i < pageCount; i += 1) {
        const top = i * sliceHeightPx;
        const available = canvas.height - top;
        if (available <= 0) break;
        const slice = document.createElement('canvas');
        slice.width = canvas.width;
        slice.height = sliceHeightPx;
        const ctx = slice.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, slice.width, slice.height);
        const copyHeight = Math.min(sliceHeightPx, available);
        ctx.drawImage(canvas, 0, top, canvas.width, copyHeight, 0, 0, canvas.width, copyHeight);
        if (addedPages > 0) pdf.addPage();
        pdf.addImage(slice.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, A4_WIDTH_MM, A4_HEIGHT_MM, undefined, 'FAST');
        addedPages += 1;
      }
    }

    const blob = pdf.output('blob');
    const filename = `${slugify(title, 'dokumen')}.pdf`;
    downloadBlob(blob, filename, 'application/pdf');
    return { filename, size: blob.size, pages: addedPages };
  } finally {
    portal.classList.remove('is-capturing');
  }
}
