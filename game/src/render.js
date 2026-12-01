import { BED_LAYOUT, CROPS, FIELD, FONT, PALETTE, RECIPES, SANS, SEASONS, WATER_CAPACITY } from './config.js';
import { END_LOSS, END_WIN, STAGE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const UI = {
  seeds: CROPS.map((crop, index) => ({ x: 30, y: 214 + index * 77, w: 234, h: 64, crop: crop.id })),
  gallery: { x: 1280, y: 164, w: 296, h: 714 },
  next: { x: 684, y: 914, w: 238, h: 64 },
  play: { x: 667, y: 580, w: 266, h: 74 },
  restart: { x: 655, y: 620, w: 290, h: 68 },
};

const SEED_COORDS = new Map(BED_LAYOUT.map((bed) => [bed.id, bed]));
const RECIPE_INDEX = new Map(RECIPES.map((recipe, index) => [recipe.id, index]));

function roundedRect(ctx, x, y, w, h, r, fill, stroke, lineWidth = 1) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lineWidth; ctx.strokeStyle = stroke; ctx.stroke(); }
}

function fitText(ctx, value, x, y, maxWidth, size, color, family = SANS, align = 'left', weight = 500) {
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  let shown = value;
  while (ctx.measureText(shown).width > maxWidth && shown.length > 4) shown = `${shown.slice(0, -2)}…`;
  ctx.fillStyle = color;
  ctx.fillText(shown, x, y);
}

function drawPetal(ctx, x, y, rx, ry, rotation, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();
}

function drawMoth(ctx, x, y, scale = 1, glow = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (glow) {
    ctx.shadowColor = PALETTE.cyan;
    ctx.shadowBlur = 20;
  }
  drawPetal(ctx, -12, -4, 13, 8, -0.55, '#e7b6dc');
  drawPetal(ctx, 12, -4, 13, 8, 0.55, '#a8e4dc');
  drawPetal(ctx, -10, 8, 9, 5, 0.45, '#f5c874');
  drawPetal(ctx, 10, 8, 9, 5, -0.45, '#e7b6dc');
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.moveTo(0, -8); ctx.lineTo(0, 12);
  ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.strokeStyle = PALETTE.ink; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-1, -7); ctx.quadraticCurveTo(-8, -17, -11, -15);
  ctx.moveTo(1, -7); ctx.quadraticCurveTo(8, -17, 11, -15);
  ctx.lineWidth = 2; ctx.strokeStyle = PALETTE.cream; ctx.stroke();
  ctx.restore();
}

function drawCrop(ctx, crop, x, y, stage, watered, scale = 1) {
  const cropStyle = CROPS.find((entry) => entry.id === crop);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Roots are visible through the island's little cutaway, like lavender thread under paper.
  ctx.strokeStyle = cropStyle.root;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 18); ctx.quadraticCurveTo(-8, 28, -5, 37);
  ctx.moveTo(0, 18); ctx.quadraticCurveTo(8, 27, 7, 36);
  ctx.moveTo(-2, 25); ctx.lineTo(-15, 31);
  ctx.moveTo(3, 26); ctx.lineTo(15, 33);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, 18); ctx.bezierCurveTo(-2, 4, 0, -9, 0, -24 - stage * 4);
  ctx.lineWidth = 5; ctx.strokeStyle = PALETTE.ink; ctx.stroke();
  const leafColor = watered ? '#a0efcc' : cropStyle.leaf;
  if (stage >= STAGE.SPROUT) {
    drawPetal(ctx, -10, -12, 14, 8, -0.5, leafColor);
    drawPetal(ctx, 10, -18, 14, 8, 0.5, leafColor);
  }
  if (stage >= STAGE.LEAFY) {
    drawPetal(ctx, -18, -27, 13, 7, -0.4, '#8bcfa8');
    drawPetal(ctx, 18, -29, 13, 7, 0.45, '#a0ddb7');
    ctx.beginPath(); ctx.arc(0, -38, 4, 0, Math.PI * 2); ctx.fillStyle = PALETTE.gold; ctx.fill();
  }
  if (stage >= STAGE.RIPE) {
    const pod = cropStyle.pod;
    for (const [px, py, rot] of [[-17, -37, -0.38], [0, -44, 0], [17, -38, 0.4]]) {
      ctx.beginPath(); ctx.ellipse(px, py, 7, 12, rot, 0, Math.PI * 2);
      ctx.fillStyle = pod; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = PALETTE.ink; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(px - 1, py - 3, 2, 6, rot, 0, Math.PI * 2);
      ctx.fillStyle = '#fff0a8'; ctx.fill();
    }
  }
  if (watered) {
    ctx.beginPath(); ctx.arc(28, 16, 5, 0, Math.PI * 2); ctx.fillStyle = PALETTE.cyan; ctx.fill();
    ctx.beginPath(); ctx.arc(33, 25, 3, 0, Math.PI * 2); ctx.fillStyle = '#b6fbff'; ctx.fill();
  }
  ctx.restore();
}

function drawIsland(ctx, bed, crop, hovered, activeRoute) {
  const { x, y } = bed;
  const rx = 119;
  const ry = 57;
  ctx.save();
  ctx.translate(x, y);
  // Floating shadow and warm coral rim.
  ctx.beginPath(); ctx.ellipse(0, 17, rx + 5, ry + 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(4, 11, 27, .55)'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.coral; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = PALETTE.ink; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -4, rx - 9, ry - 10, 0, Math.PI * 0.1, Math.PI * 0.9);
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffb4a1'; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -2, rx - 13, ry - 15, 0, 0, Math.PI * 2);
  ctx.fillStyle = hovered ? '#fff7df' : PALETTE.paper; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#d2bc92'; ctx.stroke();
  // Tiny stitched dashes turn each floating plot into a patch.
  ctx.save(); ctx.setLineDash([4, 8]);
  ctx.beginPath(); ctx.ellipse(0, 0, rx - 18, ry - 20, 0, 0, Math.PI * 2);
  ctx.lineWidth = 2; ctx.strokeStyle = '#c9b48e'; ctx.stroke(); ctx.restore();
  if (crop) {
    drawCrop(ctx, crop.type, 0, -4, crop.stage, crop.watered, 1.02);
    const label = crop.stage === STAGE.SPROUT ? 'SPROUT' : crop.stage === STAGE.LEAFY ? 'LEAFY' : 'RIPE';
    roundedRect(ctx, -40, 31, 80, 22, 9, PALETTE.ink, null);
    fitText(ctx, label, 0, 42, 70, 11, PALETTE.cream, SANS, 'center', 800);
    if (crop.justPlanted) {
      ctx.beginPath(); ctx.arc(0, -26, 5, 0, Math.PI * 2); ctx.fillStyle = PALETTE.gold; ctx.fill();
    }
  } else {
    ctx.beginPath(); ctx.ellipse(0, 5, 23, 12, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = '#e7d5ad'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = PALETTE.ink; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 2, 8, 12, 0.3, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.paperShade; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = PALETTE.ink; ctx.stroke();
    fitText(ctx, 'SEED BED', 0, 38, 100, 11, '#756c60', SANS, 'center', 750);
  }
  if (activeRoute) {
    ctx.beginPath(); ctx.arc(84, -34, 13, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.cyan; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = PALETTE.ink; ctx.stroke();
    fitText(ctx, String(activeRoute), 84, -34, 22, 12, PALETTE.ink, SANS, 'center', 900);
  }
  ctx.restore();
}

function drawBackground(ctx, season) {
  ctx.fillStyle = PALETTE.sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = season.tint;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // A quiet night sky with tiny paper-gold stars and drifting seed fluff.
  for (let i = 0; i < 50; i += 1) {
    const x = (i * 317 + 73) % FIELD.width;
    const y = (i * 197 + 142) % 850;
    const r = i % 7 === 0 ? 2.3 : 1.2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = i % 5 === 0 ? 'rgba(244,196,91,.65)' : 'rgba(223,235,246,.4)'; ctx.fill();
  }
  // A fine hand-drawn border around the playable garden.
  roundedRect(ctx, 288, 157, 976, 730, 26, 'rgba(11, 24, 48, .18)', 'rgba(200,220,232,.16)', 2);
  fitText(ctx, 'FLOATING PATCHWORK · NIGHT GARDEN', 310, 177, 920, 14, '#9cabc0', SANS, 'left', 800);
}

function drawCalendar(ctx, day, season) {
  fitText(ctx, 'RAINSTITCH', 34, 42, 280, 34, PALETTE.cream, FONT, 'left', 700);
  fitText(ctx, 'a garden sewn in one stroke', 38, 76, 300, 15, '#b8c9d8', FONT, 'left', 400);
  roundedRect(ctx, 334, 21, 101, 72, 19, '#21304d', '#455674', 2);
  fitText(ctx, `DAY ${String(day).padStart(2, '0')}/16`, 385, 44, 90, 16, PALETTE.cream, SANS, 'center', 850);
  fitText(ctx, `· ${season.name}`, 385, 68, 84, 12, season.light, SANS, 'center', 750);

  const startX = 455;
  const segmentW = 203;
  fitText(ctx, 'SEASON CALENDAR', startX, 23, 800, 12, '#93a4bd', SANS, 'left', 800);
  SEASONS.forEach((item, index) => {
    const x = startX + index * segmentW;
    const active = day >= item.start && day <= item.end;
    roundedRect(ctx, x, 37, segmentW - 8, 52, 13, active ? '#253854' : 'rgba(23,36,64,.72)', active ? item.light : '#374661', active ? 2 : 1);
    if (active) {
      ctx.beginPath(); ctx.arc(x + 17, 63, 5, 0, Math.PI * 2); ctx.fillStyle = item.light; ctx.fill();
    }
    fitText(ctx, `${item.name}  ${item.start}–${item.end}`, x + segmentW / 2, 63, segmentW - 35, 13, active ? PALETTE.cream : '#9ba9bd', SANS, 'center', active ? 850 : 650);
  });
}

function drawSeedPanel(ctx, state, mode, selected) {
  roundedRect(ctx, 20, 163, 257, 360, 18, '#172440', '#3a4964', 2);
  fitText(ctx, 'SEED POUCH', 38, 188, 218, 17, PALETTE.cream, FONT, 'left', 700);
  fitText(ctx, 'CLICK A SEED · OR PRESS 1–3', 38, 207, 225, 10, '#a7b4c6', SANS, 'left', 700);
  for (const card of UI.seeds) {
    const crop = CROPS.find((item) => item.id === card.crop);
    const active = mode === 'plant' && selected === card.crop;
    roundedRect(ctx, card.x, card.y, card.w, card.h, 12, active ? '#2b4560' : '#202f4b', active ? PALETTE.mint : '#384965', active ? 3 : 1);
    drawPetal(ctx, card.x + 26, card.y + 25, 12, 8, -0.2, crop.leaf);
    ctx.beginPath(); ctx.arc(card.x + 44, card.y + 24, 7, 0, Math.PI * 2); ctx.fillStyle = crop.pod; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = PALETTE.ink; ctx.stroke();
    fitText(ctx, crop.name, card.x + 57, card.y + 23, 120, 14, PALETTE.cream, FONT, 'left', 700);
    fitText(ctx, `SEEDS  ${String(state.seeds[crop.id]).padStart(2, '0')}`, card.x + 57, card.y + 46, 140, 11, '#bfccda', SANS, 'left', 700);
    fitText(ctx, String(CROPS.indexOf(crop) + 1), card.x + 216, card.y + 33, 22, 15, active ? PALETTE.mint : '#9ba8bb', SANS, 'center', 850);
  }

  roundedRect(ctx, 20, 538, 257, 188, 18, '#172440', '#3a4964', 2);
  fitText(ctx, 'HARVEST BASKET', 38, 564, 218, 17, PALETTE.cream, FONT, 'left', 700);
  fitText(ctx, `TOTAL  ${state.totalHarvests}`, 38, 591, 215, 12, PALETTE.gold, SANS, 'left', 800);
  CROPS.forEach((crop, index) => {
    const y = 622 + index * 28;
    drawPetal(ctx, 48, y, 9, 6, -0.2, crop.leaf);
    fitText(ctx, crop.name, 67, y, 124, 12, '#d6dfeb', SANS, 'left', 600);
    fitText(ctx, String(state.harvests[crop.id]), 245, y, 30, 13, PALETTE.cream, SANS, 'right', 800);
  });
  fitText(ctx, 'RIPE CROP +10  ·  +2 SEEDS', 37, 707, 222, 10, '#98b5ad', SANS, 'left', 750);

  roundedRect(ctx, 20, 741, 257, 136, 18, '#172440', '#3a4964', 2);
  fitText(ctx, 'YOUR TOOLS', 38, 767, 217, 16, PALETTE.cream, FONT, 'left', 700);
  const tools = [
    ['PLANT', '1–3'], ['WATER', 'W'], ['HARVEST', 'H'],
  ];
  tools.forEach(([label, key], index) => {
    const x = 38 + index * 78;
    const active = (label === 'PLANT' && mode === 'plant') || (label === 'WATER' && mode === 'water') || (label === 'HARVEST' && mode === 'harvest');
    roundedRect(ctx, x, 791, 70, 48, 10, active ? '#29415b' : '#202f4b', active ? PALETTE.mint : '#3a4964', active ? 2 : 1);
    fitText(ctx, label, x + 35, 806, 65, 9, active ? PALETTE.cream : '#b7c3d1', SANS, 'center', 800);
    fitText(ctx, key, x + 35, 826, 65, 13, PALETTE.gold, SANS, 'center', 850);
  });
}

function drawRecipeGallery(ctx, state) {
  roundedRect(ctx, UI.gallery.x, UI.gallery.y, UI.gallery.w, UI.gallery.h, 18, '#172440', '#3a4964', 2);
  fitText(ctx, 'STITCH GALLERY', 1299, 190, 250, 18, PALETTE.cream, FONT, 'left', 700);
  fitText(ctx, `${state.stitched.size} OF 12 PATTERNS`, 1299, 214, 250, 11, '#aebdd0', SANS, 'left', 800);
  const cardW = 84;
  const cardH = 144;
  const gapX = 7;
  const gapY = 13;
  RECIPES.forEach((recipe, index) => {
    const col = index % 3;
    const row = Math.floor(index / 3);
    const x = 1297 + col * (cardW + gapX);
    const y = 236 + row * (cardH + gapY);
    const unlocked = state.stitched.has(recipe.id);
    roundedRect(ctx, x, y, cardW, cardH, 12, unlocked ? '#37455b' : '#202e49', unlocked ? '#f4cb73' : '#3b4961', unlocked ? 2.5 : 1);
    if (unlocked) {
      ctx.shadowColor = '#ebc671'; ctx.shadowBlur = 11;
      roundedRect(ctx, x + 2, y + 2, cardW - 4, cardH - 4, 11, 'rgba(226,190,115,.08)', null);
      ctx.shadowBlur = 0;
    }
    fitText(ctx, String(index + 1).padStart(2, '0'), x + 10, y + 16, 28, 10, unlocked ? PALETTE.gold : '#8090a8', SANS, 'left', 850);
    recipe.crops.forEach((type, part) => {
      const crop = CROPS.find((item) => item.id === type);
      const cx = x + 19 + part * 24;
      const cy = y + 49;
      ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fillStyle = crop.leaf; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = PALETTE.ink; ctx.stroke();
      fitText(ctx, crop.short, cx, cy, 18, 9, PALETTE.ink, SANS, 'center', 900);
    });
    fitText(ctx, recipe.name, x + cardW / 2, y + 78, cardW - 12, 11, unlocked ? PALETTE.cream : '#c2ccda', FONT, 'center', unlocked ? 700 : 500);
    fitText(ctx, 'S → L → R', x + cardW / 2, y + 101, cardW - 8, 10, '#aebdd0', SANS, 'center', 850);
    if (unlocked) {
      ctx.beginPath(); ctx.arc(x + cardW / 2, y + 125, 8, 0, Math.PI * 2); ctx.fillStyle = PALETTE.gold; ctx.fill();
      fitText(ctx, '✦', x + cardW / 2, y + 125, 15, 11, PALETTE.ink, SANS, 'center', 900);
    } else {
      fitText(ctx, 'NOT YET', x + cardW / 2, y + 126, cardW - 10, 8, '#687a94', SANS, 'center', 800);
    }
  });
}

function drawStitchThread(ctx, state) {
  const stroke = state.activeStroke;
  if (!stroke?.beds.length) return;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  stroke.beds.forEach((id, index) => {
    const point = SEED_COORDS.get(id);
    if (index === 0) ctx.moveTo(point.x, point.y + 1);
    else {
      const prev = SEED_COORDS.get(stroke.beds[index - 1]);
      ctx.quadraticCurveTo((prev.x + point.x) / 2, (prev.y + point.y) / 2 - 14, point.x, point.y + 1);
    }
  });
  ctx.shadowColor = PALETTE.cyan; ctx.shadowBlur = 22;
  ctx.lineWidth = 11; ctx.strokeStyle = 'rgba(78,226,237,.36)'; ctx.stroke();
  ctx.shadowBlur = 8; ctx.lineWidth = 4; ctx.strokeStyle = PALETTE.cyan; ctx.stroke();
  ctx.shadowBlur = 0;
  stroke.beds.forEach((id, index) => {
    const p = SEED_COORDS.get(id);
    ctx.beginPath(); ctx.arc(p.x, p.y, 17, 0, Math.PI * 2);
    ctx.fillStyle = '#56cbd9'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = PALETTE.ink; ctx.stroke();
    fitText(ctx, String(index + 1), p.x, p.y, 20, 13, PALETTE.ink, SANS, 'center', 900);
  });
  ctx.restore();
}

function drawMosaic(ctx, state, season) {
  fitText(ctx, 'THE LIVING QUILT', 327, 850, 190, 12, '#aab8c8', SANS, 'left', 800);
  const baseX = 498;
  const baseY = 851;
  RECIPES.forEach((recipe, index) => {
    const col = index % 6;
    const row = Math.floor(index / 6);
    const x = baseX + col * 69;
    const y = baseY + row * 25;
    const done = state.stitched.has(recipe.id);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
    roundedRect(ctx, -8, -8, 16, 16, 2, done ? CROPS.find((crop) => crop.id === recipe.crops[index % 3]).leaf : '#243451', done ? PALETTE.gold : '#53617a', done ? 1.5 : 1);
    ctx.restore();
  });
  if (state.stitchRecords.length === 0) {
    drawMoth(ctx, 1133, 354, 0.72, true);
  } else if (state.stitchRecords.length > 0 && state.stitched.size < RECIPES.length) {
    const newest = state.stitchRecords.at(-1);
    const middle = SEED_COORDS.get(newest.beds[1]);
    if (middle) drawMoth(ctx, middle.x, middle.y + 79, 0.72, true);
  }
  if (state.stitched.size === RECIPES.length && !state.shotFinale) {
    drawMoth(ctx, 810, 836, 2.1, true);
  }
  // Season light plays across the glass patches.
  ctx.beginPath(); ctx.moveTo(327, 883); ctx.lineTo(1264, 883);
  ctx.lineWidth = 2; ctx.strokeStyle = season.light; ctx.globalAlpha = 0.36; ctx.stroke(); ctx.globalAlpha = 1;
}

function drawWaterCan(ctx, state, mode) {
  const x = state.canRaised ? 1132 : 1145;
  const y = state.canRaised ? 817 : 831;
  ctx.save();
  // Water arc trails back from the can to the last bed touched.
  const lastId = state.activeStroke?.beds.at(-1) ?? (state.end === 'win' ? state.lastStitchBeds.at(-1) : undefined);
  const last = lastId === undefined ? null : SEED_COORDS.get(lastId);
  if (last) {
    ctx.beginPath(); ctx.moveTo(x - 34, y - 24);
    ctx.bezierCurveTo(x - 95, y - 132, last.x + 88, last.y + 100, last.x + 17, last.y + 42);
    ctx.lineWidth = 11; ctx.strokeStyle = 'rgba(61,207,231,.36)'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 34, y - 24);
    ctx.bezierCurveTo(x - 95, y - 132, last.x + 88, last.y + 100, last.x + 17, last.y + 42);
    ctx.lineWidth = 4; ctx.strokeStyle = PALETTE.cyan; ctx.stroke();
    for (let i = 0; i < 4; i += 1) {
      const t = 0.2 + i * 0.16;
      const px = (1 - t) * (x - 34) + t * (last.x + 17);
      const py = (1 - t) * (y - 24) + t * (last.y + 42) - 48 * Math.sin(Math.PI * t);
      ctx.beginPath(); ctx.arc(px, py, 3 + (i % 2), 0, Math.PI * 2); ctx.fillStyle = '#c1fbff'; ctx.fill();
    }
  }
  // Large papercut can: chunky body, loop handle, spout and stitched seam.
  if (state.canRaised) {
    ctx.translate(x, y);
    ctx.rotate(-0.12);
    ctx.translate(-x, -y);
  }
  ctx.beginPath(); ctx.arc(x + 20, y - 12, 29, -1.3, 1.3);
  ctx.lineWidth = 10; ctx.strokeStyle = '#d3b29a'; ctx.stroke();
  roundedRect(ctx, x - 27, y - 54, 87, 66, 15, '#53cdd7', PALETTE.ink, 6);
  ctx.beginPath(); ctx.moveTo(x + 49, y - 37); ctx.lineTo(x + 96, y - 63); ctx.lineTo(x + 103, y - 54); ctx.lineTo(x + 61, y - 22);
  ctx.closePath(); ctx.fillStyle = '#8aeaf0'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = PALETTE.ink; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x + 10, y - 55, 24, 8, 0, Math.PI, 0);
  ctx.fillStyle = '#a5f1f1'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = PALETTE.ink; ctx.stroke();
  ctx.save(); ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.moveTo(x - 14, y - 18); ctx.lineTo(x + 42, y - 18);
  ctx.lineWidth = 2; ctx.strokeStyle = '#207f91'; ctx.stroke(); ctx.restore();
  fitText(ctx, 'RAIN', x + 15, y - 2, 54, 10, PALETTE.ink, SANS, 'center', 900);
  if (mode === 'water' && !state.activeStroke) {
    ctx.beginPath(); ctx.arc(x + 91, y - 58, 8, 0, Math.PI * 2); ctx.fillStyle = PALETTE.cyan; ctx.fill();
  }
  ctx.restore();
}

function drawField(ctx, state, mode, hovered, season) {
  drawStitchThread(ctx, state);
  const routeBed = new Map();
  state.activeStroke?.beds.forEach((id, index) => routeBed.set(id, index + 1));
  BED_LAYOUT.forEach((bed) => drawIsland(ctx, bed, state.beds[bed.id].crop, hovered === bed.id, routeBed.get(bed.id)));
  // Keep-for-tomorrow pin: this is a reminder over a ripe crop, not a bonus or a hidden rule.
  if (state.keepBedId !== undefined) {
    const bed = SEED_COORDS.get(state.keepBedId);
    if (bed) {
      ctx.save(); ctx.shadowColor = PALETTE.gold; ctx.shadowBlur = 18;
      roundedRect(ctx, bed.x - 66, bed.y - 91, 132, 27, 12, '#ffdd83', PALETTE.ink, 3);
      ctx.shadowBlur = 0;
      fitText(ctx, '✦ KEEP FOR STITCH', bed.x, bed.y - 78, 124, 10, PALETTE.ink, SANS, 'center', 900);
      ctx.restore();
    }
  }
  drawMosaic(ctx, state, season);
  drawWaterCan(ctx, state, mode);
}

function drawWaterControls(ctx, state, mode, muted) {
  roundedRect(ctx, 312, 906, 338, 76, 16, '#172440', '#455573', 2);
  fitText(ctx, 'WATER LEVEL', 332, 926, 140, 11, '#aebdd0', SANS, 'left', 800);
  fitText(ctx, `${state.water}/${WATER_CAPACITY}`, 615, 926, 48, 15, PALETTE.cyan, SANS, 'right', 850);
  for (let index = 0; index < WATER_CAPACITY; index += 1) {
    roundedRect(ctx, 334 + index * 47, 941, 37, 21, 8, index < state.water ? '#62dbe5' : '#25344f', index < state.water ? '#c8fbff' : '#43526b', 1.5);
    if (index < state.water) {
      ctx.beginPath(); ctx.arc(352 + index * 47, 951, 3, 0, Math.PI * 2); ctx.fillStyle = '#e2ffff'; ctx.fill();
    }
  }
  const nextActive = mode !== 'water' || !state.activeStroke;
  roundedRect(ctx, UI.next.x, UI.next.y, UI.next.w, UI.next.h, 18, nextActive ? '#f3c564' : '#62563d', '#fff1c8', 3);
  fitText(ctx, 'NEXT DAY  ›', UI.next.x + UI.next.w / 2, UI.next.y + 25, UI.next.w - 20, 18, '#342844', FONT, 'center', 800);
  fitText(ctx, 'SPACE', UI.next.x + UI.next.w / 2, UI.next.y + 49, 96, 10, '#5a4b45', SANS, 'center', 850);
  fitText(ctx, '1–3 seed  ·  W water  ·  H harvest  ·  M mute', 950, 927, 310, 11, '#aab8ca', SANS, 'left', 700);
  fitText(ctx, `M ${muted ? 'SOUND OFF' : 'SOUND ON'}   ·   ESC/P PAUSE   ·   R RESTART`, 1260, 953, 300, 10, '#8797ae', SANS, 'right', 700);
}

function drawHeader(ctx, state, season) {
  drawCalendar(ctx, state.day, season);
  roundedRect(ctx, 1333, 20, 110, 72, 17, '#172440', '#455573', 2);
  fitText(ctx, 'SCORE', 1388, 39, 94, 10, '#9eafc3', SANS, 'center', 800);
  fitText(ctx, String(state.score), 1388, 67, 98, 22, PALETTE.gold, FONT, 'center', 800);
  roundedRect(ctx, 1453, 20, 123, 72, 17, '#172440', '#455573', 2);
  fitText(ctx, 'STITCHES', 1514, 39, 104, 10, '#9eafc3', SANS, 'center', 800);
  fitText(ctx, `${state.stitched.size}/12`, 1514, 67, 106, 22, PALETTE.mint, FONT, 'center', 800);
}

function drawCenterInstructions(ctx, state, mode, selected) {
  const modeText = mode === 'plant'
    ? `PLANT ${CROPS.find((crop) => crop.id === selected)?.name ?? ''}  ·  click an empty bed`
    : mode === 'water' ? 'WATERING CAN  ·  drag only to an adjacent bed'
      : 'HARVEST BASKET  ·  click a ripe crop';
  roundedRect(ctx, 445, 188, 655, 36, 14, 'rgba(23,36,64,.92)', 'rgba(174,196,217,.28)', 1);
  fitText(ctx, modeText, 772, 206, 630, 14, mode === 'water' ? PALETTE.cyan : PALETTE.cream, SANS, 'center', 700);
  if (state.activeStroke?.preview?.recipe) {
    const recipe = state.activeStroke.preview.recipe;
    roundedRect(ctx, 654, 236, 340, 31, 13, '#28505d', '#83edf0', 2);
    fitText(ctx, `READY TO SEW · ${recipe.name}`, 824, 252, 320, 12, '#e9ffff', SANS, 'center', 850);
  }
}

function drawRouteKey(ctx) {
  roundedRect(ctx, 493, 809, 565, 28, 11, 'rgba(23,36,64,.82)', 'rgba(188,204,222,.18)', 1);
  fitText(ctx, 'SEED', 510, 823, 42, 10, '#e5d3a8', SANS, 'left', 850);
  fitText(ctx, '→', 552, 823, 20, 13, PALETTE.cream, SANS, 'center', 850);
  fitText(ctx, 'SPROUT', 592, 823, 58, 10, PALETTE.mint, SANS, 'center', 850);
  fitText(ctx, '→', 657, 823, 20, 13, PALETTE.cream, SANS, 'center', 850);
  fitText(ctx, 'LEAFY', 695, 823, 54, 10, '#b4e4bd', SANS, 'center', 850);
  fitText(ctx, '→', 756, 823, 20, 13, PALETTE.cream, SANS, 'center', 850);
  fitText(ctx, 'RIPE', 797, 823, 43, 10, PALETTE.gold, SANS, 'center', 850);
  fitText(ctx, '·  3 ADJACENT BEDS ·', 861, 823, 180, 10, '#b8c6d7', SANS, 'right', 750);
}

function drawWinBanner(ctx, state) {
  // Slim banner for the staged finale shot: the garden stays fully visible behind it,
  // unlike the centred modal real play uses when the quilt is finished.
  roundedRect(ctx, 300, 102, 952, 48, 16, '#1d2f52', PALETTE.gold, 3);
  drawMoth(ctx, 336, 126, 0.85, true);
  fitText(ctx, 'QUILT COMPLETE!', 620, 126, 420, 24, PALETTE.cream, FONT, 'center', 800);
  fitText(ctx, `Final score  ${state.score}  ·  ${state.totalHarvests} harvests`, 880, 126, 200, 12, '#bfccda', SANS, 'center', 500);
  roundedRect(ctx, 1050, 112, 190, 28, 12, PALETTE.mint, '#fff1c8', 2);
  fitText(ctx, 'PLAY ANOTHER YEAR', 1145, 126, 180, 11, '#1d3327', SANS, 'center', 850);
}

function drawPanel(ctx, title, body, button, buttonRect, accent = PALETTE.gold) {
  ctx.fillStyle = 'rgba(8, 16, 34, .58)'; ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  roundedRect(ctx, 480, 315, 640, 390, 30, '#192847', '#f3d28a', 4);
  ctx.beginPath(); ctx.arc(800, 354, 54, 0, Math.PI * 2); ctx.fillStyle = '#253a5b'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#72859d'; ctx.stroke();
  drawMoth(ctx, 800, 355, 1.55, true);
  fitText(ctx, title, 800, 438, 560, 37, PALETTE.cream, FONT, 'center', 800);
  body.forEach((line, index) => fitText(ctx, line, 800, 485 + index * 29, 550, 15, '#bfccda', SANS, 'center', 500));
  roundedRect(ctx, buttonRect.x, buttonRect.y, buttonRect.w, buttonRect.h, 18, accent, '#fff1c8', 3);
  fitText(ctx, button, buttonRect.x + buttonRect.w / 2, buttonRect.y + buttonRect.h / 2, buttonRect.w - 24, 18, '#342844', FONT, 'center', 800);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }

  function point(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * canvas.width / rect.width;
    const y = (event.clientY - rect.top) * canvas.height / rect.height;
    return { x: (x - view.x) / view.scale, y: (y - view.y) / view.scale };
  }

  function hitTest(p) {
    if (p.x >= UI.next.x && p.x <= UI.next.x + UI.next.w && p.y >= UI.next.y && p.y <= UI.next.y + UI.next.h) return { type: 'next' };
    if (p.x >= UI.play.x && p.x <= UI.play.x + UI.play.w && p.y >= UI.play.y && p.y <= UI.play.y + UI.play.h) return { type: 'play' };
    if (p.x >= UI.restart.x && p.x <= UI.restart.x + UI.restart.w && p.y >= UI.restart.y && p.y <= UI.restart.y + UI.restart.h) return { type: 'restart' };
    for (const card of UI.seeds) if (p.x >= card.x && p.x <= card.x + card.w && p.y >= card.y && p.y <= card.y + card.h) return { type: 'seed', crop: card.crop };
    for (const bed of BED_LAYOUT) {
      const dx = (p.x - bed.x) / 120;
      const dy = (p.y - bed.y) / 58;
      if (dx * dx + dy * dy <= 1) return { type: 'bed', bed: bed.id };
    }
    return null;
  }

  function draw(state, screen, ui) {
    const { mode, selected, hovered, muted } = ui;
    const season = SEASONS[Math.min(SEASONS.length - 1, Math.floor((state.day - 1) / 4))];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b1327'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawBackground(ctx, season);
    drawHeader(ctx, state, season);
    drawField(ctx, state, mode, hovered, season);
    drawSeedPanel(ctx, state, mode, selected);
    drawRecipeGallery(ctx, state);
    drawCenterInstructions(ctx, state, mode, selected);
    if (state.shotFinale) {
      // The finished quilt's moth hovers big in the gap between the last two rows,
      // where the route key would be — the garden itself stays fully visible.
      drawMoth(ctx, 800, 690, 2.2, true);
    } else {
      drawRouteKey(ctx);
    }
    drawWaterControls(ctx, state, mode, muted);

    if (screen === SCREEN_TITLE) {
      drawPanel(ctx, 'Sew a little weather into the earth', [
        'Plant three kinds of seed, then drag a glowing water thread.',
        'Join SPROUT → LEAFY → RIPE across adjacent beds to earn a pattern.',
        'Find all twelve before winter ends. Every day, watered crops grow.',
      ], 'PLAY THE FIRST YEAR', UI.play);
    } else if (screen === SCREEN_PAUSED) {
      drawPanel(ctx, 'Garden resting', ['The beds are quiet until you return.', 'Press Esc or P to keep tending.'], 'BACK TO THE GARDEN', UI.play, PALETTE.mint);
    } else if (screen === SCREEN_OVER) {
      if (state.shotFinale) {
        drawWinBanner(ctx, state);
      } else {
        const won = state.end === END_WIN;
        drawPanel(ctx, won ? 'QUILT COMPLETE!' : 'QUILT UNFINISHED · TRY ANOTHER PATTERN', won
          ? ['Twelve glass patterns catch the season light.', `Final score  ${state.score}  ·  ${state.totalHarvests} harvests`]
          : ['The last frost came before every pattern was found.', 'Try another pattern; the sampler is ready again.'], 'PLAY ANOTHER YEAR', UI.restart, won ? PALETTE.mint : PALETTE.gold);
      }
    }
    return { season };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, point, hitTest };
}
