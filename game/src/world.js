import { BED_NEIGHBORS, CROPS, LAST_DAY, RECIPES, STARTER_ROWS, WATER_CAPACITY } from './config.js';

export const STAGE = { SPROUT: 0, LEAFY: 1, RIPE: 2 };
export const END_NONE = 'none';
export const END_WIN = 'win';
export const END_LOSS = 'loss';

function cropById(id) {
  return CROPS.find((crop) => crop.id === id);
}

export function createWorld(seed = 1) {
  const state = {
    seed,
    day: 1,
    score: 0,
    water: WATER_CAPACITY,
    seeds: Object.fromEntries(CROPS.map((crop) => [crop.id, 6])),
    harvests: Object.fromEntries(CROPS.map((crop) => [crop.id, 0])),
    totalHarvests: 0,
    beds: Array.from({ length: 12 }, (_, id) => ({ id, crop: null })),
    stitched: new Set(),
    completedOrder: [],
    stitchRecords: [],
    lastStitchBeds: [],
    keepBedId: undefined,
    canRaised: false,
    end: END_NONE,
    activeStroke: null,
    lastMessage: 'Choose a seed, plant a bed, then water a route in one stroke.',
  };

  function reset() {
    state.day = 1;
    state.seed = seed;
    state.score = 0;
    state.water = WATER_CAPACITY;
    state.seeds = Object.fromEntries(CROPS.map((crop) => [crop.id, 6]));
    state.harvests = Object.fromEntries(CROPS.map((crop) => [crop.id, 0]));
    state.totalHarvests = 0;
    state.beds = Array.from({ length: 12 }, (_, id) => ({ id, crop: null }));
    state.stitched.clear();
    state.completedOrder = [];
    state.stitchRecords = [];
    state.lastStitchBeds = [];
    state.keepBedId = undefined;
    state.canRaised = false;
    state.end = END_NONE;
    state.activeStroke = null;
    state.lastMessage = 'The sampler beds are ready. Every new seed costs one from your pouch.';
    STARTER_ROWS.forEach((row, rowIndex) => row.forEach((cropId, col) => {
      state.beds[rowIndex * 3 + col].crop = { type: cropId, stage: col, watered: false, justPlanted: false };
    }));
  }

  function plant(bedId, cropId) {
    const bed = state.beds[bedId];
    if (!bed || bed.crop || state.end !== END_NONE || !state.seeds[cropId]) return false;
    bed.crop = { type: cropId, stage: STAGE.SPROUT, watered: false, justPlanted: true };
    state.seeds[cropId] -= 1;
    state.lastMessage = `${cropById(cropId).name} planted. It will grow after a watering and a new day.`;
    return true;
  }

  function harvest(bedId) {
    const bed = state.beds[bedId];
    if (!bed?.crop || bed.crop.stage !== STAGE.RIPE || state.end !== END_NONE) return false;
    const cropId = bed.crop.type;
    bed.crop = null;
    state.score += 10;
    state.totalHarvests += 1;
    state.harvests[cropId] += 1;
    state.seeds[cropId] += 2;
    state.lastMessage = `Harvested ${cropById(cropId).name}: +10 points and two seeds returned.`;
    return true;
  }

  function beginStroke(bedId) {
    if (state.activeStroke || state.end !== END_NONE) return false;
    const crop = state.beds[bedId]?.crop;
    if (!crop || crop.watered || state.water < 1) return false;
    state.activeStroke = { beds: [], preview: null };
    return waterBed(bedId);
  }

  function waterBed(bedId) {
    const stroke = state.activeStroke;
    const bed = state.beds[bedId];
    if (!stroke || !bed?.crop || bed.crop.watered || state.water < 1 || stroke.beds.includes(bedId)) return false;
    const previous = stroke.beds.at(-1);
    if (previous !== undefined && !BED_NEIGHBORS[previous].includes(bedId)) return false;
    bed.crop.watered = true;
    state.water -= 1;
    stroke.beds.push(bedId);
    const match = matchRecipe(stroke.beds);
    stroke.preview = match;
    return true;
  }

  function matchRecipe(path) {
    for (let start = 0; start + 2 < path.length; start += 1) {
      const ids = path.slice(start, start + 3);
      if (!BED_NEIGHBORS[ids[0]].includes(ids[1]) || !BED_NEIGHBORS[ids[1]].includes(ids[2])) continue;
      const crops = ids.map((id) => state.beds[id].crop);
      if (crops.some((crop) => !crop || !crop.watered)) continue;
      if (crops[0].stage !== STAGE.SPROUT || crops[1].stage !== STAGE.LEAFY || crops[2].stage !== STAGE.RIPE) continue;
      const recipe = RECIPES.find((item) => item.crops.every((type, index) => type === crops[index].type));
      if (recipe) return { recipe, beds: ids };
    }
    return null;
  }

  function finishStroke() {
    const stroke = state.activeStroke;
    if (!stroke) return { stitched: [], repeated: [] };
    const stitched = [];
    const repeated = [];
    for (let start = 0; start + 2 < stroke.beds.length; start += 1) {
      const match = matchRecipe(stroke.beds.slice(start, start + 3));
      if (!match) continue;
      state.lastStitchBeds = match.beds.slice();
      if (state.stitched.has(match.recipe.id)) {
        repeated.push(match.recipe);
      } else {
        state.stitched.add(match.recipe.id);
        state.completedOrder.push(match.recipe.id);
        state.stitchRecords.push({ recipe: match.recipe.id, beds: match.beds.slice(), day: state.day });
        state.score += 50;
        stitched.push(match.recipe);
      }
    }
    state.activeStroke = null;
    if (stitched.length) {
      state.lastMessage = `A new ${stitched[0].name} stitch glows beneath the quilt. +50 points.`;
      if (state.stitched.size === RECIPES.length) state.end = END_WIN;
    } else if (repeated.length) {
      state.lastMessage = 'The old pattern shines again. It waters the beds, but earns no points.';
    } else {
      state.lastMessage = 'A clean watering stroke. Keep the sprout → leafy → ripe order for a recipe.';
    }
    return { stitched, repeated };
  }

  function nextDay() {
    if (state.activeStroke) finishStroke();
    if (state.end !== END_NONE) return state.end;
    if (state.day >= LAST_DAY) {
      state.end = END_LOSS;
      state.lastMessage = 'QUILT UNFINISHED · TRY ANOTHER PATTERN';
      return state.end;
    }
    for (const bed of state.beds) {
      const crop = bed.crop;
      if (!crop) continue;
      if (crop.watered) crop.stage = Math.min(STAGE.RIPE, crop.stage + 1);
      crop.watered = false;
      crop.justPlanted = false;
    }
    state.day += 1;
    state.water = WATER_CAPACITY;
    state.lastMessage = 'A new day. Watered crops grew; the others held their place.';
    return END_NONE;
  }

  function waterPath(ids, commit = true) {
    if (!ids.length || !beginStroke(ids[0])) return { stitched: [], repeated: [] };
    for (let index = 1; index < ids.length && state.activeStroke; index += 1) waterBed(ids[index]);
    return commit ? finishStroke() : { stitched: [], repeated: [] };
  }

  reset();
  return { state, reset, plant, harvest, beginStroke, waterBed, finishStroke, nextDay, waterPath, matchRecipe };
}
