#include <DHT.h>
#include <math.h>

// ===== Pin =====
#define DHTPIN 4
#define DHTTYPE DHT11
#define RELAY_PIN 26

// ===== Mode keluaran =====
// false: relay ON/OFF (sesuai rangkaian simulator)
// true : PWM 0-100% lewat driver/MOSFET pada FAN_PIN
#define MODE_PWM false
#define FAN_PIN 25
#define RELAY_MIN 20.0   // relay ON jika kecepatan fuzzy >= 20%

DHT dht(DHTPIN, DHTTYPE);

float clamp01(float v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }

// ===== 1. Fuzzifikasi =====
float shoulderLeft(float x, float a, float b)  { return clamp01((b - x) / (b - a)); }
float shoulderRight(float x, float a, float b) { return clamp01((x - a) / (b - a)); }
float trapezoid(float x, float a, float b, float c, float d) {
  return clamp01(fminf((x - a) / (b - a), (d - x) / (d - c)));
}

void fuzzifySuhu(float t, float mu[3]) {      // 0 Dingin, 1 Normal, 2 Panas
  mu[0] = shoulderLeft(t, 20, 22);            // Dingin: <= 20 -> 0 di 22
  mu[1] = trapezoid(t, 20, 22, 28, 30);       // Normal: 22-28 (peralihan 20-22 dan 28-30)
  mu[2] = shoulderRight(t, 28, 30);           // Panas : 0 di 28 -> 1 di 30
}

void fuzzifyHum(float h, float mu[3]) {       // 0 Rendah, 1 Sedang, 2 Tinggi
  mu[0] = shoulderLeft(h, 30, 40);            // Rendah: <= 30 -> 0 di 40
  mu[1] = trapezoid(h, 30, 40, 70, 80);       // Sedang: 40-70
  mu[2] = shoulderRight(h, 70, 80);           // Tinggi: 0 di 70 -> 1 di 80
}

// ===== 2. Tabel rule Sugeno: z[suhu][kelembapan] (% kecepatan) =====
const float Z[3][3] = {
  {  0,  0,  10 },   // Dingin
  { 20, 40,  60 },   // Normal
  { 60, 80, 100 }    // Panas
};

// ===== 3. Inferensi (MIN) + 4. Defuzzifikasi (rata-rata terbobot) =====
float fuzzySugeno(float suhu, float hum) {
  float ms[3], mh[3];
  fuzzifySuhu(suhu, ms);
  fuzzifyHum(hum, mh);

  float num = 0, den = 0;
  for (int i = 0; i < 3; i++) {
    for (int j = 0; j < 3; j++) {
      float alpha = fminf(ms[i], mh[j]);
      num += alpha * Z[i][j];
      den += alpha;
    }
  }
  return den > 0 ? num / den : 0;
}

void setup() {
  Serial.begin(115200);
  dht.begin();
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, LOW);
#if MODE_PWM
  ledcAttach(FAN_PIN, 1000, 8);   // ESP32 Arduino core 3.x
#endif
}

void loop() {
  float suhu = dht.readTemperature();
  float hum = dht.readHumidity();

  if (!isnan(suhu) && !isnan(hum)) {
    float speed = fuzzySugeno(suhu, hum);

    Serial.print("Suhu: ");  Serial.print(suhu);
    Serial.print(" C | RH: "); Serial.print(hum);
    Serial.print(" % | Kipas: "); Serial.print(speed);
    Serial.println(" %");

#if MODE_PWM
    ledcWrite(FAN_PIN, (int)(speed * 255.0 / 100.0));
#else
    digitalWrite(RELAY_PIN, speed >= RELAY_MIN ? HIGH : LOW);
#endif
  }

  delay(2000);
}
