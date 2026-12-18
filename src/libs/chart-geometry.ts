export interface Point {
  x: number;
  y: number;
}

const round = (value: number) => Math.round(value * 100) / 100;

export function scalePoints(values: number[], max: number, width = 100, height = 100): Point[] {
  const ceiling = max > 0 ? max : 1;
  return values.map((value, index) => ({
    x: round(((index + 0.5) * width) / values.length),
    y: round(height - (Math.max(0, value) / ceiling) * height),
  }));
}

export function linePath(points: Point[]): string {
  const [first, ...rest] = points;
  if (!first) {
    return '';
  }
  if (rest.length === 0) {
    return `M${first.x} ${first.y}`;
  }
  let path = `M${first.x} ${first.y}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const previous = points[index - 1] ?? points[index];
    const current = points[index];
    const next = points[index + 1];
    const after = points[index + 2] ?? next;
    if (!previous || !current || !next || !after) {
      continue;
    }
    const low = Math.min(current.y, next.y);
    const high = Math.max(current.y, next.y);
    const clamp = (value: number) => Math.min(high, Math.max(low, value));
    const c1 = {
      x: current.x + (next.x - previous.x) / 6,
      y: clamp(current.y + (next.y - previous.y) / 6),
    };
    const c2 = {
      x: next.x - (after.x - current.x) / 6,
      y: clamp(next.y - (after.y - current.y) / 6),
    };
    path += ` C${round(c1.x)} ${round(c1.y)} ${round(c2.x)} ${round(c2.y)} ${next.x} ${next.y}`;
  }
  return path;
}

export function areaPath(points: Point[], height = 100): string {
  const [first] = points;
  const last = points.at(-1);
  if (!first || !last) {
    return '';
  }
  return `${linePath(points)} L${last.x} ${height} L${first.x} ${height} Z`;
}

const TICK_STEPS = [1, 2, 3, 4, 5, 6, 8, 10];

export function niceMax(value: number): number {
  if (value <= 0) {
    return 4;
  }
  const raw = value / 4;
  const magnitude = Math.max(1, 10 ** Math.floor(Math.log10(raw)));
  const step = TICK_STEPS.map((candidate) => candidate * magnitude).find(
    (candidate) => candidate >= raw,
  );
  return (step ?? 10 * magnitude) * 4;
}

export function percentOf(value: number, total: number): number {
  return total > 0 ? Math.round((value / total) * 100) : 0;
}

export function pickLabels<T>(labels: T[], count: number): { index: number; label: T }[] {
  if (labels.length <= count) {
    return labels.map((label, index) => ({ index, label }));
  }
  const last = labels.length - 1;
  const picks = new Set<number>();
  for (let step = 0; step < count; step += 1) {
    picks.add(Math.round((step * last) / (count - 1)));
  }
  return [...picks].map((index) => ({ index, label: labels[index] as T }));
}
