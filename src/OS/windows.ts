export const apps = [
  "Hệ thống",
  "Tệp",
  "Máy tính",
  "Hình nền",
  "AI Lab",
  "AI Core",
  "Cài đặt",
  "Aurora Mail",
  "Contract Hub",
];
export type Glass = {
  mode: number;
  accent: number;
  opacity: number;
  blur: number;
  clock12: boolean;
  motion: boolean;
};
export function appearance(raw?: Glass): Glass {
  const option = (n: number | undefined, max: number, fallback = 0) =>
    Number.isInteger(n) && typeof n === "number" && n >= 0 && n <= max
      ? n
      : fallback;
  return {
    mode: option(raw?.mode, 2),
    accent: option(raw?.accent, 4),
    opacity: option(raw?.opacity, 4, 3),
    blur: option(raw?.blur, 4, 3),
    clock12: raw?.clock12 === true,
    motion: raw?.motion !== false,
  };
}
type Pane = { id: number; hidden: boolean; max: boolean; x: number; y: number };
export class Windows {
  hover = -1;
  business = {
    hub: 0,
    folder: 0,
    mail: 0,
    detail: 0,
    page: [0, 0],
    search: ["", ""],
    focus: -1,
    filters: [0, 0, 0, 0, 0, 0],
    pc: "",
    model: 0,
  };

  stack: Pane[] = [];
  recent: number[] = [];
  menu = "";
  query = "";
  settings = 0;
  drive = 0;
  context = [0, 0];
  anim?: { pane: Pane; start: number; closing: boolean };
  get active() {
    return this.stack.filter((w) => !w.hidden).at(-1)?.id ?? -1;
  }
  dismiss() {
    this.business.focus = -1;
    this.menu = "";
    this.query = "";
  }
  home() {
    this.dismiss();
    this.anim = undefined;
    for (const w of this.stack) w.hidden = true;
  }
  open(id: number, toggle = false) {
    this.dismiss();
    const found = this.stack.find((w) => w.id === id);
    if (toggle && found && this.active === id) {
      this.hide(id);
      return;
    }
    const count = this.stack.filter((w) => !w.hidden).length;
    const pane = found ?? { id, hidden: true, max: false, x: 0, y: 0 };
    if (pane.hidden && id !== 5) {
      pane.x = [0, 114, -126, 48][count % 4];
      pane.y = [0, 26, -22, 14][count % 4];
    }
    this.anim = pane.hidden
      ? { pane, start: performance.now(), closing: false }
      : undefined;
    pane.hidden = false;
    this.stack = this.stack.filter((w) => w.id !== id).concat(pane);
    this.recent = [id, ...this.recent.filter((i) => i !== id)].slice(0, 3);
  }
  hide(id: number, close = false) {
    const pane = this.stack.find((w) => w.id === id);
    if (!pane) return;
    this.anim = { pane: { ...pane }, start: performance.now(), closing: true };
    pane.hidden = true;
    if (close) this.stack = this.stack.filter((w) => w !== pane);
  }
  key(e: KeyboardEvent) {
    const s = this.business,
      i = s.focus;
    if (
      !this.menu &&
      i >= 0 &&
      this.active === 7 + i &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey
    ) {
      if (e.key === "Escape" || e.key === "Enter") s.focus = -1;
      else if (e.key === "Backspace") s.search[i] = s.search[i].slice(0, -1);
      else if (e.key.length === 1 && s.search[i].length < 26)
        s.search[i] += e.key;
      s.page[i] = 0;
      return true;
    }
    if (this.menu !== "start" || e.ctrlKey || e.metaKey || e.altKey)
      return false;
    if (e.key === "Escape") this.dismiss();
    else if (e.key === "Backspace") this.query = this.query.slice(0, -1);
    else if (e.key === "Enter") {
      const i = this.matches()[0];
      if (i !== undefined) this.open(i);
    } else if (e.key.length === 1 && this.query.length < 24)
      this.query += e.key;
    return true;
  }
  matches() {
    const norm = (s: string) =>
      s
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replaceAll("đ", "d");
    return apps
      .map((_, i) => i)
      .filter((i) => norm(apps[i]).includes(norm(this.query.trim())));
  }
}
