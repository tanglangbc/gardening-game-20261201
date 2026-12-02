// Sunpatch Garden — the crop catalogue. One job: what can grow, what it costs,
// how long it takes, and which season pays extra for it.
export const CROPS = [
  {
    id: 'dewleaf',
    name: 'Dewleaf',
    days: 1,
    seedCost: 2,
    sell: 4,
    seasons: ['Spring'],
    bonus: 'Spring',
    leaf: '#7ed957',
    fruit: '#c9f29b',
    blurb: 'Fast salad green. One day, small coins.',
  },
  {
    id: 'sunberry',
    name: 'Sunberry',
    days: 2,
    seedCost: 3,
    sell: 7,
    seasons: ['Spring', 'Summer'],
    bonus: 'Summer',
    leaf: '#3fae5a',
    fruit: '#ff5d73',
    blurb: 'Sweet red berries. Two days, steady earner.',
  },
  {
    id: 'cloudbean',
    name: 'Cloudbean',
    days: 3,
    seedCost: 5,
    sell: 13,
    seasons: ['Summer'],
    bonus: 'Summer',
    leaf: '#4da34d',
    fruit: '#f6e05e',
    blurb: 'Climbing beans. Three days, best in Summer.',
  },
  {
    id: 'starcarrot',
    name: 'Starcarrot',
    days: 4,
    seedCost: 8,
    sell: 21,
    seasons: ['Spring', 'Autumn'],
    bonus: 'Autumn',
    leaf: '#2f9e44',
    fruit: '#ff8c42',
    blurb: 'Deep orange roots. Four days, Autumn star.',
  },
  {
    id: 'embermelon',
    name: 'Embermelon',
    days: 5,
    seedCost: 10,
    sell: 28,
    seasons: ['Autumn'],
    bonus: 'Autumn',
    leaf: '#2b8a3e',
    fruit: '#ff6b35',
    blurb: 'Slow giant melon. Five days, the big payout.',
  },
];

export const SEASON_BONUS_MULT = 1.5;

export function cropById(id) {
  for (const crop of CROPS) if (crop.id === id) return crop;
  return null;
}

export function cropIndex(id) {
  for (let i = 0; i < CROPS.length; i += 1) if (CROPS[i].id === id) return i;
  return -1;
}

/** Growth stage 0..3 from watered days vs the crop's schedule. */
export function growthStage(crop, wateredDays) {
  if (wateredDays <= 0) return 0;
  const ratio = wateredDays / crop.days;
  if (ratio >= 1) return 3;
  if (ratio >= 0.66) return 2;
  return 1;
}

export function isMature(crop, wateredDays) {
  return wateredDays >= crop.days;
}

export function sellPrice(crop, seasonName) {
  if (crop.bonus === seasonName) return Math.round(crop.sell * SEASON_BONUS_MULT);
  return crop.sell;
}
