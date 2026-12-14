import { hargaHarian } from '../mocks/harga'
import type { HargaHarian } from '../types'
import { bacaBatasKenaikan, deteksiLonjakan, saringHarga } from './lonjakan'

function baris(sebagian: Partial<HargaHarian> & Pick<HargaHarian, 'tanggal' | 'harga'>): HargaHarian {
  return {
    id: sebagian.id ?? 1,
    komoditas_id: sebagian.komoditas_id ?? 1,
    provinsi_id: sebagian.provinsi_id ?? 1,
    pasar_id: sebagian.pasar_id ?? null,
    tanggal: sebagian.tanggal,
    harga: sebagian.harga,
  }
}

describe('deteksiLonjakan', () => {
  it('membandingkan harga tanggal terbaru dengan rata-rata 7 hari sebelumnya', () => {
    const hasil = deteksiLonjakan(
      [
        baris({ tanggal: '2026-12-06', harga: 1000, id: 1 }),
        baris({ tanggal: '2026-12-07', harga: 10000, id: 2 }),
        baris({ tanggal: '2026-12-13', harga: 10000, id: 3 }),
        baris({ tanggal: '2026-12-14', harga: 12000, id: 4 }),
      ],
      { batasPersen: 10 },
    )
    expect(hasil.tanggal).toBe('2026-12-14')
    expect(hasil.daftar).toHaveLength(1)
    expect(hasil.daftar[0].pembanding).toBe(10000)
    expect(hasil.daftar[0].persen).toBe(20)
  })

  it('tidak menandai kenaikan yang tepat di batas', () => {
    const hasil = deteksiLonjakan(
      [baris({ tanggal: '2026-12-13', harga: 10000 }), baris({ tanggal: '2026-12-14', harga: 11000, id: 2 })],
      { batasPersen: 10 },
    )
    expect(hasil.daftar).toEqual([])
  })

  it('menandai kenaikan yang melewati batas, dan mengabaikan penurunan', () => {
    const naik = deteksiLonjakan(
      [baris({ tanggal: '2026-12-13', harga: 10000 }), baris({ tanggal: '2026-12-14', harga: 11001, id: 2 })],
      { batasPersen: 10 },
    )
    expect(naik.daftar).toHaveLength(1)
    const turun = deteksiLonjakan(
      [baris({ tanggal: '2026-12-13', harga: 10000 }), baris({ tanggal: '2026-12-14', harga: 8000, id: 2 })],
      { batasPersen: 10 },
    )
    expect(turun.daftar).toEqual([])
  })

  it('batas lebih rendah menangkap kenaikan kecil pada data contoh', () => {
    expect(deteksiLonjakan(hargaHarian, { batasPersen: 10 }).daftar).toEqual([])
    expect(deteksiLonjakan(hargaHarian, { batasPersen: 1 }).daftar.length).toBeGreaterThan(0)
  })
})

describe('saringHarga', () => {
  it('menyaring komoditas dan rentang tanggal', () => {
    const hasil = saringHarga(hargaHarian, { komoditasId: 1, tanggalMulai: '2026-12-12', tanggalAkhir: '2026-12-13' })
    expect(hasil.every((item) => item.komoditas_id === 1)).toBe(true)
    expect(hasil.every((item) => item.tanggal >= '2026-12-12' && item.tanggal <= '2026-12-13')).toBe(true)
    expect(hasil.length).toBeGreaterThan(0)
  })
})

describe('bacaBatasKenaikan', () => {
  it('menerima 10 dan 10,5, menolak kosong dan negatif', () => {
    expect(bacaBatasKenaikan('10')).toEqual({ ok: true, nilai: 10 })
    expect(bacaBatasKenaikan('10,5')).toEqual({ ok: true, nilai: 10.5 })
    expect(bacaBatasKenaikan('')).toEqual({ ok: false, pesan: 'Isi batas kenaikan.' })
    expect(bacaBatasKenaikan('-1').ok).toBe(false)
  })
})
