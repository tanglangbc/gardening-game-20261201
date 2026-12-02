// Sunpatch Garden — soil moisture. One job: how wet a plot is, and what water
// and weather do to it between days.
import { MOISTURE_DRAIN, MOISTURE_MAX, RAIN_ADD, WATER_ADD } from './config.js';

export function waterPlot(plot) {
  plot.moisture = Math.min(MOISTURE_MAX, plot.moisture + WATER_ADD);
  plot.wateredToday = true;
  return plot.moisture;
}

export function rainOnPlot(plot) {
  plot.moisture = Math.min(MOISTURE_MAX, plot.moisture + RAIN_ADD);
  plot.wateredToday = true;
  return plot.moisture;
}

/** Overnight: soil dries out. Returns the moisture left. */
export function drainPlot(plot) {
  plot.moisture = Math.max(0, plot.moisture - MOISTURE_DRAIN);
  return plot.moisture;
}

export function moistureLabel(moisture) {
  if (moisture >= 70) return 'soaked';
  if (moisture >= 35) return 'moist';
  if (moisture > 0) return 'dry-ish';
  return 'dry';
}

export function moistureColor(moisture) {
  if (moisture >= 70) return '#2b7fd4';
  if (moisture >= 35) return '#5aa9e6';
  if (moisture > 0) return '#c9a86a';
  return '#b0563a';
}
