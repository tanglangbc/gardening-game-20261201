// Sunpatch Garden — boot and game loop. One job: start the canvas, run the
// loop, and expose the world for playtests.
import { VIEW } from './config.js';
import { cropById, growthStage } from './crops.js';
import { hashSeed } from './rng.js';
import { applyTool, buySeeds, EVENT_DENIED, EVENT_HARVESTED, EVENT_PLANTED, EVENT_SEASON_DONE, EVENT_WATERED, makeGarden, sleepToNextDay } from './garden.js';
import { makeAudio } from './audio.js';
import { attachInput } from './input.js';
import { drawWorld, SCREEN_END, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = params.get('seed');
const seed = seedParam === null ? (Date.now() % 2147483647) : hashSeed(seedParam);
const shotParam = params.get('shot');
const debug = params.get('debug') === '1';

export function makeWorld(seedValue) {
  return {
    seed: seedValue,
    garden: makeGarden(seedValue),
    screen: SCREEN_TITLE,
    pointer: { x: -1, y: -1, down: false },
    best: 0,
  };
}

const world = makeWorld(seed);
const audio = makeAudio();
let lastTime = 0;

function playEventSound(event) {
  if (event === EVENT_PLANTED) audio.plant();
  else if (event === EVENT_WATERED) audio.water();
  else if (event === EVENT_HARVESTED) { audio.harvest(); audio.coin(); }
  else if (event === EVENT_SEASON_DONE) audio.festival();
  else if (event === EVENT_DENIED) audio.denied();
}

const hooks = {
  audio,
  startGame() {
    world.screen = SCREEN_PLAY;
    audio.unlock();
    audio.plant();
  },
  restart() {
    world.garden = makeGarden(world.seed);
    world.screen = SCREEN_PLAY;
  },
  togglePause() {
    if (world.screen === SCREEN_PLAY) world.screen = SCREEN_PAUSE;
    else if (world.screen === SCREEN_PAUSE) world.screen = SCREEN_PLAY;
  },
  toggleMute() {
    audio.setMuted(!audio.isMuted());
  },
  useTool(bed, slot) {
    if (world.screen !== SCREEN_PLAY) return;
    const event = applyTool(world.garden, bed, slot);
    playEventSound(event);
  },
  sleepDay() {
    if (world.screen !== SCREEN_PLAY) return;
    const event = sleepToNextDay(world.garden);
    audio.sleep();
    if (world.garden.weather === 'rain') audio.rain();
    if (event === EVENT_SEASON_DONE) {
      world.screen = SCREEN_END;
      audio.festival();
      const best = Number(window.localStorage.getItem('sunpatch-best') || 0);
      if (world.garden.coins > best) window.localStorage.setItem('sunpatch-best', String(world.garden.coins));
      world.best = Math.max(best, world.garden.coins);
    }
  },
  buySeeds() {
    if (world.screen !== SCREEN_PLAY) return;
    const event = buySeeds(world.garden, 3);
    if (event !== EVENT_DENIED) audio.coin();
    else audio.denied();
  },
};

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const pointer = attachInput(canvas, world, hooks);
world.pointer = pointer;

if (shotParam) {
  const staged = stageShot(shotParam, world);
  world.screen = staged.screen;
} else if (debug) {
  world.screen = SCREEN_TITLE;
}

function frame(time) {
  const dt = Math.min(0.1, (time - lastTime) / 1000 || 0);
  lastTime = time;
  if (world.screen === SCREEN_PLAY) {
    world.garden.elapsed += dt;
  }
  // Staged screenshots render at a fixed time so the same seed always gives
  // the same pixels; live play animates with the real clock.
  drawWorld(ctx, world, world.pointer, shotParam ? 1000 : time);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

window.__garden = {
  world,
  screen: () => world.screen,
  makeWorld,
  garden: () => world.garden,
  hooks,
  cropById,
  growthStage,
  events: { EVENT_PLANTED, EVENT_WATERED, EVENT_HARVESTED, EVENT_SEASON_DONE, EVENT_DENIED },
  stageShot,
};
