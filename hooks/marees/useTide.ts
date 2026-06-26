import { ANNUAIRE, SEUIL, type Maree } from "@/data/marees/shom2026";

export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function toMin(h: string): number {
  const [hh, mm] = h.split(":").map(Number);
  return hh * 60 + mm;
}

export function sineTide(t: number, marees: Maree[]): number {
  if (!marees.length) return 6;
  const pts = marees.map((m) => ({ x: toMin(m.h), y: m.haut }));
  if (t < pts[0].x) {
    const f = (t + 1440 - pts[pts.length - 1].x) / (pts[0].x + 1440 - pts[pts.length - 1].x);
    return pts[pts.length - 1].y + (pts[0].y - pts[pts.length - 1].y) * (1 - Math.cos(f * Math.PI)) / 2;
  }
  let i = pts.length - 2;
  for (let k = 0; k < pts.length - 1; k++) {
    if (t >= pts[k].x && t <= pts[k + 1].x) { i = k; break; }
  }
  const p0 = pts[i], p1 = pts[Math.min(i + 1, pts.length - 1)];
  const f = Math.max(0, Math.min(1, (t - p0.x) / (p1.x - p0.x)));
  return p0.y + (p1.y - p0.y) * (1 - Math.cos(f * Math.PI)) / 2;
}

export function findCrossings(marees: Maree[]): { time: string; rising: boolean }[] {
  const out: { time: string; rising: boolean }[] = [];
  for (let m = 1; m <= 1440; m++) {
    const prev = sineTide(m - 1, marees), cur = sineTide(m, marees);
    if ((prev < SEUIL && cur >= SEUIL) || (prev > SEUIL && cur <= SEUIL)) {
      out.push({
        time: `${String(Math.floor(m / 60)).padStart(2, "0")}h${String(m % 60).padStart(2, "0")}`,
        rising: cur > prev,
      });
    }
  }
  return out;
}

export function getTideData(dateKey?: string) {
  const key = dateKey ?? todayKey();
  const marees = ANNUAIRE[key] ?? ANNUAIRE["2026-06-19"] ?? [];
  const maxPM = marees.length ? Math.max(...marees.filter((m) => m.type === "PM").map((m) => m.haut)) : 0;
  const minBM = marees.length ? Math.min(...marees.filter((m) => m.type === "BM").map((m) => m.haut)) : 0;
  const marnage = maxPM - minBM;
  const coefMax = marees.find((m) => m.haut === maxPM)?.coef ?? null;
  return { marees, maxPM, minBM, marnage, coefMax };
}

export function getWindDirLabel(deg: number): string {
  return ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSO","SO","OSO","O","ONO","NO","NNO"][Math.round(deg / 22.5) % 16];
}

export function coefColor(c: number): string {
  if (c >= 100) return "#D03030";
  if (c >= 90)  return "#E05030";
  if (c >= 80)  return "#E07830";
  if (c >= 70)  return "#C08020";
  return "#4A90B8";
}
