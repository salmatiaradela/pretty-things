# Sal Pretty Things — Pretty Things for Pretty Days

Toko fashion kecil yang cantik: atasan, bawahan, aksesori, dan alas kaki.
Bahasa Indonesia, 20 produk, harga Rupiah, kode promo `PRETTY10` (diskon 10%),
gratis ongkir untuk belanja Rp300.000 ke atas.

## Versi Vercel (yang ini)

Port dari versi Muse (full-stack dengan server actions + SQLite) ke aplikasi
statis Vite + React yang bisa di-deploy di Vercel.

**Perbedaan penting:** keranjang, wishlist, profil, pesanan, pesan kontak, dan
newsletter disimpan di **localStorage browser pengunjung** — jadi tersimpan
di perangkat itu saja, tidak dibagikan antar perangkat, dan pemilik toko
tidak bisa melihatnya dari server. Checkout tetap membuat kode pesanan
(`SPT-XXXXXX`) yang bisa dilacak di halaman Lacak Pesanan di perangkat yang sama.

**Foto produk:** foto asli produk (21 JPG) disertakan sebagai data URI base64
di `src/images-*.ts`, jadi tampilannya sama seperti versi Muse.

## Halaman Admin

Tautan **Admin Toko** ada di footer dan tombol **Masuk Admin** di halaman
Akun Saya. Saat pertama dibuka, admin dibuat dengan kode penyiapan sekali
pakai yang sama dengan versi Muse (satu kode untuk kedua versi); setelah itu
masuk dengan nama pengguna dan kata sandi pilihanmu sendiri. Dasbor admin
punya tab Ringkasan, Pesanan, Produk, Pelanggan, Pesan, dan Pengaturan:
ubah status pesanan (Diproses → Dikemas → Dikirim → Selesai / Dibatalkan),
sunting / sembunyikan / tambah produk, lihat pelanggan dan pesan kontak +
newsletter, serta atur kode promo, diskon, gratis ongkir, dan teks bar
pengumuman — semuanya langsung berlaku di toko ini.

**Batasan penting versi ini:** akun admin, pesanan, produk suntingan, dan
pengaturan juga tersimpan di **localStorage browser pengunjung**. Jadi admin
hanya melihat pesanan yang dibuat di browser/perangkat yang sama, dan akun
admin yang dibuat di satu perangkat tidak dikenal di perangkat lain. Di
versi Muse (database bersama), semua itu terlihat dari mana saja.

## Catatan repo

Folder `client/`, `server/`, dan `drizzle/` di repo ini adalah source versi
Muse/Hatch sebelumnya (disimpan untuk referensi). Aplikasi Vercel yang aktif
ada di root repo ini: `package.json`, `vite.config.ts`, `index.html`, dan
`src/` (Vite + React).

## Menjalankan lokal

```sh
npm install
npm run dev
```

## Build / deploy

```sh
npm run build   # output di dist/
```

Vercel: framework Vite, build command `npm run build`, output directory `dist`.
Push ke branch `main` akan men-deploy otomatis.
