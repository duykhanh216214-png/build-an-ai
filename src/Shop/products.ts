// Stable IDs are also used by saves and physical stock. Compute, price, dimensions of
// partner cards and thermal ratings are game values, not benchmark results.
export const tiers = [
  "Entry Level",
  "Budget",
  "Mid Range",
  "High End",
  "Enthusiast",
  "Workstation",
] as const;
export type Tier = 0 | 1 | 2 | 3 | 4 | 5;
export type Form = "ATX" | "Micro-ATX" | "Mini-ITX";
type Socket = "AM4" | "AM5" | "LGA1700" | "LGA1200";
type Base = {
  id: string;
  name: string;
  price: number;
  tier: Tier;
  brand: string;
  simulated: boolean;
  spec: string;
  color: string;
};
export type Part = Base &
  (
    | {
        type: "CPU";
        socket: Socket;
        cores: number;
        threads: number;
        watts: number;
        compute: number;
      }
    | {
        type: "GPU";
        length: number;
        pcie: number;
        vram: number;
        watts: number;
        compute: number;
        generation: number;
      }
    | {
        type: "Mainboard";
        socket: Socket;
        chipset: string;
        form: Form;
        ddr: 4 | 5;
        maxGB: number;
        slots: 2 | 4;
        pcie: number;
        extra: number;
        generation: number;
        m2: number;
        sata: number;
        lan: number;
      }
    | { type: "RAM"; ddr: 4 | 5; sticks: 1 | 2; gb: number; speed: number }
    | { type: "SSD" | "HDD"; port: "SATA" | "M.2"; tb: number; speed: number }
    | {
        type: "PSU";
        form: "ATX" | "SFX";
        length: number;
        watts: number;
        rating: string;
        efficiency: number;
      }
    | {
        type: "Case";
        form: Form;
        maxGPU: number;
        maxPSU: number;
        psu: "ATX" | "SFX";
        fan: number;
        included: number;
        size: string;
        radiator: number;
        height: number;
      }
    | {
        type: "Tản nhiệt";
        sockets: Socket[];
        cooling: number;
        radiator: number;
        height: number;
      }
    | { type: "Quạt"; size: number; cfm: number; noise: number }
    | { type: "Tản phụ"; delta: number; medium: string }
    | { type: "Card mạng"; mbps: number; pcie: number; watts: number }
  );
const base = (
  id: string,
  name: string,
  price: number,
  tier: Tier,
  brand: string,
  spec: string,
  color: string,
  simulated = true,
): Base => ({ id, name, price, tier, brand, spec, color, simulated });
const cpu = (
  id: string,
  name: string,
  price: number,
  tier: Tier,
  socket: Socket,
  cores: number,
  threads: number,
  watts: number,
  compute: number,
): Part => ({
  ...base(
    id,
    name,
    price,
    tier,
    socket.startsWith("AM") ? "AMD" : "Intel",
    cores + " nhân • " + threads + " luồng • " + socket,
    socket.startsWith("AM") ? "#ff9862" : "#79bdff",
    false,
  ),
  type: "CPU",
  socket,
  cores,
  threads,
  watts,
  compute,
});
const gpu = (
  id: string,
  name: string,
  price: number,
  tier: Tier,
  vram: number,
  watts: number,
  length: number,
  compute: number,
  generation = 4,
): Part => ({
  ...base(
    id,
    name,
    price,
    tier,
    name.startsWith("GeForce") ? "NVIDIA" : "AMD",
    vram + " GB VRAM • " + watts + " W • " + length + " mm",
    name.startsWith("GeForce") ? "#a4ee74" : "#ff8884",
    false,
  ),
  type: "GPU",
  vram,
  watts,
  length,
  compute,
  pcie: 16,
  generation,
});
const board = (
  id: string,
  name: string,
  price: number,
  tier: Tier,
  socket: Socket,
  ddr: 4 | 5,
  form: Form,
  slots: 2 | 4,
  maxGB: number,
  extra: number,
  generation: number,
  lan: number,
  m2 = 1,
  sata = 2,
): Part => ({
  ...base(
    id,
    name,
    price,
    tier,
    "Aera",
    socket + " • DDR" + ddr + " • " + form,
    "#60ccff",
  ),
  type: "Mainboard",
  socket,
  chipset: name.split(" ")[0],
  ddr,
  form,
  slots,
  maxGB,
  pcie: 16,
  extra,
  generation,
  lan,
  m2,
  sata,
});
const ram = (
  id: string,
  name: string,
  price: number,
  tier: Tier,
  ddr: 4 | 5,
  sticks: 1 | 2,
  gb: number,
  speed: number,
): Part => ({
  ...base(
    id,
    name + " " + gb + " GB",
    price,
    tier,
    "Vela",
    sticks + " × " + gb / sticks + " GB • DDR" + ddr + "-" + speed,
    ddr === 4 ? "#77d9ff" : "#ae9aff",
  ),
  type: "RAM",
  ddr,
  sticks,
  gb,
  speed,
});
const drive = (
  id: string,
  name: string,
  price: number,
  tier: Tier,
  kind: "SATA" | "NVMe" | "HDD",
  tb: number,
  speed: number,
): Part => ({
  ...base(
    id,
    name + " " + (tb >= 1 ? tb + " TB" : tb * 1000 + " GB"),
    price,
    tier,
    kind === "HDD" ? "Aera" : "Vela",
    (kind === "HDD"
      ? "3.5″ SATA"
      : kind === "SATA"
        ? "2.5″ SATA"
        : "M.2 NVMe") +
      " • " +
      speed +
      " MB/s",
    kind === "HDD" ? "#79bdff" : "#56e3cf",
  ),
  port: kind === "NVMe" ? "M.2" : "SATA",
  type: kind === "HDD" ? "HDD" : "SSD",
  tb,
  speed,
});
const psu = (
  id: string,
  name: string,
  price: number,
  tier: Tier,
  watts: number,
  length: number,
  rating: string,
  efficiency: number,
  form: "ATX" | "SFX" = "ATX",
): Part => ({
  ...base(
    id,
    name + " " + watts + " W",
    price,
    tier,
    "Argo",
    rating + " • " + form + " • " + length + " mm",
    "#ffc275",
  ),
  type: "PSU",
  form,
  watts,
  length,
  rating,
  efficiency,
});
const frame = (
  id: string,
  name: string,
  price: number,
  tier: Tier,
  size: "Mini" | "Mid" | "Full",
  form: Form,
  maxGPU: number,
  maxPSU: number,
  included: number,
  radiator: number,
  height: number,
  psu: "ATX" | "SFX" = "ATX",
  fan = 120,
): Part => ({
  ...base(
    id,
    name,
    price,
    tier,
    "Aera",
    size + " Tower • " + form + " • " + included + " quạt",
    "#73c7ff",
  ),
  type: "Case",
  size,
  form,
  maxGPU,
  maxPSU,
  psu,
  fan,
  included,
  radiator,
  height,
});
const all: Socket[] = ["AM4", "AM5", "LGA1700", "LGA1200"];
const heatsink = (
  id: string,
  name: string,
  price: number,
  tier: Tier,
  cooling: number,
  height: number,
  radiator = 0,
  sockets: Socket[] = all,
): Part => ({
  ...base(
    id,
    name,
    price,
    tier,
    "Aera",
    (radiator ? "AIO " + radiator + " mm" : "Khí " + height + " mm") +
      " • " +
      cooling +
      " W",
    "#58eacf",
  ),
  type: "Tản nhiệt",
  sockets,
  cooling,
  height,
  radiator,
});
const fan = (
  id: string,
  name: string,
  price: number,
  tier: Tier,
  size: number,
  cfm: number,
  noise: number,
): Part => ({
  ...base(
    id,
    name,
    price,
    tier,
    "Argo",
    size + " mm • " + cfm + " CFM • " + noise + " dBA",
    "#70f9ba",
  ),
  type: "Quạt",
  size,
  cfm,
  noise,
});
const thermal = (
  id: string,
  name: string,
  price: number,
  tier: Tier,
  medium: string,
  delta: number,
): Part => ({
  ...base(
    id,
    name,
    price,
    tier,
    "Vela",
    medium + " • −" + delta + " °C",
    "#a7c3ff",
  ),
  type: "Tản phụ",
  medium,
  delta,
});
const nic = (
  id: string,
  name: string,
  price: number,
  tier: Tier,
  mbps: number,
  pcie: number,
  watts: number,
): Part => ({
  ...base(
    id,
    name,
    price,
    tier,
    "Argo",
    mbps + " Mbps • PCIe x" + pcie + " • " + watts + " W",
    "#64c5ea",
  ),
  type: "Card mạng",
  mbps,
  pcie,
  watts,
});

// First nineteen products preserve v13 IDs, initial shopping order and balance.
export const products: Part[] = [
  cpu("r5", "Ryzen 5 7600", 189, 2, "AM5", 6, 12, 65, 1),
  gpu("g4060", "GeForce RTX 4060", 299, 2, 8, 115, 240, 1),
  ram("d16", "Viper", 59, 2, 5, 2, 16, 5600),
  board("b650", "B650 Plus", 159, 2, "AM5", 5, "ATX", 4, 64, 4, 4, 1000),
  drive("s1", "Nova", 75, 2, "NVMe", 1, 5000),
  psu("p650", "Flux", 69, 2, 650, 150, "Bronze", 0.9),
  frame("case", "Airflow M1", 79, 2, "Mid", "ATX", 320, 180, 3, 240, 165),
  heatsink("cool", "Frost Tower", 39, 2, 160, 152, 0, ["AM4", "AM5"]),
  gpu("g4070", "GeForce RTX 4070", 549, 3, 12, 200, 300, 1.65),
  cpu("r7", "Ryzen 7 7700", 289, 3, "AM5", 8, 16, 65, 1.22),
  ram("d32", "Viper", 109, 3, 5, 2, 32, 6000),
  drive("s2", "Nova Pro", 139, 3, "NVMe", 2, 7100),
  drive("h2", "Vault", 54, 1, "HDD", 2, 190),
  drive("sata", "Orbit", 62, 2, "SATA", 1, 550),
  fan("fan", "Breeze 120", 15, 2, 120, 60, 24),
  board("b550", "B550 Pro", 108, 1, "AM4", 4, "ATX", 4, 32, 1, 4, 250),
  cpu("r5600", "Ryzen 5 5600", 117, 1, "AM4", 6, 12, 65, 0.82),
  ram("d4", "Viper Classic", 44, 1, 4, 2, 16, 3200),
  heatsink("aio", "Aera Glacier 240", 109, 3, 220, 56, 240, ["AM4", "AM5"]),
  cpu("i101", "Core i3-10100F", 54, 0, "LGA1200", 4, 8, 65, 0.5),
  cpu("i114", "Core i5-11400", 88, 1, "LGA1200", 6, 12, 65, 0.76),
  cpu("i121", "Core i3-12100F", 85, 1, "LGA1700", 4, 8, 58, 0.69),
  cpu("i124", "Core i5-12400F", 130, 2, "LGA1700", 6, 12, 65, 0.94),
  cpu("i136", "Core i5-13600K", 244, 3, "LGA1700", 14, 20, 125, 1.28),
  cpu("i147", "Core i7-14700K", 365, 4, "LGA1700", 20, 28, 125, 1.56),
  cpu("i149", "Core i9-14900K", 528, 5, "LGA1700", 24, 32, 125, 1.72),
  cpu("r4100", "Ryzen 3 4100", 58, 0, "AM4", 4, 8, 65, 0.53),
  cpu("r5700", "Ryzen 7 5700X", 158, 2, "AM4", 8, 16, 65, 1.04),
  cpu("r5900", "Ryzen 9 5900X", 271, 3, "AM4", 12, 24, 105, 1.34),
  cpu("r7900", "Ryzen 9 7900X", 359, 4, "AM5", 12, 24, 170, 1.52),
  cpu("r9950", "Ryzen 9 9950X", 639, 5, "AM5", 16, 32, 170, 1.88),
  gpu("gtx1650", "GeForce GTX 1650", 99, 0, 4, 75, 168, 0.31, 3),
  gpu("g3050", "GeForce RTX 3050", 182, 1, 8, 130, 202, 0.59),
  gpu("g3060", "GeForce RTX 3060", 259, 2, 12, 170, 242, 0.84),
  gpu("g4080", "GeForce RTX 4080 SUPER", 999, 4, 16, 320, 336, 2.55),
  gpu("g4090", "GeForce RTX 4090", 1699, 5, 24, 450, 358, 3.8),
  gpu("rx6400", "Radeon RX 6400", 112, 0, 4, 53, 171, 0.27),
  gpu("rx6600", "Radeon RX 6600", 199, 1, 8, 132, 220, 0.62),
  gpu("rx7600", "Radeon RX 7600", 252, 2, 8, 165, 247, 0.88),
  gpu("rx7700", "Radeon RX 7700 XT", 409, 3, 12, 245, 290, 1.32),
  gpu("rx7800", "Radeon RX 7800 XT", 499, 3, 16, 263, 305, 1.51),
  gpu("rx7900", "Radeon RX 7900 XT", 699, 4, 20, 315, 325, 1.98),
  gpu("rxxtx", "Radeon RX 7900 XTX", 899, 5, 24, 355, 345, 2.38),
  board(
    "h510",
    "H510 Compact",
    52,
    0,
    "LGA1200",
    4,
    "Micro-ATX",
    2,
    32,
    1,
    3,
    100,
    0,
  ),
  board("b560", "B560 Edge", 92, 1, "LGA1200", 4, "ATX", 4, 64, 1, 4, 250),
  board(
    "h610",
    "H610 Pocket",
    99,
    1,
    "LGA1700",
    4,
    "Mini-ITX",
    2,
    64,
    0,
    4,
    100,
    1,
    1,
  ),
  board(
    "b760",
    "B760 Axis",
    136,
    2,
    "LGA1700",
    5,
    "Micro-ATX",
    4,
    96,
    1,
    4,
    500,
  ),
  board("z790", "Z790 Studio", 275, 4, "LGA1700", 5, "ATX", 4, 192, 4, 5, 1000),
  board(
    "zpro",
    "Z790 Compute",
    414,
    5,
    "LGA1700",
    5,
    "ATX",
    4,
    256,
    4,
    5,
    2500,
  ),
  board("a520", "A520 Base", 62, 0, "AM4", 4, "Micro-ATX", 2, 32, 1, 3, 100),
  board(
    "a620",
    "A620 Mini",
    129,
    2,
    "AM5",
    5,
    "Mini-ITX",
    2,
    96,
    0,
    4,
    500,
    1,
    1,
  ),
  board("b850", "B850 Pier", 211, 3, "AM5", 5, "Micro-ATX", 4, 128, 4, 5, 500),
  board("x870", "X870E Atlas", 445, 5, "AM5", 5, "ATX", 4, 256, 4, 5, 2500),
  ram("r8", "Reed", 19, 0, 4, 1, 8, 2666),
  ram("r16", "Reed Plus", 35, 1, 4, 1, 16, 3000),
  ram("r32", "Dune", 68, 2, 4, 2, 32, 3600),
  ram("r64", "Dune Pro", 128, 3, 4, 2, 64, 3200),
  ram("r5s", "Lynx", 32, 1, 5, 1, 8, 4800),
  ram("r5d", "Lynx Duo", 85, 2, 5, 2, 32, 5200),
  ram("r5p", "Viper Ultra", 209, 4, 5, 2, 64, 6400),
  ram("r5w", "Matrix ECC-Sim", 315, 5, 5, 2, 96, 5600),
  ram("r5x", "Matrix XL", 445, 5, 5, 2, 128, 5200),
  drive("sa250", "Cove", 18, 0, "SATA", 0.25, 430),
  drive("sa500", "Cove S", 32, 1, "SATA", 0.5, 510),
  drive("sa2", "Orbit Plus", 107, 3, "SATA", 2, 555),
  drive("sa4", "Orbit Max", 205, 4, "SATA", 4, 560),
  drive("sa8", "Orion", 467, 5, "SATA", 8, 565),
  drive("nv250", "Spring", 23, 0, "NVMe", 0.25, 1700),
  drive("nv500", "Spring Evo", 41, 1, "NVMe", 0.5, 3200),
  drive("nv4", "Horizon", 324, 4, "NVMe", 4, 10500),
  drive("nv8", "Horizon Max", 859, 5, "NVMe", 8, 13500),
  drive("h1", "Vault Lite", 34, 0, "HDD", 1, 145),
  drive("h4", "Vault Archive", 86, 2, "HDD", 4, 205),
  drive("h8", "Dock Eight", 146, 3, "HDD", 8, 235),
  drive("h12", "Dock Array", 220, 4, "HDD", 12, 260),
  drive("h22", "Dock Enterprise", 386, 5, "HDD", 22, 285),
  psu("ps350", "Lite", 32, 0, 350, 135, "Standard", 0.8),
  psu("ps450", "Pulse", 49, 1, 450, 140, "Bronze", 0.85),
  psu("ps550", "Ion", 83, 2, 550, 100, "Gold", 0.91, "SFX"),
  psu("ps750", "Glint", 97, 3, 750, 155, "Gold", 0.92),
  psu("ps850s", "Ion Pro", 158, 4, 850, 120, "Platinum", 0.93, "SFX"),
  psu("ps1000", "Surge", 188, 4, 1000, 180, "Platinum", 0.94),
  psu("ps1600", "Vector", 357, 5, 1600, 210, "Titanium", 0.96),
  frame("c1", "Alto S", 42, 0, "Mini", "Micro-ATX", 254, 145, 1, 120, 136),
  frame("c2", "Alto Air", 57, 1, "Mid", "ATX", 289, 160, 2, 240, 160),
  frame(
    "citx",
    "Pixel S",
    94,
    2,
    "Mini",
    "Mini-ITX",
    275,
    120,
    2,
    120,
    128,
    "SFX",
  ),
  frame("c3", "Canyon", 138, 3, "Mid", "ATX", 355, 185, 4, 360, 175),
  frame(
    "c4",
    "Cirrus XL",
    202,
    4,
    "Full",
    "ATX",
    390,
    215,
    5,
    360,
    185,
    "ATX",
    140,
  ),
  frame(
    "c5",
    "Forge Station",
    312,
    5,
    "Full",
    "ATX",
    430,
    230,
    6,
    420,
    195,
    "ATX",
    140,
  ),
  heatsink("air0", "Fin Pico", 12, 0, 70, 76),
  heatsink("air1", "Fin Low", 24, 1, 105, 113),
  heatsink("air3", "Boreal D6", 65, 3, 195, 160),
  heatsink("air4", "Boreal Twin", 94, 4, 230, 168),
  heatsink("air5", "Glacier Core", 132, 5, 260, 177),
  heatsink("water0", "Tide S", 44, 0, 115, 48, 120),
  heatsink("water1", "Tide Loop", 58, 1, 145, 50, 120),
  heatsink("water2", "Tide Pulse", 83, 2, 185, 51, 240),
  heatsink("water4", "Tide Spectrum", 165, 4, 285, 64, 360),
  heatsink("water5", "Tide Summit", 269, 5, 360, 69, 420),
  fan("fa0", "Gale Eco", 5, 0, 120, 29, 21),
  fan("fa1", "Gale Quiet", 9, 1, 120, 42, 18),
  fan("fa3", "Breeze Pro", 23, 3, 120, 78, 29),
  fan("fa4", "Nimbus 140", 31, 4, 140, 94, 28),
  fan("fa5", "Nimbus Max", 44, 5, 140, 138, 44),
  thermal("th0", "Mist 1", 3, 0, "Miếng dẫn nhiệt", 1),
  thermal("th1", "Mist 2", 7, 1, "Đệm graphite", 2),
  thermal("th2", "Glaze", 12, 2, "Đệm carbon", 3),
  thermal("th3", "Glaze X", 20, 3, "Đệm chuyển pha", 4),
  thermal("th4", "Helix", 32, 4, "Tấm graphene", 5),
  thermal("th5", "Helix Pro", 52, 5, "Tấm composite", 6),
  nic("net0", "Link E", 11, 0, 250, 1, 1),
  nic("net1", "Link N", 19, 1, 500, 1, 2),
  nic("net2", "Link G", 32, 2, 1000, 1, 3),
  nic("net3", "Link 2.5", 58, 3, 2500, 1, 5),
  nic("net4", "Spine 5", 95, 4, 5000, 4, 8),
  nic("net5", "Spine 10", 174, 5, 10000, 4, 12),
];
