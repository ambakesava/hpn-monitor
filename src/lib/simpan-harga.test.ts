import { GagalSimpan, kirimHarga, payloadHarga, pesanGagalSimpan, type GalatSimpan } from './simpan-harga'
import type { HargaTervalidasi } from './validasi-harga'

const nilai: HargaTervalidasi = {
  komoditasId: 1,
  provinsiId: 2,
  pasarId: 3,
  tanggal: '2026-12-13',
  harga: 13500,
}

describe('payloadHarga', () => {
  it('menyusun kolom insert harga_harian', () => {
    expect(payloadHarga(nilai)).toEqual({
      komoditas_id: 1,
      provinsi_id: 2,
      pasar_id: 3,
      tanggal: '2026-12-13',
      harga: 13500,
    })
  })
})

describe('pesanGagalSimpan', () => {
  it('menjelaskan penyebab yang bisa diperbaiki petugas', () => {
    const kasus: Array<[GalatSimpan, string]> = [
      [{ code: '23505' }, 'Harga untuk komoditas, pasar, dan tanggal ini sudah tercatat. Tidak disimpan ulang.'],
      [
        { message: 'duplicate key value violates unique constraint' },
        'Harga untuk komoditas, pasar, dan tanggal ini sudah tercatat. Tidak disimpan ulang.',
      ],
      [
        { code: '23514', message: 'Tanggal 2026-12-20 ada di masa depan' },
        'Tanggal atau harga ditolak. Harga harus lebih dari 0, dan tanggal tidak boleh lewat dari hari ini.',
      ],
      [
        { code: '23503' },
        'Komoditas, provinsi, atau pasar tidak ditemukan. Muat ulang halaman, lalu pilih ulang.',
      ],
      [
        { code: '42501', message: 'new row violates row-level security policy' },
        'Harga belum tersimpan. Masuk sebagai petugas yang sudah punya profil, lalu coba lagi.',
      ],
      [
        { message: 'JWT expired' },
        'Harga belum tersimpan. Masuk sebagai petugas yang sudah punya profil, lalu coba lagi.',
      ],
      [{ code: 'KONEKSI_KOSONG' }, 'Harga belum tersimpan. Database belum terhubung.'],
      [new GagalSimpan('KONEKSI_KOSONG', 'Database belum terhubung'), 'Harga belum tersimpan. Database belum terhubung.'],
      [{ message: 'Failed to fetch' }, 'Harga belum tersimpan. Periksa koneksi, lalu coba lagi.'],
      [{ code: 'XX000', message: 'boom detail internal' }, 'Harga belum tersimpan. Periksa isian, lalu coba lagi.'],
    ]

    for (const [galat, pesan] of kasus) {
      expect(pesanGagalSimpan(galat)).toBe(pesan)
    }
  })
})

describe('kirimHarga', () => {
  it('memanggil penyimpan dengan nilai yang sudah divalidasi', async () => {
    const simpan = vi.fn(async () => undefined)
    await expect(kirimHarga(nilai, simpan)).resolves.toEqual({ ok: true })
    expect(simpan).toHaveBeenCalledOnce()
    expect(simpan).toHaveBeenCalledWith(nilai)
  })

  it('mengembalikan pesan gagal tanpa melempar', async () => {
    const simpan = vi.fn(async () => {
      throw { code: '23505', message: 'duplicate key' }
    })
    await expect(kirimHarga(nilai, simpan)).resolves.toEqual({
      ok: false,
      pesan: 'Harga untuk komoditas, pasar, dan tanggal ini sudah tercatat. Tidak disimpan ulang.',
    })
  })

  it('memetakan galat jaringan dari Error', async () => {
    const simpan = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    })
    const hasil = await kirimHarga(nilai, simpan)
    expect(hasil).toEqual({ ok: false, pesan: 'Harga belum tersimpan. Periksa koneksi, lalu coba lagi.' })
  })
})
