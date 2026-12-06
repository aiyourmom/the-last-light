// The world: the two rooms, their hotspots, and the quest logic that
// turns a click into a step of the story. Puzzles are solved from the
// story, not by combining everything with everything: the key opens the
// chest because Bram said so, the oil fills the lamp because lamps burn
// oil, and the match lights it because that is what matches are for.
import { addItem, hasItem, removeItem } from './inventory.js';
import { bramNode } from './dialogue.js';

// Hotspots, in logical 1280x720 coordinates. `stand` is where Mira stops
// to use the hotspot; `label` is what the cursor says it is.
export const HOTSPOTS = {
  cottage: [
    { id: 'bram', label: 'Bram, the keeper', x: 715, y: 290, w: 115, h: 180, stand: 640 },
    { id: 'drawer', label: 'Drawer', x: 380, y: 280, w: 125, h: 190, stand: 470 },
    { id: 'chest', label: 'Old chest', x: 935, y: 375, w: 155, h: 95, stand: 1010 },
    { id: 'door', label: 'Door to the cliff', x: 1125, y: 170, w: 115, h: 300, stand: 1120 },
    { id: 'window', label: 'Window', x: 90, y: 60, w: 245, h: 190, stand: 220 },
  ],
  cliff: [
    { id: 'lamp', label: 'Lighthouse lamp', x: 875, y: 80, w: 130, h: 80, stand: 940 },
    { id: 'telescope', label: 'Telescope', x: 295, y: 350, w: 110, h: 122, stand: 350 },
    { id: 'door', label: 'Door to the cottage', x: 55, y: 280, w: 120, h: 192, stand: 190 },
    { id: 'sea', label: 'The bay', x: 480, y: 340, w: 360, h: 60, stand: 640 },
  ],
};

export function hotspotAt(state, x, y) {
  for (const spot of HOTSPOTS[state.scene]) {
    if (x >= spot.x && x <= spot.x + spot.w && y >= spot.y && y <= spot.y + spot.h) return spot;
  }
  return null;
}

function say(state, speaker, text, choices = null) {
  state.dialogue = { speaker, text, choices };
}

function miraSays(state, text) {
  say(state, 'Mira', text, [{ label: 'Continue', goto: null }]);
  return state.dialogue;
}

/** Talk to Bram: he remembers where the quest stands. */
function talkToBram(state) {
  // Pick the node BEFORE marking the meeting, or the intro is skipped:
  // bramNode reads metBram, and the first talk must open with bramIntro.
  const node = bramNode(state);
  state.flags.metBram = true;
  state.dialogue = node;
  return state.dialogue;
}

/**
 * What happens when Mira reaches a hotspot and uses it. The right item,
 * if Mira carries it, is used at once — walking and using answer together,
 * never making the player wait through a second step.
 */
export function interact(state, hotspotId) {
  const f = state.flags;
  switch (hotspotId) {
    case 'bram':
      return talkToBram(state);
    case 'drawer': {
      if (!f.gotKey) {
        f.gotKey = true;
        addItem(state, 'key');
        miraSays(state, 'A brass key, tucked among the charts. This must open the chest by the door.');
      } else {
        miraSays(state, 'Only old charts now — and a pencil Bram chewed to a stub.');
      }
      return state.dialogue;
    }
    case 'chest': {
      if (!f.chestOpen) {
        if (!f.gotKey) {
          miraSays(state, 'Locked tight. The brass key must fit it — Bram said it was in the drawer.');
        } else {
          f.chestOpen = true;
          miraSays(state, 'The key turns with a click. Inside: an oil can, full and heavy.');
        }
      } else if (!f.gotOil) {
        f.gotOil = true;
        addItem(state, 'oilcan');
        miraSays(state, 'Oil can taken. The lamp outside is waiting.');
      } else {
        miraSays(state, 'Empty chest — just sawdust and a smell of the sea.');
      }
      return state.dialogue;
    }
    case 'door': {
      if (state.scene === 'cottage') {
        state.scene = 'cliff';
        state.mira.x = 200;
        state.mira.y = 622;
        state.mira.targetX = 200;
        state.dialogue = null;
        state.notice = 'The lighthouse stands on the rock, its lamp dark.';
      } else {
        state.scene = 'cottage';
        state.mira.x = 1120;
        state.mira.y = 600;
        state.mira.targetX = 1120;
        state.dialogue = null;
      }
      return null;
    }
    case 'window':
      miraSays(state, 'Dusk over the bay. Somewhere out there, ships are watching for our light.');
      return state.dialogue;
    case 'lamp': {
      if (!f.lampFilled) {
        if (hasItem(state, 'oilcan')) {
          f.lampFilled = true;
          removeItem(state, 'oilcan');
          miraSays(state, 'You pour the oil in slow. The wick drinks it up, dark and ready.');
        } else {
          miraSays(state, 'The lamp is dry as bone. It needs oil — the can is in the chest, Bram said.');
        }
      } else if (!f.lampLit) {
        if (hasItem(state, 'matches')) {
          f.lampLit = true;
          state.bram.x = 240;
          state.bram.y = 622;
          state.dialogue = bramNode(state);
        } else {
          miraSays(state, 'The wick is oiled and waiting. Now a match.');
        }
      } else {
        miraSays(state, 'The lamp burns steady, throwing its light over the whole bay.');
      }
      return state.dialogue;
    }
    case 'telescope':
      miraSays(state, 'Through the glass: the whole bay, and three ships waiting for the light.');
      return state.dialogue;
    case 'sea':
      miraSays(state, 'Waves chew the rocks below. The light keeps them off the stone.');
      return state.dialogue;
    default:
      return null;
  }
}

/**
 * Try a selected inventory item on a hotspot. Returns true when the item
 * did something (or was refused with a line), false when the game should
 * fall back to the hotspot's plain interaction.
 */
export function useItemOn(state, itemId, hotspotId) {
  const f = state.flags;
  if (itemId === 'key' && hotspotId === 'chest' && !f.chestOpen) {
    interact(state, 'chest');
    return true;
  }
  if (itemId === 'oilcan' && hotspotId === 'lamp' && !f.lampFilled) {
    interact(state, 'lamp');
    return true;
  }
  if (itemId === 'matches' && hotspotId === 'lamp' && f.lampFilled && !f.lampLit) {
    interact(state, 'lamp');
    return true;
  }
  if (itemId === 'notebook') {
    miraSays(state, 'Bram’s chores, in my handwriting: key, chest, oil, lamp. In that order.');
    return true;
  }
  miraSays(state, 'That doesn’t fit here.');
  return true;
}
