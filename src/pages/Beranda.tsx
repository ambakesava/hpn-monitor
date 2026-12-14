import { useEffect, useState } from 'react'
import { getHarga, getKomoditas, getProvinsi } from '../lib/api'
import { formatPersen, formatRupiah, formatTanggal } from '../lib/format'
import { bacaBatasKenaikan, deteksiLonjakan } from '../lib/lonjakan'
import type { HargaHarian, Komoditas, Provinsi } from '../types'

export default function Beranda() {
  const [muat, setMuat] = useState<'memuat' | 'siap' | 'gagal'>('memuat')
  const [harga, setHarga] = useState<HargaHarian[]>([])
  const [komoditas, setKomoditas] = useState<Komoditas[]>([])
  const [provinsi, setProvinsi] = useState<Provinsi[]>([])
  const [batasTeks, setBatasTeks] = useState('10')

  useEffect(() => {
    let batal = false
    Promise.all([getHarga(), getKomoditas(), getProvinsi()])
      .then(([daftarHarga, daftarKomoditas, daftarProvinsi]) => {
        if (batal) return
        setHarga(daftarHarga)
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

  const batas = bacaBatasKenaikan(batasTeks)
  const hasil = batas.ok ? deteksiLonjakan(harga, { batasPersen: batas.nilai }) : null
  const namaKomoditas = (id: number) => komoditas.find((item) => item.id === id)?.nama ?? 'Komoditas'
  const namaProvinsi = (id: number) => provinsi.find((item) => item.id === id)?.nama ?? 'Provinsi'
  const namaNaik = hasil
    ? [...new Set(hasil.daftar.map((item) => namaKomoditas(item.komoditasId)))]
    : []

  return (
    <section>
      <h1 className="text-[28px] font-bold leading-tight">Monitoring Harga Pangan Nasional</h1>

      <section className="mt-6 max-w-3xl">
        <h2 className="text-xl font-semibold">Lonjakan harga</h2>
        <label className="mt-3 block text-sm font-semibold" htmlFor="batas-kenaikan">
          Batas kenaikan
          <input
            id="batas-kenaikan"
            className="mt-1 w-full max-w-40 min-h-11 rounded-md border border-garis-tegas bg-permukaan px-3 text-base tabular-nums"
            inputMode="decimal"
            value={batasTeks}
            onChange={(event) => setBatasTeks(event.target.value)}
          />
        </label>
        <p className="mt-1 text-sm text-tinta-redup">
          Persen di atas rata-rata 7 hari sebelumnya.
          {hasil?.tanggal ? ` Patokan ${formatTanggal(hasil.tanggal)}.` : ''}
        </p>
        {!batas.ok ? (
          <p className="mt-2 text-sm text-naik" role="alert">
            {batas.pesan}
          </p>
        ) : null}
        {muat === 'memuat' ? <p className="mt-4 text-tinta-redup">Memuat harga.</p> : null}
        {muat === 'gagal' ? (
          <p className="mt-4 text-naik" role="alert">
            Harga gagal dimuat. Muat ulang halaman.
          </p>
        ) : null}
        {muat === 'siap' && batas.ok && hasil && hasil.daftar.length === 0 ? (
          <p className="mt-4 text-tinta">Tidak ada lonjakan di atas batas pada data yang ada.</p>
        ) : null}
        {muat === 'siap' && batas.ok && hasil && hasil.daftar.length > 0 ? (
          <div className="mt-4">
            <p className="font-semibold text-naik" role="status">
              Naik di atas batas: {namaNaik.join(', ')}.
            </p>
            <div className="mt-3 overflow-x-auto border border-garis bg-permukaan">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Lonjakan harga per provinsi</caption>
                <thead className="border-b border-garis text-tinta-redup">
                  <tr>
                    <th className="px-3 py-3 font-semibold" scope="col">Provinsi</th>
                    <th className="px-3 py-3 font-semibold" scope="col">Komoditas</th>
                    <th className="px-3 py-3 text-right font-semibold" scope="col">Harga</th>
                    <th className="px-3 py-3 text-right font-semibold" scope="col">7 hari</th>
                    <th className="px-3 py-3 text-right font-semibold" scope="col">Kenaikan</th>
                  </tr>
                </thead>
                <tbody>
                  {hasil.daftar.map((item) => (
                    <tr
                      key={`${item.provinsiId}-${item.komoditasId}-${item.pasarId ?? ''}`}
                      className="border-b border-garis last:border-b-0"
                    >
                      <td className="px-3 py-3">{namaProvinsi(item.provinsiId)}</td>
                      <td className="px-3 py-3 font-semibold">{namaKomoditas(item.komoditasId)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{formatRupiah(item.harga)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{formatRupiah(item.pembanding)}</td>
                      <td className="px-3 py-3 text-right font-semibold text-naik tabular-nums">
                        ▲ {formatPersen(item.persen)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </section>

      <p className="mt-8 max-w-xl text-tinta-redup">
        Ringkasan harga rata-rata nasional belum dibuat. Isinya dikerjakan di tiket #6.
      </p>
    </section>
  )
}
