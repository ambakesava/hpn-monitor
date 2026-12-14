// Patokan WIT, sama dengan trigger periksa_harga_harian di database.
const ZONA_WIT = 'Asia/Jayapura'
const HARGA_MAKS = 2_147_483_647

export interface InputHargaMentah {
  komoditasId: string
  provinsiId: string
  pasarId: string
  tanggal: string
  harga: string
}

export interface HargaTervalidasi {
  komoditasId: number
  provinsiId: number
  pasarId: number | null
  tanggal: string
  harga: number
}

export type GalatInputHarga = Partial<Record<keyof InputHargaMentah, string>>

export type HasilValidasi =
  | { ok: true; nilai: HargaTervalidasi }
  | { ok: false; galat: GalatInputHarga }

export const inputHargaKosong: InputHargaMentah = {
  komoditasId: '',
  provinsiId: '',
  pasarId: '',
  tanggal: '',
  harga: '',
}

export function tanggalHariIniWit(sekarang: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_WIT,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(sekarang)
}

export function tanggalKalenderValid(nilai: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nilai)) return false
  const tahun = Number(nilai.slice(0, 4))
  const bulan = Number(nilai.slice(5, 7))
  const hari = Number(nilai.slice(8, 10))
  const pemeriksaan = new Date(Date.UTC(tahun, bulan - 1, hari))
  return (
    pemeriksaan.getUTCFullYear() === tahun &&
    pemeriksaan.getUTCMonth() === bulan - 1 &&
    pemeriksaan.getUTCDate() === hari
  )
}

function bacaId(nilai: string): number | null {
  const bersih = nilai.trim()
  if (!/^[1-9]\d*$/.test(bersih)) return null
  const angka = Number(bersih)
  if (!Number.isSafeInteger(angka)) return null
  return angka
}

export function bacaHarga(teks: string): { ok: true; nilai: number } | { ok: false; pesan: string } {
  const bersih = teks.trim()
  if (bersih === '') return { ok: false, pesan: 'Isi harga dalam rupiah.' }
  if (bersih.startsWith('-')) return { ok: false, pesan: 'Harga harus lebih dari 0.' }
  if (bersih.includes(',')) {
    return { ok: false, pesan: 'Harga harus bilangan bulat rupiah, tanpa desimal.' }
  }

  let digit: string | null = null
  if (/^\d+$/.test(bersih)) {
    if (bersih.length > 1 && bersih.startsWith('0')) {
      return { ok: false, pesan: 'Harga harus bilangan bulat rupiah. Contoh: 13500 atau 13.500.' }
    }
    digit = bersih
  } else if (/^\d{1,3}(\.\d{3})+$/.test(bersih)) {
    digit = bersih.replaceAll('.', '')
  } else if (bersih.includes('.')) {
    return { ok: false, pesan: 'Harga harus bilangan bulat rupiah, tanpa desimal.' }
  }

  if (digit == null) {
    return { ok: false, pesan: 'Harga harus bilangan bulat rupiah. Contoh: 13500 atau 13.500.' }
  }
  if (digit.length > 10 || Number(digit) > HARGA_MAKS) {
    return { ok: false, pesan: 'Harga terlalu besar untuk disimpan.' }
  }

  const nilai = Number(digit)
  if (!Number.isSafeInteger(nilai) || nilai <= 0) {
    return { ok: false, pesan: 'Harga harus lebih dari 0.' }
  }
  return { ok: true, nilai }
}

export function validasiInputHarga(input: InputHargaMentah, sekarang: Date = new Date()): HasilValidasi {
  const galat: GalatInputHarga = {}
  const komoditasId = bacaId(input.komoditasId)
  const provinsiId = bacaId(input.provinsiId)
  const pasarId = bacaId(input.pasarId)

  if (komoditasId == null) galat.komoditasId = 'Pilih komoditas.'
  if (provinsiId == null) galat.provinsiId = 'Pilih provinsi.'
  if (pasarId == null) galat.pasarId = 'Pilih pasar.'

  const tanggal = input.tanggal.trim()
  if (tanggal === '') {
    galat.tanggal = 'Isi tanggal.'
  } else if (!tanggalKalenderValid(tanggal)) {
    galat.tanggal = 'Tanggal tidak valid. Pilih tanggal dari kalender.'
  } else if (tanggal > tanggalHariIniWit(sekarang)) {
    galat.tanggal = 'Tanggal tidak boleh lewat dari hari ini (waktu WIT).'
  }

  const harga = bacaHarga(input.harga)
  if (!harga.ok) galat.harga = harga.pesan

  if (komoditasId == null || provinsiId == null || pasarId == null || galat.tanggal || !harga.ok) {
    return { ok: false, galat }
  }

  return {
    ok: true,
    nilai: {
      komoditasId,
      provinsiId,
      pasarId,
      tanggal,
      harga: harga.nilai,
    },
  }
}
