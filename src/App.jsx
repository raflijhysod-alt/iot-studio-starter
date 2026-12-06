
import React, { useEffect, useMemo, useState } from "react";
import "./styles.css";
import {
  fuzzySugeno,
  RULES,
  SUHU_SETS,
  HUM_SETS,
  RELAY_MIN,
} from "./fuzzy.js";

/* =========================================
   KOMPONEN DAN RANGKAIAN OTOMATIS
========================================= */

const initialComponents = [
  { id: 1, name: "ESP32", type: "esp32", x: 55, y: 90 },
  { id: 2, name: "DHT11", type: "dht11", x: 340, y: 90 },
  { id: 3, name: "Relay Module", type: "relay", x: 340, y: 350 },
  { id: 4, name: "DC Fan", type: "fan", x: 750, y: 350 },
];

const initialWires = [
  { id: 1, from: { componentId: 1, pin: "3V3" }, to: { componentId: 2, pin: "VCC" }, color: "#ef4444" },
  { id: 2, from: { componentId: 1, pin: "GND" }, to: { componentId: 2, pin: "GND" }, color: "#94a3b8" },
  { id: 3, from: { componentId: 1, pin: "GPIO4" }, to: { componentId: 2, pin: "DATA" }, color: "#22d3ee" },
  { id: 4, from: { componentId: 1, pin: "GPIO26" }, to: { componentId: 3, pin: "IN" }, color: "#3b82f6" },
  { id: 5, from: { componentId: 1, pin: "3V3" }, to: { componentId: 3, pin: "VCC" }, color: "#ef4444" },
  { id: 6, from: { componentId: 1, pin: "GND" }, to: { componentId: 3, pin: "GND" }, color: "#94a3b8" },
  { id: 7, from: { componentId: 3, pin: "NO" }, to: { componentId: 4, pin: "+" }, color: "#22c55e" },
  { id: 8, from: { componentId: 3, pin: "COM" }, to: { componentId: 4, pin: "-" }, color: "#facc15" },
];

const pinMap = {
  esp32: [
    { name: "3V3", side: "left", y: 38 },
    { name: "GND", side: "left", y: 70 },
    { name: "GPIO4", side: "right", y: 38 },
    { name: "GPIO26", side: "right", y: 70 },
  ],
  dht11: [
    { name: "VCC", side: "left", y: 38 },
    { name: "DATA", side: "left", y: 70 },
    { name: "GND", side: "left", y: 102 },
  ],
  relay: [
    { name: "VCC", side: "left", y: 38 },
    { name: "IN", side: "left", y: 70 },
    { name: "GND", side: "left", y: 102 },
    { name: "COM", side: "right", y: 38 },
    { name: "NO", side: "right", y: 70 },
  ],
  fan: [
    { name: "+", side: "left", y: 48 },
    { name: "-", side: "left", y: 82 },
  ],
};

const catalog = [
  { name: "ESP32", type: "esp32", icon: "▦" },
  { name: "DHT11", type: "dht11", icon: "🌡" },
  { name: "Relay Module", type: "relay", icon: "▣" },
  { name: "DC Fan", type: "fan", icon: "✣" },
];

/* =========================================
   VISUAL KOMPONEN
========================================= */

function ComponentVisual({ type, fanOn }) {
  if (type === "esp32") {
    return (
      <div className="visual-esp32">
        <div className="esp32-usb" />
        <div className="esp32-board">
          <div className="esp32-metal"><span>ESP32</span></div>
          <div className="esp32-chip">ESP</div>
          <div className="esp32-antenna" />
          <div className="esp32-led" />
          <div className="esp32-pins left-pins" />
          <div className="esp32-pins right-pins" />
        </div>
      </div>
    );
  }

  if (type === "dht11") {
    return (
      <div className="visual-dht">
        <div className="dht-sensor">
          <div className="dht-grill">
            <i /><i /><i /><i /><i />
          </div>
          <span>DHT11</span>
        </div>
        <div className="dht-legs"><i /><i /><i /></div>
      </div>
    );
  }

  if (type === "relay") {
    return (
      <div className="visual-relay">
        <div className="relay-board">
          <div className="relay-blue"><span>RELAY</span></div>
          <div className="relay-terminal"><i /><i /><i /></div>
          <div className="relay-led" />
          <div className="relay-resistor" />
        </div>
      </div>
    );
  }

  if (type === "fan") {
    return (
      <div className={`visual-fan ${fanOn ? "fan-active" : ""}`}>
        <div className="fan-frame">
          <div className="fan-blades"><i /><i /><i /><i /></div>
          <div className="fan-center" />
        </div>
        <div className="fan-base" />
      </div>
    );
  }

  return null;
}

/* =========================================
   KURVA FUNGSI KEANGGOTAAN
========================================= */

function MembershipCurve({ item }) {
  const type = String(item.type || "").toLowerCase();
  const values = [item.a, item.b, item.c, item.d]
    .filter((value) => value !== undefined)
    .map(Number);

  let points = "10,75 90,75";

  if (type.includes("trapesium") || type.includes("trapezoid") || values.length === 4) {
    points = "10,75 30,12 70,12 90,75";
  } else if (type.includes("segitiga") || type.includes("triangle") || values.length === 3) {
    points = "10,75 50,12 90,75";
  } else if (type.includes("bahu kanan") || type.includes("right")) {
    points = "10,75 45,75 90,12 90,12";
  } else if (type.includes("bahu kiri") || type.includes("left")) {
    points = "10,12 55,75 90,75";
  } else if (values.length === 2) {
    points = "10,12 55,75 90,75";
  }

  return (
    <svg
      viewBox="0 0 100 85"
      className="membership-curve"
      role="img"
      aria-label={`Kurva ${item.label}`}
    >
      <line x1="8" y1="75" x2="94" y2="75" stroke="#64748b" strokeWidth="1" />
      <line x1="10" y1="5" x2="10" y2="78" stroke="#64748b" strokeWidth="1" />
      <line x1="10" y1="12" x2="94" y2="12" stroke="#334155" strokeDasharray="3 3" />
      <polyline
        points={points}
        fill="none"
        stroke="#38bdf8"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x="1" y="10" fontSize="7" fill="currentColor">μ</text>
      <text x="90" y="84" fontSize="7" fill="currentColor">x</text>
    </svg>
  );
}

/* =========================================
   PENYIMPANAN PERMANEN TABEL DATA PERHITUNGAN
========================================= */

/* Batas suhu penanda "Melewati batas" pada riwayat (awal Panas penuh) */
const HOT_LIMIT = 30;

const RECORDS_KEY = "iot-fan:rulebase-calculation-records";

function loadRecords() {
  try {
    const raw = window.localStorage.getItem(RECORDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/* =========================================
   APLIKASI UTAMA
========================================= */

function App() {
  const [page, setPage] = useState("home");

  const [components, setComponents] = useState(initialComponents);
  const [wires] = useState(initialWires);

  const [running, setRunning] = useState(false);

  const [selectedId, setSelectedId] = useState(null);
  const [dragging, setDragging] = useState(null);

  /* SENSOR REALTIME DASHBOARD */
  const [temperature, setTemperature] = useState(28);
  const [humidity, setHumidity] = useState(60);
  const [history, setHistory] = useState([28, 28, 28, 28, 28, 28]);
  const [lastUpdate, setLastUpdate] = useState("--:--:--");

  /* INPUT MANUAL RULE BASE */
  const [inputTemperature, setInputTemperature] = useState("");
  const [inputHumidity, setInputHumidity] = useState("");
  const [calculatedSpeed, setCalculatedSpeed] = useState(null);
  const [calculationRecords, setCalculationRecords] = useState(loadRecords);
  const [editingId, setEditingId] = useState(null);

  const canvasRef = React.useRef(null);

  /* Simpan tabel data perhitungan setiap berubah */
  useEffect(() => {
    try {
      window.localStorage.setItem(
        RECORDS_KEY,
        JSON.stringify(calculationRecords)
      );
    } catch {
      /* penyimpanan tidak tersedia: data tetap berjalan di memori */
    }
  }, [calculationRecords]);

  /* =========================================
     FUZZY REALTIME KHUSUS DASHBOARD
  ========================================= */

  const dashboardFuzzy = useMemo(
    () => fuzzySugeno(temperature, humidity),
    [temperature, humidity]
  );

  /*
    Simulator mengambil hasil fuzzy Dashboard.
    Rule Base tidak ikut menentukan fanSpeed/fanOn.
  */
  const fanSpeed = running ? dashboardFuzzy.speed : 0;
  const fanOn = running && fanSpeed >= RELAY_MIN;

  /* =========================================
     FUZZY KHUSUS RULE BASE
  ========================================= */

  /*
    Tabel Aturan Sistem dan Fungsi Keanggotaan mengikuti simulasi.
    Sebelum dijalankan semua aturan Standby; aktif setelah Run/Mulai.
  */
  const shownReady = running;

  const shownFuzzy = useMemo(() => {
    if (running) return dashboardFuzzy;

    const zero = (sets) =>
      Object.fromEntries(sets.map((item) => [item.key, 0]));

    return {
      muSuhu: zero(SUHU_SETS),
      muHum: zero(HUM_SETS),
      rules: RULES.map((rule) => ({ ...rule, alpha: 0 })),
      speed: 0,
      label: "Belum dijalankan",
    };
  }, [running, dashboardFuzzy]);

  const calcDetail = calculatedSpeed
    ? fuzzySugeno(calculatedSpeed.temperature, calculatedSpeed.humidity)
    : null;

  const selectedComponent = components.find(
    (item) => item.id === selectedId
  );

  const chartPoints = useMemo(
    () =>
      history
        .map((value, index) => {
          const x = history.length > 1
            ? (index / (history.length - 1)) * 100
            : 50;
          const y = 100 - ((value - 15) / 35) * 100;
          return `${x},${Math.max(0, Math.min(100, y))}`;
        })
        .join(" "),
    [history]
  );

  const strongestRule = [...dashboardFuzzy.rules].sort(
    (a, b) => b.alpha - a.alpha
  )[0];

  const ruleDescription = !running
    ? "Sistem realtime berhenti. Tekan Mulai untuk mengaktifkan sensor dan kontrol kipas."
    : `Suhu ${temperature.toFixed(1)}°C dan kelembapan ${humidity}% menghasilkan kecepatan kipas ${fanSpeed.toFixed(1)}%. Rule dominan: ${strongestRule?.code || "-"}. Relay ${fanOn ? "aktif" : "tidak aktif"}.`;

  /* =========================================
     SIMULASI REALTIME DASHBOARD
  ========================================= */

  useEffect(() => {
    if (!running) return;

    const timer = setInterval(() => {
      setTemperature((old) => {
        const next = Math.max(
          20,
          Math.min(
            45,
            Number((old + Math.random() * 2 - 0.7).toFixed(1))
          )
        );

        setHumidity((oldHumidity) =>
          Math.max(
            30,
            Math.min(
              95,
              Math.round(oldHumidity + Math.random() * 4 - 2)
            )
          )
        );

        setHistory((items) => [...items.slice(-19), next]);
        setLastUpdate(new Date().toLocaleTimeString("id-ID"));

        return next;
      });
    }, 2000);

    return () => clearInterval(timer);
  }, [running]);

  /* =========================================
     GERAK KOMPONEN SIMULATOR
  ========================================= */

  useEffect(() => {
    const move = (event) => {
      if (!dragging || !canvasRef.current) return;

      const rect = canvasRef.current.getBoundingClientRect();

      const point = {
        x: event.clientX - rect.left + canvasRef.current.scrollLeft,
        y: event.clientY - rect.top + canvasRef.current.scrollTop,
      };

      setComponents((items) =>
        items.map((item) =>
          item.id === dragging.id
            ? {
                ...item,
                x: Math.max(8, point.x - dragging.offsetX),
                y: Math.max(8, point.y - dragging.offsetY),
              }
            : item
        )
      );
    };

    const up = () => setDragging(null);

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);

    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [dragging]);

  /* =========================================
     TAMBAH DAN HAPUS KOMPONEN
  ========================================= */

  function addComponent(item) {
    const id = Date.now();

    setComponents((old) => [
      ...old,
      {
        id,
        name: item.name,
        type: item.type,
        x: 100,
        y: 100,
      },
    ]);

    setSelectedId(id);
  }

  function removeComponent(id) {
    setComponents((items) => items.filter((item) => item.id !== id));
    setSelectedId(null);
  }

  function resetCircuit() {
    setComponents(initialComponents);
    setSelectedId(null);
    setRunning(false);
    setTemperature(28);
    setHumidity(60);
    setHistory([28, 28, 28, 28, 28, 28]);
    setLastUpdate("--:--:--");
  }

  /* =========================================
     POSISI PIN DAN KABEL OTOMATIS
  ========================================= */

  function pinPosition(component, pinName) {
    const pin = pinMap[component.type]?.find(
      (item) => item.name === pinName
    );

    if (!pin) return { x: component.x, y: component.y };

    return {
      x: component.x + (pin.side === "right" ? 160 : 0),
      y: component.y + pin.y + 18,
    };
  }

  function getWirePath(from, to) {
    const middle = (from.x + to.x) / 2;

    return `M ${from.x} ${from.y}
      L ${middle} ${from.y}
      L ${middle} ${to.y}
      L ${to.x} ${to.y}`;
  }

  /* =========================================
     UPDATE SENSOR DASHBOARD DARI SIMULATOR
  ========================================= */

  function updateTemperature(value) {
    const next = Number(value);
    setTemperature(next);
    setHistory((items) => [...items.slice(-19), next]);
    setLastUpdate(new Date().toLocaleTimeString("id-ID"));
  }

  function updateHumidity(value) {
    setHumidity(Number(value));
    setLastUpdate(new Date().toLocaleTimeString("id-ID"));
  }

  /* =========================================
     KALKULATOR MANUAL RULE BASE
  ========================================= */

  function calculateFanSpeed() {
    const temp = Number(inputTemperature);
    const hum = Number(inputHumidity);

    if (
      inputTemperature === "" ||
      inputHumidity === "" ||
      !Number.isFinite(temp) ||
      !Number.isFinite(hum) ||
      temp < -40 ||
      temp > 80 ||
      hum < 0 ||
      hum > 100
    ) {
      alert("Masukkan suhu -40 sampai 80°C dan kelembapan 0 sampai 100%.");
      return;
    }

    /*
      Perhitungan menggunakan parameter Rule Base,
      bukan parameter Dashboard.
    */
    const result = fuzzySugeno(temp, hum);

    setCalculatedSpeed({
      temperature: temp,
      humidity: hum,
      speed: result.speed,
      condition: result.label,
    });
  }

  function addCalculationRecord() {
    if (!calculatedSpeed) {
      alert("Tekan tombol Hitung terlebih dahulu.");
      return;
    }

    if (editingId !== null) {
      setCalculationRecords((items) =>
        items.map((item) =>
          item.id === editingId
            ? { ...calculatedSpeed, id: editingId }
            : item
        )
      );
      setEditingId(null);
    } else {
      setCalculationRecords((items) => [
        ...items,
        { ...calculatedSpeed, id: Date.now() },
      ]);
    }

    setInputTemperature("");
    setInputHumidity("");
    setCalculatedSpeed(null);
  }

  function editCalculationRecord(record) {
    setInputTemperature(String(record.temperature));
    setInputHumidity(String(record.humidity));

    setCalculatedSpeed({
      temperature: record.temperature,
      humidity: record.humidity,
      speed: record.speed,
      condition: record.condition,
    });

    setEditingId(record.id);
  }

  function deleteCalculationRecord(id) {
    setCalculationRecords((items) =>
      items.filter((item) => item.id !== id)
    );

    if (editingId === id) cancelEdit();
  }

  function cancelEdit() {
    setEditingId(null);
    setCalculatedSpeed(null);
    setInputTemperature("");
    setInputHumidity("");
  }

  /* =========================================
     TAMPILAN
  ========================================= */

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon">⚡</span>
          <span>IoT Fan Control</span>
        </div>

        <nav>
          {[
            ["home", "Home"],
            ["simulator", "Simulator"],
            ["rulebase", "Rule Base"],
            ["dashboard", "Dashboard"],
          ].map(([key, label]) => (
            <button
              key={key}
              className={page === key ? "nav-active" : ""}
              onClick={() => setPage(key)}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      {/* =====================================
          HOME
      ===================================== */}

      {page === "home" && (
        <main className="home-page">
          <section className="hero">
            <div className="hero-content">
              <span className="eyebrow">VIRTUAL IOT PROJECT</span>
              <h1>Smart Fan <span>Control System</span></h1>
              <p>
                Simulasi sistem kipas otomatis menggunakan ESP32,
                sensor DHT11, relay, dan kipas DC. Pantau suhu melalui
                dashboard dan pelajari pengambilan keputusan menggunakan
                fuzzy Sugeno.
              </p>

              <button
                className="primary-button"
                onClick={() => setPage("simulator")}
              >
                Buka Simulator →
              </button>

              <button
                className="dashboard-button"
                onClick={() => setPage("dashboard")}
              >
                Buka Dashboard
              </button>
            </div>

            <div className="hero-visual">
              <ComponentVisual type="fan" fanOn={fanOn} />
              <div className="temperature-illustration">
                <span>🌡</span>
                <strong>{temperature.toFixed(1)}°C</strong>
                <small>Temperature</small>
              </div>
            </div>
          </section>

          <section className="feature-section">
            <h2>Fitur IoT Studio</h2>

            <div className="feature-grid">
              {[
                ["🔌", "Auto Wiring", "Rangkaian komponen terhubung otomatis."],
                ["🌡", "Sensor Suhu", "Simulasikan pembacaan sensor DHT11."],
                ["⚙️", "Kontrol Otomatis", "Relay mengendalikan kipas."],
                ["📊", "Dashboard", "Pantau perubahan suhu realtime."],
              ].map(([icon, title, description]) => (
                <div className="feature-card" key={title}>
                  <span>{icon}</span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              ))}
            </div>
          </section>
        </main>
      )}

      {/* =====================================
          SIMULATOR
      ===================================== */}

      {page === "simulator" && (
        <main className="simulator-page simulator-wide">
          <div className="page-heading">
            <div>
              <span className="eyebrow">VIRTUAL WORKSPACE</span>
              <h1>Smart Fan Circuit Simulator</h1>
              <p>
                Rangkaian ESP32, DHT11, Relay Module, dan DC Fan
                sudah terhubung secara otomatis.
              </p>
            </div>

            <div className="simulation-actions">
              <span className={running ? "status-on" : "status-off"}>
                {running ? "● RUNNING" : "● STOPPED"}
              </span>
              <button className="run-button" onClick={() => setRunning(true)}>
                ▶ Run
              </button>
              <button className="stop-button" onClick={() => setRunning(false)}>
                ■ Stop
              </button>
            </div>
          </div>

          <div className="workspace simulator-workspace">
            <aside className="sidebar">
              <h3>Components</h3>
              <p>Tambahkan komponen jika diperlukan.</p>

              {catalog.map((item) => (
                <button
                  className="component-option"
                  key={item.type}
                  onClick={() => addComponent(item)}
                >
                  <span>{item.icon}</span>
                  {item.name}
                  <b>+</b>
                </button>
              ))}

              <div className="sidebar-note">
                Rangkaian awal sudah dibuat otomatis. Kamu masih dapat
                memindahkan komponen pada canvas.
              </div>
            </aside>

            <section className="circuit-area circuit-area-expanded">
              <div className="circuit-toolbar">
                <span>
                  CANVAS / AUTOMATIC CIRCUIT · {wires.length} WIRES
                </span>
                <div>
                  <button onClick={resetCircuit}>Reset Circuit</button>
                </div>
              </div>

              <div
                className="circuit-canvas circuit-canvas-expanded"
                ref={canvasRef}
                onPointerDown={() => setSelectedId(null)}
              >
                <div className="circuit-grid" />

                <svg className="wire-layer" width="1500" height="1000">
                  {wires.map((wire) => {
                    const a = components.find(
                      (item) => item.id === wire.from.componentId
                    );
                    const b = components.find(
                      (item) => item.id === wire.to.componentId
                    );

                    if (!a || !b) return null;

                    const p1 = pinPosition(a, wire.from.pin);
                    const p2 = pinPosition(b, wire.to.pin);

                    return (
                      <g key={wire.id}>
                        <path
                          d={getWirePath(p1, p2)}
                          stroke={wire.color}
                          strokeWidth="3"
                          fill="none"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <circle cx={p1.x} cy={p1.y} r="4" fill={wire.color} />
                        <circle cx={p2.x} cy={p2.y} r="4" fill={wire.color} />
                      </g>
                    );
                  })}
                </svg>

                {components.map((item) => (
                  <div
                    key={item.id}
                    className={`circuit-component ${item.type} ${
                      selectedId === item.id ? "selected" : ""
                    }`}
                    style={{
                      left: item.x,
                      top: item.y,
                      touchAction: "none",
                    }}
                    onPointerDown={(event) => {
                      event.stopPropagation();
                      setSelectedId(item.id);

                      const rect = event.currentTarget.getBoundingClientRect();

                      setDragging({
                        id: item.id,
                        offsetX: event.clientX - rect.left,
                        offsetY: event.clientY - rect.top,
                      });
                    }}
                  >
                    <ComponentVisual type={item.type} fanOn={fanOn} />

                    <strong>{item.name}</strong>

                    <small>
                      {item.type === "dht11"
                        ? `${temperature.toFixed(1)}°C · ${humidity}%`
                        : item.type === "fan"
                        ? fanOn
                          ? `ON · ${fanSpeed.toFixed(0)}%`
                          : "OFF"
                        : item.type === "relay"
                        ? fanOn
                          ? "ACTIVE"
                          : "INACTIVE"
                        : "ESP32 BOARD"}
                    </small>

                    <div className="component-pins">
                      {pinMap[item.type].map((pin) => (
                        <div
                          key={pin.name}
                          className={`component-pin pin-${pin.side}`}
                          style={{ top: pin.y }}
                          title={`${item.name} · ${pin.name}`}
                        >
                          <span className="pin-dot" />
                          <small>{pin.name}</small>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <aside className="properties-panel">
              <h3>Properties</h3>

              {!selectedComponent ? (
                <p>Pilih komponen untuk melihat properti.</p>
              ) : (
                <>
                  <label>Nama Komponen</label>
                  <p>{selectedComponent.name}</p>

                  <label>Jenis</label>
                  <p>{selectedComponent.type.toUpperCase()}</p>

                  {selectedComponent.type === "dht11" && (
                    <>
                      <label>Simulasi Suhu Dashboard</label>
                      <input
                        type="range"
                        min="0"
                        max="80"
                        value={temperature}
                        onChange={(event) => updateTemperature(event.target.value)}
                      />
                      <strong>{temperature.toFixed(1)}°C</strong>

                      <label>Simulasi Kelembapan Dashboard</label>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={humidity}
                        onChange={(event) => updateHumidity(event.target.value)}
                      />
                      <strong>{humidity}%</strong>
                    </>
                  )}

                  <button
                    className="delete-button"
                    onClick={() => removeComponent(selectedId)}
                  >
                    Hapus Komponen
                  </button>
                </>
              )}
            </aside>
          </div>

          <p className="fuzzy-formula">
            Simulator menggunakan hasil Dashboard: kecepatan kipas{" "}
            <strong>{fanSpeed}%</strong>, relay{" "}
            <strong>{fanOn ? "ON" : "OFF"}</strong>.
          </p>
        </main>
      )}

      {/* =====================================
          RULE BASE
      ===================================== */}

      {page === "rulebase" && (
        <main className="rulebase-page">
          <div className="rulebase-heading">
            <div>
              <span className="eyebrow">SMART FAN DECISION SYSTEM</span>
              <h1>Rule Base</h1>
              <p>
                Tempat pengujian fungsi keanggotaan, aturan fuzzy,
                nilai α, dan perhitungan kecepatan kipas menggunakan
                input manual.
              </p>
            </div>
            <span className="rulebase-badge">● MANUAL TESTING</span>
          </div>

          <section className="rulebase-intro">
            <div className="rulebase-icon">⚙️</div>
            <div>
              <h2>Apa itu Rule Base?</h2>
              <p>
                Halaman ini digunakan untuk menguji algoritma fuzzy
                Sugeno secara mandiri. Semua input di
                sini tidak mengubah sensor, Dashboard, relay, ataupun
                Simulator.
              </p>
            </div>
          </section>

          {/* TABEL ATURAN SISTEM */}

          <section className="rule-table-section">
            <div className="section-title">
              <div>
                <h2>Tabel Aturan Sistem</h2>
                <p>
                  Terhubung dengan simulasi: aturan yang aktif mengikuti
                  suhu dan kelembapan sensor setelah simulasi dijalankan.
                </p>
              </div>
              <span className="rule-count">9 RULES</span>
            </div>

            <div className="rule-table-wrap">
              <table className="rule-table">
                <thead>
                  <tr>
                    <th>Kode</th>
                    <th>Kondisi (IF)</th>
                    <th>Keluaran Sugeno (THEN)</th>
                    <th>α</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {shownFuzzy.rules.map((item) => {
                    const suhuLabel = SUHU_SETS.find(
                      (set) => set.key === item.suhu
                    )?.label;

                    const humLabel = HUM_SETS.find(
                      (set) => set.key === item.hum
                    )?.label;

                    return (
                      <tr
                        key={item.code}
                        className={item.alpha > 0 ? "active-rule" : ""}
                      >
                        <td>{item.code}</td>
                        <td>
                          Suhu {suhuLabel} DAN Kelembapan {humLabel}
                        </td>
                        <td>z = {item.z}% kecepatan kipas</td>
                        <td>{item.alpha.toFixed(2)}</td>
                        <td>{item.alpha > 0 ? "AKTIF" : "Standby"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="rule-inline-test">
              <strong>Sensor simulasi:</strong>
              <span className={running ? "status-on" : "status-off"}>
                {running ? "● LIVE" : "● BELUM DIJALANKAN"}
              </span>
              <span className="rule-inline-result">
                {running ? (
                  <>
                    {temperature.toFixed(1)}°C · {humidity}% → kipas{" "}
                    <strong>{dashboardFuzzy.speed}%</strong>, relay{" "}
                    <strong>{dashboardFuzzy.speed >= RELAY_MIN ? "ON" : "OFF"}</strong>
                  </>
                ) : (
                  "Tekan Mulai di Dashboard atau Run di Simulator agar aturan aktif."
                )}
              </span>
            </div>
          </section>

          {/* FUNGSI KEANGGOTAAN */}

          <section className="rule-table-section">
            <div className="section-title">
              <div>
                <h2>Fungsi Keanggotaan</h2>
                <p>
                  Kurva fungsi keanggotaan suhu dan kelembapan
                  berdasarkan parameter fuzzy.js.
                </p>
              </div>
              <span className="rule-count">6 HIMPUNAN</span>
            </div>

            <div className="rule-table-wrap">
              <table className="rule-table membership-table">
                <thead>
                  <tr>
                    <th>Variabel</th>
                    <th>Himpunan</th>
                    <th>Bentuk</th>
                    <th>Parameter</th>
                    <th>μ</th>
                  </tr>
                </thead>
                <tbody>
                  {SUHU_SETS.map((item) => (
                    <tr key={`suhu-${item.key}`}>
                      <td>Suhu (°C)</td>
                      <td>{item.label}</td>
                      <td>
                        <MembershipCurve item={item} />
                        <small>{item.type}</small>
                      </td>
                      <td>
                        {[item.a, item.b, item.c, item.d]
                          .filter((value) => value !== undefined)
                          .join(" / ")}
                      </td>
                      <td>{shownReady ? shownFuzzy.muSuhu[item.key].toFixed(2) : "–"}</td>
                    </tr>
                  ))}

                  {HUM_SETS.map((item) => (
                    <tr key={`hum-${item.key}`}>
                      <td>Kelembapan (%)</td>
                      <td>{item.label}</td>
                      <td>
                        <MembershipCurve item={item} />
                        <small>{item.type}</small>
                      </td>
                      <td>
                        {[item.a, item.b, item.c, item.d]
                          .filter((value) => value !== undefined)
                          .join(" / ")}
                      </td>
                      <td>{shownReady ? shownFuzzy.muHum[item.key].toFixed(2) : "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="fuzzy-formula">
              {shownReady ? (
                <>
                  Nilai μ menggunakan sensor simulasi:{" "}
                  <strong>{temperature.toFixed(1)}°C</strong> dan{" "}
                  <strong>{humidity}%</strong>.
                </>
              ) : (
                "Nilai μ muncul setelah simulasi dijalankan."
              )}
            </p>
          </section>

          {/* INPUT MANUAL RULE BASE */}

          <section className="active-rule-panel">
            <div className="active-rule-top">
              <div>
                <span className="eyebrow">RULE BASE INPUT</span>
                <h2>Input Pengujian Aturan</h2>
                <p className="calculator-description">
                  Masukkan suhu dan kelembapan untuk melihat nilai
                  keanggotaan, α setiap aturan, dan keluaran Sugeno.
                </p>
              </div>
              <span className="active-rule-code">INDEPENDENT</span>
            </div>

            <div className="calculator-input-grid">
              <div className="calculator-field">
                <label htmlFor="input-temperature">Suhu (°C)</label>
                <div className="input-with-unit">
                  <input
                    id="input-temperature"
                    type="number"
                    min="-40"
                    max="80"
                    step="0.1"
                    placeholder="Contoh: 32"
                    value={inputTemperature}
                    onChange={(event) => {
                      setInputTemperature(event.target.value);
                      setCalculatedSpeed(null);
                    }}
                  />
                  <span>°C</span>
                </div>
              </div>

              <div className="calculator-field">
                <label htmlFor="input-humidity">Kelembapan (%)</label>
                <div className="input-with-unit">
                  <input
                    id="input-humidity"
                    type="number"
                    min="0"
                    max="100"
                    placeholder="Contoh: 75"
                    value={inputHumidity}
                    onChange={(event) => {
                      setInputHumidity(event.target.value);
                      setCalculatedSpeed(null);
                    }}
                  />
                  <span>%</span>
                </div>
              </div>

            </div>

            <div className="calculator-actions">
              <button className="calculate-button" onClick={calculateFanSpeed}>
                ∑ Hitung Kecepatan
              </button>
              <button className="clear-input-button" onClick={cancelEdit}>
                Bersihkan Input
              </button>
            </div>

            {calculatedSpeed && (
              <div className="calculation-result">
                <div className="result-heading">
                  <div>
                    <span className="eyebrow">CALCULATION RESULT</span>
                    <h3>Hasil Perhitungan Rule Base</h3>
                  </div>
                  <span className="result-condition">
                    {calculatedSpeed.condition}
                  </span>
                </div>

                <div className="result-speed">
                  <strong>{calculatedSpeed.speed}%</strong>
                  <span>Kecepatan Kipas Hasil Pengujian</span>
                </div>

                <div className="speed-progress">
                  <div
                    className="speed-progress-fill"
                    style={{ width: `${calculatedSpeed.speed}%` }}
                  />
                </div>

                <div className="result-details">
                  <span>Suhu: {calculatedSpeed.temperature}°C</span>
                  <span>Kelembapan: {calculatedSpeed.humidity}%</span>
                </div>

                {calcDetail && (
                  <div className="fuzzy-detail">
                    <h4>1. Fuzzifikasi</h4>

                    <div className="mu-chips">
                      {SUHU_SETS.map((item) => (
                        <span
                          key={item.key}
                          className={calcDetail.muSuhu[item.key] > 0 ? "mu-on" : ""}
                        >
                          Suhu {item.label}: {calcDetail.muSuhu[item.key].toFixed(2)}
                        </span>
                      ))}

                      {HUM_SETS.map((item) => (
                        <span
                          key={item.key}
                          className={calcDetail.muHum[item.key] > 0 ? "mu-on" : ""}
                        >
                          RH {item.label}: {calcDetail.muHum[item.key].toFixed(2)}
                        </span>
                      ))}
                    </div>

                    <h4>2. Inferensi (α = MIN) dan keluaran z</h4>

                    <table className="fuzzy-table">
                      <thead>
                        <tr>
                          <th>Rule</th>
                          <th>α</th>
                          <th>z (%)</th>
                          <th>α × z</th>
                        </tr>
                      </thead>
                      <tbody>
                        {calcDetail.rules
                          .filter((item) => item.alpha > 0)
                          .map((item) => (
                            <tr key={item.code}>
                              <td>{item.code}</td>
                              <td>{item.alpha.toFixed(2)}</td>
                              <td>{item.z}</td>
                              <td>{(item.alpha * item.z).toFixed(2)}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>

                    <h4>3. Defuzzifikasi (rata-rata terbobot)</h4>

                    <p className="fuzzy-formula">
                      z = Σ(α × z) / Σα = {calcDetail.num.toFixed(2)} /{" "}
                      {calcDetail.den.toFixed(2)} ={" "}
                      <strong>{calcDetail.speed}%</strong>
                    </p>

                    <p className="fuzzy-formula">
                      Status relay hasil pengujian:{" "}
                      <strong>
                        {calcDetail.speed >= RELAY_MIN ? "ON" : "OFF"}
                      </strong>{" "}
                      (batas {RELAY_MIN}%)
                    </p>
                  </div>
                )}

                <button className="add-record-button" onClick={addCalculationRecord}>
                  {editingId !== null ? "Simpan Perubahan" : "+ Tambah ke Tabel"}
                </button>

                {editingId !== null && (
                  <button className="cancel-edit-button" onClick={cancelEdit}>
                    Batal Edit
                  </button>
                )}
              </div>
            )}
          </section>

          {/* TABEL DATA PERHITUNGAN */}

          <section className="active-rule-panel fan-calculator">
            <div className="calculation-table-section">
              <div className="calculation-table-heading">
                <div>
                  <h3>Tabel Data Perhitungan</h3>
                  <p>Daftar hasil input dan perhitungan kecepatan kipas Rule Base.</p>
                </div>
                <span className="table-total">
                  {calculationRecords.length} DATA
                </span>
              </div>

              <div className="calculation-table-wrap">
                <table className="calculation-table">
                  <thead>
                    <tr>
                      <th>No.</th>
                      <th>Suhu</th>
                      <th>Kelembapan</th>
                      <th>Kondisi</th>
                      <th>Kecepatan Kipas</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calculationRecords.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="empty-table">
                          Belum ada data perhitungan.
                        </td>
                      </tr>
                    ) : (
                      calculationRecords.map((record, index) => (
                        <tr key={record.id}>
                          <td>{index + 1}</td>
                          <td>{record.temperature}°C</td>
                          <td>{record.humidity}%</td>
                          <td>{record.condition}</td>
                          <td>
                            <span className="speed-badge">{record.speed}%</span>
                          </td>
                          <td>
                            <div className="table-actions">
                              <button
                                className="edit-row-button"
                                onClick={() => editCalculationRecord(record)}
                              >
                                Edit
                              </button>
                              <button
                                className="delete-row-button"
                                onClick={() => deleteCalculationRecord(record.id)}
                              >
                                Hapus
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <section className="rule-logic-section">
            <h2>Alur Pengambilan Keputusan</h2>
            <div className="logic-flow">
              {[
                ["01", "Input Data", "Masukkan suhu dan kelembapan manual."],
                ["02", "Fuzzifikasi", "Hitung nilai keanggotaan."],
                ["03", "Jalankan Rule", "Hitung α setiap aturan."],
                ["04", "Defuzzifikasi", "Hitung keluaran kecepatan kipas."],
              ].map(([number, title, description]) => (
                <div className="logic-step" key={number}>
                  <span>{number}</span>
                  <strong>{title}</strong>
                  <small>{description}</small>
                </div>
              ))}
            </div>
          </section>
        </main>
      )}

      {/* =====================================
          DASHBOARD REALTIME
      ===================================== */}

      {page === "dashboard" && (
        <main className="dashboard-page">
          <div className="dashboard-heading">
            <div>
              <span className="eyebrow">REALTIME MONITORING</span>
              <h1>Dashboard Monitoring</h1>
              <p>
                Pengaturan sistem realtime, pemantauan sensor,
                dan kontrol relay serta kipas.
              </p>
            </div>

            <span className={running ? "status-on" : "status-off"}>
              {running ? "● SYSTEM ONLINE" : "● SYSTEM OFFLINE"}
            </span>
          </div>

          <div className="dashboard-metrics">
            {[
              ["🌡", "LIVE SENSOR", "Suhu Saat Ini", `${temperature.toFixed(1)}°C`],
              ["💧", "HUMIDITY", "Kelembapan", `${humidity}%`],
              ["⚡", "RELAY", "Status Relay", fanOn ? "ACTIVE" : "INACTIVE"],
              ["🌀", "FAN", "Status Kipas", fanOn ? "ON" : "OFF"],
            ].map(([icon, tag, title, value]) => (
              <div className="dashboard-card" key={tag}>
                <div className="metric-top">
                  <span>{icon}</span>
                  <small>{tag}</small>
                </div>
                <p>{title}</p>
                <h2>{value}</h2>
              </div>
            ))}
          </div>

          <div className="dashboard-content">
            <section className="chart-card">
              <div className="chart-heading">
                <div>
                  <h2>Grafik Suhu Realtime</h2>
                  <p>Perubahan suhu sensor DHT11</p>
                </div>
                <span className="live-indicator">● LIVE</span>
              </div>

              <div className="chart-value">
                {temperature.toFixed(1)}°C
              </div>

              <div className="temperature-chart">
                <div className="chart-labels">
                  <span>50°C</span>
                  <span>40°C</span>
                  <span>30°C</span>
                  <span>20°C</span>
                  <span>15°C</span>
                </div>

                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="chart-svg"
                >
                  {[0, 25, 50, 75, 100].map((line) => (
                    <line
                      key={line}
                      x1="0"
                      y1={line}
                      x2="100"
                      y2={line}
                      stroke="#334155"
                      strokeWidth="0.5"
                      strokeDasharray="2 2"
                    />
                  ))}

                  <polyline
                    points={chartPoints}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              </div>

              <div className="chart-footer">
                <span>Data terbaru: {history.length} titik</span>
                <span>Update: {lastUpdate}</span>
              </div>
            </section>

            <section className="settings-card">
              <h2>Pengaturan Sistem Dashboard</h2>
              <p>
                Sistem realtime, relay, dan Simulator memakai
                parameter fungsi keanggotaan tetap.
              </p>

              <div className="dashboard-logic">
                <strong>Logika Sistem Realtime</strong>
                <p>{ruleDescription}</p>
                <p>
                  Kecepatan hasil fuzzy: <strong>{dashboardFuzzy.speed}%</strong>
                </p>
                <p>
                  Status relay: <strong>{fanOn ? "ON" : "OFF"}</strong>
                </p>
              </div>

              <div className="dashboard-buttons">
                <button className="run-button" onClick={() => setRunning(true)}>
                  ▶ Mulai
                </button>
                <button className="stop-button" onClick={() => setRunning(false)}>
                  ■ Berhenti
                </button>
              </div>

              <button
                className="open-rulebase-button"
                onClick={() => setPage("rulebase")}
              >
                Lihat Rule Base →
              </button>

              <div className="last-update">
                Pembaruan terakhir: {lastUpdate}
              </div>
            </section>
          </div>

          <section className="history-card">
            <h2>Riwayat Pembacaan Suhu</h2>
            <div className="history-list">
              {[...history].reverse().slice(0, 8).map((value, index) => (
                <div className="history-row" key={`${index}-${value}`}>
                  <span>Data {index + 1}</span>
                  <strong>{value.toFixed(1)}°C</strong>
                  <span
                    className={
                      value >= HOT_LIMIT
                        ? "history-hot"
                        : "history-normal"
                    }
                  >
                    {value >= HOT_LIMIT
                      ? "Melewati batas"
                      : "Normal"}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </main>
      )}
    </div>
  );
}

export default App;
