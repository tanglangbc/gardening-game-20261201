// Sunpatch Garden — screenshot staging. One job: play the real rules forward
// from a fresh garden so each ?shot= scene is what a real game looks like,
// and the same seed always gives the same frame.
import { buySeeds, applyTool, makeGarden, sleepToNextDay } from './garden.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SPREAD = ['dewleaf', 'sunberry', 'cloudbean', 'starcarrot', 'embermelon', 'sunberry', 'dewleaf', 'cloudbean'];

/** Make sure the garden holds at least one seed of `cropId`, buying 3 if broke. */
function ensureSeeds(garden, cropId) {
  if (garden.seeds[cropId] > 0) return;
  garden.selectedSeed = cropId;
  buySeeds(garden, 3);
}

/** Plant the spread across two beds starting at `bedOffset` (0 or 2). */
function plantSpread(garden, bedOffset) {
  for (let i = 0; i < SPREAD.length; i += 1) {
    ensureSeeds(garden, SPREAD[i]);
    garden.selectedSeed = SPREAD[i];
    garden.tool = 'plant';
    const bed = bedOffset + Math.floor(i / 4);
    const slot = i % 4;
    applyTool(garden, bed, slot);
  }
  garden.selectedSeed = 'sunberry';
  garden.tool = 'water';
}

function waterAll(garden) {
  garden.tool = 'water';
  for (let bed = 0; bed < 4; bed += 1) {
    for (let slot = 0; slot < 4; slot += 1) applyTool(garden, bed, slot);
  }
}

function harvestRipe(garden) {
  garden.tool = 'harvest';
  for (let bed = 0; bed < 4; bed += 1) {
    for (let slot = 0; slot < 4; slot += 1) applyTool(garden, bed, slot);
  }
  garden.tool = 'water';
}

/** Run `days` full days: water everything, sleep, harvest what ripened. */
function playDays(garden, days) {
  for (let d = 0; d < days; d += 1) {
    waterAll(garden);
    sleepToNextDay(garden);
    harvestRipe(garden);
  }
}

/** Run `days` full days without harvesting, so stages pile up visibly. */
function growDays(garden, days) {
  for (let d = 0; d < days; d += 1) {
    waterAll(garden);
    sleepToNextDay(garden);
  }
}

/**
 * Set `world` to the named scene (start, play, grow or end; anything else is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.garden = makeGarden(world.seed);
  world.screen = SCREEN_TITLE;
  world.pointer = { x: -1, y: -1, down: false };
  if (name === 'start') return { screen: SCREEN_TITLE };
  if (name === 'play') {
    plantSpread(world.garden, 0);
    growDays(world.garden, 3);
    plantSpread(world.garden, 2);
    waterAll(world.garden);
    world.pointer = { x: 700, y: 285, down: false };
    return { screen: SCREEN_PLAY };
  }
  if (name === 'grow') {
    plantSpread(world.garden, 0);
    playDays(world.garden, 20);
    plantSpread(world.garden, 0);
    plantSpread(world.garden, 2);
    growDays(world.garden, 4);
    waterAll(world.garden);
    world.pointer = { x: 700, y: 420, down: false };
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    plantSpread(world.garden, 0);
    playDays(world.garden, 12);
    plantSpread(world.garden, 0);
    plantSpread(world.garden, 2);
    let guard = 0;
    while (!world.garden.seasonDone && guard < 40) {
      waterAll(world.garden);
      sleepToNextDay(world.garden);
      harvestRipe(world.garden);
      guard += 1;
    }
    world.garden.seasonDone = true;
    return { screen: SCREEN_END };
  }
  return { screen: SCREEN_TITLE };
}
