import { useEffect, useId, useState, type FormEvent } from 'react'
import { getKomoditas, getPasar, getProvinsi, simpanHargaHarian } from '../lib/api'
import { formatRupiah } from '../lib/format'
import { kirimHarga } from '../lib/simpan-harga'
import {
  inputHargaKosong,
  tanggalHariIniWit,
  validasiInputHarga,
  type GalatInputHarga,
  type InputHargaMentah,
} from '../lib/validasi-harga'
import type { Komoditas, Pasar, Provinsi } from '../types'

type Muat = 'memuat' | 'siap' | 'gagal'
type StatusForm = { jenis: 'sukses' | 'gagal'; pesan: string } | null

function kelasBidang(invalid: boolean): string {
  return [
    'w-full min-h-11 rounded-md border bg-permukaan px-3 text-base text-tinta',
    invalid ? 'border-naik' : 'border-garis-tegas',
  ].join(' ')
}

export default function InputHarga() {
  const bantuanHargaId = useId()
  const [muat, setMuat] = useState<Muat>('memuat')
  const [komoditas, setKomoditas] = useState<Komoditas[]>([])
  const [provinsi, setProvinsi] = useState<Provinsi[]>([])
  const [pasar, setPasar] = useState<Pasar[]>([])
  const [memuatPasar, setMemuatPasar] = useState(false)
  const [galatPasar, setGalatPasar] = useState<string | null>(null)
  const [form, setForm] = useState<InputHargaMentah>(() => ({
    ...inputHargaKosong,
    tanggal: tanggalHariIniWit(),
  }))
  const [galat, setGalat] = useState<GalatInputHarga>({})
  const [status, setStatus] = useState<StatusForm>(null)
  const [menyimpan, setMenyimpan] = useState(false)

  useEffect(() => {
    let batal = false
    Promise.all([getKomoditas(), getProvinsi()])
      .then(([daftarKomoditas, daftarProvinsi]) => {
        if (batal) return
        setKomoditas(daftarKomoditas)
        setProvinsi(daftarProvinsi)
        setMuat('siap')
      })
      .catch(() => {
        if (!batal) setMuat('gagal')
      })
    return () => {
      batal = true
    }
  }, [])

  useEffect(() => {
    if (!form.provinsiId) return

    const provinsiId = Number(form.provinsiId)
    let batal = false
    getPasar(provinsiId)
      .then((daftar) => {
        if (!batal) setPasar(daftar)
      })
      .catch(() => {
        if (!batal) {
          setPasar([])
          setGalatPasar('Daftar pasar gagal dimuat. Pilih ulang provinsi.')
        }
      })
      .finally(() => {
        if (!batal) setMemuatPasar(false)
      })
    return () => {
      batal = true
    }
  }, [form.provinsiId])

  const pasarNonaktif = !form.provinsiId || memuatPasar || pasar.length === 0
  const satuan = komoditas.find((item) => String(item.id) === form.komoditasId)?.satuan
  const bantuanHarga = satuan
    ? `Rupiah per ${satuan}, bilangan bulat. Titik ribuan boleh, contoh 13.500.`
    : 'Bilangan bulat rupiah, tanpa desimal. Titik ribuan boleh, contoh 13.500.'
  const daftarKosong = komoditas.length === 0 || provinsi.length === 0
  const hariIni = tanggalHariIniWit()

  function bersihkanGalat(bidang: keyof InputHargaMentah) {
    setGalat((sekarang) => {
      if (!sekarang[bidang]) return sekarang
      const berikutnya = { ...sekarang }
      delete berikutnya[bidang]
      return berikutnya
    })
    setStatus(null)
  }

  function ubah(bidang: keyof InputHargaMentah, nilai: string) {
    setForm((sekarang) => ({ ...sekarang, [bidang]: nilai }))
    bersihkanGalat(bidang)
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (menyimpan) return

    const hasil = validasiInputHarga(form)
    if (!hasil.ok) {
      setGalat(hasil.galat)
      setStatus(null)
      return
    }

    setGalat({})
    setMenyimpan(true)
    setStatus(null)
    const kirim = await kirimHarga(hasil.nilai, simpanHargaHarian)
    setMenyimpan(false)

    if (!kirim.ok) {
      setStatus({ jenis: 'gagal', pesan: kirim.pesan })
      return
    }

    setForm((sekarang) => ({ ...sekarang, harga: '' }))
    setStatus({ jenis: 'sukses', pesan: `Harga ${formatRupiah(hasil.nilai.harga)} tersimpan.` })
  }

  const deskripsiPasar = [
    galat.pasarId ? 'pasar-galat' : '',
    !form.provinsiId ? 'pasar-bantuan' : '',
    form.provinsiId && !memuatPasar && !galatPasar && pasar.length === 0 ? 'pasar-kosong' : '',
    galatPasar ? 'pasar-muat' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <section className="max-w-xl">
      <h1 className="text-[28px] font-bold leading-tight">Input harga harian</h1>
      <p className="mt-2 text-tinta-redup">Catat satu harga untuk satu komoditas di satu pasar. Semua isian wajib.</p>
      <p className="mt-2 text-sm text-tinta-redup">Menyimpan butuh akun petugas yang sudah masuk.</p>

      {muat === 'memuat' ? <p className="mt-6 text-tinta-redup">Memuat daftar komoditas dan provinsi.</p> : null}

      {muat === 'gagal' ? (
        <p className="mt-6 text-naik" role="alert">
          Daftar komoditas dan provinsi gagal dimuat. Muat ulang halaman.
        </p>
      ) : null}

      {muat === 'siap' && daftarKosong ? (
        <p className="mt-6 text-tinta">Belum ada komoditas atau provinsi yang bisa dipilih.</p>
      ) : null}

      {muat === 'siap' && !daftarKosong ? (
        <form
          className="mt-6 rounded-md border border-garis bg-permukaan p-4 sm:p-6"
          noValidate
          onSubmit={onSubmit}
          aria-busy={menyimpan}
        >
          <div className="flex flex-col gap-5">
            <div>
              <label className="mb-1 block text-sm font-semibold" htmlFor="komoditas">
                Komoditas
              </label>
              <select
                id="komoditas"
                className={kelasBidang(Boolean(galat.komoditasId))}
                value={form.komoditasId}
                aria-invalid={Boolean(galat.komoditasId)}
                aria-describedby={galat.komoditasId ? 'komoditas-galat' : undefined}
                onChange={(event) => ubah('komoditasId', event.target.value)}
              >
                <option value="">Pilih komoditas</option>
                {komoditas.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nama}
                  </option>
                ))}
              </select>
              {galat.komoditasId ? (
                <p id="komoditas-galat" className="mt-1 text-sm text-naik" role="alert">
                  {galat.komoditasId}
                </p>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold" htmlFor="provinsi">
                Provinsi
              </label>
              <select
                id="provinsi"
                className={kelasBidang(Boolean(galat.provinsiId))}
                value={form.provinsiId}
                aria-invalid={Boolean(galat.provinsiId)}
                aria-describedby={galat.provinsiId ? 'provinsi-galat' : undefined}
                onChange={(event) => {
                  const provinsiId = event.target.value
                  setForm((sekarang) => ({ ...sekarang, provinsiId, pasarId: '' }))
                  setPasar([])
                  setGalatPasar(null)
                  setMemuatPasar(Boolean(provinsiId))
                  setGalat((sekarang) => {
                    const berikutnya = { ...sekarang }
                    delete berikutnya.provinsiId
                    delete berikutnya.pasarId
                    return berikutnya
                  })
                  setStatus(null)
                }}
              >
                <option value="">Pilih provinsi</option>
                {provinsi.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nama}
                  </option>
                ))}
              </select>
              {galat.provinsiId ? (
                <p id="provinsi-galat" className="mt-1 text-sm text-naik" role="alert">
                  {galat.provinsiId}
                </p>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold" htmlFor="pasar">
                Pasar
              </label>
              <select
                id="pasar"
                className={kelasBidang(Boolean(galat.pasarId))}
                value={form.pasarId}
                disabled={pasarNonaktif}
                aria-invalid={Boolean(galat.pasarId)}
                aria-busy={memuatPasar}
                aria-describedby={deskripsiPasar || undefined}
                onChange={(event) => ubah('pasarId', event.target.value)}
              >
                <option value="">{memuatPasar ? 'Memuat pasar' : 'Pilih pasar'}</option>
                {(form.provinsiId ? pasar : []).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.kota ? `${item.nama}, ${item.kota}` : item.nama}
                  </option>
                ))}
              </select>
              {!form.provinsiId ? (
                <p id="pasar-bantuan" className="mt-1 text-sm text-tinta-redup">
                  Pilih provinsi dulu.
                </p>
              ) : null}
              {form.provinsiId && !memuatPasar && !galatPasar && pasar.length === 0 ? (
                <p id="pasar-kosong" className="mt-1 text-sm text-tinta">
                  Belum ada pasar untuk provinsi ini.
                </p>
              ) : null}
              {galatPasar ? (
                <p id="pasar-muat" className="mt-1 text-sm text-naik" role="alert">
                  {galatPasar}
                </p>
              ) : null}
              {galat.pasarId ? (
                <p id="pasar-galat" className="mt-1 text-sm text-naik" role="alert">
                  {galat.pasarId}
                </p>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold" htmlFor="tanggal">
                Tanggal
              </label>
              <input
                id="tanggal"
                className={kelasBidang(Boolean(galat.tanggal))}
                type="date"
                max={hariIni}
                value={form.tanggal}
                aria-invalid={Boolean(galat.tanggal)}
                aria-describedby={galat.tanggal ? 'tanggal-galat' : undefined}
                onChange={(event) => ubah('tanggal', event.target.value)}
              />
              {galat.tanggal ? (
                <p id="tanggal-galat" className="mt-1 text-sm text-naik" role="alert">
                  {galat.tanggal}
                </p>
              ) : null}
            </div>

            <div>
              <label className="mb-1 inline-block border-b-2 border-kunyit text-sm font-semibold" htmlFor="harga">
                Harga
              </label>
              <input
                id="harga"
                className={`${kelasBidang(Boolean(galat.harga))} mt-2 text-[28px] font-bold tabular-nums`}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={form.harga}
                aria-invalid={Boolean(galat.harga)}
                aria-describedby={galat.harga ? `${bantuanHargaId} harga-galat` : bantuanHargaId}
                onChange={(event) => ubah('harga', event.target.value)}
              />
              <p id={bantuanHargaId} className="mt-1 text-sm text-tinta-redup">
                {bantuanHarga}
              </p>
              {galat.harga ? (
                <p id="harga-galat" className="mt-1 text-sm text-naik" role="alert">
                  {galat.harga}
                </p>
              ) : null}
            </div>
          </div>

          {status ? (
            <p
              className={`mt-6 font-semibold ${status.jenis === 'sukses' ? 'text-turun' : 'text-naik'}`}
              role={status.jenis === 'sukses' ? 'status' : 'alert'}
            >
              {status.pesan}
            </p>
          ) : null}

          <button
            className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-md bg-nila px-5 font-semibold text-white transition-opacity duration-150 hover:opacity-90 active:opacity-80 disabled:bg-tinta-redup disabled:hover:opacity-100 motion-reduce:transition-none sm:w-auto"
            type="submit"
            disabled={menyimpan}
          >
            {menyimpan ? 'Menyimpan harga...' : 'Simpan harga'}
          </button>
        </form>
      ) : null}
    </section>
  )
}
