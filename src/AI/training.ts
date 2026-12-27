import { part, type PC } from "../Assembly/system";
import { acceleration } from "../Assembly/performance";
import { hardware } from "../Power/diagnostic";

export const models = [
  { name: "MLP Mini", width: 4, vram: 4, ram: 8, cost: 1 },
  { name: "MLP Plus", width: 12, vram: 8, ram: 16, cost: 1.55 },
  { name: "MLP Pro", width: 32, vram: 12, ram: 32, cost: 2.4 },
];
export const sets = [
  { name: "Hai cụm", size: 256 },
  { name: "Đồng tâm", size: 512 },
  { name: "Xoắn ốc", size: 1024 },
  { name: "Ý định hỗ trợ", size: 256 },
  { name: "Biên vật thể", size: 512 },
  { name: "Giọng nói", size: 640 },
  { name: "Xu hướng", size: 384 },
  { name: "Đa tín hiệu", size: 1536 },
];
export const epochs = 30;
type Point = { x: number; y: number; label: number };
type Metric = { loss: number; accuracy: number };
export type Run = {
  contract?: number;
  model: number;
  set: number;
  weights: number[];
  scores: Metric[];
  paused: boolean;
};
export type Lab = { model: number; set: number; job?: Run; history: Run[] };
export const emptyLab = (): Lab => ({ model: 0, set: 0, history: [] });
function index(n: number) {
  return Number.isInteger(n) && n >= 0 && n < 3;
}
function valid(run: Run) {
  return (
    run &&
    index(run.model) &&
    Number.isInteger(run.set) &&
    run.set >= 0 &&
    run.set < sets.length &&
    (run.set < 3 || Number.isSafeInteger(run.contract)) &&
    Array.isArray(run.weights) &&
    run.weights.length === 4 * models[run.model].width + 1 &&
    run.weights.every((w) => Number.isFinite(w) && Math.abs(w) < 1e4) &&
    Array.isArray(run.scores) &&
    run.scores.length <= epochs &&
    run.scores.every(
      (s) =>
        s &&
        Number.isFinite(s.loss) &&
        s.loss >= 0 &&
        Number.isFinite(s.accuracy) &&
        s.accuracy >= 0 &&
        s.accuracy <= 1,
    ) &&
    typeof run.paused === "boolean"
  );
}
export function restoreLab(data?: Lab): Lab {
  if (!data) return emptyLab();
  const job = data.job && valid(data.job) ? data.job : undefined;
  return {
    model: job?.model ?? (index(data.model) ? data.model : 0),
    set: job?.set ?? (index(data.set) ? data.set : 0),
    job,
    history: Array.isArray(data.history)
      ? data.history
          .filter((r) => valid(r) && r.scores.length === epochs)
          .slice(0, 5)
      : [],
  };
}
// Separate deterministic streams make both the holdout set and resumed epochs reproducible.
function random(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
function samples(set: number, n: number, seed: number): Point[] {
  const rand = random(seed);
  return Array.from({ length: n }, (_, i) => {
    // Contract datasets classify two simulated features, with independent holdout noise.
    if (set >= 3) {
      const x = 2 * rand() - 1,
        y = 2 * rand() - 1;
      // Intent keyword scores, edge response, speech band energy, trend and interaction.
      const signal = [
        x - y,
        x * x + y * y - 0.6,
        y - 0.42 * Math.sin(4 * x),
        x + 0.55 * y,
        x * y,
      ][set - 3];
      return { x, y, label: Number(signal + (rand() - 0.5) * 0.12 > 0) };
    }
    const label = i % 2,
      t = rand(),
      angle = set === 2 ? t * 7.5 + Math.PI * label : t * 2 * Math.PI;
    const radius =
      set === 0
        ? rand() * 0.69
        : set === 1
          ? 0.12 + 0.53 * label + rand() * 0.27
          : 0.09 + 0.83 * t;
    return {
      x:
        Math.cos(angle) * radius +
        (set === 0 ? (label - 0.5) * 1.05 : 0) +
        (rand() - 0.5) * 0.09,
      y: Math.sin(angle) * radius + (rand() - 0.5) * 0.09,
      label,
    };
  });
}
const training = sets.map((s, i) => samples(i, s.size, 7241 + i));
export const validation = sets.map((_, i) => samples(i, 128, 9621 + i));
export function capacity(pc: PC, model: number, set: number) {
  const cpu = part(pc.mounted.cpu),
    gpu = part(pc.mounted.gpu),
    { memory } = hardware(pc);
  const card = gpu?.type === "GPU" ? gpu : null;
  const target = models[model],
    vram = card?.vram ?? 0;
  const { compute, io } = acceleration(pc);
  const speed =
    compute * (1 + Math.min(48, Math.max(0, memory - 16)) / 160) * io;
  const error =
    vram < target.vram || memory < target.ram
      ? "Cần " + target.vram + " GB VRAM và " + target.ram + " GB RAM"
      : !speed
        ? "Kiểm tra CPU và GPU"
        : "";
  return {
    error,
    card: card?.name.replace("GeForce ", ""),
    vram,
    memory,
    rate: error ? 0 : (speed * 384) / target.cost,
    seconds: error ? 0 : (target.cost * sets[set].size) / (384 * speed),
  };
}
export function start(pc: PC, lab: Lab): Lab {
  if (
    lab.job ||
    pc.boot.stage !== "ready" ||
    capacity(pc, lab.model, lab.set).error
  )
    return lab;
  const rand = random(411);
  return {
    ...lab,
    job: {
      model: lab.model,
      set: lab.set,
      weights: Array.from(
        { length: models[lab.model].width * 4 + 1 },
        () => rand() * 2 - 1,
      ),
      scores: [],
      paused: false,
    },
  };
}
// One tanh hidden layer, logistic output. Weights per neuron: x, y, bias, output.
export function predict(w: number[], x: number, y: number, hidden?: number[]) {
  let z = w[w.length - 1];
  for (let i = 0; i < w.length - 1; i += 4) {
    const a = Math.tanh(w[i] * x + w[i + 1] * y + w[i + 2]);
    if (hidden) hidden[i] = a;
    z += a * w[i + 3];
  }
  return 1 / (1 + Math.exp(-z));
}
export function train(lab: Lab): Lab {
  const job = lab.job;
  if (!job || job.paused || job.scores.length >= epochs) return lab;
  const w = job.weights.slice(),
    h: number[] = [],
    data = training[job.set].slice();
  const rand = random(17 + job.scores.length * 1051);
  const lr = 0.07 / (1 + job.scores.length * 0.06);
  for (let n = data.length; n > 0; n--) {
    const i = Math.floor(rand() * n),
      { x, y, label } = data[i];
    data[i] = data[n - 1];
    const delta = lr * (predict(w, x, y, h) - label);
    for (let j = 0; j < w.length - 1; j += 4) {
      const a = h[j],
        grad = delta * w[j + 3] * (1 - a * a);
      w[j] -= grad * x;
      w[j + 1] -= grad * y;
      w[j + 2] -= grad;
      w[j + 3] -= delta * a;
    }
    w[w.length - 1] -= delta;
  }
  const next = {
    ...job,
    weights: w,
    scores: [...job.scores, evaluate(w, job.set)],
  };
  return {
    ...lab,
    job: next,
    history:
      next.scores.length === epochs
        ? [next, ...lab.history].slice(0, 5)
        : lab.history,
  };
}

export function evaluate(w: number[], set: number) {
  let loss = 0,
    hits = 0;
  const test = validation[set];
  for (const { x, y, label } of test) {
    const p = predict(w, x, y);
    loss -= Math.log(Math.max(1e-10, label ? p : 1 - p));
    if (Number(p >= 0.5) === label) hits++;
  }
  return { loss: loss / test.length, accuracy: hits / test.length };
}
