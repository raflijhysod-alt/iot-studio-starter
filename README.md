# IoT Studio — Starter

Starter frontend untuk platform **IoT simulator + dashboard monitoring perangkat IoT fisik**.

## Fitur prototipe yang sudah tersedia
- Dashboard overview, kartu statistik, grafik telemetry, dan daftar perangkat.
- Halaman IoT Simulator dengan pilihan komponen, preview papan ESP32, editor kode, dan panel serial monitor.
- Halaman Device Monitoring dengan daftar perangkat, grafik sensor, status koneksi, dan kontrol UI relay/brightness.
- Halaman My Projects dan Settings.
- Dark mode responsif.

> Catatan: data pada versi ini masih berupa data contoh (mock data). Tombol Run, sensor, relay, dan kontrol lainnya belum menjalankan firmware sungguhan atau mengirim perintah ke perangkat fisik.

## Menjalankan di Windows
1. Install Node.js versi LTS.
2. Ekstrak ZIP.
3. Buka folder `iot_studio_starter` di VS Code.
4. Buka Terminal, jalankan:

```bash
npm install
npm run dev
```

5. Buka alamat lokal yang ditampilkan Vite, biasanya `http://localhost:5173`.

## Struktur folder

```text
iot_studio_starter/
├── index.html
├── package.json
├── README.md
└── src/
    ├── main.jsx
    ├── App.jsx
    └── styles.css
```

## Arsitektur target untuk versi berikutnya

```text
Browser (React)
   ├── Simulator UI / Code Editor
   └── Monitoring Dashboard
            │
            ▼
       Backend API (Node.js)
            │
       MQTT Broker
            │
       ESP32 / ESP8266 / perangkat fisik
            │
            ▼
       Database telemetry (Firebase atau PostgreSQL)
```

## Tahap pengembangan selanjutnya
1. Backend API dan autentikasi pengguna.
2. MQTT broker untuk menerima telemetry dan mengirim perintah.
3. Firmware ESP32 contoh untuk publish sensor dan subscribe command.
4. Penyimpanan histori sensor.
5. Integrasi simulator elektronik sungguhan. Preview rangkaian pada starter ini belum menggantikan simulator Wokwi.

## Kipas Angin Otomatis — Metode Fuzzy Sugeno
Logika kontrol ada di `src/fuzzy.js` dan firmware ESP32 di `src/firmware/kipas_fuzzy_sugeno.ino`.

- **Input**: suhu (Dingin, Normal, Panas) dan kelembapan (Rendah, Sedang, Tinggi), fungsi keanggotaan segitiga/bahu.
- **Inferensi**: 9 rule Sugeno orde-nol, α = MIN(μ suhu, μ kelembapan).
- **Defuzzifikasi**: z = Σ(α×z) / Σα (rata-rata terbobot), keluaran 0–100% kecepatan kipas.
- **Relay** aktif jika z ≥ 20% (`RELAY_MIN`). Untuk kecepatan variabel sungguhan, set `MODE_PWM true` pada firmware dan gunakan driver/MOSFET.
- Parameter bawaan: suhu Dingin ≤ 20→22, Normal 22–28 (peralihan 20–22 dan 28–30), Panas 28→30 ke atas (°C); kelembapan Rendah ≤ 30→40, Sedang 40–70 (peralihan 30–40 dan 70–80), Tinggi 70→80 ke atas (%).
- Parameter fungsi keanggotaan bersifat tetap (tidak ada slider pergeseran di Dashboard maupun Rule Base).
- Data tabel perhitungan Rule Base disimpan di `localStorage` browser sehingga tetap ada setelah halaman dimuat ulang.

| Suhu \ Kelembapan | Rendah | Sedang | Tinggi |
|---|---|---|---|
| Dingin | 0 | 0 | 10 |
| Normal | 20 | 40 | 60 |
| Panas | 60 | 80 | 100 |

Contoh: 29°C / 75% → 80% + 100% terbobot (lihat tabel di halaman Rule Base).
