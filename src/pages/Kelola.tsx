import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  getKomoditas,
  getProvinsi,
  getSemuaPasar,
  hapusKomoditas,
  hapusPasar,
  tambahKomoditas,
  tambahPasar,
  ubahKomoditas,
  ubahPasar,
} from '../lib/api'
import {
  jalankanHapus,
  pesanDariKesalahan,
  validasiKomoditas,
  validasiPasar,
  type GalatKelola,
} from '../lib/kelola'
import type { Komoditas, Pasar, Provinsi } from '../types'

type Status = { jenis: 'sukses' | 'gagal'; pesan: string } | null
type TargetHapus = { jenis: 'komoditas' | 'pasar'; id: number; nama: string } | null
type FormKomoditas = { jenis: 'komoditas'; id: number | null; nama: string; satuan: string }
type FormPasar = { jenis: 'pasar'; id: number | null; nama: string; provinsiId: string; kota: string }

const kelasBidang = 'mt-1 w-full min-h-11 rounded-md border border-garis-tegas bg-permukaan px-3 text-base'
const kelasSekunder =
  'inline-flex min-h-11 items-center justify-center rounded-md border border-garis-tegas bg-permukaan px-4 text-sm font-semibold text-tinta hover:border-nila hover:text-nila active:text-nila'
const kelasUtama =
  'inline-flex min-h-11 items-center justify-center rounded-md bg-nila px-5 font-semibold text-white transition-opacity duration-150 hover:opacity-90 active:opacity-80 disabled:bg-tinta-redup motion-reduce:transition-none'

function bukaDialog(dialog: HTMLDialogElement | null) {
  if (!dialog || dialog.open) return
  try {
    if (typeof dialog.showModal === 'function') dialog.showModal()
    else dialog.setAttribute('open', '')
  } catch {
    dialog.setAttribute('open', '')
  }
}

export default function Kelola() {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [muat, setMuat] = useState<'memuat' | 'siap' | 'gagal'>('memuat')
  const [komoditas, setKomoditas] = useState<Komoditas[]>([])
  const [provinsi, setProvinsi] = useState<Provinsi[]>([])
  const [pasar, setPasar] = useState<Pasar[]>([])
  const [formKomoditas, setFormKomoditas] = useState<FormKomoditas | null>(null)
  const [formPasar, setFormPasar] = useState<FormPasar | null>(null)
  const [galat, setGalat] = useState<GalatKelola>({})
  const [status, setStatus] = useState<Status>(null)
  const [menyimpan, setMenyimpan] = useState(false)
  const [target, setTarget] = useState<TargetHapus>(null)

  async function muatUlang() {
    const [daftarKomoditas, daftarProvinsi, daftarPasar] = await Promise.all([
      getKomoditas(),
      getProvinsi(),
      getSemuaPasar(),
    ])
    setKomoditas(daftarKomoditas)
    setProvinsi(daftarProvinsi)
    setPasar(daftarPasar)
  }

  useEffect(() => {
    let batal = false
    Promise.all([getKomoditas(), getProvinsi(), getSemuaPasar()])
      .then(([daftarKomoditas, daftarProvinsi, daftarPasar]) => {
        if (batal) return
        setKomoditas(daftarKomoditas)
        setProvinsi(daftarProvinsi)
        setPasar(daftarPasar)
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
    const dialog = dialogRef.current
    if (!dialog) return
    if (target) {
      bukaDialog(dialog)
      return
    }
    if (!dialog.open) return
    if (typeof dialog.close === 'function') dialog.close()
    else dialog.removeAttribute('open')
  }, [target])

  async function simpanKomoditas(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!formKomoditas || menyimpan) return
    const hasil = validasiKomoditas(formKomoditas, komoditas, formKomoditas.id ?? undefined)
    if (!hasil.ok) {
      setGalat(hasil.galat)
      setStatus(null)
      return
    }
    setMenyimpan(true)
    setGalat({})
    try {
      if (formKomoditas.id == null) await tambahKomoditas(hasil.nilai)
      else await ubahKomoditas(formKomoditas.id, hasil.nilai)
      await muatUlang()
      setFormKomoditas(null)
      setStatus({ jenis: 'sukses', pesan: formKomoditas.id == null ? 'Komoditas tersimpan.' : 'Komoditas diperbarui.' })
    } catch (error) {
      setStatus({ jenis: 'gagal', pesan: pesanDariKesalahan(error) })
    } finally {
      setMenyimpan(false)
    }
  }

  async function simpanPasar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!formPasar || menyimpan) return
    const hasil = validasiPasar(formPasar, pasar, formPasar.id ?? undefined)
    if (!hasil.ok) {
      setGalat(hasil.galat)
      setStatus(null)
      return
    }
    setMenyimpan(true)
    setGalat({})
    try {
      if (formPasar.id == null) await tambahPasar(hasil.nilai)
      else await ubahPasar(formPasar.id, hasil.nilai)
      await muatUlang()
      setFormPasar(null)
      setStatus({ jenis: 'sukses', pesan: formPasar.id == null ? 'Pasar tersimpan.' : 'Pasar diperbarui.' })
    } catch (error) {
      setStatus({ jenis: 'gagal', pesan: pesanDariKesalahan(error) })
    } finally {
      setMenyimpan(false)
    }
  }

  async function konfirmasiHapus() {
    if (!target || menyimpan) return
    const hapus = target.jenis === 'komoditas' ? () => hapusKomoditas(target.id) : () => hapusPasar(target.id)
    setMenyimpan(true)
    const hasil = await jalankanHapus(true, hapus)
    setMenyimpan(false)
    setTarget(null)
    if (!hasil.ok) {
      setStatus({ jenis: 'gagal', pesan: hasil.pesan })
      return
    }
    try {
      await muatUlang()
      setStatus({ jenis: 'sukses', pesan: target.jenis === 'komoditas' ? 'Komoditas dihapus.' : 'Pasar dihapus.' })
    } catch {
      setStatus({ jenis: 'gagal', pesan: 'Data terhapus, tetapi daftar gagal dimuat ulang.' })
    }
  }

  const namaProvinsi = (id: number) => provinsi.find((item) => item.id === id)?.nama ?? String(id)

  return (
    <section>
      <h1 className="text-[28px] font-bold leading-tight">Kelola komoditas dan pasar</h1>
      <p className="mt-2 max-w-xl text-tinta-redup">
        Tambah, ubah, atau hapus data master. Mengubah data butuh akun admin yang sudah masuk.
      </p>
      <Link className="mt-3 inline-flex min-h-11 items-center font-semibold text-nila underline" to="/kelola/import">
        Impor CSV
      </Link>
      {status ? (
        <p className={`mt-4 font-semibold ${status.jenis === 'sukses' ? 'text-turun' : 'text-naik'}`} role={status.jenis === 'sukses' ? 'status' : 'alert'}>
          {status.pesan}
        </p>
      ) : null}
      {muat === 'memuat' ? <p className="mt-6 text-tinta-redup">Memuat komoditas dan pasar.</p> : null}
      {muat === 'gagal' ? (
        <p className="mt-6 text-naik" role="alert">
          Daftar gagal dimuat. Muat ulang halaman.
        </p>
      ) : null}

      {muat === 'siap' ? (
        <div className="mt-8 flex flex-col gap-10">
          <section>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-xl font-semibold">Komoditas</h2>
              <button
                type="button"
                className={kelasSekunder}
                onClick={() => {
                  setFormPasar(null)
                  setGalat({})
                  setFormKomoditas({ jenis: 'komoditas', id: null, nama: '', satuan: '' })
                }}
              >
                Tambah komoditas
              </button>
            </div>

            {formKomoditas ? (
              <form className="mt-4 max-w-xl border border-garis bg-permukaan p-4" onSubmit={simpanKomoditas} noValidate>
                <h3 className="text-base font-semibold">{formKomoditas.id == null ? 'Komoditas baru' : 'Ubah komoditas'}</h3>
                <label className="mt-4 block text-sm font-semibold" htmlFor="nama-komoditas">
                  Nama
                  <input
                    id="nama-komoditas"
                    className={kelasBidang}
                    value={formKomoditas.nama}
                    aria-invalid={Boolean(galat.nama)}
                    onChange={(event) => setFormKomoditas({ ...formKomoditas, nama: event.target.value })}
                  />
                </label>
                {galat.nama ? <p className="mt-1 text-sm text-naik">{galat.nama}</p> : null}
                <label className="mt-4 block text-sm font-semibold" htmlFor="satuan-komoditas">
                  Satuan
                  <input
                    id="satuan-komoditas"
                    className={kelasBidang}
                    value={formKomoditas.satuan}
                    aria-invalid={Boolean(galat.satuan)}
                    onChange={(event) => setFormKomoditas({ ...formKomoditas, satuan: event.target.value })}
                  />
                </label>
                {galat.satuan ? <p className="mt-1 text-sm text-naik">{galat.satuan}</p> : null}
                <div className="mt-4 flex flex-wrap gap-3">
                  <button className={kelasUtama} type="submit" disabled={menyimpan}>
                    {menyimpan ? 'Menyimpan...' : 'Simpan komoditas'}
                  </button>
                  <button type="button" className={kelasSekunder} onClick={() => { setFormKomoditas(null); setGalat({}) }}>
                    Batalkan
                  </button>
                </div>
              </form>
            ) : null}

            {komoditas.length === 0 ? (
              <p className="mt-4 text-tinta">Belum ada komoditas. Tambah komoditas untuk mulai mencatat harga.</p>
            ) : (
              <div className="mt-4 overflow-x-auto border border-garis bg-permukaan">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">Daftar komoditas</caption>
                  <thead className="border-b border-garis text-tinta-redup">
                    <tr>
                      <th className="px-3 py-3 font-semibold" scope="col">Nama</th>
                      <th className="px-3 py-3 font-semibold" scope="col">Satuan</th>
                      <th className="px-3 py-3 font-semibold" scope="col">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {komoditas.map((item) => (
                      <tr key={item.id} className="border-b border-garis last:border-b-0">
                        <td className="px-3 py-3 font-semibold">{item.nama}</td>
                        <td className="px-3 py-3">{item.satuan}</td>
                        <td className="px-3 py-2">
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              className={kelasSekunder}
                              aria-label={`Ubah ${item.nama}`}
                              onClick={() => {
                                setFormPasar(null)
                                setGalat({})
                                setFormKomoditas({ jenis: 'komoditas', id: item.id, nama: item.nama, satuan: item.satuan })
                              }}
                            >
                              Ubah
                            </button>
                            <button
                              type="button"
                              className={kelasSekunder}
                              aria-label={`Hapus ${item.nama}`}
                              onClick={() => setTarget({ jenis: 'komoditas', id: item.id, nama: item.nama })}
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-xl font-semibold">Pasar</h2>
              <button
                type="button"
                className={kelasSekunder}
                onClick={() => {
                  setFormKomoditas(null)
                  setGalat({})
                  setFormPasar({ jenis: 'pasar', id: null, nama: '', provinsiId: '', kota: '' })
                }}
              >
                Tambah pasar
              </button>
            </div>

            {formPasar ? (
              <form className="mt-4 max-w-xl border border-garis bg-permukaan p-4" onSubmit={simpanPasar} noValidate>
                <h3 className="text-base font-semibold">{formPasar.id == null ? 'Pasar baru' : 'Ubah pasar'}</h3>
                <label className="mt-4 block text-sm font-semibold" htmlFor="nama-pasar">
                  Nama
                  <input
                    id="nama-pasar"
                    className={kelasBidang}
                    value={formPasar.nama}
                    aria-invalid={Boolean(galat.nama)}
                    onChange={(event) => setFormPasar({ ...formPasar, nama: event.target.value })}
                  />
                </label>
                {galat.nama ? <p className="mt-1 text-sm text-naik">{galat.nama}</p> : null}
                <label className="mt-4 block text-sm font-semibold" htmlFor="provinsi-pasar">
                  Provinsi
                  <select
                    id="provinsi-pasar"
                    className={kelasBidang}
                    value={formPasar.provinsiId}
                    aria-invalid={Boolean(galat.provinsiId)}
                    onChange={(event) => setFormPasar({ ...formPasar, provinsiId: event.target.value })}
                  >
                    <option value="">Pilih provinsi</option>
                    {provinsi.map((item) => (
                      <option key={item.id} value={item.id}>{item.nama}</option>
                    ))}
                  </select>
                </label>
                {galat.provinsiId ? <p className="mt-1 text-sm text-naik">{galat.provinsiId}</p> : null}
                <label className="mt-4 block text-sm font-semibold" htmlFor="kota-pasar">
                  Kota
                  <input
                    id="kota-pasar"
                    className={kelasBidang}
                    value={formPasar.kota}
                    onChange={(event) => setFormPasar({ ...formPasar, kota: event.target.value })}
                  />
                </label>
                <p className="mt-1 text-sm text-tinta-redup">Kosongkan bila pasar tidak perlu disebut kotanya.</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button className={kelasUtama} type="submit" disabled={menyimpan}>
                    {menyimpan ? 'Menyimpan...' : 'Simpan pasar'}
                  </button>
                  <button type="button" className={kelasSekunder} onClick={() => { setFormPasar(null); setGalat({}) }}>
                    Batalkan
                  </button>
                </div>
              </form>
            ) : null}

            {pasar.length === 0 ? (
              <p className="mt-4 text-tinta">Belum ada pasar.</p>
            ) : (
              <div className="mt-4 overflow-x-auto border border-garis bg-permukaan">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">Daftar pasar</caption>
                  <thead className="border-b border-garis text-tinta-redup">
                    <tr>
                      <th className="px-3 py-3 font-semibold" scope="col">Nama</th>
                      <th className="px-3 py-3 font-semibold" scope="col">Provinsi</th>
                      <th className="px-3 py-3 font-semibold" scope="col">Kota</th>
                      <th className="px-3 py-3 font-semibold" scope="col">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pasar.map((item) => (
                      <tr key={item.id} className="border-b border-garis last:border-b-0">
                        <td className="px-3 py-3 font-semibold">{item.nama}</td>
                        <td className="px-3 py-3">{namaProvinsi(item.provinsi_id)}</td>
                        <td className="px-3 py-3">{item.kota ?? ''}</td>
                        <td className="px-3 py-2">
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              className={kelasSekunder}
                              aria-label={`Ubah ${item.nama}`}
                              onClick={() => {
                                setFormKomoditas(null)
                                setGalat({})
                                setFormPasar({
                                  jenis: 'pasar',
                                  id: item.id,
                                  nama: item.nama,
                                  provinsiId: String(item.provinsi_id),
                                  kota: item.kota ?? '',
                                })
                              }}
                            >
                              Ubah
                            </button>
                            <button
                              type="button"
                              className={kelasSekunder}
                              aria-label={`Hapus ${item.nama}`}
                              onClick={() => setTarget({ jenis: 'pasar', id: item.id, nama: item.nama })}
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : null}

      <dialog
        ref={dialogRef}
        className="w-[calc(100%-2rem)] max-w-md border border-garis bg-permukaan p-6 text-tinta"
        onClose={() => setTarget(null)}
      >
        <h2 className="text-xl font-semibold">Hapus {target?.nama ?? 'data ini'}?</h2>
        <p className="mt-2 text-tinta-redup">
          Data yang masih punya harga tidak bisa dihapus. Penghapusan baru jalan setelah tombol Hapus diklik.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className={kelasSekunder} onClick={() => setTarget(null)}>
            Batalkan
          </button>
          <button
            type="button"
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-naik px-5 font-semibold text-white hover:opacity-90 active:opacity-80"
            onClick={konfirmasiHapus}
            disabled={menyimpan}
          >
            Hapus
          </button>
        </div>
      </dialog>
    </section>
  )
}
