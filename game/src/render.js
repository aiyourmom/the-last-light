// Painting: every pixel of the game is drawn here on one canvas — the
// two rooms, the two characters, the hotspot glow, the dialogue box and
// the inventory strip. No images are loaded; the art is code.
import { VIEW_W, VIEW_H, FLOOR, objectiveLine } from './state.js';
import { HOTSPOTS } from './world.js';
import { ITEMS, drawItemIcon } from './inventory.js';

// Fixed stars and gulls, so every frame (and every screenshot) agrees.
const STARS = [
  [120, 70], [260, 45], [420, 90], [560, 55], [700, 80], [860, 50],
  [1020, 75], [1150, 55], [180, 140], [480, 130], [760, 140], [1080, 140],
  [330, 170], [640, 165], [940, 165], [90, 210], [1220, 200],
];
const GULLS = [
  [300, 150], [340, 132], [520, 110], [700, 150], [740, 128],
];

/** Rects of the clickable UI, shared by drawing and hit-testing. */
export function layout(state) {
  const slots = [];
  const n = state.inventory.length;
  const slotW = 64;
  const slotH = 44;
  const gap = 10;
  const totalW = n * slotW + (n - 1) * gap;
  let x = Math.round((VIEW_W - totalW) / 2);
  for (let i = 0; i < n; i += 1) {
    slots.push({ x, y: 668, w: slotW, h: slotH });
    x += slotW + gap;
  }
  const choices = [];
  if (state.dialogue && state.dialogue.choices) {
    const count = state.dialogue.choices.length;
    const bw = Math.floor((1100 - 40 - (count - 1) * 12) / count);
    let cx = 110;
    for (let i = 0; i < count; i += 1) {
      choices.push({ x: cx, y: 596, w: bw, h: 44 });
      cx += bw + 12;
    }
  }
  return {
    mute: { x: 1218, y: 14, w: 48, h: 36 },
    startBtn: { x: 490, y: 520, w: 300, h: 64 },
    restartBtn: { x: 490, y: 560, w: 300, h: 64 },
    dialogBox: { x: 90, y: 468, w: 1100, h: 184 },
    choiceRects: choices,
    slotRects: slots,
    strip: { x: 0, y: 660, w: VIEW_W, h: 60 },
  };
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(trial).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function duskSky(ctx, x, y, w, h, night) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  if (night) {
    g.addColorStop(0, '#1b1e3a');
    g.addColorStop(0.55, '#3a2f5e');
    g.addColorStop(1, '#7a4a6e');
  } else {
    g.addColorStop(0, '#f7b267');
    g.addColorStop(0.45, '#e07a5f');
    g.addColorStop(0.8, '#6d597a');
    g.addColorStop(1, '#2d3047');
  }
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

function drawSea(ctx, x, y, w, h, t) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#e07a5f');
  g.addColorStop(0.4, '#7a5a7a');
  g.addColorStop(1, '#2e5a6b');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(247, 220, 180, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    const yy = y + 14 + i * 18;
    ctx.beginPath();
    for (let xx = x; xx <= x + w; xx += 20) {
      const yOff = Math.sin((xx + t * 30 + i * 70) * 0.02) * 3;
      if (xx === x) ctx.moveTo(xx, yy + yOff);
      else ctx.lineTo(xx, yy + yOff);
    }
    ctx.stroke();
  }
  // A low sun melting into the water.
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath();
  ctx.arc(x + w * 0.62, y + h * 0.42, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 160, 0.35)';
  ctx.fillRect(x + w * 0.62 - 4, y + h * 0.42, 8, h * 0.5);
}

function drawGulls(ctx, t) {
  ctx.strokeStyle = 'rgba(40, 30, 50, 0.8)';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const [gx, gy] of GULLS) {
    const flap = Math.sin(t * 2 + gx) * 3;
    const x = gx + Math.sin(t * 0.3 + gx) * 8;
    ctx.beginPath();
    ctx.moveTo(x - 12, gy + flap);
    ctx.quadraticCurveTo(x - 4, gy - 5 - flap, x, gy);
    ctx.quadraticCurveTo(x + 4, gy - 5 - flap, x + 12, gy + flap);
    ctx.stroke();
  }
}

function drawStars(ctx, alpha) {
  ctx.fillStyle = `rgba(255, 244, 200, ${alpha})`;
  for (const [sx, sy] of STARS) {
    ctx.beginPath();
    ctx.arc(sx, sy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Mira, the apprentice: teal coat, red scarf, dark bun — reads by silhouette. */
export function drawMira(ctx, x, y, face, bob, walking) {
  const lift = walking ? Math.abs(Math.sin(bob)) * 4 : 0;
  ctx.save();
  ctx.translate(x, y - lift);
  ctx.scale(face, 1);
  // Legs and boots.
  ctx.fillStyle = '#2b2b33';
  ctx.fillRect(-9, -34, 7, 30);
  ctx.fillRect(2, -34, 7, 30);
  ctx.fillStyle = '#4a2c17';
  ctx.fillRect(-11, -6, 11, 6);
  ctx.fillRect(0, -6, 11, 6);
  // Teal coat.
  ctx.fillStyle = '#2a7f7f';
  ctx.beginPath();
  ctx.moveTo(-16, -78);
  ctx.quadraticCurveTo(-20, -40, -14, -32);
  ctx.lineTo(14, -32);
  ctx.quadraticCurveTo(20, -40, 16, -78);
  ctx.quadraticCurveTo(0, -86, -16, -78);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1f5f5f';
  ctx.fillRect(-2, -76, 4, 42);
  // Red scarf, fluttering.
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(-12, -76);
  ctx.quadraticCurveTo(0, -84, 12, -76);
  ctx.lineTo(10, -68);
  ctx.quadraticCurveTo(0, -74, -10, -68);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8, -72);
  ctx.quadraticCurveTo(22, -66 + Math.sin(bob * 0.5) * 2, 30, -70);
  ctx.lineTo(28, -62);
  ctx.quadraticCurveTo(16, -60, 8, -64);
  ctx.closePath();
  ctx.fill();
  // Arms.
  ctx.fillStyle = '#2a7f7f';
  const swing = walking ? Math.sin(bob) * 6 : 0;
  ctx.beginPath();
  ctx.moveTo(-14, -72);
  ctx.quadraticCurveTo(-24, -58 + swing, -20, -44 + swing);
  ctx.lineTo(-12, -46);
  ctx.quadraticCurveTo(-14, -60, -10, -70);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, -72);
  ctx.quadraticCurveTo(24, -58 - swing, 20, -44 - swing);
  ctx.lineTo(12, -46);
  ctx.quadraticCurveTo(14, -60, 10, -70);
  ctx.closePath();
  ctx.fill();
  // Head and bun.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -92, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3b2a1e';
  ctx.beginPath();
  ctx.arc(-1, -96, 13, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-8, -106, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b2b33';
  ctx.beginPath();
  ctx.arc(8, -93, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Bram, the old keeper: navy coat, grey beard, flat cap, slightly stooped. */
export function drawBram(ctx, x, y, face) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face, 1);
  ctx.fillStyle = '#23232b';
  ctx.fillRect(-10, -30, 8, 26);
  ctx.fillRect(2, -30, 8, 26);
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(-12, -5, 12, 5);
  ctx.fillRect(0, -5, 12, 5);
  // Navy coat, stooped.
  ctx.fillStyle = '#2e4057';
  ctx.beginPath();
  ctx.moveTo(-18, -72);
  ctx.quadraticCurveTo(-24, -36, -16, -28);
  ctx.lineTo(16, -28);
  ctx.quadraticCurveTo(22, -38, 18, -70);
  ctx.quadraticCurveTo(8, -80, 0, -78);
  ctx.quadraticCurveTo(-10, -80, -18, -72);
  ctx.closePath();
  ctx.fill();
  // Arms, one hand on a walking stick.
  ctx.fillStyle = '#2e4057';
  ctx.beginPath();
  ctx.moveTo(14, -68);
  ctx.quadraticCurveTo(26, -52, 22, -38);
  ctx.lineTo(14, -40);
  ctx.quadraticCurveTo(16, -56, 10, -66);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(22, -44);
  ctx.lineTo(24, 0);
  ctx.stroke();
  // Head, beard, cap.
  ctx.fillStyle = '#d9a986';
  ctx.beginPath();
  ctx.arc(0, -88, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d8d8d8';
  ctx.beginPath();
  ctx.moveTo(-12, -86);
  ctx.quadraticCurveTo(-10, -66, 0, -64);
  ctx.quadraticCurveTo(11, -66, 12, -86);
  ctx.quadraticCurveTo(6, -78, 0, -78);
  ctx.quadraticCurveTo(-6, -78, -12, -86);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a3b2a';
  ctx.beginPath();
  ctx.moveTo(-14, -94);
  ctx.quadraticCurveTo(0, -106, 14, -94);
  ctx.lineTo(14, -98);
  ctx.quadraticCurveTo(0, -108, -14, -98);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-14, -96, 30, 4);
  ctx.fillStyle = '#2b2b33';
  ctx.beginPath();
  ctx.arc(7, -90, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCottage(ctx, state, t) {
  const f = state.flags;
  // Wooden plank walls.
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(0, 0, VIEW_W, 470);
  ctx.fillStyle = '#7d5a3a';
  for (let y = 0; y < 470; y += 56) ctx.fillRect(0, y, VIEW_W, 26);
  ctx.strokeStyle = 'rgba(60, 35, 15, 0.5)';
  ctx.lineWidth = 2;
  for (let y = 56; y < 470; y += 56) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  // Window with the dusk and the lighthouse beyond.
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(82, 52, 261, 206);
  duskSky(ctx, 90, 60, 245, 190, false);
  drawSea(ctx, 90, 195, 245, 55, t);
  ctx.fillStyle = '#2d3047';
  ctx.fillRect(300, 150, 14, 45);
  ctx.fillRect(294, 138, 26, 12);
  ctx.fillStyle = '#ffd9a0';
  ctx.fillRect(298, 142, 18, 6);
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 8;
  ctx.strokeRect(90, 60, 245, 190);
  ctx.beginPath();
  ctx.moveTo(212, 60);
  ctx.lineTo(212, 250);
  ctx.moveTo(90, 155);
  ctx.lineTo(335, 155);
  ctx.stroke();
  // Rug.
  ctx.fillStyle = '#8e3b2f';
  ctx.beginPath();
  ctx.ellipse(640, 466, 270, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8c85a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(640, 466, 240, 16, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Table with charts.
  ctx.fillStyle = '#4a2c17';
  ctx.fillRect(820, 380, 110, 12);
  ctx.fillRect(830, 392, 10, 78);
  ctx.fillRect(910, 392, 10, 78);
  ctx.fillStyle = '#f3e6c8';
  ctx.fillRect(832, 368, 86, 14);
  ctx.strokeStyle = '#8a6a45';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(840, 375);
  ctx.lineTo(908, 375);
  ctx.stroke();
  // Drawer cabinet by the window.
  ctx.fillStyle = '#5a3d26';
  ctx.fillRect(380, 280, 125, 190);
  ctx.fillStyle = '#6b4a2f';
  for (let i = 0; i < 3; i += 1) {
    ctx.fillRect(390, 290 + i * 60, 105, 52);
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 2;
    ctx.strokeRect(390, 290 + i * 60, 105, 52);
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(442, 316 + i * 60, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b4a2f';
  }
  if (f.gotKey) {
    // The top drawer hangs open now, empty.
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(390, 290, 105, 52);
  }
  // The old chest by the door.
  ctx.fillStyle = '#4a2c17';
  ctx.fillRect(935, 390, 155, 80);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(935, 390, 155, 22);
  if (f.chestOpen) {
    ctx.save();
    ctx.translate(935, 390);
    ctx.rotate(-0.5);
    ctx.fillStyle = '#7d5a3a';
    ctx.fillRect(0, -24, 155, 20);
    ctx.restore();
    ctx.fillStyle = '#ffd9a0';
    ctx.fillRect(945, 396, 135, 10);
  } else {
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(1002, 400, 18, 12);
  }
  ctx.strokeStyle = '#2e1c0e';
  ctx.lineWidth = 3;
  ctx.strokeRect(935, 390, 155, 80);
  // Door to the cliff.
  ctx.fillStyle = '#4a2c17';
  ctx.fillRect(1125, 170, 115, 300);
  ctx.fillStyle = '#5a3d26';
  ctx.fillRect(1135, 180, 95, 290);
  ctx.strokeStyle = '#2e1c0e';
  ctx.lineWidth = 2;
  ctx.strokeRect(1145, 195, 75, 120);
  ctx.strokeRect(1145, 330, 75, 125);
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(1215, 345, 6, 0, Math.PI * 2);
  ctx.fill();
  // Hanging lantern, swaying gently.
  const sway = Math.sin(t * 0.8) * 4;
  ctx.strokeStyle = '#2e1c0e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(560, 0);
  ctx.lineTo(560 + sway, 96);
  ctx.stroke();
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath();
  ctx.arc(560 + sway, 112, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 160, 0.18)';
  ctx.beginPath();
  ctx.arc(560 + sway, 112, 60, 0, Math.PI * 2);
  ctx.fill();
  // Shelf with jars.
  ctx.fillStyle = '#4a2c17';
  ctx.fillRect(1050, 110, 150, 10);
  ctx.fillStyle = '#7a8a99';
  ctx.fillRect(1070, 78, 26, 32);
  ctx.fillRect(1110, 82, 22, 28);
  ctx.fillStyle = '#5a7a4a';
  ctx.fillRect(1150, 76, 28, 34);
  // Floor.
  ctx.fillStyle = '#5a3d26';
  ctx.fillRect(0, 470, VIEW_W, 190);
  ctx.strokeStyle = 'rgba(40, 22, 8, 0.6)';
  ctx.lineWidth = 2;
  for (let x = 0; x < VIEW_W; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, 470);
    ctx.lineTo(x - 24, 660);
    ctx.stroke();
  }
  drawBram(ctx, state.bram.x, state.bram.y, state.bram.face);
  drawMira(ctx, state.mira.x, state.mira.y, state.mira.face, state.mira.bob, state.mira.walking);
}

function drawCliff(ctx, state, t) {
  const f = state.flags;
  const night = f.lampLit;
  duskSky(ctx, 0, 0, VIEW_W, 360, night);
  if (night) drawStars(ctx, 0.9);
  else drawStars(ctx, 0.25);
  drawSea(ctx, 0, 340, VIEW_W, 60, t);
  drawGulls(ctx, t);
  // The lighthouse tower.
  ctx.fillStyle = '#e8ddd0';
  ctx.beginPath();
  ctx.moveTo(880, 472);
  ctx.lineTo(900, 150);
  ctx.lineTo(1000, 150);
  ctx.lineTo(1020, 472);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(888, 360);
  ctx.lineTo(1012, 360);
  ctx.lineTo(1004, 300);
  ctx.lineTo(896, 300);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(892, 250);
  ctx.lineTo(1008, 250);
  ctx.lineTo(1002, 200);
  ctx.lineTo(898, 200);
  ctx.closePath();
  ctx.fill();
  // Lamp room.
  ctx.fillStyle = '#2e4057';
  ctx.fillRect(872, 88, 136, 62);
  ctx.fillStyle = f.lampLit ? '#ffe9a8' : f.lampFilled ? '#8a7a4a' : '#3a4a5a';
  ctx.fillRect(884, 96, 112, 46);
  ctx.fillStyle = '#2e4057';
  ctx.beginPath();
  ctx.moveTo(872, 88);
  ctx.lineTo(940, 66);
  ctx.lineTo(1008, 88);
  ctx.closePath();
  ctx.fill();
  if (f.lampLit) {
    // The beam sweeps the sea.
    const angle = Math.sin(t * 0.45) * 0.5;
    ctx.save();
    ctx.translate(940, 120);
    ctx.rotate(angle);
    const beam = ctx.createLinearGradient(0, 0, -420, 0);
    beam.addColorStop(0, 'rgba(255, 233, 168, 0.75)');
    beam.addColorStop(1, 'rgba(255, 233, 168, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(-420, -90);
    ctx.lineTo(-420, 90);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255, 233, 168, 0.25)';
    ctx.beginPath();
    ctx.arc(940, 120, 70, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rocky ground.
  ctx.fillStyle = '#4a4038';
  ctx.beginPath();
  ctx.moveTo(0, 380);
  ctx.lineTo(240, 400);
  ctx.lineTo(480, 385);
  ctx.lineTo(760, 410);
  ctx.lineTo(1080, 395);
  ctx.lineTo(VIEW_W, 405);
  ctx.lineTo(VIEW_W, 472);
  ctx.lineTo(0, 472);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a5048';
  ctx.beginPath();
  ctx.ellipse(180, 462, 90, 16, 0, 0, Math.PI * 2);
  ctx.ellipse(1120, 464, 110, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20, 16, 12, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 420);
  ctx.lineTo(VIEW_W, 430);
  ctx.stroke();
  // Cottage door on the cliff side.
  ctx.fillStyle = '#4a2c17';
  ctx.fillRect(55, 280, 120, 192);
  ctx.fillStyle = '#5a3d26';
  ctx.fillRect(65, 290, 100, 182);
  ctx.strokeStyle = '#2e1c0e';
  ctx.lineWidth = 2;
  ctx.strokeRect(75, 305, 80, 85);
  ctx.strokeRect(75, 400, 80, 62);
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(150, 410, 6, 0, Math.PI * 2);
  ctx.fill();
  // Telescope on its tripod.
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(350, 472);
  ctx.lineTo(330, 410);
  ctx.moveTo(350, 472);
  ctx.lineTo(370, 410);
  ctx.moveTo(350, 472);
  ctx.lineTo(350, 410);
  ctx.stroke();
  ctx.fillStyle = '#8a7a3a';
  ctx.save();
  ctx.translate(350, 400);
  ctx.rotate(-0.35);
  ctx.fillRect(-70, -12, 140, 24);
  ctx.fillStyle = '#2e4057';
  ctx.fillRect(58, -14, 16, 28);
  ctx.restore();
  if (f.lampLit) drawBram(ctx, state.bram.x, state.bram.y, 1);
  drawMira(ctx, state.mira.x, state.mira.y, state.mira.face, state.mira.bob, state.mira.walking);
}

function drawHotspotMarkers(ctx, state, t) {
  const pulse = 0.7 + Math.sin(t * 3) * 0.3;
  for (const spot of HOTSPOTS[state.scene]) {
    const cx = spot.x + spot.w / 2;
    const cy = spot.y + 14;
    const hovered = state.hover && state.hover.kind === 'hotspot' && state.hover.id === spot.id;
    const showLabel = state.showAllLabels || hovered;
    ctx.save();
    ctx.globalAlpha = hovered ? 1 : 0.75 * pulse;
    ctx.fillStyle = '#ffd76a';
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, hovered ? 10 : 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    if (showLabel) {
      ctx.font = 'bold 17px Georgia, serif';
      const w = ctx.measureText(spot.label).width + 20;
      const lx = Math.max(8, Math.min(VIEW_W - w - 8, cx - w / 2));
      const ly = cy + 16;
      ctx.fillStyle = 'rgba(20, 14, 10, 0.88)';
      roundRectPath(ctx, lx, ly, w, 26, 8);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(spot.label, lx + w / 2, ly + 14);
    }
  }
}

function drawInventoryStrip(ctx, state) {
  const L = layout(state);
  ctx.fillStyle = 'rgba(28, 18, 10, 0.92)';
  ctx.fillRect(L.strip.x, L.strip.y, L.strip.w, L.strip.h);
  ctx.fillStyle = '#8a6a45';
  ctx.fillRect(L.strip.x, L.strip.y, L.strip.w, 2);
  ctx.fillStyle = '#e8c85a';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Pack:', 90, L.strip.y + 30);
  for (let i = 0; i < L.slotRects.length; i += 1) {
    const r = L.slotRects[i];
    const id = state.inventory[i];
    const selected = state.selected === id;
    const hovered = state.hover && state.hover.kind === 'slot' && state.hover.id === id;
    ctx.fillStyle = selected ? '#6b4a2f' : hovered ? '#4a3826' : '#2e2118';
    roundRectPath(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd76a' : '#8a6a45';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    drawItemIcon(ctx, id, r.x + r.w / 2, r.y + r.h / 2, 34);
  }
  if (state.selected) {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'italic 15px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(`Using: ${ITEMS[state.selected].name} — click something to try it.`, 1190, L.strip.y + 30);
  }
}

function drawDialogueBox(ctx, state) {
  const L = layout(state);
  const box = L.dialogBox;
  const d = state.dialogue;
  ctx.fillStyle = 'rgba(18, 12, 8, 0.94)';
  roundRectPath(ctx, box.x, box.y, box.w, box.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#8a6a45';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Speaker tab.
  ctx.fillStyle = d.speaker === 'Bram' ? '#2e4057' : '#2a7f7f';
  roundRectPath(ctx, box.x, box.y - 30, 150, 32, 8);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(d.speaker, box.x + 75, box.y - 13);
  // The line itself.
  ctx.fillStyle = '#f3e6c8';
  ctx.font = '24px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const lines = wrapText(ctx, d.text, box.w - 60);
  let ty = box.y + 52;
  for (const line of lines.slice(0, 2)) {
    ctx.fillText(line, box.x + 30, ty);
    ty += 30;
  }
  // Choices.
  if (d.choices) {
    ctx.font = '19px Georgia, serif';
    for (let i = 0; i < d.choices.length; i += 1) {
      const r = L.choiceRects[i];
      const hovered = state.hover && state.hover.kind === 'choice' && state.hover.id === String(i);
      ctx.fillStyle = hovered ? '#ffd76a' : '#3a2a1a';
      roundRectPath(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.strokeStyle = hovered ? '#fff3c4' : '#8a6a45';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = hovered ? '#2e2118' : '#ffe9a8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const labelLines = wrapText(ctx, d.choices[i].label, r.w - 16);
      ctx.fillText(labelLines[0], r.x + r.w / 2, r.y + r.h / 2 - (labelLines.length > 1 ? 8 : 0));
      if (labelLines.length > 1) ctx.fillText(labelLines[1], r.x + r.w / 2, r.y + r.h / 2 + 12);
    }
  }
}

function drawObjective(ctx, state) {
  const text = objectiveLine(state);
  ctx.font = 'bold 18px Georgia, serif';
  const w = ctx.measureText(text).width + 28;
  ctx.fillStyle = 'rgba(18, 12, 8, 0.75)';
  roundRectPath(ctx, 24, 14, w, 36, 10);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 38, 33);
}

function drawMuteButton(ctx, state) {
  const L = layout(state);
  const r = L.mute;
  const hovered = state.hover && state.hover.kind === 'mute';
  ctx.fillStyle = hovered ? '#4a3826' : 'rgba(18, 12, 8, 0.75)';
  roundRectPath(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  ctx.strokeStyle = '#8a6a45';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = state.muted ? '#8a6a45' : '#ffe9a8';
  ctx.font = '20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.muted ? '✕' : '♪', r.x + r.w / 2, r.y + r.h / 2 + 1);
}

function drawHoverCursorLabel(ctx, state) {
  if (!state.hover || state.hoverX === undefined) return;
  let text = '';
  if (state.hover.kind === 'hotspot') {
    const spot = HOTSPOTS[state.scene].find((s) => s.id === state.hover.id);
    if (!spot) return;
    text = spot.label;
  } else if (state.hover.kind === 'slot') {
    const item = ITEMS[state.hover.id];
    if (!item) return;
    text = `${item.name} — ${item.hint}`;
  } else {
    return;
  }
  const w = ctx.measureText(text).width + 18;
  const lx = Math.max(8, Math.min(VIEW_W - w - 8, state.hoverX + 16));
  const ly = Math.max(8, state.hoverY - 34);
  ctx.fillStyle = 'rgba(20, 14, 10, 0.9)';
  roundRectPath(ctx, lx, ly, w, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, lx + w / 2, ly + 14);
}

function drawTitleScreen(ctx, state, t) {
  ctx.fillStyle = 'rgba(16, 10, 20, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 18;
  ctx.fillText('The Last Light', VIEW_W / 2, 240);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#f3e6c8';
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('A point and click tale of a lighthouse, a key, and the dark.', VIEW_W / 2, 300);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = '#e8c85a';
  ctx.fillText('Click to walk · Talk to Bram · Light the lamp before dark', VIEW_W / 2, 350);
  const L = layout(state);
  const b = L.startBtn;
  const hovered = state.hover && state.hover.kind === 'start';
  ctx.fillStyle = hovered ? '#ffd76a' : '#c0392b';
  roundRectPath(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = hovered ? '#2e2118' : '#fff3c4';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('Begin the evening', b.x + b.w / 2, b.y + b.h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}

function drawEndingScreen(ctx, state) {
  ctx.fillStyle = 'rgba(12, 10, 26, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 16;
  ctx.fillText('The light is lit.', VIEW_W / 2, 240);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#f3e6c8';
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('The beam sweeps the bay, and every ship out there finds its way home.', VIEW_W / 2, 300);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = '#e8c85a';
  ctx.fillText('Mira, apprentice keeper of the Last Light — the sea remembers your name.', VIEW_W / 2, 340);
  const L = layout(state);
  const b = L.restartBtn;
  const hovered = state.hover && state.hover.kind === 'restart';
  ctx.fillStyle = hovered ? '#ffd76a' : '#2a7f7f';
  roundRectPath(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = hovered ? '#2e2118' : '#fff3c4';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('Play again', b.x + b.w / 2, b.y + b.h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}

/** Draw the whole game for the current state. */
export function draw(ctx, state) {
  const t = state.time;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (state.scene === 'cottage') drawCottage(ctx, state, t);
  else drawCliff(ctx, state, t);
  if (state.screen !== 'title') drawHotspotMarkers(ctx, state, t);
  if (state.screen === 'play') {
    drawObjective(ctx, state);
    if (state.dialogue) drawDialogueBox(ctx, state);
    drawInventoryStrip(ctx, state);
    drawMuteButton(ctx, state);
    drawHoverCursorLabel(ctx, state);
  } else if (state.screen === 'title') {
    drawTitleScreen(ctx, state, t);
    drawMuteButton(ctx, state);
  } else if (state.screen === 'ending') {
    drawEndingScreen(ctx, state);
    drawMuteButton(ctx, state);
  }
  // Vignette: a soft dark edge, like a storybook page.
  const vg = ctx.createRadialGradient(640, 360, 380, 640, 360, 780);
  vg.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vg.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}
