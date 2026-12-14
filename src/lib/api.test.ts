import { komoditas, provinsi } from '../mocks/harga'
import { getKomoditas, getPasar, getProvinsi, hapusKomoditas, simpanHargaHarian } from './api'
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
