# Monitoring Air Sawah (`water-level-monitor`)

Aplikasi seluler Android berbasis React Native + Expo (Expo Router & TypeScript) untuk pemantauan ketinggian air sawah secara *real-time* menggunakan teknologi IoT.

> **Catatan:** Nama antarmuka `"Monitoring Air Sawah"` bersifat sementara dan dapat dikonfigurasi pada `src/config/appConfig.ts` dan `app.json`.

## Struktur Proyek

```text
water-level-monitor/
├── app/
│   ├── _layout.tsx                 # Root layout & MonitoringProvider
│   └── (tabs)/
│       ├── _layout.tsx             # Navigasi bawah (4 tab)
│       ├── index.tsx               # Beranda (dashboard utama)
│       ├── history.tsx             # Riwayat (grafik, statistik, daftar)
│       ├── notifications.tsx       # Notifikasi peringatan otomatis
│       └── device.tsx              # Informasi perangkat & pengaturan
└── src/
    ├── components/                 # Komponen UI reusable (Chart, Gauge, Banner, dll.)
    ├── config/appConfig.ts         # Konfigurasi judul sementara, perangkat, dan default
    ├── constants/theme.ts          # Palet warna, spasi, dan radius
    ├── context/MonitoringContext.tsx
    ├── services/
    │   ├── demoSimulator.ts        # Generator data simulasi (Mode Demo)
    │   ├── storageService.ts       # Persistensi lokal AsyncStorage
    │   └── telemetryService.ts     # Lapisan integrasi API Cloud Server IoT
    ├── types/telemetry.ts          # Model data telemetri & pengaturan
    └── utils/
        ├── formatters.ts           # Pemformatan angka & waktu Bahasa Indonesia
        └── waterLevel.ts           # Rumus tinggi air, klasifikasi, validasi, statistik
```

## Cara Menjalankan dengan Expo Go (Android)

1. Masuk ke direktori proyek:
   ```bash
   cd water-level-monitor
   ```
2. Pasang dependensi:
   ```bash
   npm install
   ```
   *(Opsional, untuk menyelaraskan versi modul Expo dengan SDK terpasang)*:
   ```bash
   npx expo install --fix
   ```
3. Verifikasi TypeScript:
   ```bash
   npm run typecheck
   ```
4. Jalankan server pengembangan Expo:
   ```bash
   npx expo start
   ```
5. Buka aplikasi **Expo Go** di perangkat Android dan pindai kode QR yang muncul di terminal.

## Logika Pengukuran & Mode Demo

- **Rumus Ketinggian Air:**
  `Tinggi Air = Tinggi Pemasangan Sensor (30 cm) - Jarak Terukur`
- **Klasifikasi:**
  - `< Batas Minimum`: `Air Rendah`
  - `Batas Minimum – Batas Maksimum`: `Normal`
  - `> Batas Maksimum`: `Air Tinggi`
- **Mode Demo:**
  - Diaktifkan secara default agar prototipe dapat didemonstrasikan tanpa perangkat keras fisik.
  - Memperbarui data setiap 5 detik dengan perubahan bertahap, mengisi grafik 24 jam/7 hari/30 hari, memicu notifikasi otomatis saat kondisi berubah, dan menyimpan data di `AsyncStorage`.
  - Selalu menampilkan banner **"Mode Demo Aktif"** selama simulasi berjalan.

## Integrasi Perangkat IoT Nyata di Masa Depan

Arsitektur target:

`Sensor Ultrasonik HC-SR04 → ESP32 → Modul LoRa → Gateway LoRa → Cloud Server → Aplikasi Mobile`

Untuk beralih dari simulasi ke data IoT nyata:

1. Siapkan endpoint REST API pada Cloud Server:
   `GET {apiBaseUrl}/api/v1/devices/{deviceId}/telemetry/latest`
2. Kembalikan JSON dengan format yang sesuai dengan `RawCloudTelemetryPayload` pada `src/services/telemetryService.ts`:
   ```json
   {
     "deviceId": "ESP32-SAWAH-01",
     "measuredDistanceCm": 19.8,
     "sensorHeightCm": 30,
     "batteryPercent": 84,
     "connectionStatus": "connected",
     "solarCharging": true,
     "timestamp": "2026-11-18T15:30:00.000Z"
   }
   ```
3. Pada aplikasi, buka tab **Perangkat**, matikan **Mode Demo**, lalu masukkan URL server pada bagian **Integrasi Server Cloud** dan tekan **Simpan Pengaturan**.
4. Semua pemrosesan klasifikasi (`classifyWaterLevel`), grafik, riwayat, dan notifikasi otomatis akan langsung menggunakan data nyata dari `telemetryService.ts` tanpa mengubah kode UI.
