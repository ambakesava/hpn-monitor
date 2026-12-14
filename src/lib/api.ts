import type { Komoditas, Pasar, Provinsi } from '../types'
import { komoditas as mockKomoditas, provinsi as mockProvinsi } from '../mocks/harga'
import { GagalSimpan, payloadHarga } from './simpan-harga'
import { supabase } from './supabase'
import type { HargaTervalidasi } from './validasi-harga'

function urutNama<T extends { nama: string }>(daftar: T[]): T[] {
  return [...daftar].sort((a, b) => a.nama.localeCompare(b.nama, 'id'))
}

function salinDaftar<T extends object>(daftar: T[]): T[] {
  return daftar.map((item) => ({ ...item }))
}

export async function getKomoditas(): Promise<Komoditas[]> {
  if (!supabase) return urutNama(salinDaftar(mockKomoditas))

  const { data, error } = await supabase.from('komoditas').select('id, nama, satuan').order('nama')
  if (error) throw error

  const baris = (data ?? []) as Array<{ id: number | string; nama: string; satuan: string }>
  return urutNama(
    baris.flatMap((item) => {
      const id = Number(item.id)
      if (!Number.isSafeInteger(id) || typeof item.nama !== 'string' || typeof item.satuan !== 'string') return []
      return [{ id, nama: item.nama, satuan: item.satuan }]
    }),
  )
}

export async function getProvinsi(): Promise<Provinsi[]> {
  if (!supabase) return urutNama(salinDaftar(mockProvinsi))

  const { data, error } = await supabase.from('provinsi').select('id, kode, nama').order('nama')
  if (error) throw error

  const baris = (data ?? []) as Array<{ id: number | string; kode: string; nama: string }>
  return urutNama(
    baris.flatMap((item) => {
      const id = Number(item.id)
      if (!Number.isSafeInteger(id) || typeof item.kode !== 'string' || typeof item.nama !== 'string') return []
      return [{ id, kode: item.kode, nama: item.nama }]
    }),
  )
}

export async function getPasar(provinsiId: number): Promise<Pasar[]> {
  if (!Number.isInteger(provinsiId) || provinsiId <= 0) return []
  // Mock belum memuat pasar. Nama pasar tidak dikarang di sini.
  if (!supabase) return []

  const { data, error } = await supabase
    .from('pasar')
    .select('id, nama, provinsi_id, kota')
    .eq('provinsi_id', provinsiId)
    .order('nama')
  if (error) throw error

  const baris = (data ?? []) as Array<{
    id: number | string
    nama: string
    provinsi_id: number | string
    kota: string | null
  }>
  return urutNama(
    baris.flatMap((item) => {
      const id = Number(item.id)
      const provinsi = Number(item.provinsi_id)
      if (!Number.isSafeInteger(id) || !Number.isSafeInteger(provinsi) || typeof item.nama !== 'string') return []
      return [{ id, nama: item.nama, provinsi_id: provinsi, kota: typeof item.kota === 'string' ? item.kota : null }]
    }),
  )
}

export async function simpanHargaHarian(nilai: HargaTervalidasi): Promise<void> {
  if (!supabase) {
    throw new GagalSimpan('KONEKSI_KOSONG', 'Database belum terhubung')
  }

  const { error } = await supabase.from('harga_harian').insert(payloadHarga(nilai))
  if (error) throw error
}
