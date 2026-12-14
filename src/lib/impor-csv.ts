import { kunciNama } from './kelola'
import { pesanGagalSimpan, type GalatSimpan } from './simpan-harga'
import { bacaHarga, tanggalHariIniWit, tanggalKalenderValid, type HargaTervalidasi } from './validasi-harga'

export interface KonteksImpor {
  komoditas: { id: number; nama: string }[]
  provinsi: { id: number; nama: string }[]
  pasar: { id: number; nama: string; provinsi_id: number }[]
  sekarang?: Date
}

export interface BarisImpor {
  nomor: number
  tanggal: string
  provinsi: string
  komoditas: string
  pasar: string
  harga: string
  ok: boolean
  alasan: string[]
  nilai?: HargaTervalidasi
}

export interface HasilImpor {
  galatFile?: string
  baris: BarisImpor[]
}

const KOLOM_WAJIB = ['tanggal', 'provinsi', 'komoditas', 'harga'] as const

export function parseCsv(teks: string): string[][] {
  const sumber = teks.replace(/^\uFEFF/, '')
  const hasil: string[][] = []
  let baris: string[] = []
  let sel = ''
  let dalamKutip = false

  for (let i = 0; i < sumber.length; i++) {
    const char = sumber[i]
    if (dalamKutip) {
      if (char === '"') {
        if (sumber[i + 1] === '"') {
          sel += '"'
          i += 1
        } else dalamKutip = false
      } else sel += char
      continue
    }
    if (char === '"') {
      dalamKutip = true
    } else if (char === ',') {
      baris.push(sel)
      sel = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && sumber[i + 1] === '\n') i += 1
      baris.push(sel)
      hasil.push(baris)
      baris = []
      sel = ''
    } else sel += char
  }

  if (sel.length > 0 || baris.length > 0) {
    baris.push(sel)
    hasil.push(baris)
  }

  return hasil.filter((row) => row.some((cell) => cell.trim() !== ''))
}

function indeksKolom(header: string[]): Record<string, number> {
  const indeks: Record<string, number> = {}
  header.forEach((nama, index) => {
    const kunci = nama.trim().toLocaleLowerCase('id')
    if (indeks[kunci] == null) indeks[kunci] = index
  })
  return indeks
}

function sel(row: string[], indeks: Record<string, number>, nama: string): string {
  const posisi = indeks[nama]
  if (posisi == null) return ''
  return row[posisi]?.trim() ?? ''
}

export function validasiCsv(teks: string, konteks: KonteksImpor): HasilImpor {
  const tabel = parseCsv(teks)
  if (tabel.length === 0) return { galatFile: 'File CSV kosong.', baris: [] }

  const indeks = indeksKolom(tabel[0])
  const hilang = KOLOM_WAJIB.filter((nama) => indeks[nama] == null)
  if (hilang.length > 0) {
    return {
      galatFile: 'Baris pertama harus berisi kolom tanggal, provinsi, komoditas, dan harga.',
      baris: [],
    }
  }

  const sekarang = konteks.sekarang ?? new Date()
  const hariIni = tanggalHariIniWit(sekarang)
  const baris = tabel.slice(1).map((row, index) => {
    const tanggal = sel(row, indeks, 'tanggal')
    const namaProvinsi = sel(row, indeks, 'provinsi')
    const namaKomoditas = sel(row, indeks, 'komoditas')
    const namaPasar = sel(row, indeks, 'pasar')
    const hargaTeks = sel(row, indeks, 'harga')
    const alasan: string[] = []

    const provinsi = konteks.provinsi.find((item) => kunciNama(item.nama) === kunciNama(namaProvinsi))
    const komoditas = konteks.komoditas.find((item) => kunciNama(item.nama) === kunciNama(namaKomoditas))
    if (namaProvinsi === '' || !provinsi) alasan.push('Provinsi tidak dikenal.')
    if (namaKomoditas === '' || !komoditas) alasan.push('Komoditas tidak dikenal.')

    let pasarId: number | null = null
    if (namaPasar !== '') {
      const pasar = konteks.pasar.find(
        (item) => provinsi != null && item.provinsi_id === provinsi.id && kunciNama(item.nama) === kunciNama(namaPasar),
      )
      if (!pasar) alasan.push('Pasar tidak ada di provinsi itu.')
      else pasarId = pasar.id
    }

    if (tanggal === '') alasan.push('Isi tanggal.')
    else if (!tanggalKalenderValid(tanggal)) alasan.push('Tanggal tidak valid. Pakai format YYYY-MM-DD.')
    else if (tanggal > hariIni) alasan.push('Tanggal tidak boleh lewat dari hari ini (waktu WIT).')

    const harga = bacaHarga(hargaTeks)
    if (!harga.ok) alasan.push(harga.pesan)

    const hasil: BarisImpor = {
      nomor: index + 2,
      tanggal,
      provinsi: namaProvinsi,
      komoditas: namaKomoditas,
      pasar: namaPasar,
      harga: hargaTeks,
      ok: alasan.length === 0,
      alasan,
    }
    if (hasil.ok && provinsi && komoditas && harga.ok) {
      hasil.nilai = {
        komoditasId: komoditas.id,
        provinsiId: provinsi.id,
        pasarId,
        tanggal,
        harga: harga.nilai,
      }
    }
    return hasil
  })

  return { baris }
}

function bacaGalatSimpan(error: unknown): GalatSimpan {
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

export async function simpanBarisValid(
  baris: BarisImpor[],
  simpan: (nilai: HargaTervalidasi) => Promise<void>,
): Promise<{ tersimpan: number; gagal: { nomor: number; pesan: string }[] }> {
  let tersimpan = 0
  const gagal: { nomor: number; pesan: string }[] = []
  for (const item of baris) {
    if (!item.ok || !item.nilai) continue
    try {
      await simpan(item.nilai)
      tersimpan += 1
    } catch (error) {
      gagal.push({ nomor: item.nomor, pesan: pesanGagalSimpan(bacaGalatSimpan(error)) })
    }
  }
  return { tersimpan, gagal }
}
