import { CROPS } from './config.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';
import { END_NONE, END_WIN, createWorld } from './world.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const rawSeed = Number.parseInt(params.get('seed') ?? '1', 10);
const seed = Number.isFinite(rawSeed) ? rawSeed >>> 0 : 1;
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const sound = createSound();

let screen = SCREEN_TITLE;
let ui = { mode: 'plant', selected: CROPS[0].id, hovered: null };
let frameCount = 0;

function announce(message) {
  status.textContent = message;
}

function setUI(next) {
  ui = { ...ui, ...next };
}

function checkEnd() {
  if (world.state.end !== END_NONE) {
    screen = SCREEN_OVER;
    announce(world.state.end === END_WIN
      ? `Quilt complete. Score ${world.state.score}. Press R to play another year.`
      : `Quilt unfinished. Score ${world.state.score}. Press R to play another year.`);
  }
}

function start() {
  world.reset();
  screen = SCREEN_PLAY;
  ui = { ...ui, mode: 'plant', selected: CROPS[0].id, hovered: null };
  announce('The garden is open. Press W to water, then drag across adjacent beds.');
}

function restart() {
  world.reset();
  screen = SCREEN_PLAY;
  ui = { mode: 'plant', selected: CROPS[0].id, hovered: null };
  announce('A new year begins. The sampler is ready.');
}

function finishWatering() {
  if (!world.state.activeStroke) return;
  sound.stopWater();
  const result = world.finishStroke();
  if (result.stitched.length) sound.stitch();
  announce(world.state.lastMessage);
  checkEnd();
}

function nextDay() {
  finishWatering();
  if (screen !== SCREEN_PLAY) return;
  world.nextDay();
  announce(world.state.lastMessage);
  checkEnd();
}

function togglePause() {
  if (screen === SCREEN_PLAY) {
    finishWatering();
    if (screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Garden paused.');
    }
  } else if (screen === SCREEN_PAUSED) {
    screen = SCREEN_PLAY;
    announce('Back to the garden.');
  }
}

function toggleMute() {
  sound.setMuted(!sound.muted);
  announce(sound.muted ? 'Sound muted.' : 'Garden sounds enabled.');
}

const input = createInput(canvas, renderer, {
  world,
  sound,
  getScreen: () => screen,
  getUI: () => ui,
  setUI,
  start,
  restart,
  nextDay,
  resume: () => { screen = SCREEN_PLAY; announce('Back to the garden.'); },
  togglePause,
  toggleMute,
  checkEnd,
  announce,
  onWater: () => announce('One drop for this bed. Keep the thread adjacent.'),
});

function animate() {
  renderer.draw(world.state, screen, { ...ui, muted: sound.muted });
  frameCount += 1;
  if (window.__shotPaintTarget && frameCount >= window.__shotPaintTarget) window.__shotReady = true;
  requestAnimationFrame(animate);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === SCREEN_PLAY) {
    finishWatering();
    if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
  }
});

const shot = params.get('shot');
if (shot) {
  const scene = stageShot(shot, world, seed);
  screen = scene.screen;
  announce(scene.message || world.state.lastMessage);
  window.__shotReady = false;
  window.__shotPaintTarget = 2;
} else {
  announce('Rainstitch. Press Space or click PLAY THE FIRST YEAR to begin.');
}

requestAnimationFrame(animate);
