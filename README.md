# Lamarin — Pembuat CV & Surat Lamaran Kerja

Aplikasi web gratis untuk membuat **CV** dan **surat lamaran kerja** dalam format A4. Isi data sekali, lihat pratinjau langsung, lalu unduh sebagai **PDF** atau **DOCX**. Tanpa akun, tanpa paywall, dan data tersimpan di perangkat pengguna.

**Coba online:** https://adamkenway007.github.io/lamarin/

## Fitur

- **6 template** untuk CV dan surat lamaran: Profesional, Modern, Minimalis (ATS-friendly), Kreatif, **Generik** (format surat resmi Indonesia hitam-putih, mirip lamaran SMK/instansi), dan **Eksekutif** (satu kolom formal).
- **Pratinjau A4 langsung** saat mengetik, dengan pilihan font, warna aksen, jarak spasi, dan zoom.
- **Unduh PDF (.pdf)** langsung jadi (A4, multi-halaman) dan **Unduh DOCX (.docx)** yang bisa diedit di Word, WPS, atau Google Docs.
- **Unggah CV / surat lamaran lama (.docx atau .pdf)** untuk membaca teks dan foto secara otomatis, lalu mengisi data pribadi, pendidikan, pengalaman, keahlian, bahasa, sertifikasi, dan surat lamaran. Semua hasilnya bisa diedit manual.
- **Draf surat lamaran otomatis** dari data profil.
- **Simpan otomatis** di peramban (localStorage), ekspor/impor data JSON, muat data contoh, dan mulai dari kosong.
- **Responsif** di HP dengan tab "Isi data" dan "Pratinjau".

## Batasan impor file

- File `.docx` dibaca langsung di peramban, termasuk foto profil yang tertanam di dokumen.
- File `.pdf` harus berisi **teks yang bisa dipilih/disalin** (bukan hasil scan gambar penuh). Foto profil diekstrak jika tersimpan sebagai gambar JPEG di PDF.
- PDF hasil scan gambar penuh belum didukung OCR. Gunakan file `.docx` atau PDF dengan teks.
- Hasil pembacaan otomatis bersifat perkiraan. Periksa dan sesuaikan isian secara manual bila format file berbeda.

## Menjalankan di lokal

Butuh Node.js 20+.

```bash
npm install
npm run dev
```

Buka http://127.0.0.1:5173/.

Build produksi:

```bash
npm run build
npm run preview
```

## Deploy

Setiap push ke branch `main` otomatis di-build dan dipublikasikan ke GitHub Pages melalui GitHub Actions (`.github/workflows/deploy.yml`).

## Teknologi

- Vite 6 + React 19
- `docx` untuk membuat file Word (.docx)
- `html2canvas-pro` + `jspdf` untuk membuat file PDF langsung
- `jszip` untuk membaca file .docx
- `pdfjs-dist` untuk membaca teks PDF
- `lucide-react` untuk ikon
- Font: Plus Jakarta Sans, Inter, Source Serif 4, Fraunces

## Privasi

Semua data, file yang diunggah, dan dokumen diproses di peramban pengguna. Tidak ada server aplikasi dan tidak ada data yang dikirim ke pihak ketiga.
