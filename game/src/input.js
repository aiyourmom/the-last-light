// Pointer input: hover (what the cursor says answers back) and clicks
// (walk, talk, use, pick up). All hit-testing is in the game's logical
// 1280x720 coordinates, converted from the canvas on screen.
import { VIEW_W, VIEW_H, FLOOR } from './state.js';
import { hotspotAt, interact, useItemOn } from './world.js';
import { followChoice } from './dialogue.js';
import { ITEMS } from './inventory.js';
import { layout } from './render.js';

export function toLogical(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW_W,
    y: ((clientY - rect.top) / rect.height) * VIEW_H,
  };
}

/** Where the clickable things are, shared by hover and click handling. */
export function hitTest(state, x, y) {
  const L = layout(state);
  if (x >= L.mute.x && x <= L.mute.x + L.mute.w && y >= L.mute.y && y <= L.mute.y + L.mute.h) {
    return { kind: 'mute', id: 'mute' };
  }
  if (state.screen === 'title') {
    if (x >= L.startBtn.x && x <= L.startBtn.x + L.startBtn.w && y >= L.startBtn.y && y <= L.startBtn.y + L.startBtn.h) {
      return { kind: 'start', id: 'start' };
    }
    return null;
  }
  if (state.screen === 'ending') {
    if (x >= L.restartBtn.x && x <= L.restartBtn.x + L.restartBtn.w && y >= L.restartBtn.y && y <= L.restartBtn.y + L.restartBtn.h) {
      return { kind: 'restart', id: 'restart' };
    }
    return null;
  }
  if (state.dialogue && state.dialogue.choices) {
    for (let i = 0; i < L.choiceRects.length; i += 1) {
      const r = L.choiceRects[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { kind: 'choice', id: String(i) };
    }
  }
  for (let i = 0; i < L.slotRects.length; i += 1) {
    const r = L.slotRects[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { kind: 'slot', id: state.inventory[i] };
  }
  const spot = hotspotAt(state, x, y);
  if (spot) return { kind: 'hotspot', id: spot.id };
  return null;
}

/** The cursor label for whatever is under the pointer, if anything. */
export function hoverLabel(state) {
  const h = state.hover;
  if (!h) return '';
  if (h.kind === 'hotspot') {
    const spot = hotspotAt(state, state.hoverX, state.hoverY);
    return spot ? spot.label : '';
  }
  if (h.kind === 'slot') return ITEMS[h.id] ? ITEMS[h.id].name : '';
  if (h.kind === 'choice') return '';
  return '';
}

/**
 * Handle a click at logical (x, y). `hooks` lets main.js react to what
 * happened (sounds, status text, screen changes) without input.js
 * knowing about the canvas or the audio.
 */
export function handleClick(state, x, y, hooks) {
  const hit = hitTest(state, x, y);
  if (hit && hit.kind === 'mute') {
    hooks.onMuteToggle();
    return;
  }
  if (state.screen === 'title') {
    if (hit && hit.kind === 'start') {
      hooks.onStart();
    }
    return;
  }
  if (state.screen === 'ending') {
    if (hit && hit.kind === 'restart') hooks.onRestart();
    return;
  }
  if (state.dialogue && state.dialogue.choices && hit && hit.kind === 'choice') {
    const next = followChoice(state.dialogue, Number(hit.id));
    hooks.onChoice();
    if (next === 'END') {
      state.dialogue = null;
      state.screen = 'ending';
      hooks.onEnding();
    } else {
      state.dialogue = next;
      if (next === null) hooks.onDialogueClose();
    }
    return;
  }
  if (hit && hit.kind === 'slot') {
    state.selected = state.selected === hit.id ? null : hit.id;
    hooks.onSelect(state.selected);
    return;
  }
  if (state.dialogue) {
    // A click outside the choices while a line is showing dismisses it,
    // unless it was on the inventory strip (handled above).
    if (!hit || hit.kind === 'hotspot') {
      state.dialogue = null;
      hooks.onDialogueClose();
    }
    return;
  }
  if (hit && hit.kind === 'hotspot') {
    const spot = hotspotAt(state, x, y);
    state.pending = { hotspotId: spot.id, useItem: state.selected };
    state.mira.targetX = spot.stand;
    state.mira.walking = true;
    hooks.onWalk();
    return;
  }
  // Clicked the floor: walk there. Mira stays on her scene's floor line.
  state.pending = null;
  state.mira.targetX = Math.max(40, Math.min(VIEW_W - 40, x));
  state.mira.walking = true;
  hooks.onWalk();
}

/** Walk Mira toward her target; run the pending interaction on arrival. */
export function updateWalk(state, dt, hooks) {
  const mira = state.mira;
  if (!mira.walking) return;
  const speed = 280;
  const dx = mira.targetX - mira.x;
  const step = speed * dt;
  if (Math.abs(dx) <= step) {
    mira.x = mira.targetX;
    mira.walking = false;
    mira.bob = 0;
    if (state.pending) {
      const pending = state.pending;
      state.pending = null;
      arriveAtHotspot(state, pending, hooks);
    }
    return;
  }
  mira.face = dx > 0 ? 1 : -1;
  mira.x += Math.sign(dx) * step;
  mira.bob += dt * 12;
  if (Math.floor(mira.bob) % 2 === 0 && Math.abs(dx) > step * 2) hooks.onStep();
}

function arriveAtHotspot(state, pending, hooks) {
  const before = JSON.stringify(state.flags);
  if (pending.useItem) {
    const used = useItemOn(state, pending.useItem, pending.hotspotId);
    if (used) {
      state.selected = null;
      hooks.onUse(pending.hotspotId);
      return;
    }
  }
  const wasLampLit = state.flags.lampLit;
  interact(state, pending.hotspotId);
  if (state.flags.lampLit && !wasLampLit) hooks.onLampLit();
  else if (JSON.stringify(state.flags) !== before) hooks.onProgress();
  else hooks.onInteract(pending.hotspotId);
}

export { FLOOR };
