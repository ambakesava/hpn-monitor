import type { HargaHarian, Komoditas, Pasar, Provinsi } from '../types'
import { hargaHarian as mockHarga, komoditas as mockKomoditas, provinsi as mockProvinsi } from '../mocks/harga'
import { saringHarga, type HargaFilter } from './lonjakan'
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

type BarisPasar = {
  id: number | string
  nama: string
  provinsi_id: number | string
  kota: string | null
}

function mapPasar(data: BarisPasar[] | null): Pasar[] {
  return urutNama(
    (data ?? []).flatMap((item) => {
      const id = Number(item.id)
      const provinsi = Number(item.provinsi_id)
      if (!Number.isSafeInteger(id) || !Number.isSafeInteger(provinsi) || typeof item.nama !== 'string') return []
      return [{ id, nama: item.nama, provinsi_id: provinsi, kota: typeof item.kota === 'string' ? item.kota : null }]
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
  return mapPasar((data ?? []) as BarisPasar[])
}

export async function getSemuaPasar(): Promise<Pasar[]> {
  if (!supabase) return []

  const { data, error } = await supabase.from('pasar').select('id, nama, provinsi_id, kota').order('nama')
  if (error) throw error
  return mapPasar((data ?? []) as BarisPasar[])
}

type HasilTulis = {
  error: { code?: string; message?: string } | null
  data?: { id: number }[] | null
}

async function tulis(jalankan: () => PromiseLike<HasilTulis>, wajibAdaBaris = false): Promise<void> {
  if (!supabase) throw new GagalSimpan('KONEKSI_KOSONG', 'Database belum terhubung')
  const { error, data } = await jalankan()
  if (error) throw error
  // RLS menolak update/delete tanpa error: HTTP 204 dan 0 baris.
  if (wajibAdaBaris && (!data || data.length === 0)) {
    throw new GagalSimpan('42501', 'Perubahan ditolak karena bukan admin')
  }
}

export async function tambahKomoditas(nilai: { nama: string; satuan: string }): Promise<void> {
  await tulis(() => supabase!.from('komoditas').insert({ nama: nilai.nama, satuan: nilai.satuan }))
}

export async function ubahKomoditas(id: number, nilai: { nama: string; satuan: string }): Promise<void> {
  await tulis(
    () => supabase!.from('komoditas').update({ nama: nilai.nama, satuan: nilai.satuan }).eq('id', id).select('id'),
    true,
  )
}

export async function hapusKomoditas(id: number): Promise<void> {
  await tulis(() => supabase!.from('komoditas').delete().eq('id', id).select('id'), true)
}

export async function tambahPasar(nilai: { nama: string; provinsiId: number; kota: string | null }): Promise<void> {
  await tulis(() =>
    supabase!.from('pasar').insert({ nama: nilai.nama, provinsi_id: nilai.provinsiId, kota: nilai.kota }),
  )
}

export async function ubahPasar(
  id: number,
  nilai: { nama: string; provinsiId: number; kota: string | null },
): Promise<void> {
  await tulis(
    () =>
      supabase!.from('pasar').update({ nama: nilai.nama, provinsi_id: nilai.provinsiId, kota: nilai.kota }).eq('id', id).select('id'),
    true,
  )
}

export async function hapusPasar(id: number): Promise<void> {
  await tulis(() => supabase!.from('pasar').delete().eq('id', id).select('id'), true)
}

export type { HargaFilter }

function mapHarga(data: Array<{
  id: number | string
  komoditas_id: number | string
  provinsi_id: number | string
  pasar_id: number | string | null
  tanggal: string
  harga: number | string
}> | null): HargaHarian[] {
  return (data ?? []).flatMap((item) => {
    const id = Number(item.id)
    const komoditasId = Number(item.komoditas_id)
    const provinsiId = Number(item.provinsi_id)
    const pasarId = item.pasar_id == null ? null : Number(item.pasar_id)
    const harga = Number(item.harga)
    if (!Number.isSafeInteger(id) || !Number.isSafeInteger(komoditasId) || !Number.isSafeInteger(provinsiId)) return []
    if (pasarId != null && !Number.isSafeInteger(pasarId)) return []
    if (!Number.isSafeInteger(harga)) return []
    return [{
      id,
      komoditas_id: komoditasId,
      provinsi_id: provinsiId,
      pasar_id: pasarId,
      tanggal: item.tanggal,
      harga,
    }]
  })
}

export async function getHarga(filter: HargaFilter = {}): Promise<HargaHarian[]> {
  if (!supabase) return saringHarga(mockHarga.map((item) => ({ ...item })), filter)

  const { data, error } = await supabase
    .from('harga_harian')
    .select('id, komoditas_id, provinsi_id, pasar_id, tanggal, harga')
  if (error) throw error
  return saringHarga(mapHarga((data ?? []) as Parameters<typeof mapHarga>[0]), filter)
}

export async function simpanHargaHarian(nilai: HargaTervalidasi): Promise<void> {
  if (!supabase) {
    throw new GagalSimpan('KONEKSI_KOSONG', 'Database belum terhubung')
  }

  const { error } = await supabase.from('harga_harian').insert(payloadHarga(nilai))
  if (error) throw error
}
