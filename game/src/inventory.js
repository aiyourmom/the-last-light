// The inventory strip: what Mira carries, drawn as little painted icons.
// The strip always holds at least two objects (a notebook and matches),
// so the game always reads as a point and click game at a glance.
export const ITEMS = {
  notebook: { name: 'Notebook', hint: 'Bram’s chores, in Mira’s handwriting.' },
  matches: { name: 'Matches', hint: 'A box of matches, dry and ready.' },
  key: { name: 'Brass key', hint: 'Warm brass, cut for the old chest.' },
  oilcan: { name: 'Oil can', hint: 'Full of lamp oil, heavy and sloshing.' },
};

export function hasItem(state, id) {
  return state.inventory.includes(id);
}

export function addItem(state, id) {
  if (!state.inventory.includes(id)) state.inventory.push(id);
}

export function removeItem(state, id) {
  state.inventory = state.inventory.filter((held) => held !== id);
  if (state.selected === id) state.selected = null;
}

/** Draw one item's icon inside a square of side `size` at (x, y). */
export function drawItemIcon(ctx, id, x, y, size) {
  const s = size;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = Math.max(2, s / 16);
  ctx.lineJoin = 'round';
  if (id === 'notebook') {
    ctx.fillStyle = '#7a4a2b';
    ctx.strokeStyle = '#4a2c17';
    roundRect(ctx, -s * 0.32, -s * 0.38, s * 0.64, s * 0.76, s * 0.06);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f3e6c8';
    ctx.fillRect(-s * 0.22, -s * 0.28, s * 0.44, s * 0.56);
    ctx.strokeStyle = '#8a6a45';
    ctx.lineWidth = Math.max(1, s / 28);
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.16, -s * 0.16 + i * s * 0.14);
      ctx.lineTo(s * 0.16, -s * 0.16 + i * s * 0.14);
      ctx.stroke();
    }
  } else if (id === 'matches') {
    ctx.fillStyle = '#b8452e';
    ctx.strokeStyle = '#6e2417';
    roundRect(ctx, -s * 0.34, -s * 0.3, s * 0.68, s * 0.6, s * 0.05);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f3e6c8';
    ctx.font = `bold ${Math.round(s * 0.28)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('M', 0, s * 0.02);
    ctx.strokeStyle = '#e8c85a';
    ctx.lineWidth = Math.max(2, s / 14);
    ctx.beginPath();
    ctx.moveTo(-s * 0.3, -s * 0.36);
    ctx.lineTo(-s * 0.12, -s * 0.36);
    ctx.moveTo(s * 0.12, -s * 0.36);
    ctx.lineTo(s * 0.3, -s * 0.36);
    ctx.stroke();
  } else if (id === 'key') {
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = Math.max(3, s / 10);
    ctx.beginPath();
    ctx.arc(-s * 0.14, -s * 0.1, s * 0.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.04, -s * 0.1);
    ctx.lineTo(s * 0.36, -s * 0.1);
    ctx.moveTo(s * 0.24, -s * 0.1);
    ctx.lineTo(s * 0.24, s * 0.08);
    ctx.moveTo(s * 0.36, -s * 0.1);
    ctx.lineTo(s * 0.36, s * 0.08);
    ctx.stroke();
  } else if (id === 'oilcan') {
    ctx.fillStyle = '#3f6d8e';
    ctx.strokeStyle = '#24445e';
    ctx.beginPath();
    ctx.moveTo(-s * 0.28, s * 0.3);
    ctx.lineTo(-s * 0.28, -s * 0.05);
    ctx.quadraticCurveTo(-s * 0.28, -s * 0.3, 0, -s * 0.3);
    ctx.quadraticCurveTo(s * 0.28, -s * 0.3, s * 0.28, -s * 0.05);
    ctx.lineTo(s * 0.28, s * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#24445e';
    ctx.beginPath();
    ctx.moveTo(s * 0.28, -s * 0.12);
    ctx.quadraticCurveTo(s * 0.48, -s * 0.22, s * 0.42, -s * 0.38);
    ctx.stroke();
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(-s * 0.08, -s * 0.42, s * 0.16, s * 0.14);
  }
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
