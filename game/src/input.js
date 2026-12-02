// Sunpatch Garden — keyboard and mouse. One job: turn presses and clicks into
// game actions, and remember where the pointer is.
import { GARDEN, LEFTPANEL, PLOT, RIGHTPANEL } from './config.js';
import { CROPS } from './crops.js';

export const TOOLS = [
  { id: 'plant', key: 'q', label: 'Plant (Q)' },
  { id: 'water', key: 'w', label: 'Water (W)' },
  { id: 'harvest', key: 'e', label: 'Harvest (E)' },
  { id: 'clear', key: 'r', label: 'Clear (R)' },
];

export function bedGeometry() {
  const beds = [];
  const bedWidth = PLOT.size * 4 + PLOT.gap * 3;
  const bedHeight = PLOT.size;
  const totalHeight = bedHeight * 4 + 44 * 3;
  const startX = GARDEN.x + (GARDEN.width - bedWidth) / 2;
  const startY = GARDEN.y + 30 + (GARDEN.height - 60 - totalHeight) / 2;
  for (let bed = 0; bed < 4; bed += 1) {
    const y = startY + bed * (bedHeight + 44);
    const plots = [];
    for (let slot = 0; slot < 4; slot += 1) {
      plots.push({ x: startX + slot * (PLOT.size + PLOT.gap), y, w: PLOT.size, h: PLOT.size });
    }
    beds.push({ x: startX - 14, y: y - 12, w: bedWidth + 28, h: bedHeight + 24, plots });
  }
  return beds;
}

export function seedRowGeometry() {
  const rows = [];
  for (let i = 0; i < CROPS.length; i += 1) {
    rows.push({ x: LEFTPANEL.x + 10, y: LEFTPANEL.y + 148 + i * 52, w: LEFTPANEL.width - 20, h: 46, crop: CROPS[i] });
  }
  return rows;
}

export function toolButtonGeometry() {
  const buttons = [];
  for (let i = 0; i < TOOLS.length; i += 1) {
    buttons.push({ x: LEFTPANEL.x + 10 + (i % 2) * 94, y: LEFTPANEL.y + 424 + Math.floor(i / 2) * 44, w: 88, h: 38, tool: TOOLS[i] });
  }
  return buttons;
}

export function sleepButtonGeometry() {
  return { x: RIGHTPANEL.x + 12, y: RIGHTPANEL.y + 560, w: RIGHTPANEL.width - 24, h: 52 };
}

function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

export function pickPlot(x, y) {
  const beds = bedGeometry();
  for (let bed = 0; bed < beds.length; bed += 1) {
    for (let slot = 0; slot < beds[bed].plots.length; slot += 1) {
      if (inside(beds[bed].plots[slot], x, y)) return { bed, slot };
    }
  }
  return null;
}

export function pickSeedRow(x, y) {
  for (const row of seedRowGeometry()) if (inside(row, x, y)) return row.crop.id;
  return null;
}

export function pickToolButton(x, y) {
  for (const button of toolButtonGeometry()) if (inside(button, x, y)) return button.tool.id;
  return null;
}

export function pickSleepButton(x, y) {
  return inside(sleepButtonGeometry(), x, y);
}

/** Wire canvas events to the world. `hooks` carries screen control + sound. */
export function attachInput(canvas, world, hooks) {
  const pointer = { x: -1, y: -1, down: false };
  const scale = () => canvas.getBoundingClientRect().width / canvas.width;

  function toGame(event) {
    const rect = canvas.getBoundingClientRect();
    const factor = canvas.width / rect.width;
    return { x: (event.clientX - rect.left) * factor, y: (event.clientY - rect.top) * factor };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toGame(event);
    pointer.x = p.x;
    pointer.y = p.y;
  });

  canvas.addEventListener('mousedown', (event) => {
    hooks.audio.unlock();
    const p = toGame(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.down = true;
    if (world.screen !== 'play') return;
    const tool = pickToolButton(p.x, p.y);
    if (tool) { world.garden.tool = tool; hooks.audio.plant(); return; }
    const seed = pickSeedRow(p.x, p.y);
    if (seed) { world.garden.selectedSeed = seed; hooks.audio.plant(); return; }
    if (pickSleepButton(p.x, p.y)) { hooks.sleepDay(); return; }
    const plot = pickPlot(p.x, p.y);
    if (plot) hooks.useTool(plot.bed, plot.slot);
  });

  canvas.addEventListener('mouseup', () => { pointer.down = false; });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    hooks.audio.unlock();
    if (key === 'm') { hooks.toggleMute(); return; }
    if (key === 'p' || key === 'escape') { hooks.togglePause(); return; }
    if (world.screen === 'title' && (key === 'enter' || key === ' ')) { hooks.startGame(); return; }
    if (world.screen === 'end' && (key === 'r' || key === 'enter')) { hooks.restart(); return; }
    if (world.screen !== 'play') return;
    if (key === 'n') { hooks.sleepDay(); return; }
    if (key === 'b') { hooks.buySeeds(); return; }
    if (key === 'q') { world.garden.tool = 'plant'; return; }
    if (key === 'w') { world.garden.tool = 'water'; return; }
    if (key === 'e') { world.garden.tool = 'harvest'; return; }
    if (key === 'r') { world.garden.tool = 'clear'; return; }
    if (key === 'z' || key === 'x') {
      const index = CROPS.findIndex((c) => c.id === world.garden.selectedSeed);
      const next = key === 'z' ? (index + CROPS.length - 1) % CROPS.length : (index + 1) % CROPS.length;
      world.garden.selectedSeed = CROPS[next].id;
      return;
    }
    const seedIndex = ['1', '2', '3', '4', '5'].indexOf(key);
    if (seedIndex >= 0) world.garden.selectedSeed = CROPS[seedIndex].id;
  });

  return pointer;
}
