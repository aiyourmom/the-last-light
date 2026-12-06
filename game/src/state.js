// The game's state: one plain object the whole game reads and writes.
// Scenes are 'cottage' (the keeper's cottage at dusk) and 'cliff' (the
// lighthouse rock outside). Mira walks along each scene's floor line;
// Bram, the old keeper, remembers what the player has already done.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR = { cottage: 470, cliff: 472 };

export function createInitialState() {
  return {
    screen: 'title', // 'title' | 'play' | 'ending'
    scene: 'cottage',
    time: 0, // seconds since the game started; frozen in screenshot mode
    shotMode: false,
    showAllLabels: false, // screenshot mode: every hotspot wears its label
    muted: false,
    mira: { x: 500, y: FLOOR.cottage, targetX: 500, walking: false, face: 1, bob: 0 },
    bram: { x: 770, y: FLOOR.cottage, face: -1 },
    flags: {
      metBram: false,
      gotKey: false,
      chestOpen: false,
      gotOil: false,
      lampFilled: false,
      lampLit: false,
    },
    inventory: ['notebook', 'matches'],
    selected: null, // inventory item id the player picked up with the cursor
    dialogue: null, // { speaker, text, choices: [{label, goto}] | null }
    pending: null, // hotspot id Mira is walking toward before interacting
    notice: '', // one short objective line under the title bar
    hover: null, // { kind: 'hotspot'|'slot'|'choice'|'mute'|'start'|'restart', id }
  };
}

/** The objective line the player always sees at the top of the screen. */
export function objectiveLine(state) {
  const f = state.flags;
  if (f.lampLit) return 'The light is lit — the coast is safe tonight.';
  if (f.lampFilled) return 'The lamp is oiled. Strike a match at the lamp.';
  if (f.gotOil) return 'Carry the oil can out to the lighthouse lamp.';
  if (f.chestOpen) return 'Take the oil can from the chest.';
  if (f.gotKey) return 'Unlock the chest by the door with the brass key.';
  if (f.metBram) return 'Find the brass key in the drawer by the window.';
  return 'Talk to Bram, the lighthouse keeper.';
}
