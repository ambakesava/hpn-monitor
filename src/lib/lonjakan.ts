import type { HargaHarian } from '../types'

export interface HargaFilter {
  komoditasId?: number
  provinsiId?: number
  tanggalMulai?: string
  tanggalAkhir?: string
}

export interface Lonjakan {
  komoditasId: number
  provinsiId: number
  pasarId: number | null
  tanggal: string
  harga: number
  pembanding: number
  persen: number
}

export interface HasilLonjakan {
  tanggal: string | null
  daftar: Lonjakan[]
}

export function saringHarga(daftar: HargaHarian[], filter: HargaFilter = {}): HargaHarian[] {
  return daftar.filter((item) => {
    if (filter.komoditasId != null && item.komoditas_id !== filter.komoditasId) return false
    if (filter.provinsiId != null && item.provinsi_id !== filter.provinsiId) return false
    if (filter.tanggalMulai != null && item.tanggal < filter.tanggalMulai) return false
    if (filter.tanggalAkhir != null && item.tanggal > filter.tanggalAkhir) return false
    return true
  })
}

function geserHari(tanggal: string, hari: number): string {
  const tahun = Number(tanggal.slice(0, 4))
  const bulan = Number(tanggal.slice(5, 7))
  const tanggalHari = Number(tanggal.slice(8, 10))
  const hasil = new Date(Date.UTC(tahun, bulan - 1, tanggalHari))
  hasil.setUTCDate(hasil.getUTCDate() + hari)
  return hasil.toISOString().slice(0, 10)
}

function kunci(item: HargaHarian): string {
  return `${item.komoditas_id}:${item.provinsi_id}:${item.pasar_id ?? ''}`
}

export function deteksiLonjakan(
  harga: HargaHarian[],
  opsi: { batasPersen?: number; jendelaHari?: number } = {},
): HasilLonjakan {
  const batas = opsi.batasPersen ?? 10
  const jendela = opsi.jendelaHari ?? 7
  if (harga.length === 0) return { tanggal: null, daftar: [] }

  const tanggal = harga.reduce((terbaru, item) => (item.tanggal > terbaru ? item.tanggal : terbaru), harga[0].tanggal)
  const mulai = geserHari(tanggal, -jendela)
  const kelompok = new Map<string, HargaHarian[]>()
  for (const item of harga) {
    const ada = kelompok.get(kunci(item))
    if (ada) ada.push(item)
    else kelompok.set(kunci(item), [item])
  }

  const daftar: Lonjakan[] = []
  for (const grup of kelompok.values()) {
    const hariIni = grup.find((item) => item.tanggal === tanggal)
    if (!hariIni) continue
    const sebelumnya = grup.filter((item) => item.tanggal >= mulai && item.tanggal < tanggal)
    if (sebelumnya.length === 0) continue
    const pembanding = sebelumnya.reduce((jumlah, item) => jumlah + item.harga, 0) / sebelumnya.length
    if (pembanding <= 0) continue
    const persen = ((hariIni.harga - pembanding) / pembanding) * 100
    if (persen > batas) {
      daftar.push({
        komoditasId: hariIni.komoditas_id,
        provinsiId: hariIni.provinsi_id,
        pasarId: hariIni.pasar_id,
        tanggal,
        harga: hariIni.harga,
        pembanding,
        persen,
      })
    }
  }

  daftar.sort((a, b) => b.persen - a.persen || a.provinsiId - b.provinsiId || a.komoditasId - b.komoditasId)
  return { tanggal, daftar }
}

export function bacaBatasKenaikan(teks: string): { ok: true; nilai: number } | { ok: false; pesan: string } {
  const bersih = teks.trim().replace(',', '.')
  if (bersih === '') return { ok: false, pesan: 'Isi batas kenaikan.' }
  if (bersih.startsWith('-')) return { ok: false, pesan: 'Batas kenaikan tidak boleh negatif.' }
  if (!/^\d+(\.\d+)?$/.test(bersih)) return { ok: false, pesan: 'Batas kenaikan harus angka, contoh 10.' }
  const nilai = Number(bersih)
  if (!Number.isFinite(nilai)) return { ok: false, pesan: 'Batas kenaikan harus angka, contoh 10.' }
  if (nilai < 0) return { ok: false, pesan: 'Batas kenaikan tidak boleh negatif.' }
  if (nilai > 1000) return { ok: false, pesan: 'Batas kenaikan terlalu besar.' }
  return { ok: true, nilai }
}
