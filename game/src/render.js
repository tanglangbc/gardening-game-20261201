// Sunpatch Garden — everything on screen. One job: draw the garden, the HUD
// (coins, calendar, seed and harvest inventories), the gardener with the
// watering can, and the title / pause / season-complete screens.
import { BOTTOMBAR, GARDEN, LEFTPANEL, PALETTE, RIGHTPANEL, TOPBAR, VIEW } from './config.js';
import { CROPS, cropById, growthStage, isMature, sellPrice } from './crops.js';
import { bedLabel, gardenSummary } from './garden.js';
import { calendarDays, dayInSeason, seasonForDay } from './seasons.js';
import { moistureColor, moistureLabel } from './watering.js';
import { bedGeometry, seedRowGeometry, sleepButtonGeometry, toolButtonGeometry, TOOLS } from './input.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_END = 'end';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || '600'} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size / 3, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrop(ctx, plot, rect) {
  const cx = rect.x + rect.w / 2;
  const base = rect.y + rect.h - 10;
  if (plot.withered) {
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx - 6, base - 22);
    ctx.moveTo(cx, base);
    ctx.lineTo(cx + 7, base - 16);
    ctx.stroke();
    text(ctx, 'withered', cx, rect.y + 16, 11, '#6b4a1f', 'center');
    return;
  }
  const crop = cropById(plot.crop);
  const stage = growthStage(crop, plot.wateredDays);
  if (stage === 0) {
    ctx.fillStyle = '#3d2b18';
    for (const [dx, dy] of [[-10, -4], [0, -8], [10, -3]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, base + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const height = stage === 1 ? 18 : stage === 2 ? 34 : 48;
  ctx.strokeStyle = '#2f7d32';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.lineTo(cx, base - height);
  ctx.stroke();
  if (stage === 1) {
    drawLeaf(ctx, cx - 4, base - 12, 12, -0.7, crop.leaf);
    drawLeaf(ctx, cx + 4, base - 14, 12, 0.7, crop.leaf);
  } else if (stage === 2) {
    drawLeaf(ctx, cx - 8, base - 18, 18, -0.8, crop.leaf);
    drawLeaf(ctx, cx + 8, base - 22, 18, 0.8, crop.leaf);
    drawLeaf(ctx, cx, base - 30, 16, 0, crop.leaf);
  } else {
    drawLeaf(ctx, cx - 12, base - 22, 22, -0.8, crop.leaf);
    drawLeaf(ctx, cx + 12, base - 26, 22, 0.8, crop.leaf);
    drawLeaf(ctx, cx - 6, base - 40, 20, -0.3, crop.leaf);
    drawLeaf(ctx, cx + 7, base - 42, 20, 0.3, crop.leaf);
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy, r] of [[-14, -18, 7], [12, -24, 8], [0, -12, 6], [16, -8, 5]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, base + dy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(cx + dx - 2, base + dy - 2, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruit;
    }
    ctx.strokeStyle = '#f2b705';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(cx, base - 24, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawMoistureBar(ctx, plot, rect) {
  const barX = rect.x + 6;
  const barY = rect.y + rect.h - 6;
  const barW = rect.w - 12;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(barX, barY, barW, 5);
  ctx.fillStyle = moistureColor(plot.moisture);
  ctx.fillRect(barX, barY, (barW * plot.moisture) / 100, 5);
}

function drawWateringCan(ctx, x, y, scale, tilt, drops) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(tilt);
  ctx.fillStyle = '#3f7fb8';
  roundRect(ctx, -16, -10, 34, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#356a9c';
  ctx.fillRect(16, -6, 14, 7);
  ctx.beginPath();
  ctx.moveTo(30, -4);
  ctx.lineTo(44, 8);
  ctx.lineTo(38, 12);
  ctx.lineTo(26, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2c5a86';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-16, 2, 10, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#7ec8e3';
  ctx.fillRect(-8, -14, 16, 5);
  ctx.restore();
  if (drops) {
    ctx.fillStyle = '#3fa7d6';
    for (const [dx, dy] of [[26, 22], [34, 30], [20, 34]]) {
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawGardener(ctx, garden, time) {
  const x = BOTTOMBAR.x + 56;
  const y = BOTTOMBAR.y + 62;
  const bob = Math.sin(time / 450) * 2;
  ctx.fillStyle = '#7a5230';
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b04b';
  ctx.beginPath();
  ctx.arc(x, y - 22 + bob, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.ellipse(x, y - 32 + bob, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(x - 10, y - 52 + bob, 20, 12);
  ctx.fillStyle = '#4a7c59';
  ctx.beginPath();
  ctx.moveTo(x - 16, y + 8);
  ctx.lineTo(x - 12, y - 18 + bob);
  ctx.lineTo(x + 12, y - 18 + bob);
  ctx.lineTo(x + 16, y + 8);
  ctx.closePath();
  ctx.fill();
  const watering = garden.tool === 'water';
  const tilt = watering ? -0.5 : -0.15;
  drawWateringCan(ctx, x + 34, y - 6 + bob, 0.9, tilt, watering);
  ctx.fillStyle = '#2e3d24';
  ctx.beginPath();
  ctx.arc(x - 5, y - 24 + bob, 1.8, 0, Math.PI * 2);
  ctx.arc(x + 5, y - 24 + bob, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawTopBar(ctx, garden) {
  ctx.fillStyle = '#2f5d3a';
  ctx.fillRect(0, 0, VIEW.width, TOPBAR.height);
  text(ctx, 'Sunpatch Garden', 16, 40, 26, '#fff8e7', 'left', '800');
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(268, 32, 13, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, '◉', 268, 37, 15, '#8a6d00', 'center', '800');
  text(ctx, `${garden.coins} coins`, 288, 40, 20, '#ffffff', 'left', '700');
  const season = seasonForDay(garden.day);
  text(ctx, `Day ${garden.day} / 30 · ${season.name}`, 470, 40, 20, '#ffffff', 'left', '700');
  const weatherIcon = garden.weather === 'rain' ? '☂ rain' : garden.weather === 'cloudy' ? '☁ cloudy' : '☀ sunny';
  text(ctx, weatherIcon, 700, 40, 16, '#d7ead2', 'left');
  const days = calendarDays(garden.day);
  const boxW = 24;
  const boxH = 26;
  const startX = 850;
  text(ctx, season.name.toUpperCase(), startX - 8, 40, 13, '#ffe9a8', 'right', '800');
  for (let i = 0; i < days.length; i += 1) {
    const bx = startX + i * (boxW + 4);
    const by = (TOPBAR.height - boxH) / 2;
    ctx.fillStyle = days[i].today ? '#f2b705' : days[i].done ? '#7ed957' : 'rgba(255,255,255,0.22)';
    roundRect(ctx, bx, by, boxW, boxH, 5);
    ctx.fill();
    text(ctx, String(days[i].number), bx + boxW / 2, by + 18, 13, days[i].today ? '#2e3d24' : '#ffffff', 'center', '700');
  }
  text(ctx, `Season calendar — ${season.note}`, startX, 60, 11, '#cfe6c5', 'left');
}

function drawSeedPanel(ctx, garden) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(LEFTPANEL.x, LEFTPANEL.y, LEFTPANEL.width, LEFTPANEL.height);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(LEFTPANEL.x + LEFTPANEL.width - 2, LEFTPANEL.y, 2, LEFTPANEL.height);
  text(ctx, 'SEED INVENTORY', LEFTPANEL.x + 12, LEFTPANEL.y + 26, 14, PALETTE.ink, 'left', '800');
  text(ctx, 'click a row to pick', LEFTPANEL.x + 12, LEFTPANEL.y + 44, 11, PALETTE.inkSoft, 'left');
  const season = seasonForDay(garden.day);
  for (const row of seedRowGeometry()) {
    const crop = row.crop;
    const selected = garden.selectedSeed === crop.id;
    const count = garden.seeds[crop.id];
    ctx.fillStyle = selected ? '#ffe9a8' : count > 0 ? '#ffffff' : '#efe8d8';
    roundRect(ctx, row.x, row.y, row.w, row.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#f2b705' : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 3 : 1;
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(row.x + 16, row.y + 16, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(row.x + 16, row.y + 30, 5, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, row.x + 30, row.y + 19, 14, PALETTE.ink, 'left', '700');
    text(ctx, `${crop.days}d · ${crop.seedCost}c · sells ${sellPrice(crop, season.name)}c`, row.x + 30, row.y + 36, 11, PALETTE.inkSoft, 'left');
    text(ctx, `×${count}`, row.x + row.w - 10, row.y + 27, 16, count > 0 ? PALETTE.ink : PALETTE.red, 'right', '800');
    if (crop.bonus === season.name) text(ctx, '★', row.x + row.w - 10, row.y + 12, 12, '#b8860b', 'right', '800');
  }
  text(ctx, 'TOOLS', LEFTPANEL.x + 12, LEFTPANEL.y + 418, 14, PALETTE.ink, 'left', '800');
  for (const button of toolButtonGeometry()) {
    const active = garden.tool === button.tool.id;
    ctx.fillStyle = active ? '#2f5d3a' : '#ffffff';
    roundRect(ctx, button.x, button.y, button.w, button.h, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, button.tool.label, button.x + button.w / 2, button.y + 24, 13, active ? '#ffffff' : PALETTE.ink, 'center', '700');
  }
  text(ctx, 'B — buy 3 seeds of the', LEFTPANEL.x + 12, LEFTPANEL.y + 530, 11, PALETTE.inkSoft, 'left');
  text(ctx, 'selected crop', LEFTPANEL.x + 12, LEFTPANEL.y + 546, 11, PALETTE.inkSoft, 'left');
  text(ctx, 'N — sleep to next day', LEFTPANEL.x + 12, LEFTPANEL.y + 566, 11, PALETTE.inkSoft, 'left');
  text(ctx, '1–5 pick seed · Z/X cycle', LEFTPANEL.x + 12, LEFTPANEL.y + 586, 11, PALETTE.inkSoft, 'left');
  text(ctx, '★ = season star (+50% sell)', LEFTPANEL.x + 12, LEFTPANEL.y + 606, 11, '#b8860b', 'left');
}

function drawHarvestPanel(ctx, garden) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(RIGHTPANEL.x, RIGHTPANEL.y, RIGHTPANEL.width, RIGHTPANEL.height);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(RIGHTPANEL.x, RIGHTPANEL.y, 2, RIGHTPANEL.height);
  text(ctx, 'HARVEST', RIGHTPANEL.x + 12, RIGHTPANEL.y + 26, 14, PALETTE.ink, 'left', '800');
  text(ctx, 'sold on the spot', RIGHTPANEL.x + 12, RIGHTPANEL.y + 44, 11, PALETTE.inkSoft, 'left');
  let y = RIGHTPANEL.y + 70;
  for (const crop of CROPS) {
    const count = garden.harvest[crop.id];
    ctx.fillStyle = count > 0 ? '#ffffff' : '#f3ecdb';
    roundRect(ctx, RIGHTPANEL.x + 10, y, RIGHTPANEL.width - 20, 40, 8);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(RIGHTPANEL.x + 26, y + 20, 8, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, RIGHTPANEL.x + 42, y + 25, 14, PALETTE.ink, 'left', '700');
    text(ctx, `×${count}`, RIGHTPANEL.x + RIGHTPANEL.width - 22, y + 25, 15, PALETTE.ink, 'right', '800');
    y += 48;
  }
  text(ctx, `Harvest value: ${garden.harvestValue} coins`, RIGHTPANEL.x + 12, y + 16, 13, PALETTE.ink, 'left', '700');
  text(ctx, `Planted ${garden.plantedTotal} · watered`, RIGHTPANEL.x + 12, y + 38, 12, PALETTE.inkSoft, 'left');
  text(ctx, `${garden.wateredTotal} · harvested ${garden.harvestedTotal}`, RIGHTPANEL.x + 12, y + 56, 12, PALETTE.inkSoft, 'left');
  const season = seasonForDay(garden.day);
  const star = cropById(season.star);
  text(ctx, 'SEASON STAR', RIGHTPANEL.x + 12, y + 92, 12, '#b8860b', 'left', '800');
  text(ctx, `${star.name} sells ${sellPrice(star, season.name)}c`, RIGHTPANEL.x + 12, y + 112, 13, PALETTE.ink, 'left', '700');
  text(ctx, '(+50% in its season)', RIGHTPANEL.x + 12, y + 130, 11, PALETTE.inkSoft, 'left');
  const sleep = sleepButtonGeometry();
  ctx.fillStyle = '#2f5d3a';
  roundRect(ctx, sleep.x, sleep.y, sleep.w, sleep.h, 10);
  ctx.fill();
  text(ctx, '☾ Sleep — next day', sleep.x + sleep.w / 2, sleep.y + 32, 15, '#ffffff', 'center', '800');
  text(ctx, 'Growth needs watered soil.', RIGHTPANEL.x + 12, sleep.y + 72, 11, PALETTE.inkSoft, 'left');
  text(ctx, 'Dry 2 days and a crop withers.', RIGHTPANEL.x + 12, sleep.y + 88, 11, PALETTE.inkSoft, 'left');
}

function drawBeds(ctx, garden, pointer) {
  const beds = bedGeometry();
  const hover = pointer.x >= 0 ? { bed: -1, slot: -1 } : null;
  for (let bed = 0; bed < beds.length; bed += 1) {
    ctx.fillStyle = PALETTE.bedWood;
    roundRect(ctx, beds[bed].x, beds[bed].y, beds[bed].w, beds[bed].h, 10);
    ctx.fill();
    text(ctx, bedLabel(bed), beds[bed].x + 4, beds[bed].y - 2, 12, '#5c3d1e', 'left', '800');
    for (let slot = 0; slot < 4; slot += 1) {
      const rect = beds[bed].plots[slot];
      const plot = garden.plots[bed * 4 + slot];
      const wet = plot.moisture > 35;
      ctx.fillStyle = plot.withered ? '#6b5a3e' : wet ? PALETTE.soilWet : PALETTE.soilDry;
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      ctx.stroke();
      if (plot.crop) drawCrop(ctx, plot, rect);
      drawMoistureBar(ctx, plot, rect);
      const isHover = pointer.x >= rect.x && pointer.x < rect.x + rect.w && pointer.y >= rect.y && pointer.y < rect.y + rect.h;
      if (isHover) {
        ctx.strokeStyle = '#f2b705';
        ctx.lineWidth = 3;
        roundRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 10);
        ctx.stroke();
        const panelX = beds[bed].x + beds[bed].w + 10;
        const panelY = rect.y + 8;
        ctx.fillStyle = PALETTE.panel;
        roundRect(ctx, panelX, panelY, 178, 48, 8);
        ctx.fill();
        ctx.strokeStyle = '#f2b705';
        ctx.lineWidth = 2;
        ctx.stroke();
        if (plot.crop) {
          const crop = cropById(plot.crop);
          const stage = growthStage(crop, plot.wateredDays);
          const label = plot.withered ? 'withered — clear it (R)' : isMature(crop, plot.wateredDays) ? 'ripe! harvest (E)' : `stage ${stage}/3 · ${moistureLabel(plot.moisture)}`;
          text(ctx, crop.name, panelX + 10, panelY + 19, 13, PALETTE.ink, 'left', '800');
          text(ctx, label, panelX + 10, panelY + 37, 11, PALETTE.inkSoft, 'left');
        } else {
          text(ctx, 'Empty soil', panelX + 10, panelY + 19, 13, PALETTE.ink, 'left', '800');
          text(ctx, moistureLabel(plot.moisture), panelX + 10, panelY + 37, 11, PALETTE.inkSoft, 'left');
        }
      }
    }
  }
  return hover;
}

function drawBottomBar(ctx, garden, time) {
  ctx.fillStyle = '#e9dcc0';
  ctx.fillRect(BOTTOMBAR.x, BOTTOMBAR.y, BOTTOMBAR.width, BOTTOMBAR.height);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(BOTTOMBAR.x, BOTTOMBAR.y, BOTTOMBAR.width, 2);
  drawGardener(ctx, garden, time);
  const toolName = TOOLS.find((t) => t.id === garden.tool).label;
  const seed = cropById(garden.selectedSeed);
  text(ctx, `Tool: ${toolName}  ·  Seed: ${seed.name} (${garden.seeds[seed.id]} left)`, BOTTOMBAR.x + 130, BOTTOMBAR.y + 34, 16, PALETTE.ink, 'left', '700');
  const message = garden.elapsed < garden.messageUntil ? garden.message : 'Click a bed to use your tool. Watered soil grows overnight.';
  text(ctx, message, BOTTOMBAR.x + 130, BOTTOMBAR.y + 60, 13, PALETTE.inkSoft, 'left');
  text(ctx, 'P pause · M mute', BOTTOMBAR.x + BOTTOMBAR.width - 16, BOTTOMBAR.y + 34, 12, PALETTE.inkSoft, 'right');
}

function drawCursorCan(ctx, garden, pointer) {
  if (pointer.x < 0 || garden.tool !== 'water') return;
  if (pointer.x < GARDEN.x || pointer.x > GARDEN.x + GARDEN.width) return;
  drawWateringCan(ctx, pointer.x + 18, pointer.y - 6, 0.7, -0.4, false);
}

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(30,45,25,0.82)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 290, 110, 700, 500, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, title, 640, 190, 44, accent || '#2f5d3a', 'center', '800');
  let y = 240;
  for (const line of lines) {
    text(ctx, line, 640, y, line.startsWith('—') ? 15 : 17, line.startsWith('—') ? PALETTE.inkSoft : PALETTE.ink, 'center', line.startsWith('—') ? '400' : '600');
    y += 34;
  }
}

function drawTitle(ctx) {
  overlay(ctx, 'Sunpatch Garden', [
    'A tiny garden, thirty days, three seasons.',
    'Plant seeds, water the soil, harvest at the right moment —',
    'and chase the crop each season pays extra for.',
    '—',
    'Q / W / E / R — plant, water, harvest, clear   ·   1–5 pick a seed',
    'Click a bed to use your tool   ·   B buy seeds   ·   N sleep to next day',
    'P pause   ·   M mute',
    '—',
    'Press Enter to start digging',
  ]);
}

function drawPause(ctx) {
  overlay(ctx, 'Paused', [
    'The garden waits. Nothing grows while you rest.',
    '—',
    'P or Esc — back to the garden',
    'M — mute',
  ]);
}

function drawEnd(ctx, garden) {
  const summary = gardenSummary(garden);
  overlay(ctx, 'Harvest Festival!', [
    `Thirty days of digging are done — ${seasonForDay(30).name} fades to gold.`,
    `Final coins: ${garden.coins}   ·   Harvest value: ${garden.harvestValue}`,
    `Planted ${summary.planted + garden.harvestedTotal} crops · harvested ${garden.harvestedTotal}`,
    `Watered ${garden.wateredTotal} times · ${summary.withered} crops withered`,
    '—',
    'Your best garden yet is the next one.',
    '—',
    'Press R to plant a new garden',
  ], '#b8860b');
}

function drawGardenDecor(ctx) {
  const flowers = [
    [250, 150, '#ff8fab'], [305, 300, '#c77dff'], [242, 450, '#ffd60a'], [330, 555, '#ff8fab'],
    [285, 600, '#ffffff'], [905, 130, '#ffd60a'], [985, 220, '#ff8fab'], [915, 335, '#ffffff'],
    [1010, 450, '#c77dff'], [940, 560, '#ff8fab'], [1005, 600, '#ffd60a'], [250, 82, '#ffffff'],
    [1010, 82, '#ff8fab'],
  ];
  for (const [x, y, color] of flowers) {
    ctx.fillStyle = color;
    for (let p = 0; p < 5; p += 1) {
      const angle = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * 6, y + Math.sin(angle) * 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f2b705';
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2f7d32';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.lineTo(x, y + 18);
    ctx.stroke();
  }
}

export function drawWorld(ctx, world, pointer, time) {
  const garden = world.garden;
  const season = seasonForDay(garden.day);
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(GARDEN.x, GARDEN.y, GARDEN.width, GARDEN.height);
  ctx.fillStyle = PALETTE.grassDark;
  for (let i = 0; i < 40; i += 1) {
    const gx = GARDEN.x + ((i * 173) % GARDEN.width);
    const gy = GARDEN.y + ((i * 97) % GARDEN.height);
    ctx.fillRect(gx, gy, 3, 8);
  }
  drawGardenDecor(ctx);
  drawTopBar(ctx, garden);
  drawSeedPanel(ctx, garden);
  drawHarvestPanel(ctx, garden);
  drawBeds(ctx, garden, pointer);
  drawBottomBar(ctx, garden, time);
  drawCursorCan(ctx, garden, pointer);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx);
  else if (world.screen === SCREEN_PAUSE) drawPause(ctx);
  else if (world.screen === SCREEN_END) drawEnd(ctx, garden);
}
