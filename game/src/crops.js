// Crop, season and weather data for Sunny Hollow Garden.
// Every name, colour and number here is original to this game.

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;
export const GOAL_COINS = 200;

export const SEASON_COLORS = {
  Spring: '#7ec850',
  Summer: '#f2b705',
  Autumn: '#e07840',
  Winter: '#7fb3d5',
};

// growNights: watered nights to mature in its best season.
// price: coins to buy one seed. sell: coins one harvest is worth.
// best: seasons where it grows twice as fast and sells for 1.5x.
// hardy: grows in Winter at all (others stall in the cold).
export const CROPS = [
  {
    id: 'lettuce', name: 'Lettuce', emoji: '🥬',
    growNights: 1, price: 1, sell: 3,
    best: ['Spring', 'Autumn'], hardy: true,
    sprout: '#8fce62', leaf: '#4e9b32', fruit: '#a8d94a',
    blurb: 'Fast and cheap. Loves cool soil.',
  },
  {
    id: 'carrot', name: 'Carrot', emoji: '🥕',
    growNights: 2, price: 2, sell: 5,
    best: ['Autumn', 'Winter'], hardy: true,
    sprout: '#6fbf4a', leaf: '#3f8f2a', fruit: '#ed7d2e',
    blurb: 'Sweetens after a frost.',
  },
  {
    id: 'sunflower', name: 'Sunflower', emoji: '🌻',
    growNights: 2, price: 2, sell: 6,
    best: ['Summer'], hardy: false,
    sprout: '#7cc24e', leaf: '#4a8f2f', fruit: '#f2c230',
    blurb: 'Tall, sunny, and quick to pay.',
  },
  {
    id: 'tomato', name: 'Tomato', emoji: '🍅',
    growNights: 3, price: 3, sell: 8,
    best: ['Summer'], hardy: false,
    sprout: '#6fbf4a', leaf: '#3c7d2e', fruit: '#e0392e',
    blurb: 'The summer classic. Worth the wait.',
  },
  {
    id: 'strawberry', name: 'Strawberry', emoji: '🍓',
    growNights: 3, price: 4, sell: 10,
    best: ['Spring', 'Summer'], hardy: false,
    sprout: '#79c453', leaf: '#2f7d33', fruit: '#e5325e',
    blurb: 'Sweet berries, best in warm months.',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', emoji: '🎃',
    growNights: 5, price: 5, sell: 16,
    best: ['Autumn'], hardy: false,
    sprout: '#7cc24e', leaf: '#3f7d2a', fruit: '#f07f13',
    blurb: 'Slow, heavy, and worth a fortune.',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

/** Season name for a 1-based day number. */
export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % 4];
}

/** Day number (1-based) inside its season. */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Growth points a watered crop gains overnight: 2 in season, 1 off season, 0 when frozen. */
export function nightlyGrowth(crop, season) {
  if (season === 'Winter' && !crop.hardy) return 0;
  return crop.best.includes(season) ? 2 : 1;
}

/** Coins one harvested crop sells for this season. */
export function sellPrice(crop, season) {
  return crop.best.includes(season) ? Math.round(crop.sell * 1.5) : crop.sell;
}

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', emoji: '☀️', chance: 0.6 },
  { id: 'rain', name: 'Rainy', emoji: '🌧️', chance: 0.25 },
  { id: 'cloud', name: 'Cloudy', emoji: '⛅', chance: 0.15 },
];

export function rollWeather(rng) {
  const r = rng();
  let acc = 0;
  for (const w of WEATHERS) {
    acc += w.chance;
    if (r < acc) return w;
  }
  return WEATHERS[0];
}
