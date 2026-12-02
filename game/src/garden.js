// Sunpatch Garden — the garden itself. One job: the world state and every rule
// that changes it (plant, water, harvest, clear, buy seed, sleep to next day).
import { BED_COUNT, DRY_DAYS_TO_WITHER, PLOTS_PER_BED, START_COINS, TOTAL_DAYS } from './config.js';
import { CROPS, cropById, isMature, sellPrice } from './crops.js';
import { isLastDay, seasonForDay, weatherForDay } from './seasons.js';
import { drainPlot, rainOnPlot, waterPlot } from './watering.js';

export const EVENT_NONE = 0;
export const EVENT_PLANTED = 1;
export const EVENT_WATERED = 2;
export const EVENT_HARVESTED = 4;
export const EVENT_DAY = 8;
export const EVENT_SEASON_DONE = 16;
export const EVENT_DENIED = 32;

export function emptyPlot() {
  return { crop: null, wateredDays: 0, moisture: 0, dryDays: 0, withered: false, wateredToday: false, justPlanted: false, justWatered: false, justHarvested: false };
}

export function makeGarden(seed) {
  const plots = [];
  for (let i = 0; i < BED_COUNT * PLOTS_PER_BED; i += 1) plots.push(emptyPlot());
  const seeds = {};
  for (const crop of CROPS) seeds[crop.id] = 0;
  seeds.dewleaf = 6;
  seeds.sunberry = 6;
  seeds.cloudbean = 4;
  seeds.starcarrot = 3;
  seeds.embermelon = 2;
  const harvest = {};
  for (const crop of CROPS) harvest[crop.id] = 0;
  return {
    seed,
    day: 1,
    coins: START_COINS,
    seeds,
    harvest,
    harvestValue: 0,
    plots,
    tool: 'water',
    selectedSeed: 'sunberry',
    weather: weatherForDay(seed, 1),
    seasonDone: false,
    plantedTotal: 0,
    wateredTotal: 0,
    harvestedTotal: 0,
    message: '',
    messageUntil: 0,
    elapsed: 0,
  };
}

export function plotAt(garden, bed, slot) {
  return garden.plots[bed * PLOTS_PER_BED + slot];
}

export function bedLabel(bed) {
  return `Bed ${String.fromCharCode(65 + bed)}`;
}

function say(garden, text) {
  garden.message = text;
  garden.messageUntil = garden.elapsed + 2.5;
}

export function plantSeed(garden, bed, slot) {
  const plot = plotAt(garden, bed, slot);
  if (plot.crop) { say(garden, 'Already planted here.'); return EVENT_DENIED; }
  if (plot.withered) { say(garden, 'Clear the withered plant first (R).'); return EVENT_DENIED; }
  const cropId = garden.selectedSeed;
  if (garden.seeds[cropId] <= 0) { say(garden, `No ${cropById(cropId).name} seeds left — buy more (B).`); return EVENT_DENIED; }
  garden.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.wateredDays = 0;
  plot.dryDays = 0;
  plot.justPlanted = true;
  garden.plantedTotal += 1;
  say(garden, `Planted ${cropById(cropId).name}.`);
  return EVENT_PLANTED;
}

export function waterGardenPlot(garden, bed, slot) {
  const plot = plotAt(garden, bed, slot);
  if (!plot.crop) { say(garden, 'Nothing planted here to water.'); return EVENT_DENIED; }
  if (plot.withered) { say(garden, 'Withered — clear it first (R).'); return EVENT_DENIED; }
  if (plot.moisture >= 100) { say(garden, 'Soil is already soaked.'); return EVENT_DENIED; }
  waterPlot(plot);
  plot.justWatered = true;
  garden.wateredTotal += 1;
  say(garden, 'Watered. The soil drinks it in.');
  return EVENT_WATERED;
}

export function harvestPlot(garden, bed, slot) {
  const plot = plotAt(garden, bed, slot);
  if (!plot.crop) { say(garden, 'Nothing to harvest here.'); return EVENT_DENIED; }
  const crop = cropById(plot.crop);
  if (!isMature(crop, plot.wateredDays)) { say(garden, `${crop.name} is not ripe yet.`); return EVENT_DENIED; }
  const season = seasonForDay(garden.day);
  const price = sellPrice(crop, season.name);
  garden.coins += price;
  garden.harvest[crop.id] += 1;
  garden.harvestValue += price;
  garden.harvestedTotal += 1;
  plot.crop = null;
  plot.wateredDays = 0;
  plot.dryDays = 0;
  plot.justHarvested = true;
  say(garden, `Harvested ${crop.name} for ${price} coins${crop.bonus === season.name ? ' (season bonus!)' : ''}.`);
  return EVENT_HARVESTED;
}

export function clearPlot(garden, bed, slot) {
  const plot = plotAt(garden, bed, slot);
  if (!plot.crop && !plot.withered) { say(garden, 'Nothing to clear here.'); return EVENT_DENIED; }
  const name = plot.withered ? 'withered plant' : cropById(plot.crop).name;
  plot.crop = null;
  plot.withered = false;
  plot.wateredDays = 0;
  plot.dryDays = 0;
  plot.moisture = 0;
  say(garden, `Cleared the ${name}.`);
  return EVENT_PLANTED;
}

export function buySeeds(garden, count) {
  const crop = cropById(garden.selectedSeed);
  const total = crop.seedCost * count;
  if (garden.coins < total) { say(garden, `Need ${total} coins for ${count} ${crop.name} seeds.`); return EVENT_DENIED; }
  garden.coins -= total;
  garden.seeds[crop.id] += count;
  say(garden, `Bought ${count} ${crop.name} seeds for ${total} coins.`);
  return EVENT_PLANTED;
}

/** End the day: growth advances only on watered soil, soil dries, rain helps. */
export function sleepToNextDay(garden) {
  if (garden.seasonDone) return EVENT_SEASON_DONE;
  for (const plot of garden.plots) {
    if (plot.crop && !plot.withered) {
      if (plot.moisture > 0) {
        plot.wateredDays += 1;
        plot.dryDays = 0;
      } else {
        plot.dryDays += 1;
        if (plot.dryDays >= DRY_DAYS_TO_WITHER) plot.withered = true;
      }
    }
    drainPlot(plot);
    plot.wateredToday = false;
    plot.justPlanted = false;
    plot.justWatered = false;
    plot.justHarvested = false;
  }
  garden.day += 1;
  if (isLastDay(garden.day - 1) || garden.day > TOTAL_DAYS) {
    garden.seasonDone = true;
    garden.day = TOTAL_DAYS;
    say(garden, 'The season is done — Harvest Festival!');
    return EVENT_SEASON_DONE;
  }
  garden.weather = weatherForDay(garden.seed, garden.day);
  if (garden.weather === 'rain') {
    for (const plot of garden.plots) rainOnPlot(plot);
    say(garden, `Day ${garden.day}: rain waters every bed for free.`);
  } else {
    say(garden, `Day ${garden.day} — ${seasonForDay(garden.day).name}, ${garden.weather}.`);
  }
  return EVENT_DAY;
}

export function applyTool(garden, bed, slot) {
  if (garden.tool === 'plant') return plantSeed(garden, bed, slot);
  if (garden.tool === 'water') return waterGardenPlot(garden, bed, slot);
  if (garden.tool === 'harvest') return harvestPlot(garden, bed, slot);
  return clearPlot(garden, bed, slot);
}

export function gardenSummary(garden) {
  let planted = 0;
  let mature = 0;
  let withered = 0;
  for (const plot of garden.plots) {
    if (!plot.crop) continue;
    planted += 1;
    if (plot.withered) withered += 1;
    else if (isMature(cropById(plot.crop), plot.wateredDays)) mature += 1;
  }
  return { planted, mature, withered, coins: garden.coins, day: garden.day };
}
