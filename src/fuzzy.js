// Fuzzy Sugeno orde-nol untuk kipas otomatis (input: suhu & kelembapan).

export const RELAY_MIN = 20; // kecepatan (%) minimum agar relay aktif

const clamp01 = (v) => Math.max(0, Math.min(1, v));

// Parameter himpunan (tetap)
//  Suhu udara (°C):
//   - Dingin : di bawah 20 °C (dataran tinggi/pegunungan atau malam hari)
//   - Normal : sekitar 22-28 °C (sedang / nyaman)
//   - Panas  : di atas 30 °C (umumnya 30-35 °C+)
//   Daerah peralihan 20-22 dan 28-30 dipakai agar himpunan saling bersambung.
//  Kelembapan relatif (%):
//   - Tinggi : sekitar 80-98 % (dingin / malam / hujan, bisa 100 % saat jenuh)
//   - Sedang : sekitar 40-70 % (nyaman di dalam ruangan; siang terik 50-70 % juga masuk sini)
//   - Rendah : di bawah 40 % (disesuaikan; peralihan 30-40 %)
export const SUHU_SETS = [
  { key: "dingin", label: "Dingin", type: "bahu kiri", a: 20, b: 22, desc: "1 jika ≤ 20, turun ke 0 di 22" },
  { key: "normal", label: "Normal", type: "trapesium", a: 20, b: 22, c: 28, d: 30, desc: "naik 20→22, datar 22–28, turun 28→30" },
  { key: "panas", label: "Panas", type: "bahu kanan", a: 28, b: 30, desc: "0 di 28, naik ke 1 di 30" },
];
export const HUM_SETS = [
  { key: "rendah", label: "Rendah", type: "bahu kiri", a: 30, b: 40, desc: "1 jika ≤ 30, turun ke 0 di 40" },
  { key: "sedang", label: "Sedang", type: "trapesium", a: 30, b: 40, c: 70, d: 80, desc: "naik 30→40, datar 40–70, turun 70→80" },
  { key: "tinggi", label: "Tinggi", type: "bahu kanan", a: 70, b: 80, desc: "0 di 70, naik ke 1 di 80" },
];

// 9 rule Sugeno: z = konstanta kecepatan kipas (%)
export const RULES = [
  { code: "FR-01", suhu: "dingin", hum: "rendah", z: 0 },
  { code: "FR-02", suhu: "dingin", hum: "sedang", z: 0 },
  { code: "FR-03", suhu: "dingin", hum: "tinggi", z: 10 },
  { code: "FR-04", suhu: "normal", hum: "rendah", z: 20 },
  { code: "FR-05", suhu: "normal", hum: "sedang", z: 40 },
  { code: "FR-06", suhu: "normal", hum: "tinggi", z: 60 },
  { code: "FR-07", suhu: "panas", hum: "rendah", z: 60 },
  { code: "FR-08", suhu: "panas", hum: "sedang", z: 80 },
  { code: "FR-09", suhu: "panas", hum: "tinggi", z: 100 },
];

const shoulderLeft = (x, a, b) => clamp01((b - x) / (b - a));
const shoulderRight = (x, a, b) => clamp01((x - a) / (b - a));
const trapezoid = (x, a, b, c, d) => clamp01(Math.min((x - a) / (b - a), (d - x) / (d - c)));

function fuzzify(x, sets) {
  const out = {};
  for (const s of sets) {
    if (s.type === "bahu kiri") out[s.key] = shoulderLeft(x, s.a, s.b);
    else if (s.type === "bahu kanan") out[s.key] = shoulderRight(x, s.a, s.b);
    else out[s.key] = trapezoid(x, s.a, s.b, s.c, s.d);
  }
  return out;
}

export function fuzzifySuhu(t) {
  return fuzzify(t, SUHU_SETS);
}

export function fuzzifyHum(h) {
  return fuzzify(h, HUM_SETS);
}

export function speedLabel(s) {
  if (s <= 0.05) return "Kipas mati";
  if (s < 30) return "Kecepatan rendah";
  if (s < 60) return "Kecepatan sedang";
  if (s < 85) return "Kecepatan tinggi";
  return "Kecepatan maksimum";
}

export function fuzzySugeno(temp, hum) {
  const muSuhu = fuzzifySuhu(temp);
  const muHum = fuzzifyHum(hum);

  // Inferensi: alpha = MIN(derajat suhu, derajat kelembapan)
  const rules = RULES.map((r) => ({ ...r, alpha: Math.min(muSuhu[r.suhu], muHum[r.hum]) }));

  // Defuzzifikasi: rata-rata terbobot
  const num = rules.reduce((s, r) => s + r.alpha * r.z, 0);
  const den = rules.reduce((s, r) => s + r.alpha, 0);
  const speed = den > 0 ? num / den : 0;

  return { muSuhu, muHum, rules, num, den, speed: Number(speed.toFixed(1)), label: speedLabel(speed) };
}
