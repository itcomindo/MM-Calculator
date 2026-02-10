# MM Calculator

- Nama Extensi: MM Calculator
- Versi: 1.0.0
- Author: CodeF
- Lokasi project: C:\Users\JBS Group\Desktop\VSCODE-EXTENSIONS\mm-calculator

## Description

MM Calculator adalah extensi VsCode yang berfungsi sebagai calculator untuk mendapatkan berapa lebar kotak "card" dengan display grid.

## Features- Menghitung lebar kotak "card" berdasarkan jumlah kolom, jarak antar kolom didalam element parent dengan display grid.

- Contoh Kasus:

* Kita akan mengalami kesulitan dalam menentukan lebar kotak "card" pada sebuah element parent dengan display grid.
* Terutama jika ingin membuat grid-template-columns dengan nilai repeat(auto-fit, minmax(xxxpx, 1fr)).
* Dimana xxxpx adalah lebar kotak "card" yang ingin kita hitung.
* Dengan MM Calculator, kita dapat dengan mudah menghitung lebar kotak "card" tersebut related dengan viewport dari device yang digunakan.
* Misalnya jika kita menampilkan 2 kotak, 3 kotak dst pada device tertentu maka kita harus menggunakan kalkulator ini untuk mendapatkan nilai xxxpx tersebut.

## How to Use

- Dapatkan file vsix untuk install extensi MM Calculator di folder project ini.
- Buka VsCode, lalu pilih menu Extensions (Ctrl+Shift+X), lalu klik titik tiga (...) di pojok kanan atas, lalu pilih "Install from VSIX...", lalu pilih file vsix yang sudah didapatkan tadi.
- setelah menginstall extensi MM Calculator, buka command palette ketik "MM Calculator: Open Calculator"
- pilih device yang ingin digunakan misal:
  - Mobile portrait (320px) (device dengan lebar terkecil yang digunakan pada umumnya)
  - Mobile portrait (375px)
  - Mobile portrait (414px)
  - Tablet portrait (768px)
  - Tablet landscape (1024px)
  - Desktop small (1280px)
  - Desktop medium (1440px)
  - Desktop large (1920px) (device dengan lebar terbesar yang digunakan pada umumnya)
- pilih jumlah kolom yang diinginkan, misal 2, 3, 4, dst.
- masukkan jarak antar kolom (gap) dalam satuan pixel (px), misal 16, 24, 32, dst.
- masukan jarak padding dari element parent dalam satuan pixel (px), misal 16, 24, 32, dst.
- hasil lebar kotak "card" akan ditampilkan dalam satuan pixel (px)
- contoh: jika kita memilih device Mobile portrait (375px), jumlah kolom 2, jarak antar kolom 16px, total value padding (container atau parent) 16px, maka hasil lebar kotak "card" adalah 170px.
- Ada tombol "Copy to Clipboard" untuk menyalin hasil lebar kotak "card" ke clipboard.

## Fitur Tambahan

- Default device yang akan digunakan pada saat membuka kalkulator (tidak bisa kita rubah-rubah). adalah:
  - Mobile portrait (320px) (device dengan lebar terkecil yang digunakan pada umumnya)
  - Mobile portrait (375px)
  - Mobile portrait (414px)
  - Tablet portrait (768px)
  - Tablet landscape (1024px)
  - Desktop small (1280px)
  - Desktop medium (1440px)
  - Desktop large (1920px) (device dengan lebar terbesar yang digunakan pada umumnya)
- Bisa menambah device custom dengan memasukkan lebar viewport secara manual. lalu menyimpannya sebagai device custom. Kita bisa menggunakan settings.json untuk mengatur device custom.
- Device custom yang sudah disimpan bisa dihapus atau di edit kembali melalui settings.json.
