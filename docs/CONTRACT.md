# CONTRACT: HPN Monitor

Kontrak tipe data dan fungsi akses data. Sumber kebenaran untuk `src/types.ts`, `src/lib/api.ts`, `src/lib/format.ts`, dan fallback `src/mocks/harga.ts`.

Aturan: komponen layar memakai `src/lib/api.ts`, bukan `src/lib/supabase.ts` langsung. Perubahan tipe atau tanda tangan fungsi di sini wajib diperbarui di pull request yang sama.

## Tipe (`src/types.ts`)

```ts
export interface Komoditas {
  id: number
  nama: string
  satuan: string
}

export interface Provinsi {
  id: number
  kode: string      // kode wilayah BPS dua digit, mis. '31'
  nama: string
}

export interface Pasar {
  id: number
  nama: string
  provinsi_id: number
  kota: string | null
}

export interface HargaHarian {
  id: number
  komoditas_id: number
  provinsi_id: number
  pasar_id: number | null  // null = harga rata-rata tingkat provinsi
  tanggal: string   // YYYY-MM-DD
  harga: number     // rupiah, integer > 0
}

export type Peran = 'admin' | 'petugas'

export interface Profil {
  user_id: string
  nama: string
  peran: Peran
}
```

Aturan kolom, relasi, dan hak akses per peran ada di `docs/DATA-MODEL.md`.

## Fungsi akses data (`src/lib/api.ts`)

`getHarga` punya filter minimal untuk tiket #16. Tiket #2 boleh memperluas query-nya ke server. Fungsi yang dipakai form input (tiket #13):

```ts
getKomoditas(): Promise<Komoditas[]>
getProvinsi(): Promise<Provinsi[]>
getPasar(provinsiId: number): Promise<Pasar[]>
simpanHargaHarian(nilai: HargaTervalidasi): Promise<void>
```

```ts
getHarga(filter?: HargaFilter): Promise<HargaHarian[]>
```

`HargaFilter`: `komoditasId?`, `provinsiId?`, `tanggalMulai?`, `tanggalAkhir?`. Tanpa Supabase, hasil disaring dari `hargaHarian` di mock.

## Validasi dan kirim harga (tiket #13)

Logika murni, diuji unit. Layar `/input` tidak memanggil Supabase langsung.

```ts
validasiInputHarga(input: InputHargaMentah, sekarang?: Date): HasilValidasi
kirimHarga(nilai: HargaTervalidasi, simpan: (nilai: HargaTervalidasi) => Promise<void>): Promise<HasilKirim>
pesanGagalSimpan(galat: GalatSimpan): string
payloadHarga(nilai: HargaTervalidasi): BarisHargaHarian
```

`HargaTervalidasi` memuat `komoditasId`, `provinsiId`, `pasarId` (semua wajib di form), `tanggal` (`YYYY-MM-DD`, tidak lewat dari hari ini zona WIT / `Asia/Jayapura`), dan `harga` (integer rupiah `> 0`, maksimal `2147483647`). Titik ribuan Indonesia (`13.500`) diterima. `pasar_id` di database boleh null untuk rata-rata provinsi; form ini mewajibkan pasar.

`simpanHargaHarian` menulis ke `harga_harian` lewat klien di `src/lib/supabase.ts`. `dibuat_oleh` tidak dikirim; trigger database mengisinya dari sesi.

## Kelola komoditas dan pasar (tiket #14)

Validasi dan alur hapus di `src/lib/kelola.ts`. Layar `/kelola` memakai `api.ts`.

```ts
validasiKomoditas(input, daftar, kecualiId?): HasilKelola
validasiPasar(input, daftar, kecualiId?): HasilPasar
jalankanHapus(dikonfirmasi, hapus): Promise<HasilHapus>
getSemuaPasar(): Promise<Pasar[]>
tambahKomoditas / ubahKomoditas / hapusKomoditas
tambahPasar / ubahPasar / hapusPasar
```

Nama dibandingkan setelah `trim` dan tanpa membedakan huruf, sama seperti indeks unik di database. Duplikat pasar hanya di provinsi yang sama. `jalankanHapus` tidak memanggil penghapusan bila belum dikonfirmasi. Tanpa Supabase, penulisan ditolak dengan `KONEKSI_KOSONG`. Proteksi route `/kelola` tetap milik tiket #3.

## Impor CSV (tiket #15)

Parser dan validasi di `src/lib/impor-csv.ts`. Contoh file: `public/contoh-import.csv`.

```ts
parseCsv(teks: string): string[][]
validasiCsv(teks: string, konteks: KonteksImpor): HasilImpor
simpanBarisValid(baris, simpan): Promise<{ tersimpan: number; gagal: { nomor: number; pesan: string }[] }>
```

Kolom wajib: `tanggal`, `provinsi`, `komoditas`, `harga`. Kolom `pasar` opsional; kosong berarti harga tingkat provinsi (`pasar_id` null). Nama dicocokkan seperti kelola. Baris tidak valid tetap tampil beserta alasannya dan tidak ikut disimpan. Tiket #12 (export) belum ada, jadi format impor memakai kolom yang sama ditambah `pasar`.

## Lonjakan harga (tiket #16)

Deteksi di `src/lib/lonjakan.ts`. Banner dan daftar per provinsi ada di halaman `/`, di atas ringkasan tiket #6 yang belum ada.

```ts
deteksiLonjakan(harga, { batasPersen?, jendelaHari? }): { tanggal, daftar }
bacaBatasKenaikan(teks): { ok, nilai } | { ok: false, pesan }
formatPersen(nilai): string
formatTanggal(tanggal): string
```

Patokan adalah tanggal terbaru di data. Pembanding adalah rata-rata harga 7 hari sebelumnya pada kombinasi komoditas, provinsi, dan pasar yang sama. Lonjakan bila kenaikan **melebihi** batas. Default batas 10. Turun tidak ditandai.

## Fallback mock (`src/mocks/harga.ts`)

Saat `VITE_SUPABASE_URL` atau `VITE_SUPABASE_ANON_KEY` kosong, `getKomoditas` dan `getProvinsi` mengembalikan mock. Mock memuat 5 komoditas pokok, 5 provinsi contoh, dan 7 hari `hargaHarian`. Mock tidak memuat pasar, jadi `getPasar` mengembalikan daftar kosong (nama pasar tidak dikarang). `simpanHargaHarian` menolak dengan kode `KONEKSI_KOSONG` dan tidak menulis ke mock. Mock adalah data contoh; jangan dipakai sebagai angka laporan asli.

## Format (`src/lib/format.ts`)

```ts
export function formatRupiah(nilai: number): string
```

Memformat angka ke Rupiah tanpa desimal, contoh `Rp 13.500`. Format tanggal bila dibutuhkan ditambahkan di sini, bukan di komponen.

## Aturan pemakaian

- Harga selalu `number` rupiah; tanggal string `YYYY-MM-DD`.
- Logika murni (rata-rata, perubahan persen, sort, pencarian, skala warna, CSV, validasi, deteksi lonjakan) hidup di `src/lib/` dengan unit test.
- Komponen layar tidak membaca database langsung; selalu lewat `api.ts`.
