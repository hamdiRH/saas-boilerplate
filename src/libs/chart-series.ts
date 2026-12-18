const DAY_MS = 86_400_000;

function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function lastDays(days: number, now: Date = new Date()): string[] {
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Array.from({ length: days }, (_, index) =>
    dayKey(new Date(end - (days - 1 - index) * DAY_MS)),
  );
}

export function fillDays(
  rows: { day: string; value: number }[],
  days: number,
  now: Date = new Date(),
): { day: string; value: number }[] {
  const byDay = new Map(rows.map((row) => [row.day, row.value]));
  return lastDays(days, now).map((day) => ({ day, value: byDay.get(day) ?? 0 }));
}

export function cumulative(values: number[], baseline = 0): number[] {
  let total = baseline;
  return values.map((value) => {
    total += value;
    return total;
  });
}

export function windowStart(days: number, now: Date = new Date()): Date {
  const first = lastDays(days, now)[0] ?? dayKey(now);
  return new Date(`${first}T00:00:00.000Z`);
}
