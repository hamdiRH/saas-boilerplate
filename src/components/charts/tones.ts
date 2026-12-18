export type ChartTone = 'brand' | 'danger' | 'info' | 'success' | 'teal' | 'warning';

export const TONE_CLASSES: Record<ChartTone, { bg: string; stroke: string; text: string }> = {
  brand: { bg: 'bg-brand', stroke: 'stroke-brand', text: 'text-brand' },
  danger: { bg: 'bg-destructive', stroke: 'stroke-destructive', text: 'text-destructive' },
  info: { bg: 'bg-info', stroke: 'stroke-info', text: 'text-info' },
  success: { bg: 'bg-success', stroke: 'stroke-success', text: 'text-success' },
  teal: { bg: 'bg-teal', stroke: 'stroke-teal', text: 'text-teal' },
  warning: { bg: 'bg-warning', stroke: 'stroke-warning', text: 'text-warning' },
};
