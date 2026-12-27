// One deterministic landscape per wallpaper, downsampled once for the glass.
const skies = [
  ["#7996b9", "#f5b698", "#ffe4b2", "#98687a", "#192d46"],
  ["#061838", "#165983", "#80fbd7", "#175065", "#041632"],
  ["#2d1c51", "#af5ba4", "#ffa48a", "#613971", "#16122f"],
];
const cache = new Map<number, HTMLCanvasElement>();
export function scenery(index: number, blur = 0) {
  const key = index * 10 + blur;
  if (cache.has(key)) return cache.get(key)!;
  const canvas = document.createElement("canvas");
  canvas.width = 1440;
  canvas.height = 780;
  const c = canvas.getContext("2d")!;
  if (blur) {
    const small = document.createElement("canvas");
    small.width = 360;
    small.height = 195;
    const sc = small.getContext("2d")!;
    sc.drawImage(scenery(index), 0, 0, 360, 195);
    c.filter = "blur(" + blur * 5 + "px)";
    c.drawImage(small, -36, -20, 1512, 820);
    c.filter = "none";
  } else {
    const [top, mid, haze, far, ink] = skies[index];
    let seed = 131 + index * 71;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const grad = c.createLinearGradient(0, 0, 0, 500);
    grad.addColorStop(0, top);
    grad.addColorStop(0.61, mid);
    grad.addColorStop(1, haze);
    c.fillStyle = grad;
    c.fillRect(0, 0, 1440, 780);
    const sun = index === 2 ? 556 : 905;
    const light = c.createRadialGradient(sun, 310, 35, sun, 310, 520);
    light.addColorStop(0, haze);
    light.addColorStop(1, haze + "00");
    c.fillStyle = light;
    c.fillRect(0, 0, 1440, 500);
    if (index)
      for (let i = 0; i < 700; i++) {
        c.fillStyle = "rgba(255,255,245," + rand() * 0.75 + ")";
        c.fillRect(rand() * 1440, rand() * 320, 1.6, 1.6);
      }
    if (index === 1)
      for (let x = 0; x < 1440; x++) {
        const y = 195 + 92 * Math.sin(x * 0.005) + 49 * Math.sin(x * 0.011);
        const ribbon = c.createLinearGradient(0, y - 235, 0, y + 8);
        ribbon.addColorStop(0, "#53ffb900");
        ribbon.addColorStop(0.9, "#78ffd5aa");
        ribbon.addColorStop(1, "#aefffb00");
        c.fillStyle = ribbon;
        c.globalAlpha = 0.6 + rand() * 0.4;
        c.fillRect(x, y - 235, 1, 244);
      }
    c.globalAlpha = 1;
    c.fillStyle = "#fffee5";
    c.beginPath();
    c.arc(sun, 304, index === 1 ? 36 : 73, 0, 7);
    c.fill();
    for (let j = 0; j < 6; j++) {
      const heights: number[] = [];
      let rough = 0;
      for (let x = 0; x <= 1440; x++) {
        rough = rough * 0.974 + (rand() - 0.5) * 3.5;
        const y =
          356 +
          j * 30 -
          Math.pow(Math.abs(x - sun) / 900, 1.2) * (240 - j * 17) +
          rough +
          (Math.sin(x * 0.008 + j * 2.45) + Math.sin(x * 0.018 + j) * 0.35) *
            (36 - j * 4);
        heights.push(Math.min(516, y));
      }
      c.beginPath();
      c.moveTo(0, 520);
      heights.forEach((y, x) => {
        c.lineTo(x, y);
        if (j >= 3 && rand() < 0.19) {
          const h = (j - 2) * rand() * 7;
          c.lineTo(x + 1, y - h);
          c.lineTo(x + 3, y + 3);
        }
      });
      c.lineTo(1440, 520);
      const hill = c.createLinearGradient(0, 160 + j * 36, 0, 522);
      hill.addColorStop(0, j < 2 ? far : ink);
      hill.addColorStop(1, j < 4 ? haze : far);
      c.fillStyle = hill;
      c.globalAlpha = 0.37 + j * 0.12;
      c.fill();
    }
    c.globalAlpha = 1;
    for (let y = 520; y < 780; y++) {
      const k = (y - 520) / 260;
      c.drawImage(
        canvas,
        0,
        Math.max(5, 512 - 1.1 * (y - 520) + rand() * 6),
        1440,
        1,
        (rand() - 0.5) * k * 75 - 45,
        y,
        1530,
        1,
      );
      c.fillStyle = ink;
      c.globalAlpha = 0.21 + k * 0.55;
      c.fillRect(0, y, 1440, 1);
      c.globalAlpha = 1;
      c.fillStyle = "#fff1bfa0";
      c.fillRect(sun + (rand() - 0.5) * 130 * k - 8, y, rand() * 56, 1);
    }
    for (const side of [0, 1]) {
      c.save();
      if (side) {
        c.translate(1440, 0);
        c.scale(-1, 1);
      }
      for (let layer = 0; layer < 3; layer++) {
        const width = (side ? 412 : 685) - layer * 138;
        const line = (x: number) =>
          400 +
          layer * 105 +
          (x / width) * 160 +
          18 * Math.sin(x * 0.011 + layer) +
          6 * Math.sin(x * 0.04);
        c.fillStyle = ink;
        c.globalAlpha = 0.6 + layer * 0.19;
        c.beginPath();
        c.moveTo(0, line(0));
        for (let x = 0; x < width; x += 3) {
          const y = line(x);
          c.lineTo(x, y);
          const h = (0.2 + rand()) * (1 - x / width) * (55 + layer * 54);
          c.lineTo(x + 2, y - h);
          for (let i = 1; i <= 6; i++) {
            const r = h * i * 0.018;
            c.lineTo(x + 2 + r, y - h + (h * i) / 6);
            c.lineTo(x + 2 - r, y - h + (h * i) / 6);
            c.lineTo(x + 2, y - h + (h * (i - 1)) / 6);
          }
        }
        const shore = line(width);
        c.lineTo(width + 40, shore + 3);
        for (let x = width; x >= 0; x -= 2)
          c.lineTo(x, shore + 5 + (width - x) * 0.023 + rand() * 4);
        c.fill();
        if (layer === 2) {
          c.fillRect(0, shore + 2, width, 160);
        }
      }
      c.restore();
    }
    for (const [x, y, r] of [
      [682, 246, 13],
      [717, 223, 9],
      [738, 265, 7],
      [663, 213, 5],
    ]) {
      c.strokeStyle = ink;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x - r, y - r * 0.4);
      c.quadraticCurveTo(x - r * 0.25, y - r * 0.33, x, y);
      c.quadraticCurveTo(x + r * 0.35, y - r * 0.6, x + r, y - r * 0.7);
      c.stroke();
    }
    const pixels = c.getImageData(0, 0, 1440, 780);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const n = (rand() - 0.5) * 9;
      for (let k = 0; k < 3; k++) pixels.data[i + k] += n;
    }
    c.putImageData(pixels, 0, 0);
  }
  cache.set(key, canvas);
  if (cache.size > 7) cache.delete(cache.keys().next().value!);
  return canvas;
}
