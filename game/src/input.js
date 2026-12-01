import { CROPS } from './config.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

export function createInput(canvas, renderer, handlers) {
  let dragging = false;
  let previous = null;

  function bedAt(point) {
    const hit = renderer.hitTest(point);
    return hit?.type === 'bed' ? hit.bed : null;
  }

  function waterPointer(point) {
    const world = handlers.world;
    if (!world.state.activeStroke) return;
    const id = bedAt(point);
    if (id !== null && !world.state.activeStroke.beds.includes(id)) {
      if (world.waterBed(id)) handlers.onWater();
    }
  }

  function processPointerTravel(from, to) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const count = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 12));
    for (let index = 1; index <= count; index += 1) {
      waterPointer({ x: from.x + dx * index / count, y: from.y + dy * index / count });
      if (!handlers.world.state.activeStroke) break;
    }
  }

  function activateAt(point) {
    const screen = handlers.getScreen();
    const hit = renderer.hitTest(point);
    if (!hit) return;
    handlers.sound.wake();
    if (screen === SCREEN_TITLE) {
      if (hit.type === 'play') handlers.start();
      return;
    }
    if (screen === SCREEN_OVER) {
      if (hit.type === 'restart') handlers.restart();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      if (hit.type === 'play') handlers.resume();
      return;
    }
    if (hit.type === 'seed') {
      handlers.setUI({ mode: 'plant', selected: hit.crop });
      return;
    }
    if (hit.type === 'next') {
      handlers.nextDay();
      return;
    }
    if (hit.type !== 'bed') return;
    const { mode, selected } = handlers.getUI();
    if (mode === 'plant') {
      const changed = handlers.world.plant(hit.bed, selected);
      if (changed) {
        handlers.sound.pluck();
        handlers.announce(handlers.world.state.lastMessage);
      }
    } else if (mode === 'harvest') {
      const changed = handlers.world.harvest(hit.bed);
      if (changed) {
        handlers.sound.harvest();
        handlers.announce(handlers.world.state.lastMessage);
      }
    } else if (mode === 'water') {
      dragging = handlers.world.beginStroke(hit.bed);
      if (dragging) {
        handlers.sound.startWater();
        handlers.announce('Water thread started. Continue only to an adjacent bed, then release to sew.');
      }
    }
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const point = renderer.point(event);
    previous = point;
    activateAt(point);
    if (dragging) {
      try { canvas.setPointerCapture(event.pointerId); } catch { /* Pointer capture is optional. */ }
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    const point = renderer.point(event);
    const hovered = bedAt(point);
    handlers.setUI({ hovered });
    if (dragging && previous) processPointerTravel(previous, point);
    previous = point;
  });

  function releasePointer() {
    if (dragging) {
      dragging = false;
      handlers.sound.stopWater();
      const result = handlers.world.finishStroke();
      if (result.stitched.length) {
        handlers.sound.stitch();
        handlers.announce(handlers.world.state.lastMessage);
      } else if (result.repeated.length) {
        handlers.announce(handlers.world.state.lastMessage);
      }
      handlers.checkEnd();
    }
    previous = null;
  }

  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);

  window.addEventListener('keydown', (event) => {
    const screen = handlers.getScreen();
    if (event.code === 'KeyR') {
      event.preventDefault();
      handlers.restart();
      return;
    }
    if (event.code === 'KeyM') {
      event.preventDefault();
      handlers.toggleMute();
      return;
    }
    if (event.code === 'Escape' || event.code === 'KeyP') {
      event.preventDefault();
      if (!event.repeat) handlers.togglePause();
      return;
    }
    if (event.code === 'Space') {
      event.preventDefault();
      if (screen === SCREEN_TITLE) handlers.start();
      else if (screen === SCREEN_PAUSED) handlers.resume();
      else if (screen === SCREEN_PLAY) {
        releasePointer();
        handlers.nextDay();
      }
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (/^Digit[1-3]$/.test(event.code)) {
      const crop = CROPS[Number(event.code.slice(-1)) - 1];
      handlers.setUI({ mode: 'plant', selected: crop.id });
      event.preventDefault();
    } else if (event.code === 'KeyW') {
      handlers.setUI({ mode: 'water' });
      event.preventDefault();
    } else if (event.code === 'KeyH') {
      handlers.setUI({ mode: 'harvest' });
      event.preventDefault();
    }
  });

  return { releasePointer };
}
