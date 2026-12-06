// The dialogue script: every line the characters say, and the choices
// the player picks between. Bram remembers what the player has done —
// the node he opens with depends on the quest flags in state, so his
// words change after each step of the story.
export const DIALOGUE = {
  bramIntro: {
    speaker: 'Bram',
    text: 'Ah — Mira, my new apprentice. Dusk is coming and the lamp is dark. The coast is counting on us tonight.',
    choices: [
      { label: 'What needs doing?', goto: 'bramTask' },
      { label: 'Who are you?', goto: 'bramWho' },
      { label: "I'll get started.", goto: null },
    ],
  },
  bramTask: {
    speaker: 'Bram',
    text: 'First the brass key — in the drawer by the window. It opens the chest by the door, and the oil can is inside. Then out to the lamp.',
    choices: [{ label: 'On my way.', goto: null }],
  },
  bramWho: {
    speaker: 'Bram',
    text: "Bram, keeper of this light for forty years. You're my apprentice now — the sea doesn't wait for paperwork.",
    choices: [
      { label: 'What needs doing?', goto: 'bramTask' },
      { label: "I'll get started.", goto: null },
    ],
  },
  bramAfterKey: {
    speaker: 'Bram',
    text: 'That key opens the chest by the door. The oil can is inside — mind you don’t spill it on the rug.',
    choices: [{ label: 'To the chest.', goto: null }],
  },
  bramAfterChest: {
    speaker: 'Bram',
    text: 'Oil in hand! Take it out to the lamp on the rock, and pour it in slow. The wick drinks it up.',
    choices: [{ label: 'Out to the lamp.', goto: null }],
  },
  bramAfterOil: {
    speaker: 'Bram',
    text: 'The lamp is oiled, then. Now the match, Mira — and mind the wind. A keeper lights it first try.',
    choices: [{ label: 'Light it.', goto: null }],
  },
  bramEnding: {
    speaker: 'Bram',
    text: 'There she is. The light is back, and so is the coast. You did it, apprentice — the sea will remember your name.',
    choices: [{ label: 'See the ending.', goto: 'END' }],
  },
};

/** The node Bram opens with, chosen by how far the quest has got. */
export function bramNode(state) {
  const f = state.flags;
  if (f.lampLit) return DIALOGUE.bramEnding;
  if (f.lampFilled) return DIALOGUE.bramAfterOil;
  if (f.gotOil) return DIALOGUE.bramAfterChest;
  if (f.gotKey) return DIALOGUE.bramAfterKey;
  if (f.metBram) return DIALOGUE.bramTask;
  return DIALOGUE.bramIntro;
}

/** Follow a choice: returns the next node, null to close, or 'END'. */
export function followChoice(node, choiceIndex) {
  if (!node || !node.choices) return null;
  const choice = node.choices[choiceIndex];
  if (!choice) return null;
  if (choice.goto === null) return null;
  if (choice.goto === 'END') return 'END';
  return DIALOGUE[choice.goto] ?? null;
}
