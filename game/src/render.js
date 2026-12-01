// Sunnypatch Garden: drawing.
// One job: paint the whole game on one canvas, from the state alone.
// Nothing here changes the state; every number on screen comes from the
// rules in crops.js, season.js, garden.js and market.js. All art is drawn
// with canvas paths (no image files), and no text uses emoji, so the game
// looks the same in any browser, including a headless one.
import {
  VIEW_W, VIEW_H, PALETTE, TOP_BAR, HINT_BAR, GARDEN, LEFT_RAIL,
  TOOL_CAN, TOOL_HOE, RIGHT_RAIL, SEED_TRAY, HARVEST_TRAY, GOAL_PANEL,
  SELL_BUTTON, COINS_BADGE, CALENDAR, END_DAY_BUTTON, GARDENER,
  FAIR_PANEL, FAIR_AGAIN_BUTTON, HELP_PANEL, HELP_CLOSE, HELP_ROW, SOUND_ROW,
  FAIR_GOAL_COINS, CENTURY_COINS, FAIR_TIERS, FAIR_BAR_MAX,
  bedRect, seedCardRect, basketRowRect, buyPillRect, clamp,
} from './config.js';
import { CROPS, CROP_ORDER, cropPrice, cropStage } from './crops.js';
import {
  TOTAL_DAYS, SEASON_LENGTH, SEASONS,
  seasonOf, seasonDay, seasonName, weatherOf, weatherLabel,
  projectedHarvestDay, describeDay,
} from './season.js';
import { bedRipe, bedStage, growthPreview, nightsLeft, ripeCount } from './garden.js';
import { basketCount, basketValue } from './market.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, color, align) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// --- weather icons, drawn as vectors -------------------------------------
export function drawWeatherIcon(ctx, weather, x, y, s) {
  if (weather === 'sun') {
    ctx.strokeStyle = '#e8a020';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * s * 0.65, y + Math.sin(a) * s * 0.65);
      ctx.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s);
      ctx.stroke();
    }
    circle(ctx, x, y, s * 0.5, '#f7c948');
  } else if (weather === 'cloud') {
    ctx.fillStyle = '#ffffff';
    circle(ctx, x - s * 0.35, y + s * 0.1, s * 0.42, '#ffffff');
    circle(ctx, x + s * 0.1, y - s * 0.12, s * 0.5, '#ffffff');
    circle(ctx, x + s * 0.45, y + s * 0.12, s * 0.38, '#ffffff');
    ctx.fillRect(x - s * 0.75, y - s * 0.05, s * 1.5, s * 0.4);
  } else {
    ctx.fillStyle = '#dfe9f2';
    circle(ctx, x - s * 0.3, y - s * 0.05, s * 0.4, '#dfe9f2');
    circle(ctx, x + s * 0.2, y - s * 0.2, s * 0.45, '#dfe9f2');
    circle(ctx, x + s * 0.5, y, s * 0.32, '#dfe9f2');
    ctx.fillRect(x - s * 0.65, y - s * 0.1, s * 1.3, s * 0.35);
    ctx.strokeStyle = '#5b8fd6';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * s * 0.45, y + s * 0.4);
      ctx.lineTo(x + i * s * 0.45 - s * 0.12, y + s * 0.75);
      ctx.stroke();
    }
  }
}

// --- crops, one recognisable shape per stage ------------------------------
function drawCrop(ctx, crop, stage, cx, soilY, pickings) {
  const leafC = crop.leaf;
  if (stage === 0) {
    circle(ctx, cx - 8, soilY - 4, 3, '#7a4a24');
    circle(ctx, cx + 6, soilY - 6, 3, '#7a4a24');
    circle(ctx, cx + 1, soilY - 2, 3, '#5d3820');
    return;
  }
  if (crop.id === 'radish') {
    if (stage === 1) {
      leaf(ctx, cx, soilY - 6, 26, -2.4, leafC);
      leaf(ctx, cx, soilY - 6, 26, -0.7, leafC);
      // a hint of the red shoulder under the leaves
      ellipse(ctx, cx, soilY - 2, 5, 3, crop.bulb);
    } else if (stage === 2) {
      leaf(ctx, cx, soilY - 8, 34, -2.6, leafC);
      leaf(ctx, cx, soilY - 8, 34, -1.9, leafC);
      leaf(ctx, cx, soilY - 8, 34, -1.2, leafC);
      leaf(ctx, cx, soilY - 8, 34, -0.5, leafC);
    } else if (stage === 3) {
      leaf(ctx, cx, soilY - 10, 38, -2.6, leafC);
      leaf(ctx, cx, soilY - 10, 38, -1.6, leafC);
      leaf(ctx, cx, soilY - 10, 38, -0.6, leafC);
      ellipse(ctx, cx, soilY - 8, 13, 9, crop.bulb);
    } else {
      leaf(ctx, cx, soilY - 16, 40, -2.7, leafC);
      leaf(ctx, cx, soilY - 16, 40, -2.1, leafC);
      leaf(ctx, cx, soilY - 16, 40, -1.4, leafC);
      leaf(ctx, cx, soilY - 16, 40, -0.8, leafC);
      leaf(ctx, cx, soilY - 16, 40, -0.3, leafC);
      ellipse(ctx, cx, soilY - 6, 20, 15, crop.bulb);
      ellipse(ctx, cx - 6, soilY - 10, 8, 5, '#f28b8b');
    }
    return;
  }
  if (crop.id === 'pea') {
    // a small trellis the vine climbs
    if (stage >= 2) {
      ctx.strokeStyle = '#8a5a34';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 16, soilY);
      ctx.lineTo(cx - 14, soilY - 70);
      ctx.moveTo(cx + 18, soilY);
      ctx.lineTo(cx + 16, soilY - 70);
      ctx.moveTo(cx - 16, soilY - 46);
      ctx.lineTo(cx + 17, soilY - 46);
      ctx.stroke();
    }
    const h = stage === 1 ? 26 : stage === 2 ? 44 : stage === 3 ? 58 : 66;
    ctx.strokeStyle = leafC;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, soilY);
    ctx.quadraticCurveTo(cx - 14, soilY - h * 0.55, cx + 4, soilY - h);
    ctx.stroke();
    leaf(ctx, cx - 6, soilY - h * 0.45, 22, -2.2, leafC);
    leaf(ctx, cx + 2, soilY - h * 0.7, 22, -0.9, leafC);
    if (stage >= 2) {
      ctx.strokeStyle = '#7cc24a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx + 12, soilY - h * 0.6, 6, 0.3, Math.PI * 1.6);
      ctx.stroke();
      leaf(ctx, cx - 2, soilY - h * 0.85, 20, -1.6, leafC);
    }
    if (stage === 3) {
      circle(ctx, cx - 8, soilY - h - 6, 5, '#fdf6ff');
      circle(ctx, cx + 10, soilY - h + 2, 5, '#f6d9f2');
    }
    if (stage === 4) {
      const pods = pickings > 0 ? 1 : 3;
      for (let i = 0; i < pods; i++) {
        const px = cx - 12 + i * 13;
        const py = soilY - h + 14 + (i % 2) * 8;
        ctx.fillStyle = '#6db33f';
        ctx.beginPath();
        ctx.ellipse(px, py, 5, 13, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8fd35f';
        ctx.beginPath();
        ctx.ellipse(px - 1, py - 3, 2, 7, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return;
  }
  if (crop.id === 'sunflower') {
    if (stage === 1) {
      // broad first leaves, wider than the other seedlings
      leaf(ctx, cx, soilY - 4, 40, -2.5, leafC);
      leaf(ctx, cx, soilY - 4, 40, -0.6, leafC);
      leaf(ctx, cx, soilY - 6, 26, -1.55, leafC);
      return;
    }
    const h = stage === 2 ? 52 : stage === 3 ? 72 : 92;
    ctx.strokeStyle = '#4d8a3f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, soilY);
    ctx.lineTo(cx + 2, soilY - h);
    ctx.stroke();
    leaf(ctx, cx, soilY - h * 0.45, 30, -2.4, leafC);
    leaf(ctx, cx + 2, soilY - h * 0.7, 28, -0.7, leafC);
    if (stage === 3) {
      ellipse(ctx, cx + 2, soilY - h - 10, 11, 15, '#5d9c46');
      ellipse(ctx, cx + 2, soilY - h - 10, 6, 9, '#7cc24a');
    }
    if (stage === 4) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ellipse(ctx, cx + 2 + Math.cos(a) * 24, soilY - h - 12 + Math.sin(a) * 24, 11, 6, '#f7c948');
      }
      circle(ctx, cx + 2, soilY - h - 12, 17, '#8a5a2b');
      ctx.fillStyle = '#6b4423';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.4;
        circle(ctx, cx + 2 + Math.cos(a) * 9, soilY - h - 12 + Math.sin(a) * 9, 2, '#6b4423');
      }
    }
    return;
  }
  // squash
  if (stage === 1) {
    // lobed first leaves: three lobes, not plain ellipses
    leaf(ctx, cx - 8, soilY - 4, 24, -2.3, leafC);
    leaf(ctx, cx + 8, soilY - 4, 24, -0.8, leafC);
    leaf(ctx, cx, soilY - 6, 22, -1.55, leafC);
  } else if (stage === 2) {
    leaf(ctx, cx - 8, soilY - 6, 38, -2.5, leafC);
    leaf(ctx, cx + 8, soilY - 6, 38, -0.6, leafC);
    leaf(ctx, cx, soilY - 8, 34, -1.55, leafC);
  } else if (stage === 3) {
    leaf(ctx, cx - 10, soilY - 6, 40, -2.5, leafC);
    leaf(ctx, cx + 10, soilY - 6, 40, -0.6, leafC);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ellipse(ctx, cx + Math.cos(a) * 9, soilY - 22 + Math.sin(a) * 9, 8, 5, '#f7d54a');
    }
    circle(ctx, cx, soilY - 22, 5, '#e8a020');
  } else {
    leaf(ctx, cx - 14, soilY - 6, 42, -2.5, leafC);
    leaf(ctx, cx + 14, soilY - 6, 42, -0.6, leafC);
    leaf(ctx, cx, soilY - 10, 36, -1.55, leafC);
    ellipse(ctx, cx, soilY - 6, 40, 26, '#7fae4c');
    ctx.strokeStyle = '#cfe08a';
    ctx.lineWidth = 3;
    for (const off of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.moveTo(cx + off, soilY - 30);
      ctx.quadraticCurveTo(cx + off + 4, soilY - 6, cx + off, soilY + 16);
      ctx.stroke();
    }
  }
}

function star(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

// One moisture level as a droplet: filled blue when that level is wet,
// a pale outline when dry.
function droplet(ctx, x, y, filled) {
  ctx.beginPath();
  ctx.moveTo(x, y - 6);
  ctx.quadraticCurveTo(x + 5, y + 1, x, y + 5);
  ctx.quadraticCurveTo(x - 5, y + 1, x, y - 6);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = '#5b8fd6';
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

// --- beds -----------------------------------------------------------------
function drawBed(ctx, S, index, now) {
  const bed = S.beds[index];
  const r = bedRect(index);
  const soil = bed.moisture === 2 ? PALETTE.soilSoaked : bed.moisture === 1 ? PALETTE.soilDamp : PALETTE.soilDry;
  ctx.fillStyle = PALETTE.bedEdge;
  rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14);
  ctx.fill();
  // wooden raised-bed edge: a lighter plank line along the top
  ctx.fillStyle = '#a8763f';
  ctx.fillRect(r.x - 3, r.y - 3, r.w + 6, 5);
  ctx.fillStyle = soil;
  rr(ctx, r.x, r.y, r.w, r.h, 11);
  ctx.fill();
  // furrows: gentle curves, not straight panel rules
  ctx.strokeStyle = 'rgba(90,50,20,0.35)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 2; i++) {
    const y = r.y + (r.h / 3) * i;
    const lift = i === 1 ? -5 : 5;
    ctx.beginPath();
    ctx.moveTo(r.x + 12, y);
    ctx.quadraticCurveTo(r.x + r.w / 2, y + lift, r.x + r.w - 12, y);
    ctx.stroke();
  }
  // rich soil: fewer organic flecks plus a small gold star by the label
  if (bed.rich) {
    ctx.fillStyle = '#4a2c14';
    for (let i = 0; i < 9; i++) {
      const px = r.x + 14 + ((i * 53) % (r.w - 28));
      const py = r.y + 26 + ((i * 61) % (r.h - 40));
      ctx.fillRect(px, py, 5, 3);
    }
    text(ctx, 'RICH +2', r.x + 10, r.y + 16, 'bold 11px sans-serif', '#ffe9a8', 'left');
    star(ctx, r.x + 68, r.y + 16, 6, '#f2b705');
  }
  // moisture sheen
  if (bed.moisture === 2) {
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    rr(ctx, r.x + 8, r.y + 8, r.w - 16, 18, 9);
    ctx.fill();
  }
  // moisture: two fillable droplets, one per water level
  for (let i = 0; i < 2; i++) {
    droplet(ctx, r.x + r.w - 20 - i * 16, r.y + 16, i < bed.moisture);
  }
  // crop
  if (bed.crop) {
    const crop = CROPS[bed.crop.type];
    const stage = bedStage(bed);
    drawCrop(ctx, crop, stage, r.x + r.w / 2, r.y + r.h - 26, bed.crop.pickings);
    if (bedRipe(bed)) {
      const pulse = 0.6 + 0.4 * Math.sin(now / 300);
      ctx.strokeStyle = `rgba(242,183,5,${pulse.toFixed(2)})`;
      ctx.lineWidth = 3;
      rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 10);
      ctx.stroke();
    }
  }
  // cursor / hover ring
  if (index === S.cursor) {
    ctx.strokeStyle = PALETTE.plum;
    ctx.lineWidth = 3;
    rr(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 14);
    ctx.stroke();
  } else if (index === S.hoverBed) {
    ctx.strokeStyle = 'rgba(107,74,94,0.55)';
    ctx.lineWidth = 2;
    rr(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 14);
    ctx.stroke();
  }
}

// Bed tooltip, drawn after every bed so no later bed paints over it:
// what the selected tool would do on the hovered or cursor bed.
function drawBedTooltip(ctx, S) {
  const index = S.hoverBed >= 0 ? S.hoverBed : S.cursor;
  if (index < 0) return;
  const bed = S.beds[index];
  const label = bedActionLabel(S, bed);
  if (!label) return;
  const r = bedRect(index);
  ctx.font = 'bold 12px sans-serif';
  const w = ctx.measureText(label).width + 16;
  const bx = clamp(r.x + r.w / 2 - w / 2, 8, VIEW_W - w - 8);
  let by = r.y - 26;
  if (by < 74) by = r.y + r.h + 6;
  ctx.fillStyle = 'rgba(58,46,42,0.92)';
  rr(ctx, bx, by, w, 22, 8);
  ctx.fill();
  text(ctx, label, bx + w / 2, by + 11, 'bold 12px sans-serif', '#fff8e7', 'center');
}

function bedActionLabel(S, bed) {
  if (bed.crop) {
    const crop = CROPS[bed.crop.type];
    if (bedRipe(bed)) {
      const value = cropPrice(crop, seasonOf(S.day)) + (bed.rich ? 2 : 0);
      return `Pick ${crop.name} · ${value} coins`;
    }
    const left = nightsLeft(bed);
    const moist = bed.moisture >= 1 ? 'moist' : 'dry';
    return `${crop.name} · ${left} night${left === 1 ? '' : 's'} left · ${moist}`;
  }
  if (S.tool === 'seed') {
    const crop = CROPS[S.seedSel];
    return `Plant ${crop.name} · 1 seed${bed.rich ? ' · rich +2' : ''}`;
  }
  if (S.tool === 'can') {
    if (bed.moisture >= 2) return 'Already soaked';
    const next = bed.moisture === 0 ? 'dry → damp' : 'damp → soaked';
    return `Water · ${next}`;
  }
  return 'Empty bed';
}

// --- gardener ---------------------------------------------------------------
function drawGardener(ctx, S, now) {
  const g = GARDENER;
  const cx = g.x + g.w / 2;
  const groundY = g.y + g.h - 6;
  // shadow
  ellipse(ctx, cx, groundY + 2, 44, 8, 'rgba(60,40,20,0.25)');
  // dress
  ctx.fillStyle = PALETTE.terracotta;
  ctx.beginPath();
  ctx.moveTo(cx - 26, groundY);
  ctx.lineTo(cx - 10, groundY - 44);
  ctx.lineTo(cx + 10, groundY - 44);
  ctx.lineTo(cx + 26, groundY);
  ctx.closePath();
  ctx.fill();
  // apron
  ctx.fillStyle = PALETTE.cream;
  ctx.beginPath();
  ctx.moveTo(cx - 12, groundY - 2);
  ctx.lineTo(cx - 7, groundY - 40);
  ctx.lineTo(cx + 7, groundY - 40);
  ctx.lineTo(cx + 12, groundY - 2);
  ctx.closePath();
  ctx.fill();
  // head + hat
  circle(ctx, cx, groundY - 56, 13, '#f2c9a0');
  ctx.fillStyle = '#e8c25a';
  ellipse(ctx, cx, groundY - 64, 22, 6, '#e8c25a');
  ellipse(ctx, cx, groundY - 68, 12, 8, '#d9a93c');
  // the gardener holds whichever tool is selected
  const pouring = S.pourAnim && now - S.pourAnim.at < 450;
  const tilt = pouring ? -0.5 : -0.15;
  ctx.save();
  ctx.translate(cx + 16, groundY - 34);
  ctx.rotate(tilt);
  if (S.tool === 'can') {
    ctx.fillStyle = '#3a7bd5';
    rr(ctx, 0, -12, 34, 24, 8);
    ctx.fill();
    ctx.strokeStyle = '#2c63ad';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(32, -6);
    ctx.lineTo(58, -16);
    ctx.stroke();
    ctx.fillStyle = '#2c63ad';
    circle(ctx, 60, -17, 4, '#2c63ad');
    ctx.beginPath();
    ctx.arc(-2, 0, 10, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
  } else if (S.tool === 'seed') {
    // a seed packet: tan card with a green sprout
    ctx.fillStyle = '#e8c25a';
    rr(ctx, 2, -16, 26, 34, 4);
    ctx.fill();
    ctx.strokeStyle = '#a8763f';
    ctx.lineWidth = 2;
    rr(ctx, 2, -16, 26, 34, 4);
    ctx.stroke();
    ctx.strokeStyle = '#4da34d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(15, -4);
    ctx.lineTo(15, -14);
    ctx.stroke();
    leaf(ctx, 15, -14, 12, -2.4, '#4da34d');
    leaf(ctx, 15, -14, 12, -0.7, '#4da34d');
  } else {
    // the hoe, held diagonally
    ctx.strokeStyle = '#8a5a34';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(26, -22);
    ctx.stroke();
    ctx.fillStyle = '#b8b0a4';
    ctx.beginPath();
    ctx.moveTo(26, -22);
    ctx.lineTo(40, -16);
    ctx.lineTo(34, -8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // face
  circle(ctx, cx - 4, groundY - 58, 1.6, '#3a2e2a');
  circle(ctx, cx + 5, groundY - 58, 1.6, '#3a2e2a');
}

// --- top bar ----------------------------------------------------------------
function drawTopBar(ctx, S) {
  ctx.fillStyle = PALETTE.cream;
  ctx.fillRect(TOP_BAR.x, TOP_BAR.y, TOP_BAR.w, TOP_BAR.h);
  ctx.fillStyle = PALETTE.plum;
  ctx.fillRect(0, TOP_BAR.h - 4, VIEW_W, 4);
  text(ctx, 'Sunnypatch Garden', 16, 36, 'bold 24px sans-serif', PALETTE.plum, 'left');
  // date line under the title: keeps the wallet clear of the date
  text(ctx, `${describeDay(S.day)} · Day ${S.day} of ${TOTAL_DAYS}`, 16, 58, '12px sans-serif', PALETTE.plum, 'left');
  // coins
  ctx.fillStyle = PALETTE.creamDark;
  rr(ctx, COINS_BADGE.x, COINS_BADGE.y, COINS_BADGE.w, COINS_BADGE.h, 10);
  ctx.fill();
  circle(ctx, COINS_BADGE.x + 20, COINS_BADGE.y + 21, 11, PALETTE.gold);
  text(ctx, '¢', COINS_BADGE.x + 20, COINS_BADGE.y + 22, 'bold 14px sans-serif', '#7a5a00', 'center');
  text(ctx, `${S.coins} coins`, COINS_BADGE.x + 38, COINS_BADGE.y + 22, 'bold 17px sans-serif', PALETTE.ink, 'left');
  // calendar strip: 14 days, season colours, weather, today filled;
  // past days are dimmed so today and the future stand out.
  const cellW = CALENDAR.w / TOTAL_DAYS;
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const x = CALENDAR.x + (d - 1) * cellW;
    const season = SEASONS[seasonOf(d)];
    ctx.save();
    if (d < S.day) ctx.globalAlpha = 0.45;
    ctx.fillStyle = d === S.day ? PALETTE.plum : season.color;
    rr(ctx, x + 1, 8, cellW - 2, 34, 6);
    ctx.fill();
    if (d === SEASON_LENGTH + 1) {
      ctx.strokeStyle = PALETTE.plum;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, 6);
      ctx.lineTo(x, 44);
      ctx.stroke();
    }
    text(ctx, String(seasonDay(d)), x + cellW / 2, 20, 'bold 11px sans-serif', '#fff8e7', 'center');
    drawWeatherIcon(ctx, weatherOf(d), x + cellW / 2, 34, 8);
    ctx.restore();
    if (d === S.day) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2.5;
      rr(ctx, x, 6, cellW, 38, 7);
      ctx.stroke();
    }
  }
  text(ctx, 'Spring', CALENDAR.x + (cellW * SEASON_LENGTH) / 2, 52, '11px sans-serif', PALETTE.plum, 'center');
  text(ctx, 'Summer', CALENDAR.x + cellW * SEASON_LENGTH + (cellW * SEASON_LENGTH) / 2, 52, '11px sans-serif', PALETTE.plum, 'center');
  // end day button + preview
  const preview = growthPreview(S.beds);
  const lastDay = S.day === TOTAL_DAYS;
  const ripe = ripeCount(S.beds);
  ctx.fillStyle = lastDay ? '#b3543f' : PALETTE.plum;
  rr(ctx, END_DAY_BUTTON.x, END_DAY_BUTTON.y, END_DAY_BUTTON.w, END_DAY_BUTTON.h, 10);
  ctx.fill();
  text(ctx, lastDay ? 'Close the fair  (E)' : 'End day  (E)', END_DAY_BUTTON.x + END_DAY_BUTTON.w / 2, END_DAY_BUTTON.y + 16, 'bold 16px sans-serif', '#fff8e7', 'center');
  text(
    ctx,
    lastDay
      ? (ripe > 0 ? `${ripe} ripe crop${ripe === 1 ? '' : 's'} in beds will be left behind` : 'Sell the basket, see the result')
      : `${preview.willGrow} will grow · ${preview.dry} dry · ${weatherLabel(weatherOf(Math.min(TOTAL_DAYS, S.day + 1)))} tomorrow`,
    END_DAY_BUTTON.x + END_DAY_BUTTON.w / 2, END_DAY_BUTTON.y + 34, '11px sans-serif', '#ffe9a8', 'center',
  );
}

// --- left rail ---------------------------------------------------------------
function drawLeftRail(ctx, S) {
  text(ctx, 'TOOLS', LEFT_RAIL.x, 106, 'bold 13px sans-serif', PALETTE.plum, 'left');
  // watering can
  ctx.fillStyle = S.tool === 'can' ? '#ffe9a8' : PALETTE.cream;
  rr(ctx, TOOL_CAN.x, TOOL_CAN.y, TOOL_CAN.w, TOOL_CAN.h, 10);
  ctx.fill();
  ctx.strokeStyle = S.tool === 'can' ? PALETTE.plum : '#d9c9a8';
  ctx.lineWidth = S.tool === 'can' ? 3 : 1.5;
  rr(ctx, TOOL_CAN.x, TOOL_CAN.y, TOOL_CAN.w, TOOL_CAN.h, 10);
  ctx.stroke();
  ctx.fillStyle = '#3a7bd5';
  rr(ctx, TOOL_CAN.x + 10, TOOL_CAN.y + 20, 26, 20, 6);
  ctx.fill();
  ctx.strokeStyle = '#2c63ad';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(TOOL_CAN.x + 34, TOOL_CAN.y + 26);
  ctx.lineTo(TOOL_CAN.x + 50, TOOL_CAN.y + 18);
  ctx.stroke();
  text(ctx, 'Watering can', TOOL_CAN.x + 58, TOOL_CAN.y + 24, 'bold 14px sans-serif', PALETTE.ink, 'left');
  text(ctx, `Pours left: ${S.poursLeft} · key 5`, TOOL_CAN.x + 58, TOOL_CAN.y + 44, '12px sans-serif', PALETTE.plum, 'left');
  // hoe
  ctx.fillStyle = S.tool === 'hoe' ? '#ffe9a8' : PALETTE.cream;
  rr(ctx, TOOL_HOE.x, TOOL_HOE.y, TOOL_HOE.w, TOOL_HOE.h, 10);
  ctx.fill();
  ctx.strokeStyle = S.tool === 'hoe' ? PALETTE.plum : '#d9c9a8';
  ctx.lineWidth = S.tool === 'hoe' ? 3 : 1.5;
  rr(ctx, TOOL_HOE.x, TOOL_HOE.y, TOOL_HOE.w, TOOL_HOE.h, 10);
  ctx.stroke();
  ctx.strokeStyle = '#8a5a34';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(TOOL_HOE.x + 12, TOOL_HOE.y + 48);
  ctx.lineTo(TOOL_HOE.x + 36, TOOL_HOE.y + 18);
  ctx.stroke();
  ctx.fillStyle = '#b8b0a4';
  ctx.beginPath();
  ctx.moveTo(TOOL_HOE.x + 36, TOOL_HOE.y + 18);
  ctx.lineTo(TOOL_HOE.x + 50, TOOL_HOE.y + 24);
  ctx.lineTo(TOOL_HOE.x + 44, TOOL_HOE.y + 32);
  ctx.closePath();
  ctx.fill();
  text(ctx, 'Hoe', TOOL_HOE.x + 58, TOOL_HOE.y + 24, 'bold 14px sans-serif', PALETTE.ink, 'left');
  text(ctx, 'Clear a bed · key 6', TOOL_HOE.x + 58, TOOL_HOE.y + 44, '12px sans-serif', PALETTE.plum, 'left');
  // selected tool description
  const y0 = 292;
  text(ctx, 'HOW IT WORKS', LEFT_RAIL.x, y0, 'bold 13px sans-serif', PALETTE.plum, 'left');
  const lines = [
    'Click a seed, then a bed',
    'to plant. Water beds so',
    'crops grow each moist night.',
    'Moisture: dry, damp,',
    'soaked — one pour adds',
    'one level. Rain at dawn',
    'adds one level to all.',
    'Empty beds rest one night',
    'into rich soil: next harvest',
    'pays +2 (peas: first pick).',
    'Ripe crops always pick,',
    'even with the can out.',
  ];
  lines.forEach((line, i) => text(ctx, line, LEFT_RAIL.x, y0 + 22 + i * 17, '12px sans-serif', PALETTE.ink, 'left'));
  // moisture legend: the central mechanic, spelled out once
  const ly = 528;
  text(ctx, 'MOISTURE', LEFT_RAIL.x, ly, 'bold 13px sans-serif', PALETTE.plum, 'left');
  const legend = [
    { soil: PALETTE.soilDry, level: 0, label: 'Dry — no growth tonight' },
    { soil: PALETTE.soilDamp, level: 1, label: 'Damp — grows tonight' },
    { soil: PALETTE.soilSoaked, level: 2, label: 'Soaked — grows 2 nights' },
  ];
  legend.forEach((row, i) => {
    const ry = ly + 20 + i * 18;
    ctx.fillStyle = row.soil;
    rr(ctx, LEFT_RAIL.x, ry - 6, 18, 12, 3);
    ctx.fill();
    for (let j = 0; j < 2; j++) {
      droplet(ctx, LEFT_RAIL.x + 26 + j * 13, ry, j < row.level);
    }
    text(ctx, row.label, LEFT_RAIL.x + 52, ry, '11px sans-serif', PALETTE.ink, 'left');
  });
  // tomorrow's weather, with what it does to the beds
  const tomorrow = S.day < TOTAL_DAYS ? weatherOf(S.day + 1) : null;
  text(
    ctx,
    tomorrow === 'rain' ? 'Tomorrow: Rain — beds +1 moisture' : tomorrow ? `Tomorrow: ${weatherLabel(tomorrow)}` : 'The fair closes tonight',
    LEFT_RAIL.x, ly + 84, '12px sans-serif', PALETTE.plum, 'left',
  );
  text(ctx, 'Help  (H)', HELP_ROW.x, HELP_ROW.y + 13, 'bold 13px sans-serif', PALETTE.plum, 'left');
  text(ctx, S.muted ? 'Sound: off  (M)' : 'Sound: on  (M)', SOUND_ROW.x, SOUND_ROW.y + 13, 'bold 13px sans-serif', PALETTE.plum, 'left');
}

// --- right rail ---------------------------------------------------------------
function drawSeedTray(ctx, S) {
  text(ctx, 'SEEDS — click to plant, Buy 1 seed', RIGHT_RAIL.x, 106, 'bold 13px sans-serif', PALETTE.plum, 'left');
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const crop = CROPS[CROP_ORDER[i]];
    const card = seedCardRect(i);
    const selected = S.tool === 'seed' && S.seedSel === crop.id;
    ctx.fillStyle = selected ? '#ffe9a8' : PALETTE.cream;
    rr(ctx, card.x, card.y, card.w, card.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.plum : '#d9c9a8';
    ctx.lineWidth = selected ? 3 : 1.5;
    rr(ctx, card.x, card.y, card.w, card.h, 10);
    ctx.stroke();
    // mini crop icon, scaled to fit the card
    ctx.save();
    ctx.translate(card.x + 30, card.y + 52);
    ctx.scale(0.42, 0.42);
    drawCrop(ctx, crop, 4, 0, 0, 0);
    ctx.restore();
    text(ctx, crop.name, card.x + 58, card.y + 16, 'bold 14px sans-serif', PALETTE.ink, 'left');
    const harvestDay = projectedHarvestDay(S.day, crop.nights);
    const harvestSeason = seasonOf(Math.min(TOTAL_DAYS, harvestDay));
    const peak = harvestSeason === crop.peakSeason;
    const price = cropPrice(crop, harvestSeason);
    const tooLate = harvestDay > TOTAL_DAYS;
    // the date is the earliest possible harvest: crops only grow on moist nights
    const harvestLabel = tooLate
      ? 'ripens after the fair'
      : `earliest ${describeDay(harvestDay)} · ${price} coins${peak ? ' PEAK' : ''}`;
    text(ctx, harvestLabel, card.x + 58, card.y + 36, '13px sans-serif', peak && !tooLate ? '#b3543f' : PALETTE.plum, 'left');
    text(ctx, crop.blurb, card.x + 58, card.y + 53, '11px sans-serif', '#8a7a6a', 'left');
    // owned count + buy pill
    text(ctx, `x${S.seeds[crop.id] || 0}`, card.x + card.w - 130, card.y + 20, 'bold 16px sans-serif', PALETTE.ink, 'right');
    const pill = buyPillRect(i);
    ctx.fillStyle = tooLate ? '#b8b0a4' : S.coins >= crop.seedCost ? PALETTE.leaf : '#b8b0a4';
    rr(ctx, pill.x, pill.y, pill.w, pill.h, 8);
    ctx.fill();
    if (tooLate) {
      text(ctx, 'Too late', pill.x + pill.w / 2, pill.y + 12, 'bold 12px sans-serif', '#fff8e7', 'center');
    } else {
      circle(ctx, pill.x + 11, pill.y + 12, 5, PALETTE.gold);
      text(ctx, `Buy ${crop.seedCost}`, pill.x + 21, pill.y + 12, 'bold 12px sans-serif', '#fff8e7', 'left');
    }
    text(ctx, `${i + 1}`, card.x + 8, card.y + 12, 'bold 11px sans-serif', '#b8a888', 'left');
  }
}

function drawHarvestTray(ctx, S) {
  text(ctx, 'HARVEST BASKET', RIGHT_RAIL.x, HARVEST_TRAY.y - 6, 'bold 13px sans-serif', PALETTE.plum, 'left');
  ctx.fillStyle = PALETTE.cream;
  rr(ctx, HARVEST_TRAY.x, HARVEST_TRAY.y, HARVEST_TRAY.w, HARVEST_TRAY.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#d9c9a8';
  ctx.lineWidth = 1.5;
  rr(ctx, HARVEST_TRAY.x, HARVEST_TRAY.y, HARVEST_TRAY.w, HARVEST_TRAY.h, 10);
  ctx.stroke();
  let any = false;
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const crop = CROPS[CROP_ORDER[i]];
    const row = basketRowRect(i);
    const count = basketCount(S, crop.id);
    if (count > 0) any = true;
    // the same crop drawing as on the seed cards, small
    ctx.save();
    ctx.translate(row.x + 10, row.y + 20);
    ctx.scale(0.18, 0.18);
    drawCrop(ctx, crop, 4, 0, 0, 0);
    ctx.restore();
    text(ctx, crop.name, row.x + 22, row.y + 11, '13px sans-serif', PALETTE.ink, 'left');
    text(ctx, count > 0 ? `x${count}  ·  ${S.basket[crop.id].value} coins` : '—', row.x + row.w - 8, row.y + 11, '13px sans-serif', PALETTE.plum, 'right');
  }
  if (!any) {
    text(ctx, 'Basket empty.', HARVEST_TRAY.x + 14, SELL_BUTTON.y + 16, '12px sans-serif', '#8a7a6a', 'left');
  }
  const value = basketValue(S);
  ctx.fillStyle = value > 0 ? PALETTE.leaf : '#b8b0a4';
  rr(ctx, SELL_BUTTON.x, SELL_BUTTON.y, SELL_BUTTON.w, SELL_BUTTON.h, 8);
  ctx.fill();
  text(ctx, `Sell all  (B) · ${value} coins`, SELL_BUTTON.x + SELL_BUTTON.w / 2, SELL_BUTTON.y + 16, 'bold 13px sans-serif', '#fff8e7', 'center');
}

function drawGoalPanel(ctx, S) {
  text(ctx, 'SUMMER FAIR — DAY 14', RIGHT_RAIL.x, GOAL_PANEL.y - 6, 'bold 13px sans-serif', PALETTE.plum, 'left');
  ctx.fillStyle = PALETTE.cream;
  rr(ctx, GOAL_PANEL.x, GOAL_PANEL.y, GOAL_PANEL.w, GOAL_PANEL.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#d9c9a8';
  ctx.lineWidth = 1.5;
  rr(ctx, GOAL_PANEL.x, GOAL_PANEL.y, GOAL_PANEL.w, GOAL_PANEL.h, 10);
  ctx.stroke();
  let tierName = null;
  for (const t of FAIR_TIERS) if (S.soldTotal >= t.at) tierName = t.name;
  text(ctx, `Sold so far: ${S.soldTotal} / ${FAIR_GOAL_COINS} coins${tierName ? ` · ${tierName}` : ''}`, GOAL_PANEL.x + 14, GOAL_PANEL.y + 22, 'bold 14px sans-serif', PALETTE.ink, 'left');
  // the bar runs to the top tier (110); ticks mark each tier
  const frac = clamp(S.soldTotal / FAIR_BAR_MAX, 0, 1);
  ctx.fillStyle = '#e8dcc2';
  rr(ctx, GOAL_PANEL.x + 14, GOAL_PANEL.y + 38, GOAL_PANEL.w - 28, 16, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  if (frac > 0) {
    rr(ctx, GOAL_PANEL.x + 14, GOAL_PANEL.y + 38, (GOAL_PANEL.w - 28) * frac, 16, 8);
    ctx.fill();
  }
  for (const t of FAIR_TIERS) {
    const tx = GOAL_PANEL.x + 14 + (GOAL_PANEL.w - 28) * (t.at / FAIR_BAR_MAX);
    ctx.strokeStyle = PALETTE.plum;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tx, GOAL_PANEL.y + 36);
    ctx.lineTo(tx, GOAL_PANEL.y + 56);
    ctx.stroke();
    text(ctx, String(t.at), tx, GOAL_PANEL.y + 66, '10px sans-serif', PALETTE.plum, 'center');
  }
  text(ctx, `Crop varieties picked: ${S.harvestedTypes.length} / 4 · basket ${basketValue(S)} coins`, GOAL_PANEL.x + 14, GOAL_PANEL.y + 84, '12px sans-serif', PALETTE.plum, 'left');
  const ribbon = (label, won, y) => {
    ctx.fillStyle = won ? PALETTE.gold : '#e8dcc2';
    circle(ctx, GOAL_PANEL.x + 24, y, 11, won ? PALETTE.gold : '#e8dcc2');
    text(ctx, '★', GOAL_PANEL.x + 24, y + 1, 'bold 12px sans-serif', won ? '#7a5a00' : '#a89880', 'center');
    text(ctx, label, GOAL_PANEL.x + 42, y, '12px sans-serif', won ? PALETTE.ink : '#8a7a6a', 'left');
  };
  ribbon('All four crops picked', S.ribbons.allCrops, GOAL_PANEL.y + 106);
  ribbon(`${CENTURY_COINS} coins earned in all`, S.ribbons.century, GOAL_PANEL.y + 126);
}

// --- overlays -----------------------------------------------------------------
function drawFairPanel(ctx, S) {
  const f = S.fair;
  ctx.fillStyle = 'rgba(40,26,32,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = PALETTE.cream;
  rr(ctx, FAIR_PANEL.x, FAIR_PANEL.y, FAIR_PANEL.w, FAIR_PANEL.h, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.plum;
  ctx.lineWidth = 3;
  rr(ctx, FAIR_PANEL.x, FAIR_PANEL.y, FAIR_PANEL.w, FAIR_PANEL.h, 16);
  ctx.stroke();
  const cx = FAIR_PANEL.x + FAIR_PANEL.w / 2;
  text(ctx, 'Summer Fair — Market Receipt', cx, FAIR_PANEL.y + 36, 'bold 22px sans-serif', PALETTE.plum, 'center');
  text(ctx, f.met ? 'The fair is a success!' : 'The fair is over — so close!', cx, FAIR_PANEL.y + 72, 'bold 26px sans-serif', f.met ? '#3f8f3f' : '#b3543f', 'center');
  let y = FAIR_PANEL.y + 100;
  if (f.met) {
    text(ctx, `${f.sold - f.goal} coins over the goal!`, cx, y, 'bold 15px sans-serif', '#b3543f', 'center');
    y += 24;
  }
  text(
    ctx,
    f.tier ? `Tier reached: ${f.tier} (${f.tierAt}+ coins)` : `Next tier: ${f.nextTier.name} at ${f.nextTier.at} coins`,
    cx, y, '14px sans-serif', PALETTE.plum, 'center',
  );
  y += 28;
  // column headers, then one illustrated row per crop
  text(ctx, 'Crop', FAIR_PANEL.x + 40, y, 'bold 11px sans-serif', '#8a7a6a', 'left');
  text(ctx, 'Sold', FAIR_PANEL.x + FAIR_PANEL.w - 40, y, 'bold 11px sans-serif', '#8a7a6a', 'right');
  y += 24;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const count = f.soldCounts[id] || 0;
    ctx.save();
    ctx.translate(FAIR_PANEL.x + 54, y + 8);
    ctx.scale(0.16, 0.16);
    drawCrop(ctx, crop, 4, 0, 0, 0);
    ctx.restore();
    text(ctx, crop.name, FAIR_PANEL.x + 70, y, '14px sans-serif', PALETTE.ink, 'left');
    text(ctx, count > 0 ? `x${count} · ${f.soldValues[id] || 0} coins` : '—', FAIR_PANEL.x + FAIR_PANEL.w - 40, y, '14px sans-serif', PALETTE.plum, 'right');
    y += 26;
  }
  ctx.strokeStyle = '#d9c9a8';
  ctx.beginPath();
  ctx.moveTo(FAIR_PANEL.x + 30, y + 4);
  ctx.lineTo(FAIR_PANEL.x + FAIR_PANEL.w - 30, y + 4);
  ctx.stroke();
  y += 28;
  text(ctx, `Total sold: ${f.sold} coins  (goal ${f.goal}) · net ${f.net} coins`, cx, y, 'bold 16px sans-serif', PALETTE.ink, 'center');
  y += 26;
  text(ctx, `Ribbons: ${f.ribbonNames.length ? f.ribbonNames.join(' · ') : 'none yet'}`, cx, y, '14px sans-serif', PALETTE.plum, 'center');
  y += 26;
  text(ctx, `Crop varieties picked: ${f.harvestedTypes.length} / 4`, cx, y, '14px sans-serif', PALETTE.plum, 'center');
  if (f.unpickedRipe > 0) {
    y += 26;
    text(ctx, `${f.unpickedRipe} ripe crop${f.unpickedRipe === 1 ? '' : 's'} left in the beds`, cx, y, '14px sans-serif', '#b3543f', 'center');
  }
  if (f.nextTier) {
    y += 26;
    text(ctx, `Next run: reach ${f.nextTier.at} coins for the ${f.nextTier.name} tier`, cx, y, '14px sans-serif', PALETTE.plum, 'center');
  }
  // a small gold rosette in the panel's top-right corner
  const rx = FAIR_PANEL.x + FAIR_PANEL.w - 52;
  const ry = FAIR_PANEL.y + 44;
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(rx - 10, ry + 16);
  ctx.lineTo(rx - 3, ry + 16);
  ctx.lineTo(rx - 7, ry + 34);
  ctx.lineTo(rx - 14, ry + 28);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(rx + 10, ry + 16);
  ctx.lineTo(rx + 3, ry + 16);
  ctx.lineTo(rx + 7, ry + 34);
  ctx.lineTo(rx + 14, ry + 28);
  ctx.closePath();
  ctx.fill();
  circle(ctx, rx, ry, 20, PALETTE.gold);
  ctx.strokeStyle = '#c98f00';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(rx, ry, 20, 0, Math.PI * 2);
  ctx.stroke();
  star(ctx, rx, ry, 11, '#fff3c4');
  ctx.fillStyle = PALETTE.plum;
  rr(ctx, FAIR_AGAIN_BUTTON.x, FAIR_AGAIN_BUTTON.y, FAIR_AGAIN_BUTTON.w, FAIR_AGAIN_BUTTON.h, 10);
  ctx.fill();
  text(ctx, 'Play again  (R)', FAIR_AGAIN_BUTTON.x + FAIR_AGAIN_BUTTON.w / 2, FAIR_AGAIN_BUTTON.y + 24, 'bold 16px sans-serif', '#fff8e7', 'center');
}

function drawHelpPanel(ctx) {
  ctx.fillStyle = 'rgba(40,26,32,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = PALETTE.cream;
  rr(ctx, HELP_PANEL.x, HELP_PANEL.y, HELP_PANEL.w, HELP_PANEL.h, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.plum;
  ctx.lineWidth = 3;
  rr(ctx, HELP_PANEL.x, HELP_PANEL.y, HELP_PANEL.w, HELP_PANEL.h, 16);
  ctx.stroke();
  const x = HELP_PANEL.x + 36;
  text(ctx, 'How to play Sunnypatch Garden', x, HELP_PANEL.y + 36, 'bold 20px sans-serif', PALETTE.plum, 'left');
  const lines = [
    'You have 14 days — Spring, then Summer — to sell 60 coins of',
    'produce at the Summer Fair. Higher tiers: 85 Harvest Ribbon,',
    '110 Golden Harvest. Crops grow one stage per moist night.',
    '',
    'Plant: click a seed card (1-4), then click an empty bed.',
    'Planting uses one owned seed — buying is separate.',
    'Water: click the can (5), then a bed. Dry < damp < soaked.',
    'One pour adds one level. Rain at dawn adds one to all beds.',
    'A soaked bed still grows tomorrow night.',
    'Pick: click any ripe crop — it glows gold. Peas pick twice,',
    'with two moist nights to regrow.',
    'Hoe (6): clear a bed to plant something else.',
    'Sell: press B or Sell all. Prices are set by the season you',
    'pick in; peak-season crops pay more. Net earnings = sales',
    'minus seeds bought. An empty bed rests one night into rich',
    'soil: +2 on the next harvest only (peas: first picking).',
    '',
    'Move the cursor with WASD or arrows, Space acts, E ends the day.',
    'Keys: 1-4 seeds · 5 can · 6 hoe · B sell · M sound · H help.',
    'Tomorrow’s weather is on the calendar — water before rain and',
    'you waste a pour; water a dry crop and tonight it still grows.',
  ];
  lines.forEach((line, i) => text(ctx, line, x, HELP_PANEL.y + 72 + i * 24, '14px sans-serif', PALETTE.ink, 'left'));
  ctx.fillStyle = PALETTE.plum;
  rr(ctx, HELP_CLOSE.x, HELP_CLOSE.y, HELP_CLOSE.w, HELP_CLOSE.h, 8);
  ctx.fill();
  text(ctx, 'Close', HELP_CLOSE.x + HELP_CLOSE.w / 2, HELP_CLOSE.y + 18, 'bold 13px sans-serif', '#fff8e7', 'center');
}

// --- scene --------------------------------------------------------------------
export function drawScene(ctx, S, ui, now) {
  const season = seasonOf(S.day);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  if (season === 'spring') {
    grad.addColorStop(0, PALETTE.skySpringTop);
    grad.addColorStop(1, PALETTE.skySpringBottom);
  } else {
    grad.addColorStop(0, PALETTE.skySummerTop);
    grad.addColorStop(1, PALETTE.skySummerBottom);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // sun + clouds
  const sunX = 1180 - (S.day * 8);
  circle(ctx, sunX, 96, 30, '#f7c948');
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ellipse(ctx, 180, 60, 46, 14, 'rgba(255,255,255,0.85)');
  ellipse(ctx, 620, 44, 56, 16, 'rgba(255,255,255,0.8)');
  ellipse(ctx, 1020, 70, 40, 12, 'rgba(255,255,255,0.85)');
  // lawn: summer runs a little more golden than spring, with flowers
  ctx.fillStyle = season === 'spring' ? PALETTE.grass : '#a8bd58';
  ctx.fillRect(0, 70, VIEW_W, VIEW_H - 70);
  ctx.fillStyle = 'rgba(121,169,90,0.6)';
  for (let i = 0; i < 24; i++) {
    const gx = (i * 167) % VIEW_W;
    const gy = 130 + ((i * 97) % 600);
    ctx.fillRect(gx, gy, 22, 3);
  }
  for (let i = 0; i < 12; i++) {
    const fx = (i * 211 + 40) % VIEW_W;
    const fy = 110 + ((i * 149) % 620);
    const petal = season === 'spring' ? (i % 2 === 0 ? '#fdf6ff' : '#f6d9f2') : (i % 2 === 0 ? '#f7c948' : '#fff3c4');
    circle(ctx, fx, fy, 3, petal);
    circle(ctx, fx + 3, fy + 2, 2, '#f2b705');
  }
  for (let i = 0; i < 9; i++) drawBed(ctx, S, i, now);
  drawBedTooltip(ctx, S);
  drawGardener(ctx, S, now);
  // cover shot: hold the pour mid-air, droplets falling on the dry squash bed
  if (S.shotHoldPour) {
    const target = bedRect(3);
    const cx = target.x + target.w / 2;
    const top = target.y + 40;
    for (let i = 0; i < 6; i++) {
      const dx = (i - 2.5) * 14;
      const dy = (i % 2) * 18;
      circle(ctx, cx + dx, top + dy, 3.5, '#5b8fd6');
    }
    ellipse(ctx, cx, target.y + target.h - 30, 30, 8, 'rgba(91,143,214,0.5)');
  }
  drawTopBar(ctx, S);
  drawLeftRail(ctx, S);
  drawSeedTray(ctx, S);
  drawHarvestTray(ctx, S);
  drawGoalPanel(ctx, S);
  // particles
  for (const p of S.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    circle(ctx, p.x, p.y, p.size, p.color);
  }
  ctx.globalAlpha = 1;
  // floating texts
  for (const f of S.floaters) {
    const a = Math.max(0, f.life / f.maxLife);
    ctx.globalAlpha = a;
    text(ctx, f.text, f.x, f.y, 'bold 16px sans-serif', f.color, 'center');
  }
  ctx.globalAlpha = 1;
  // toast + hint bar
  ctx.fillStyle = 'rgba(58,46,42,0.92)';
  ctx.fillRect(HINT_BAR.x, HINT_BAR.y, HINT_BAR.w, HINT_BAR.h);
  const toast = S.toast && now < S.toast.until ? S.toast.text : 'WASD / arrows move · Space acts · 1-4 seeds · 5 can · 6 hoe · E end day · B sell · H help';
  text(ctx, toast, VIEW_W / 2, HINT_BAR.y + 20, '13px sans-serif', '#fff8e7', 'center');
  // overnight transition dim
  if (S.transition) {
    const t = S.transition.t;
    const alpha = t < 0.5 ? t * 0.9 : (1 - t) * 0.9;
    ctx.fillStyle = `rgba(30,20,40,${Math.max(0, alpha).toFixed(2)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    if (t >= 0.4 && t < 0.7) {
      text(ctx, S.transition.label, VIEW_W / 2, VIEW_H / 2, 'bold 28px sans-serif', '#fff8e7', 'center');
    }
  }
  if (S.phase === 'fair' && S.fair) drawFairPanel(ctx, S);
  if (S.help) drawHelpPanel(ctx);
}
