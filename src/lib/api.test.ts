import { komoditas, provinsi } from '../mocks/harga'
import { hargaHarian } from '../mocks/harga'
import { getHarga, getKomoditas, getPasar, getProvinsi, hapusKomoditas, simpanHargaHarian } from './api'
import { jalankanHapus } from './kelola'
import { kirimHarga } from './simpan-harga'
import type { HargaTervalidasi } from './validasi-harga'

vi.mock('./supabase', () => ({ supabase: null }))

const nilai: HargaTervalidasi = {
  komoditasId: 1,
  provinsiId: 1,
  pasarId: 1,
  tanggal: '2026-12-01',
  harga: 13500,
}

describe('api tanpa Supabase', () => {
  it('membaca komoditas dan provinsi dari mock, terurut nama', async () => {
    const namaKomoditas = [...komoditas].map((item) => item.nama).sort((a, b) => a.localeCompare(b, 'id'))
    const namaProvinsi = [...provinsi].map((item) => item.nama).sort((a, b) => a.localeCompare(b, 'id'))
    await expect(getKomoditas().then((daftar) => daftar.map((item) => item.nama))).resolves.toEqual(namaKomoditas)
    await expect(getProvinsi().then((daftar) => daftar.map((item) => item.nama))).resolves.toEqual(namaProvinsi)
  })

  it('membaca harga contoh dan bisa menyaring komoditas', async () => {
    const semua = await getHarga()
    expect(semua).toHaveLength(hargaHarian.length)
    const beras = await getHarga({ komoditasId: 1 })
    expect(beras.every((item) => item.komoditas_id === 1)).toBe(true)
    expect(beras.length).toBeLessThan(semua.length)
  })

  it('tidak mengarang daftar pasar', async () => {
    await expect(getPasar(1)).resolves.toEqual([])
    await expect(getPasar(0)).resolves.toEqual([])
  })

  it('menolak hapus supaya daftar mock tidak berubah diam-diam', async () => {
    await expect(jalankanHapus(true, () => hapusKomoditas(1))).resolves.toEqual({
      ok: false,
      pesan: 'Perubahan belum tersimpan. Database belum terhubung.',
    })
  })

  it('menolak simpan supaya form tidak berpura-pura data tersimpan', async () => {
    await expect(kirimHarga(nilai, simpanHargaHarian)).resolves.toEqual({
      ok: false,
      pesan: 'Harga belum tersimpan. Database belum terhubung.',
    })
  })
})
