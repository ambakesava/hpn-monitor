import type { GalatSimpan } from './simpan-harga'

export interface NamaTercatat {
  id: number
  nama: string
}

export interface PasarTercatat extends NamaTercatat {
  provinsi_id: number
}

export interface KomoditasTervalidasi {
  nama: string
  satuan: string
}

export interface PasarTervalidasi {
  nama: string
  provinsiId: number
  kota: string | null
}

export type GalatKelola = Partial<Record<'nama' | 'satuan' | 'provinsiId' | 'kota', string>>

export type HasilKelola =
  | { ok: true; nilai: KomoditasTervalidasi }
  | { ok: false; galat: GalatKelola }

export type HasilPasar =
  | { ok: true; nilai: PasarTervalidasi }
  | { ok: false; galat: GalatKelola }

export type HasilHapus = { ok: true } | { ok: false; pesan: string }

export function kunciNama(nama: string): string {
  return nama.trim().toLocaleLowerCase('id')
}

function namaBentrok(nama: string, daftar: NamaTercatat[], kecualiId?: number): boolean {
  const kunci = kunciNama(nama)
  return daftar.some((item) => item.id !== kecualiId && kunciNama(item.nama) === kunci)
}

export function validasiKomoditas(
  input: { nama: string; satuan: string },
  daftar: NamaTercatat[],
  kecualiId?: number,
): HasilKelola {
  const galat: GalatKelola = {}
  const nama = input.nama.trim()
  const satuan = input.satuan.trim()

  if (nama === '') galat.nama = 'Isi nama komoditas.'
  else if (namaBentrok(nama, daftar, kecualiId)) galat.nama = 'Nama ini sudah dipakai. Gunakan nama lain.'

  if (satuan === '') galat.satuan = 'Isi satuan, misalnya kg atau liter.'

  if (galat.nama || galat.satuan) return { ok: false, galat }
  return { ok: true, nilai: { nama, satuan } }
}

export function validasiPasar(
  input: { nama: string; provinsiId: string; kota: string },
  daftar: PasarTercatat[],
  kecualiId?: number,
): HasilPasar {
  const galat: GalatKelola = {}
  const nama = input.nama.trim()
  const kota = input.kota.trim()
  const provinsiId = /^[1-9]\d*$/.test(input.provinsiId.trim()) ? Number(input.provinsiId) : null

  if (nama === '') galat.nama = 'Isi nama pasar.'
  if (provinsiId == null) galat.provinsiId = 'Pilih provinsi.'
  else if (nama !== '' && namaBentrok(nama, daftar.filter((item) => item.provinsi_id === provinsiId), kecualiId)) {
    galat.nama = 'Nama pasar ini sudah ada di provinsi yang sama.'
  }

  if (galat.nama || galat.provinsiId || provinsiId == null) return { ok: false, galat }
  return { ok: true, nilai: { nama, provinsiId, kota: kota === '' ? null : kota } }
}

export function pesanGagalKelola(galat: GalatSimpan): string {
  const kode = galat.code ?? ''
  const pesan = galat.message ?? ''

  if (kode === '23505' || /duplicate key|unique constraint/i.test(pesan)) {
    return 'Nama ini sudah dipakai. Gunakan nama lain.'
  }
  if (kode === '23503' || /foreign key|still referenced|violates foreign key/i.test(pesan)) {
    return 'Data ini masih dipakai harga, jadi belum bisa dihapus.'
  }
  if (
    kode === '42501' ||
    kode === 'PGRST301' ||
    kode === 'PGRST303' ||
    /row-level security|jwt|permission denied|not authorized/i.test(pesan)
  ) {
    return 'Perubahan belum tersimpan. Masuk sebagai admin yang sudah punya profil, lalu coba lagi.'
  }
  if (kode === 'KONEKSI_KOSONG') return 'Perubahan belum tersimpan. Database belum terhubung.'
  if (/failed to fetch|network|load failed/i.test(pesan)) {
    return 'Perubahan belum tersimpan. Periksa koneksi, lalu coba lagi.'
  }
  return 'Perubahan belum tersimpan. Periksa isian, lalu coba lagi.'
}

function bacaGalat(error: unknown): GalatSimpan {
  if (typeof error === 'object' && error !== null) {
    const calon = error as { code?: unknown; message?: unknown }
    return {
      code: typeof calon.code === 'string' ? calon.code : undefined,
      message: typeof calon.message === 'string' ? calon.message : undefined,
    }
  }
  if (error instanceof Error) return { message: error.message }
  return {}
}

export function pesanDariKesalahan(error: unknown): string {
  return pesanGagalKelola(bacaGalat(error))
}

export async function jalankanHapus(dikonfirmasi: boolean, hapus: () => Promise<void>): Promise<HasilHapus> {
  if (!dikonfirmasi) return { ok: false, pesan: 'Penghapusan dibatalkan.' }
  try {
    await hapus()
    return { ok: true }
  } catch (error) {
    return { ok: false, pesan: pesanGagalKelola(bacaGalat(error)) }
  }
}
