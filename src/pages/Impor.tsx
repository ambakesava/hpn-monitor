import { useEffect, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { getKomoditas, getProvinsi, getSemuaPasar, simpanHargaHarian } from '../lib/api'
import { simpanBarisValid, validasiCsv, type HasilImpor } from '../lib/impor-csv'
import type { Komoditas, Pasar, Provinsi } from '../types'

const kelasUtama =
  'inline-flex min-h-11 items-center justify-center rounded-md bg-nila px-5 font-semibold text-white transition-opacity duration-150 hover:opacity-90 active:opacity-80 disabled:bg-tinta-redup motion-reduce:transition-none'

export default function ImporHarga() {
  const [muat, setMuat] = useState<'memuat' | 'siap' | 'gagal'>('memuat')
  const [komoditas, setKomoditas] = useState<Komoditas[]>([])
  const [provinsi, setProvinsi] = useState<Provinsi[]>([])
  const [pasar, setPasar] = useState<Pasar[]>([])
  const [hasil, setHasil] = useState<HasilImpor | null>(null)
  const [ringkas, setRingkas] = useState<string | null>(null)
  const [menyimpan, setMenyimpan] = useState(false)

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

  function bacaFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    setRingkas(null)
    if (!file) return
    const pembaca = new FileReader()
    pembaca.onload = () => {
      setHasil(validasiCsv(String(pembaca.result ?? ''), { komoditas, provinsi, pasar }))
    }
    pembaca.onerror = () => setHasil({ galatFile: 'File tidak bisa dibaca.', baris: [] })
    pembaca.readAsText(file)
  }

  async function simpan() {
    if (!hasil || menyimpan) return
    setMenyimpan(true)
    const kirim = await simpanBarisValid(hasil.baris, simpanHargaHarian)
    setMenyimpan(false)
    if (kirim.gagal.length === 0) {
      setRingkas(`${kirim.tersimpan} baris tersimpan.`)
      return
    }
    const detail = kirim.gagal.map((item) => `Baris ${item.nomor}: ${item.pesan}`).join(' ')
    setRingkas(`${kirim.tersimpan} baris tersimpan. ${detail}`)
  }

  const jumlahValid = hasil?.baris.filter((item) => item.ok).length ?? 0

  return (
    <section>
      <h1 className="text-[28px] font-bold leading-tight">Impor harga dari CSV</h1>
      <p className="mt-2 max-w-xl text-tinta-redup">
        Unggah file, periksa pratinjau, lalu simpan baris yang valid. Baris yang rusak tidak menggagalkan baris lain.
      </p>
      <p className="mt-2 text-sm text-tinta-redup">
        Kolom wajib: tanggal, provinsi, komoditas, harga. Kolom pasar boleh kosong.
      </p>
      <a className="mt-3 inline-flex min-h-11 items-center font-semibold text-nila underline" href="/contoh-import.csv">
        Unduh contoh CSV
      </a>
      <div className="mt-2">
        <Link className="inline-flex min-h-11 items-center font-semibold text-nila underline" to="/kelola">
          Kembali ke kelola
        </Link>
      </div>

      {muat === 'memuat' ? <p className="mt-6 text-tinta-redup">Memuat daftar komoditas dan provinsi.</p> : null}
      {muat === 'gagal' ? (
        <p className="mt-6 text-naik" role="alert">
          Daftar komoditas dan provinsi gagal dimuat. Muat ulang halaman.
        </p>
      ) : null}

      {muat === 'siap' ? (
        <div className="mt-6">
          <label className="block text-sm font-semibold" htmlFor="file-csv">
            File CSV
            <input
              id="file-csv"
              className="mt-1 block w-full text-base"
              type="file"
              accept=".csv,text/csv"
              onChange={bacaFile}
            />
          </label>

          {hasil?.galatFile ? (
            <p className="mt-4 text-naik" role="alert">
              {hasil.galatFile}
            </p>
          ) : null}

          {hasil && !hasil.galatFile ? (
            <>
              <p className="mt-4 text-tinta">
                {jumlahValid} baris siap disimpan, {hasil.baris.length - jumlahValid} baris perlu diperbaiki.
              </p>
              <div className="mt-4 overflow-x-auto border border-garis bg-permukaan">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">Pratinjau impor CSV</caption>
                  <thead className="border-b border-garis text-tinta-redup">
                    <tr>
                      <th className="px-3 py-3 font-semibold" scope="col">Baris</th>
                      <th className="px-3 py-3 font-semibold" scope="col">Tanggal</th>
                      <th className="px-3 py-3 font-semibold" scope="col">Provinsi</th>
                      <th className="px-3 py-3 font-semibold" scope="col">Komoditas</th>
                      <th className="px-3 py-3 font-semibold" scope="col">Harga</th>
                      <th className="px-3 py-3 font-semibold" scope="col">Hasil</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hasil.baris.map((item) => (
                      <tr key={item.nomor} className="border-b border-garis last:border-b-0">
                        <td className="px-3 py-3">{item.nomor}</td>
                        <td className="px-3 py-3">{item.tanggal}</td>
                        <td className="px-3 py-3">{item.provinsi}</td>
                        <td className="px-3 py-3">{item.komoditas}</td>
                        <td className="px-3 py-3 tabular-nums">{item.harga}</td>
                        <td className={`px-3 py-3 ${item.ok ? 'text-turun' : 'text-naik'}`}>
                          {item.ok ? 'Siap disimpan' : item.alasan.join(' ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {ringkas ? (
                <p className="mt-4 font-semibold text-tinta" role="status">
                  {ringkas}
                </p>
              ) : null}
              <button className={`${kelasUtama} mt-4`} type="button" disabled={menyimpan || jumlahValid === 0} onClick={simpan}>
                {menyimpan ? 'Menyimpan...' : 'Simpan baris valid'}
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
