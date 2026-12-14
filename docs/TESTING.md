# TESTING: HPN Monitor

Test otomatis memakai **Vitest** + **Testing Library** (lingkungan `jsdom`), lint memakai **oxlint**.

## Perintah

```bash
npm test          # jalankan semua test sekali (vitest run)
npm run test -- --watch   # mode tonton saat menulis test
npm run lint      # oxlint, wajib bersih sebelum PR
npm run build     # tsc + vite, wajib lulus sebelum PR
```

## Struktur test

- Test unit untuk fungsi murni diletakkan bersebelahan dengan kodenya, contoh `src/lib/format.test.ts`.
- Test komponen memakai `@testing-library/react` dan `MemoryRouter` untuk route (lihat `src/App.test.tsx`).

## Daftar uji per area

Diambil dari acceptance checklist tiket. Setiap tiket menyebut uji yang harus lulus.

| Area | Yang diuji | Tiket |
|---|---|---|
| Format | `formatRupiah` menampilkan Rupiah tanpa desimal | #1 |
| Akses data | fungsi `getKomoditas`, `getProvinsi`, `getHarga(filter)` dan fallback mock | #2 |
| Auth | route `/input` dan `/kelola` hanya bisa dibuka setelah login | #3 |
| Routing | navbar, navigasi, halaman 404 | #5 |
| Dashboard | hitung rata-rata dan perubahan persen | #6 |
| Grafik | fungsi pengolah data grafik | #7 |
| Filter | logika filter komoditas/provinsi/tanggal | #8 |
| Tabel provinsi | sort dan search | #9 |
| Peta | fungsi skala warna | #10 |
| Detail komoditas | render halaman dengan data mock | #11 |
| CSV | fungsi pembuat CSV menangani koma dan tanda kutip | #12 |
| Form input | validasi form (wajib isi, harga > 0, tanggal WIT) dan pesan gagal simpan | #13 |
| Kelola | validasi nama unik (komoditas dan pasar per provinsi) dan alur hapus butuh konfirmasi | #14 |
| Import | parser CSV (koma, kutip) dan validasi baris, termasuk contoh `public/contoh-import.csv` | #15 |
| Lonjakan | deteksi kenaikan di atas batas vs rata-rata 7 hari, plus batas yang bisa diubah | #16 |

## Checklist manual

Sebelum membuka pull request:

- [ ] `npm run lint` bersih.
- [ ] `npm test` lulus.
- [ ] `npm run build` lulus.
- [ ] Fitur dicoba di `npm run dev` (browser).
- [ ] Perilaku baru diuji, atau alasan tertulis kenapa diuji manual.

## Aturan

- Jangan mengarang hasil test. Jalankan perintah dan laporkan hasil aslinya.
- Data contoh hanya dari `src/mocks/harga.ts`. Jangan pakai data asli di test.
