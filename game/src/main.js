// The Last Light — a point and click game about Mira, apprentice keeper
// of a lighthouse, lighting the lamp before dark. Vanilla canvas, no
// libraries, no network: every file the page loads lives under game/.
// Serve it with `node serve.ts`, then open http://localhost:8080.
// Screenshots: ?shot=start|dialogue|puzzle|ending renders one fixed
// moment of the real game, deterministically.
import { createInitialState, VIEW_W, VIEW_H, FLOOR } from './state.js';
import { draw } from './render.js';
import { handleClick, hitTest, toLogical, updateWalk } from './input.js';
import { stageShot } from './shots.js';
import {
  unlockAudio, setMuted, isMuted, playClick, playStep,
  playPickup, playSuccess, playDoor,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const state = createInitialState();
let lastTime = performance.now();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  // stageShot returns the screen for the scene — 'play' for the four
  // play scenes, 'ending' for the finale shot's true ending screen.
  state.screen = stageShot(shot, state);
  status.textContent = `The Last Light — screenshot scene ${shot}.`;
}

function setStatus(text) {
  status.textContent = text;
}

function cursorForHover() {
  if (!state.hover) return 'default';
  if (state.hover.kind === 'hotspot') return 'pointer';
  if (state.hover.kind === 'slot') return 'pointer';
  if (state.hover.kind === 'choice') return 'pointer';
  if (state.hover.kind === 'start' || state.hover.kind === 'restart') return 'pointer';
  if (state.hover.kind === 'mute') return 'pointer';
  return 'default';
}

const hooks = {
  onMuteToggle() {
    setMuted(!isMuted());
    state.muted = isMuted();
    playClick();
  },
  onStart() {
    unlockAudio();
    state.screen = 'play';
    playClick();
    setStatus('The cottage at dusk. Talk to Bram, the lighthouse keeper.');
  },
  onRestart() {
    const muted = state.muted;
    const fresh = createInitialState();
    fresh.muted = muted;
    for (const key of Object.keys(fresh)) state[key] = fresh[key];
    state.screen = 'play';
    playClick();
    setStatus('A new evening begins.');
  },
  onEnding() {
    playSuccess();
    setStatus('The light is lit. The coast is safe tonight.');
  },
  onChoice() {
    playClick();
  },
  onDialogueClose() {
    playClick();
  },
  onSelect(selected) {
    playClick();
    if (selected) setStatus(`Holding the ${selected}. Click something to try it on.`);
  },
  onWalk() {
    unlockAudio();
  },
  onStep() {
    playStep();
  },
  onUse() {
    playPickup();
  },
  onInteract() {
    playClick();
  },
  onProgress() {
    playPickup();
  },
  onLampLit() {
    playSuccess();
    setStatus('The lamp is lit!');
  },
};

canvas.addEventListener('pointermove', (event) => {
  const pos = toLogical(canvas, event.clientX, event.clientY);
  state.hoverX = pos.x;
  state.hoverY = pos.y;
  state.hover = state.screen === 'play' || state.screen === 'title' || state.screen === 'ending'
    ? hitTest(state, pos.x, pos.y)
    : null;
  canvas.style.cursor = cursorForHover();
});

canvas.addEventListener('pointerdown', (event) => {
  const pos = toLogical(canvas, event.clientX, event.clientY);
  state.hoverX = pos.x;
  state.hoverY = pos.y;
  handleClick(state, pos.x, pos.y, hooks);
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.dialogue) {
    state.dialogue = null;
    playClick();
  }
  if (event.key === 'm' || event.key === 'M') {
    hooks.onMuteToggle();
  }
});

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!state.shotMode) {
    state.time += dt;
    if (state.screen === 'play') updateWalk(state, dt, hooks);
  }
  draw(ctx, state);
  // Test hooks for the local Playwright playtest (never used by the game).
  window.__lastlight = state;
  window.__shotReady = true;
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
