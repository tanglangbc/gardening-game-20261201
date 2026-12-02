// Sunpatch Garden — seasons, the calendar and the weather. One job: what day
// it is, what season that is, and whether the sky waters the beds for free.
import { SEASON_DAYS, TOTAL_DAYS } from './config.js';

export const SEASONS = [
  { name: 'Spring', days: SEASON_DAYS, sky: '#bfe6c8', star: 'sunberry', rainChance: 0.25, note: 'Dewleaf loves Spring' },
  { name: 'Summer', days: SEASON_DAYS, sky: '#ffe9a8', star: 'cloudbean', rainChance: 0.15, note: 'Cloudbean loves Summer' },
  { name: 'Autumn', days: SEASON_DAYS, sky: '#ffd9a0', star: 'embermelon', rainChance: 0.35, note: 'Embermelon loves Autumn' },
];

export const WEATHERS = ['sunny', 'cloudy', 'rain'];

export function seasonForDay(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / SEASON_DAYS));
  return SEASONS[index];
}

export function dayInSeason(day) {
  return ((day - 1) % SEASON_DAYS) + 1;
}

export function isLastDay(day) {
  return day >= TOTAL_DAYS;
}

/** Deterministic weather for a day: rolls from the run seed plus the day number. */
export function weatherForDay(seed, day) {
  let roll = (seed ^ Math.imul(day, 2654435761)) >>> 0;
  roll ^= roll >>> 15;
  roll = Math.imul(roll, 2246822519) >>> 0;
  roll ^= roll >>> 13;
  const value = roll / 4294967296;
  const season = seasonForDay(day);
  if (value < season.rainChance) return 'rain';
  if (value < season.rainChance + 0.25) return 'cloudy';
  return 'sunny';
}

/** Calendar rows for the HUD: one box per day of the current season. */
export function calendarDays(day) {
  const season = seasonForDay(day);
  const current = dayInSeason(day);
  const days = [];
  for (let i = 1; i <= SEASON_DAYS; i += 1) {
    days.push({ number: i, done: i < current, today: i === current, season: season.name });
  }
  return days;
}
