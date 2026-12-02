// Sunpatch Garden — layout and tuning constants. One job: numbers and geometry.
export const VIEW = { width: 1280, height: 720 };
export const TOPBAR = { height: 64 };
export const LEFTPANEL = { x: 0, y: 64, width: 208, height: 656 };
export const RIGHTPANEL = { x: 1072, y: 64, width: 208, height: 656 };
export const GARDEN = { x: 208, y: 64, width: 864, height: 576 };
export const BOTTOMBAR = { x: 208, y: 640, width: 864, height: 80 };
export const BED_COUNT = 4;
export const PLOTS_PER_BED = 4;
export const PLOT = { size: 92, gap: 26 };
export const SEASON_DAYS = 10;
export const TOTAL_DAYS = 30;
export const START_COINS = 30;
export const MOISTURE_MAX = 100;
export const WATER_ADD = 55;
export const MOISTURE_DRAIN = 35;
export const RAIN_ADD = 45;
export const DRY_DAYS_TO_WITHER = 2;
export const STEP = 1 / 60;
export const SEED_KEYS = ['1', '2', '3', '4', '5'];
export const TOOL_KEYS = { plant: 'q', water: 'w', harvest: 'e', clear: 'r' };
export const PALETTE = {
  sky: '#bfe6c8',
  grass: '#8fce7d',
  grassDark: '#79bd68',
  soil: '#7a5230',
  soilWet: '#5d3d22',
  soilDry: '#9c7448',
  bedWood: '#a06a35',
  panel: '#fff8e7',
  panelEdge: '#d9c48f',
  ink: '#2e3d24',
  inkSoft: '#5c6b4d',
  gold: '#f2b705',
  water: '#3fa7d6',
  red: '#d64541',
};
