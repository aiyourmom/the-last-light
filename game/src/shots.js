// The screenshot scenes behind ?shot=start|dialogue|puzzle|ending|finale.
// Each one sets the real game state to a fixed, deterministic moment —
// the same state a player reaches by playing — and freezes the clock,
// so the frame is what a short game really looks like and the same
// shot always gives the same frame. `finale` is the true ending screen
// ("The light is lit." + Play again); `ending` is the dialogue just
// before it, Bram's last line with "See the ending." as the choice.
import { createInitialState, FLOOR } from './state.js';
import { DIALOGUE } from './dialogue.js';
import { addItem } from './inventory.js';

/**
 * Set `state` to the named scene (start, dialogue, puzzle, ending or
 * finale; any other name is start) and return the screen to draw over it.
 */
export function stageShot(name, state) {
  const fresh = createInitialState();
  fresh.shotMode = true;
  fresh.showAllLabels = true;
  fresh.screen = 'play';
  fresh.time = 3.0; // frozen clock: the beam, the waves, the gulls hold still
  if (name === 'dialogue') {
    fresh.flags.metBram = true;
    fresh.mira.x = 660;
    fresh.mira.y = FLOOR.cottage;
    fresh.mira.targetX = 660;
    fresh.mira.face = -1;
    fresh.dialogue = DIALOGUE.bramTask;
  } else if (name === 'puzzle') {
    fresh.flags.metBram = true;
    fresh.flags.gotKey = true;
    fresh.flags.chestOpen = true;
    fresh.flags.gotOil = true;
    addItem(fresh, 'key');
    addItem(fresh, 'oilcan');
    // Mira stands left of the chest (x 880), facing it: at x 1000 her
    // sprite covered the "Old chest" label (label box y 405-431, x 960-1065).
    fresh.mira.x = 880;
    fresh.mira.y = FLOOR.cottage;
    fresh.mira.targetX = 880;
    fresh.mira.face = 1;
    fresh.dialogue = {
      speaker: 'Mira',
      text: 'Oil can taken. The lamp outside is waiting — and the dark is coming on fast.',
      choices: [{ label: 'Continue', goto: null }],
    };
  } else if (name === 'ending') {
    fresh.scene = 'cliff';
    fresh.flags.metBram = true;
    fresh.flags.gotKey = true;
    fresh.flags.chestOpen = true;
    fresh.flags.gotOil = true;
    fresh.flags.lampFilled = true;
    fresh.flags.lampLit = true;
    fresh.mira.x = 900;
    fresh.mira.y = FLOOR.cliff;
    fresh.mira.targetX = 900;
    fresh.mira.face = 1;
    fresh.bram.x = 240;
    fresh.bram.y = FLOOR.cliff;
    fresh.dialogue = DIALOGUE.bramEnding;
  } else if (name === 'finale') {
    // The real ending screen: the cliff at night, the lamp lit, the
    // beam sweeping the bay — "The light is lit." with Play again.
    // No dialogue box on this screen; the ending overlay is the shot.
    fresh.scene = 'cliff';
    fresh.screen = 'ending';
    fresh.flags.metBram = true;
    fresh.flags.gotKey = true;
    fresh.flags.chestOpen = true;
    fresh.flags.gotOil = true;
    fresh.flags.lampFilled = true;
    fresh.flags.lampLit = true;
    fresh.mira.x = 900;
    fresh.mira.y = FLOOR.cliff;
    fresh.mira.targetX = 900;
    fresh.mira.face = 1;
    fresh.bram.x = 240;
    fresh.bram.y = FLOOR.cliff;
    fresh.dialogue = null;
  } else {
    // start: the cover — the cottage at dusk, Mira mid-room, Bram's
    // first line on screen, the pack holding notebook and matches.
    fresh.mira.x = 520;
    fresh.mira.y = FLOOR.cottage;
    fresh.mira.targetX = 520;
    fresh.mira.face = -1;
    fresh.dialogue = DIALOGUE.bramIntro;
  }
  // Copy the staged state into the live one, field by field.
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  return state.screen;
}
