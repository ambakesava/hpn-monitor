import type { HargaTervalidasi } from './validasi-harga'

export interface BarisHargaHarian {
  komoditas_id: number
  provinsi_id: number
  pasar_id: number | null
  tanggal: string
  harga: number
}

export interface GalatSimpan {
  code?: string
  message?: string
}

export type HasilKirim = { ok: true } | { ok: false; pesan: string }

export class GagalSimpan extends Error {
  readonly code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = 'GagalSimpan'
    this.code = code
  }
}

export function payloadHarga(nilai: HargaTervalidasi): BarisHargaHarian {
  return {
    komoditas_id: nilai.komoditasId,
    provinsi_id: nilai.provinsiId,
    pasar_id: nilai.pasarId,
    tanggal: nilai.tanggal,
    harga: nilai.harga,
  }
}

export function pesanGagalSimpan(galat: GalatSimpan): string {
  const kode = galat.code ?? ''
  const pesan = galat.message ?? ''

  if (kode === '23505' || /duplicate key|unique constraint/i.test(pesan)) {
    return 'Harga untuk komoditas, pasar, dan tanggal ini sudah tercatat. Tidak disimpan ulang.'
  }
  if (kode === '23514' || /masa depan/i.test(pesan)) {
    return 'Tanggal atau harga ditolak. Harga harus lebih dari 0, dan tanggal tidak boleh lewat dari hari ini.'
  }
  if (kode === '23503') {
    return 'Komoditas, provinsi, atau pasar tidak ditemukan. Muat ulang halaman, lalu pilih ulang.'
  }
  if (
    kode === '42501' ||
    kode === 'PGRST301' ||
    kode === 'PGRST303' ||
    /row-level security|jwt|permission denied|not authorized/i.test(pesan)
  ) {
    return 'Harga belum tersimpan. Masuk sebagai petugas yang sudah punya profil, lalu coba lagi.'
  }
  if (kode === 'KONEKSI_KOSONG') {
    return 'Harga belum tersimpan. Database belum terhubung.'
  }
  if (/failed to fetch|network|load failed/i.test(pesan)) {
    return 'Harga belum tersimpan. Periksa koneksi, lalu coba lagi.'
  }
  return 'Harga belum tersimpan. Periksa isian, lalu coba lagi.'
}

function bacaGalat(error: unknown): GalatSimpan {
  if (typeof error === 'object' && error !== null) {
    const calon = error as { code?: unknown; message?: unknown }
    return {
      code: typeof calon.code === 'string' ? calon.code : undefined,
      message: typeof calon.message === 'string' ? calon.message : undefined,
    }
  }
  if (typeof error === 'string') return { message: error }
  return {}
}

export async function kirimHarga(
  nilai: HargaTervalidasi,
  simpan: (nilai: HargaTervalidasi) => Promise<void>,
): Promise<HasilKirim> {
  try {
    await simpan(nilai)
    return { ok: true }
  } catch (error) {
    return { ok: false, pesan: pesanGagalSimpan(bacaGalat(error)) }
  }
}
