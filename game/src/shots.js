import { BED_NEIGHBORS, RECIPES } from './config.js';
import { END_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

const ROWS = Array.from({ length: 4 }, (_, row) => [row * 3, row * 3 + 1, row * 3 + 2]);

function cropAt(world, id) {
  return world.state.beds[id]?.crop ?? null;
}

function rowPattern(world, row) {
  const ids = ROWS[row];
  const crops = ids.map((id) => cropAt(world, id));
  if (crops.some((crop) => !crop)) return null;
  const stages = crops.map((crop) => crop.stage).join('');
  if (stages !== '012' && stages !== '210') return null;
  const path = stages === '012' ? ids : [...ids].reverse();
  const types = path.map((id) => cropAt(world, id).type);
  const recipe = RECIPES.find((entry) => entry.crops.every((type, index) => type === types[index]));
  return recipe ? { path, recipe, stages } : null;
}

function readyRows(world, seed) {
  return ROWS.map((_, row) => ({ row, found: rowPattern(world, row) }))
    .filter((entry) => entry.found)
    .sort((a, b) => ((a.row + seed) % 4) - ((b.row + seed) % 4));
}

function findRecipeForEnd(world, fixedType, seed) {
  const options = RECIPES.filter((recipe) => recipe.crops[2] === fixedType && !world.state.stitched.has(recipe.id));
  if (!options.length) return null;
  return options[(world.state.seed + seed + world.state.day) % options.length];
}

function finishRows(world, targetStitches, seed) {
  const events = [];
  if (world.state.stitched.size >= targetStitches) return events;
  for (const { found } of readyRows(world, seed)) {
    if (world.state.water < 3 || world.state.stitched.size >= targetStitches) break;
    if (world.state.stitched.has(found.recipe.id)) continue;
    const result = world.waterPath(found.path);
    if (result.stitched.length) events.push(result.stitched[0]);
  }
  return events;
}

function maintainRow(world, row, targetHarvests, seed) {
  if (world.state.water < 2 || world.state.totalHarvests + 2 > targetHarvests) return false;
  const ids = ROWS[row];
  const crops = ids.map((id) => cropAt(world, id));
  if (crops.some((crop) => !crop)) return false;
  const stages = crops.map((crop) => crop.stage).join('');
  let oldIds;
  let waterIds;
  let fixedType;
  let reverse = false;
  if (stages === '122') {
    oldIds = [ids[1], ids[2]];
    waterIds = [ids[0], ids[1]];
    fixedType = crops[0].type;
    reverse = true;
  } else if (stages === '221') {
    oldIds = [ids[0], ids[1]];
    waterIds = [ids[1], ids[2]];
    fixedType = crops[2].type;
  } else {
    return false;
  }

  const recipe = findRecipeForEnd(world, fixedType, seed + row);
  if (!recipe || recipe.crops.slice(0, 2).some((type) => world.state.seeds[type] < 1)) return false;
  for (const id of oldIds) {
    if (!world.harvest(id)) return false;
  }
  if (reverse) {
    if (!world.plant(ids[2], recipe.crops[0]) || !world.plant(ids[1], recipe.crops[1])) return false;
  } else if (!world.plant(ids[0], recipe.crops[0]) || !world.plant(ids[1], recipe.crops[1])) return false;
  world.waterPath(waterIds);
  return true;
}

function prepareDay(world, targetStitches, targetHarvests, seed) {
  finishRows(world, targetStitches, seed);
  const rowOrder = [0, 1, 2, 3].sort((a, b) => ((a + seed + world.state.day) % 4) - ((b + seed + world.state.day) % 4));
  for (const row of rowOrder) {
    if (world.state.water < 2) break;
    maintainRow(world, row, targetHarvests, seed);
  }
}

function advanceTo(world, day, targetStitches, targetHarvests, seed, holdLastUntilFinal = false) {
  while (world.state.day < day && world.state.end !== END_WIN) {
    const dailyTarget = holdLastUntilFinal ? Math.min(targetStitches, 11) : targetStitches;
    prepareDay(world, dailyTarget, targetHarvests, seed);
    world.nextDay();
  }
  if (holdLastUntilFinal) {
    finishRows(world, 11, seed);
    const protectedBeds = new Set(readyRows(world, seed).flatMap((entry) => entry.found.path));
    for (const bed of world.state.beds) {
      if (world.state.totalHarvests >= targetHarvests) break;
      if (protectedBeds.has(bed.id) || bed.crop?.stage !== 2) continue;
      world.harvest(bed.id);
    }
    // Leave one fresh sprout in the finished garden so the finale shows all four stages.
    const empty = world.state.beds.find((bed) => !bed.crop);
    if (empty) {
      const type = ['buttonbean', 'bellroot', 'ribbonleaf'].find((id) => world.state.seeds[id] > 0);
      if (type) world.plant(empty.id, type);
    }
    finishRows(world, targetStitches, seed);
  } else {
    prepareDay(world, targetStitches, targetHarvests, seed);
  }
}

function dayFive(world) {
  const complete = (row) => world.waterPath(ROWS[row]);
  complete(0);
  world.harvest(2);
  world.nextDay();
  world.harvest(1);
  world.nextDay();
  complete(1);
  world.harvest(5);
  world.nextDay();
  world.harvest(4);
  world.nextDay();
  complete(2);
  world.state.canRaised = true;
  return { screen: SCREEN_PLAY, message: 'Three sampler patterns are sewn. Summer light finds the moth.' };
}

function addBellrootChoice(world) {
  const state = world.state;
  const ripeBellroots = state.beds.filter((bed) => bed.crop?.type === 'bellroot' && bed.crop.stage === 2);
  const withOpenSprout = ripeBellroots.find((bed) => BED_NEIGHBORS[bed.id]
    .some((id) => cropAt(world, id)?.stage === 0 && !cropAt(world, id).watered));
  const withRipeNeighbor = ripeBellroots.find((bed) => BED_NEIGHBORS[bed.id]
    .some((id) => cropAt(world, id)?.stage === 2));
  const kept = withOpenSprout ?? withRipeNeighbor ?? ripeBellroots[0];
  let bellroot = kept ?? state.beds.find((bed) => bed.crop?.type === 'bellroot');

  if (!bellroot) {
    const empty = state.beds.find((bed) => !bed.crop);
    if (empty && state.seeds.bellroot > 0) {
      world.plant(empty.id, 'bellroot');
      bellroot = empty;
    }
  }
  if (bellroot) {
    while (state.day < 10 && bellroot.crop.stage < 2) {
      if (state.water > 0 && !bellroot.crop.watered) world.waterPath([bellroot.id]);
      world.nextDay();
    }
    while (state.day < 10) world.nextDay();
  }
  const ripe = state.beds.find((bed) => bed.crop?.type === 'bellroot' && bed.crop.stage === 2);
  if (kept && cropAt(world, kept.id)?.type === 'bellroot' && cropAt(world, kept.id)?.stage === 2) state.keepBedId = kept.id;
  else if (ripe) state.keepBedId = ripe.id;
}

function showCanOnSprout(world, harvestGoal) {
  const state = world.state;
  const keep = state.keepBedId;
  if (!Number.isInteger(keep) || keep < 0) return;
  const neighbors = BED_NEIGHBORS[keep] ?? [];
  let sprout = neighbors.find((id) => cropAt(world, id)?.stage === 0 && !cropAt(world, id).watered);
  if (sprout === undefined) {
    sprout = neighbors.find((id) => !cropAt(world, id));
    if (sprout === undefined) sprout = neighbors.find((id) => cropAt(world, id)?.stage === 2);
    if (sprout !== undefined && cropAt(world, sprout)?.stage === 2) world.harvest(sprout);
    if (sprout !== undefined) world.plant(sprout, 'buttonbean');
  }
  for (const bed of state.beds) {
    if (state.totalHarvests >= harvestGoal) break;
    if (bed.id === keep || bed.id === sprout || bed.crop?.stage !== 2) continue;
    world.harvest(bed.id);
  }
  if (sprout !== undefined && world.beginStroke(sprout)) {
    state.activeStroke.preview = null;
  }
}

export function stageShot(name, world, seed = 1) {
  world.reset();
  if (name === 'day1') {
    world.beginStroke(0);
    world.waterBed(1);
    world.waterBed(2);
    return { screen: SCREEN_PLAY, message: 'A first water thread waits for its release.' };
  }
  if (name === 'day5') return dayFive(world);
  if (name === 'day10') {
    advanceTo(world, 7, 8, 10, seed);
    addBellrootChoice(world);
    while (world.state.day < 10) world.nextDay();
    showCanOnSprout(world, 12);
    return { screen: SCREEN_PLAY, message: 'Autopilot followed the garden rules through autumn.' };
  }
  if (name === 'day16') {
    advanceTo(world, 16, 12, 21, seed, true);
    // If the final recipe arrives on the last day, the ordinary win rule raises the banner.
    // The hooks only paint a completed result if the real play sequence actually earned it.
    if (world.state.end === END_WIN) world.state.shotFinale = true;
    return { screen: world.state.end === END_WIN ? SCREEN_OVER : SCREEN_PLAY, message: 'Autopilot played through the final winter day.' };
  }
  return { screen: SCREEN_PLAY, message: '' };
}
