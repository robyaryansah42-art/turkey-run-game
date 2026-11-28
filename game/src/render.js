// Everything the player sees, drawn with plain canvas paths — no images, no
// borrowed art. The playfield is a fixed 1280x720 logical area scaled to the
// window, and the farm scrolls past in parallax layers behind the turkey.
import { FIELD, FONT, GOAL_METRES, PALETTE, PX_PER_METRE, TURKEY } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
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

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let buttons = {};

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(FIELD.width * dpr);
    canvas.height = Math.round(FIELD.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  function sky(state) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);
    // Low autumn sun.
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(1050, 150, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 217, 122, 0.25)';
    ctx.beginPath();
    ctx.arc(1050, 150, 78, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(253, 246, 227, 0.16)';
    const scroll = state.distance * PX_PER_METRE;
    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 317 - scroll * 0.12) % 1500 + 1500) % 1500 - 110;
      const cy = 60 + i * 34;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 46, cy + 8, 52, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function hills(state) {
    const scroll = state.distance * PX_PER_METRE;
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 40) {
      ctx.lineTo(x, FIELD.groundY - 120 - Math.sin((x + scroll * 0.25) * 0.004) * 46);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // Pine forest on the far ridge — the goal the turkey is running toward.
    ctx.fillStyle = PALETTE.pine;
    for (let i = 0; i < 14; i += 1) {
      const px = ((i * 173 - scroll * 0.35) % 1500 + 1500) % 1500 - 100;
      const py = FIELD.groundY - 96 - hash(i) * 30;
      const h = 64 + hash(i + 40) * 30;
      ctx.beginPath();
      ctx.moveTo(px - 20, py);
      ctx.lineTo(px, py - h);
      ctx.lineTo(px + 20, py);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 40) {
      ctx.lineTo(x, FIELD.groundY - 52 - Math.sin((x + scroll * 0.5) * 0.006 + 2) * 26);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // The old red barn, sliding by.
    const bx = ((900 - scroll * 0.5) % 2200 + 2200) % 2200 - 500;
    if (bx > -320 && bx < FIELD.width + 60) {
      ctx.fillStyle = PALETTE.barn;
      ctx.fillRect(bx, FIELD.groundY - 148, 220, 148);
      ctx.fillStyle = PALETTE.barnRoof;
      ctx.beginPath();
      ctx.moveTo(bx - 14, FIELD.groundY - 148);
      ctx.lineTo(bx + 110, FIELD.groundY - 208);
      ctx.lineTo(bx + 234, FIELD.groundY - 148);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f2a541';
      ctx.fillRect(bx + 88, FIELD.groundY - 108, 44, 108);
      ctx.strokeStyle = '#4a1e16';
      ctx.lineWidth = 4;
      ctx.strokeRect(bx + 88, FIELD.groundY - 108, 44, 108);
      ctx.beginPath();
      ctx.moveTo(bx + 88, FIELD.groundY - 108);
      ctx.lineTo(bx + 132, FIELD.groundY);
      ctx.moveTo(bx + 132, FIELD.groundY - 108);
      ctx.lineTo(bx + 88, FIELD.groundY);
      ctx.stroke();
    }
  }

  function ground(state) {
    const scroll = state.distance * PX_PER_METRE;
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    // Fence posts rattling past.
    ctx.fillStyle = PALETTE.fence;
    const startPost = Math.floor(scroll / 130);
    for (let i = startPost; i < startPost + 12; i += 1) {
      const px = i * 130 - scroll + 40;
      if (px < -20 || px > FIELD.width + 20) continue;
      ctx.fillRect(px, FIELD.groundY - 44, 10, 44);
      ctx.fillRect(px - 60, FIELD.groundY - 34, 130, 6);
      ctx.fillRect(px - 60, FIELD.groundY - 18, 130, 6);
    }
    // Grass tufts, pumpkins and fallen leaves, scattered by a hash of their slot.
    for (let i = startPost * 2; i < startPost * 2 + 24; i += 1) {
      const gx = i * 67 - scroll * 1.0 + 20;
      if (gx < -30 || gx > FIELD.width + 30) continue;
      const h = hash(i * 3 + 1);
      const gy = FIELD.groundY + 16 + h * 76;
      if (h < 0.16) {
        ctx.fillStyle = '#e8862e';
        ctx.beginPath();
        ctx.ellipse(gx, gy, 16, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6fae4e';
        ctx.fillRect(gx - 2, gy - 14, 4, 8);
      } else if (h < 0.55) {
        ctx.strokeStyle = PALETTE.grass;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx - 5, gy - 12);
        ctx.moveTo(gx + 4, gy);
        ctx.lineTo(gx + 8, gy - 10);
        ctx.moveTo(gx + 8, gy);
        ctx.lineTo(gx + 12, gy - 13);
        ctx.stroke();
      } else if (h < 0.7) {
        ctx.fillStyle = '#d2691e';
        ctx.beginPath();
        ctx.ellipse(gx, gy, 7, 4, h, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawOven(o) {
    const x = o.x;
    const y = o.y;
    // Heat shimmer glow.
    ctx.fillStyle = 'rgba(255, 154, 46, 0.18)';
    ctx.beginPath();
    ctx.ellipse(x + o.width / 2, y + 10, o.width * 0.9, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    // Chimney.
    ctx.fillStyle = PALETTE.ovenBody;
    ctx.fillRect(x + o.width - 30, y - 26, 22, 30);
    ctx.fillStyle = 'rgba(120, 120, 120, 0.5)';
    ctx.beginPath();
    ctx.ellipse(x + o.width - 19, y - 30 - Math.sin(o.wobble) * 3, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body and door.
    ctx.fillStyle = PALETTE.ovenBody;
    roundRect(ctx, x, y, o.width, o.height, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.ovenDoor;
    roundRect(ctx, x + 10, y + 16, o.width - 20, o.height - 30, 6);
    ctx.fill();
    // Fire in the door window.
    ctx.fillStyle = PALETTE.ovenFire;
    roundRect(ctx, x + 20, y + 34, o.width - 40, 34, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.ovenGlow;
    ctx.beginPath();
    ctx.moveTo(x + 26, y + 64);
    ctx.quadraticCurveTo(x + 34, y + 38, x + 44, y + 58);
    ctx.quadraticCurveTo(x + 52, y + 40, x + 62, y + 62);
    ctx.quadraticCurveTo(x + 66, y + 50, x + 70, y + 64);
    ctx.closePath();
    ctx.fill();
    // Handle.
    ctx.fillStyle = '#8a8f98';
    ctx.fillRect(x + 14, y + 78, o.width - 28, 6);
  }

  function drawKnife(o) {
    const x = o.x + o.width / 2;
    const tipY = o.y;
    const baseY = FIELD.groundY;
    // Blade stuck point-first in the dirt, handle up.
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(x - 13, baseY - 6);
    ctx.lineTo(x - 10, tipY + 26);
    ctx.lineTo(x + 2, tipY);
    ctx.lineTo(x + 12, tipY + 30);
    ctx.lineTo(x + 13, baseY - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeEdge;
    ctx.beginPath();
    ctx.moveTo(x - 10, tipY + 26);
    ctx.lineTo(x + 2, tipY);
    ctx.lineTo(x + 6, tipY + 24);
    ctx.closePath();
    ctx.fill();
    // Handle.
    ctx.fillStyle = PALETTE.knifeHandle;
    roundRect(ctx, x - 9, tipY - 26, 18, 30, 6);
    ctx.fill();
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(x - 9, tipY - 2, 18, 4);
    // A glint.
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 6, tipY + 44);
    ctx.lineTo(x + 1, tipY + 18);
    ctx.stroke();
  }

  function drawFence(o) {
    const x = o.x;
    ctx.fillStyle = PALETTE.fence;
    ctx.fillRect(x, o.y + 8, 8, o.height - 8);
    ctx.fillRect(x + o.width - 8, o.y + 8, 8, o.height - 8);
    ctx.fillRect(x - 4, o.y + 16, o.width + 8, 9);
    ctx.fillRect(x - 4, o.y + 42, o.width + 8, 9);
    ctx.fillStyle = '#a06a35';
    ctx.beginPath();
    ctx.moveTo(x, o.y + 8);
    ctx.lineTo(x + 4, o.y);
    ctx.lineTo(x + 8, o.y + 8);
    ctx.closePath();
    ctx.moveTo(x + o.width - 8, o.y + 8);
    ctx.lineTo(x + o.width - 4, o.y);
    ctx.lineTo(x + o.width, o.y + 8);
    ctx.closePath();
    ctx.fill();
  }

  function drawLine(o) {
    const x = o.x;
    const ropeY = o.y + 4;
    // Poles.
    ctx.fillStyle = PALETTE.fence;
    ctx.fillRect(x + 2, o.y, 7, o.height);
    ctx.fillRect(x + o.width - 9, o.y, 7, o.height);
    // Rope with a sag.
    ctx.strokeStyle = '#d9c9a8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 5, ropeY);
    ctx.quadraticCurveTo(x + o.width / 2, ropeY + 14, x + o.width - 5, ropeY);
    ctx.stroke();
    // Hanging pots and a pan — the part that bonks a standing turkey.
    const pots = [0.25, 0.5, 0.75];
    for (const f of pots) {
      const px = x + o.width * f;
      const py = ropeY + 6 + Math.sin(f * 9) * 4;
      ctx.strokeStyle = '#d9c9a8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, ropeY + 4);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.fillStyle = '#5a5f6a';
      ctx.beginPath();
      ctx.ellipse(px, py + 12, 11, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a3f4a';
      ctx.beginPath();
      ctx.ellipse(px, py + 10, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCorn(p, time) {
    const bob = Math.sin(time * 3 + p.bob) * 4;
    const x = p.x;
    const y = p.y + bob;
    ctx.fillStyle = PALETTE.cornHusk;
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 8);
    ctx.quadraticCurveTo(x - 22, y + 22, x - 10, y + 26);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 8);
    ctx.quadraticCurveTo(x + 22, y + 22, x + 10, y + 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(x, y, 11, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a92e';
    for (let r = -1; r <= 1; r += 1) {
      ctx.fillRect(x - 7 + r * 7, y - 10, 2, 20);
    }
  }

  function drawFeather(p, time) {
    const bob = Math.sin(time * 2.4 + p.bob) * 6;
    const x = p.x;
    const y = p.y + bob;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(time * 1.5 + p.bob) * 0.25);
    ctx.fillStyle = PALETTE.feather;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9962e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(0, 26);
    ctx.stroke();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(0, -4, 4, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTurkey(state, caught) {
    const t = state.turkey;
    const x = TURKEY.x;
    const feetY = t.feetY;
    const blink = t.invuln > 0 && Math.floor(t.invuln * 12) % 2 === 0;
    if (blink && !caught) return;
    const bob = t.onGround ? Math.abs(Math.sin(t.runPhase)) * 4 : 0;
    const bodyY = feetY - 34 - bob;
    ctx.save();
    ctx.translate(x, bodyY);
    if (caught) ctx.rotate(0.12);
    // Tail fan.
    for (let i = 0; i < 4; i += 1) {
      const spread = (i - 1.5) * 0.42;
      ctx.save();
      ctx.translate(-26, 2);
      ctx.rotate(spread - 0.5);
      ctx.fillStyle = PALETTE.turkeyTail[i];
      ctx.beginPath();
      ctx.ellipse(-16, -8, 26, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Legs (or tucked when sliding / airborne).
    ctx.strokeStyle = PALETTE.leg;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    if (t.sliding) {
      ctx.beginPath();
      ctx.moveTo(-6, 12);
      ctx.lineTo(-22, feetY - bodyY);
      ctx.moveTo(8, 12);
      ctx.lineTo(20, feetY - bodyY);
      ctx.stroke();
    } else if (t.onGround) {
      const swing = Math.sin(t.runPhase) * 12;
      ctx.beginPath();
      ctx.moveTo(-4, 14);
      ctx.lineTo(-4 + swing, feetY - bodyY);
      ctx.moveTo(8, 14);
      ctx.lineTo(8 - swing, feetY - bodyY);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-4, 14);
      ctx.lineTo(-12, feetY - bodyY - 8);
      ctx.moveTo(8, 14);
      ctx.lineTo(16, feetY - bodyY - 6);
      ctx.stroke();
    }
    // Body.
    ctx.fillStyle = t.sliding ? PALETTE.turkeyDark : PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(4, 0, 34, t.sliding ? 15 : 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.ellipse(0, -8, 20, 12, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = PALETTE.turkeyDark;
    ctx.beginPath();
    ctx.ellipse(-2, 2, 18, 11, t.sliding ? 0.1 : -0.5 + Math.sin(t.runPhase) * 0.12, 0, Math.PI * 2);
    ctx.fill();
    // Neck and head.
    ctx.strokeStyle = PALETTE.turkeyBody;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(28, -12);
    ctx.quadraticCurveTo(38, -26, 36, -36);
    ctx.stroke();
    ctx.fillStyle = PALETTE.turkeyHead;
    ctx.beginPath();
    ctx.arc(37, -40, 12, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(47, -42);
    ctx.lineTo(60, -38);
    ctx.lineTo(47, -34);
    ctx.closePath();
    ctx.fill();
    // Wattle.
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(44, -30, 4, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Eye — wide with panic.
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(40, -43, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(41, -44, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmer(state) {
    // gap 100 = far behind (barely on screen), gap 0 = right on the turkey's tail.
    const fx = TURKEY.x - 30 - state.gap * 2.4;
    if (fx < -140) return;
    const feetY = FIELD.groundY;
    const phase = state.turkey.runPhase * 1.15;
    const bob = Math.abs(Math.sin(phase)) * 3;
    ctx.save();
    ctx.translate(fx, feetY - 46 - bob);
    // Legs mid-stride.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    const swing = Math.sin(phase) * 16;
    ctx.beginPath();
    ctx.moveTo(-6, 8);
    ctx.lineTo(-6 + swing, 46);
    ctx.moveTo(8, 8);
    ctx.lineTo(8 - swing, 46);
    ctx.stroke();
    // Overalls and shirt.
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-16, -6, 32, 22);
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(-18, -34, 36, 30);
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-18, -34, 8, 30);
    ctx.fillRect(10, -34, 8, 30);
    // Arm pumping, pitchfork in hand.
    ctx.strokeStyle = PALETTE.farmerSkin;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(14, -26);
    ctx.lineTo(34, -6 + Math.sin(phase) * 4);
    ctx.stroke();
    ctx.strokeStyle = '#8a8f98';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(34, -58);
    ctx.lineTo(40, 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(30, -58);
    ctx.lineTo(26, -70);
    ctx.moveTo(35, -60);
    ctx.lineTo(35, -72);
    ctx.moveTo(40, -58);
    ctx.lineTo(44, -70);
    ctx.stroke();
    // Head, beard, angry brow, straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(0, -46, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8e0d0';
    ctx.beginPath();
    ctx.ellipse(0, -36, 11, 7, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(6, -49, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -55);
    ctx.lineTo(12, -52);
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(0, -56, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -60, 13, 8, 0, Math.PI, 0);
    ctx.fill();
    ctx.restore();
    // "He's gaining!" warning when the gap gets small.
    if (state.gap < 26 && !state.over) {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `bold 22px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('HE IS RIGHT BEHIND YOU!', FIELD.width / 2, 108);
    }
  }

  function drawHud(state, best) {
    ctx.textBaseline = 'alphabetic';
    // Top strip.
    ctx.fillStyle = 'rgba(24, 16, 40, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, 64);
    // Hearts.
    ctx.font = '28px ' + FONT;
    ctx.textAlign = 'left';
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = i < state.hearts ? '#ff5a6e' : 'rgba(253,246,227,0.25)';
      ctx.fillText('♥', 24 + i * 34, 44);
    }
    // Score and distance.
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText(`SCORE ${Math.floor(state.score)}`, 140, 43);
    ctx.font = `22px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`${Math.floor(state.distance)} m  ·  BEST ${best}`, 340, 42);
    // Progress to the forest.
    const barX = 640;
    const barW = 330;
    const progress = Math.min(1, state.distance / GOAL_METRES);
    ctx.fillStyle = 'rgba(253,246,227,0.25)';
    roundRect(ctx, barX, 22, barW, 16, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.good;
    roundRect(ctx, barX, 22, barW * progress, 16, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('🌲 FOREST', barX + barW + 62, 35);
    ctx.textAlign = 'left';
    // Farmer gap meter.
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('FARMER', 1080, 20);
    ctx.fillStyle = 'rgba(253,246,227,0.25)';
    roundRect(ctx, 1080, 26, 150, 12, 6);
    ctx.fill();
    ctx.fillStyle = state.gap < 26 ? PALETTE.danger : PALETTE.ovenGlow;
    roundRect(ctx, 1080, 26, 150 * (state.gap / 100), 12, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT}`;
    ctx.fillText(state.gap < 26 ? 'CLOSING IN!' : 'behind you', 1080, 52);
    // Controls hint, bottom left.
    ctx.fillStyle = 'rgba(253,246,227,0.6)';
    ctx.font = `15px ${FONT}`;
    ctx.fillText('SPACE / CLICK jump  ·  ↓ slide  ·  P pause  ·  M mute', 24, FIELD.height - 16);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  function button(id, x, y, w, h, label) {
    buttons[id] = { x, y, width: w, height: h };
    ctx.fillStyle = '#f2a541';
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.fillStyle = '#2b1d4e';
    ctx.font = `bold 24px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h / 2 + 8);
    ctx.textAlign = 'left';
  }

  function statLine(label, value, x, y) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `20px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(value, x + 300, y);
    ctx.textAlign = 'left';
  }

  function drawTitle(state, best) {
    panel(290, 92, 700, 500);
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText('TURKEY ESCAPE', 640, 178);
    ctx.fillStyle = PALETTE.ovenGlow;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText('— Thanksgiving Getaway —', 640, 216);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '19px ' + FONT;
    ctx.fillText('Thanksgiving is coming, and you are the main course.', 640, 262);
    ctx.fillText('Outrun the farmer, leap the ovens, duck the knives —', 640, 292);
    ctx.fillText('and reach the pine forest 1,500 m away to live free.', 640, 322);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '19px ' + FONT;
    ctx.fillText('SPACE / CLICK — jump      ↓ / S — slide under lines', 640, 372);
    ctx.fillText('Corn buys room from the farmer. Golden feathers buy more.', 640, 402);
    ctx.fillStyle = PALETTE.ovenGlow;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('3 hits and the farmer catches you. Do not get caught.', 640, 436);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '18px ' + FONT;
      ctx.fillText(`Best score so far: ${best}`, 640, 468);
    }
    button('start', 490, 492, 300, 56, '▶  START RUNNING');
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '15px ' + FONT;
    ctx.fillText('or press SPACE', 640, 580);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 12, 36, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(440, 250, 400, 200);
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillText('PAUSED', 640, 322);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '19px ' + FONT;
    ctx.fillText('Press P or SPACE to keep running', 640, 366);
    ctx.fillText('The farmer waits for no turkey.', 640, 396);
    ctx.textAlign = 'left';
  }

  function drawOver(state, best) {
    const escaped = state.over === 'escaped';
    panel(330, 96, 620, 500);
    ctx.textAlign = 'center';
    ctx.fillStyle = escaped ? PALETTE.good : PALETTE.danger;
    ctx.font = `bold 58px ${FONT}`;
    ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', 640, 176);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px ' + FONT;
    if (escaped) {
      ctx.fillText('You made it to the pine forest. The farmer', 640, 220);
      ctx.fillText('is still looking for you — but dinner is off.', 640, 248);
    } else {
      ctx.fillText('The farmer got you. The oven was already hot.', 640, 220);
      ctx.fillText('Better luck next Thanksgiving.', 640, 248);
    }
    const x = 490;
    statLine('Distance', `${Math.floor(state.distance)} m / ${GOAL_METRES} m`, x, 310);
    statLine('Score', `${Math.floor(state.score)}`, x, 344);
    statLine('Corn eaten', `${state.cornEaten}`, x, 378);
    statLine('Golden feathers', `${state.feathers}`, x, 412);
    statLine('Best score', `${Math.max(best, Math.floor(state.score))}`, x, 446);
    button('restart', 490, 490, 300, 56, '↻  RUN AGAIN');
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '15px ' + FONT;
    ctx.fillText('or press R / SPACE', 640, 580);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best) {
    buttons = {};
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    sky(state);
    hills(state);
    ground(state);
    for (const p of state.pickups) {
      if (p.taken) continue;
      if (p.kind === 'corn') drawCorn(p, state.time);
      else drawFeather(p, state.time);
    }
    for (const o of state.obstacles) {
      if (o.kind === 'oven') drawOven(o);
      else if (o.kind === 'knife') drawKnife(o);
      else if (o.kind === 'fence') drawFence(o);
      else drawLine(o);
    }
    drawFarmer(state);
    drawTurkey(state, screen === SCREEN_OVER && state.over === 'caught');
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return {
    draw,
    getButtons() {
      return buttons;
    },
  };
}
