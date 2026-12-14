const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

export function formatRupiah(nilai: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(nilai)
}

export function formatPersen(nilai: number): string {
  const angka = new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(Math.abs(nilai))
  return `${angka}%`
}

export function formatTanggal(tanggal: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return tanggal
  const bulan = Number(tanggal.slice(5, 7))
  const hari = Number(tanggal.slice(8, 10))
  const nama = BULAN[bulan - 1]
  if (!nama) return tanggal
  return `${hari} ${nama} ${tanggal.slice(0, 4)}`
}
