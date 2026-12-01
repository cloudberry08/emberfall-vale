// The survivor: movement, the big readable sprite, hunger and health,
// and the floating pickup text that makes every gain read instantly.
import { PLAYER_SPEED, PLAYER_RADIUS, HUNGER_DRAIN_PER_S, STARVE_DAMAGE_PER_S, HEALTH_REGEN_PER_S, PALETTE } from './config.js';
import { clampNumber } from './random.js';

export function createPlayer(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    facing: 1,
    moving: false,
    walkPhase: 0,
    health: 100,
    hunger: 100,
    warmth: 100,
    inventory: { wood: 0, stone: 0, berries: 2, fiber: 0 },
    swing: 0,
    swingTarget: null,
    hurtFlash: 0,
    floaters: [],
  };
}

export function addFloater(player, text, color) {
  player.floaters.push({ text, color: color || '#ffe9a8', life: 1.4, x: player.x, y: player.y - 66 });
  if (player.floaters.length > 8) player.floaters.shift();
}

export function movePlayer(player, input, dt, worldWidth, worldHeight) {
  let dx = 0;
  let dy = 0;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;
  const len = Math.hypot(dx, dy);
  player.moving = len > 0;
  if (len > 0) {
    dx /= len;
    dy /= len;
    if (dx !== 0) player.facing = dx > 0 ? 1 : -1;
    player.walkPhase += dt * 11;
  }
  player.vx = dx * PLAYER_SPEED;
  player.vy = dy * PLAYER_SPEED;
  player.x = clampNumber(player.x + player.vx * dt, 46, worldWidth - 46);
  player.y = clampNumber(player.y + player.vy * dt, 96, worldHeight - 40);
  if (player.swing > 0) player.swing = Math.max(0, player.swing - dt * 2.4);
  if (player.hurtFlash > 0) player.hurtFlash = Math.max(0, player.hurtFlash - dt * 2);
}

export function drainNeeds(player, dt, nearFire) {
  player.hunger = clampNumber(player.hunger - HUNGER_DRAIN_PER_S * dt, 0, 100);
  if (nearFire) player.warmth = clampNumber(player.warmth + 22 * dt, 0, 100);
  else player.warmth = clampNumber(player.warmth - 1.1 * dt, 0, 100);
  if (player.hunger <= 0) {
    player.health = clampNumber(player.health - STARVE_DAMAGE_PER_S * dt, 0, 100);
  } else if (player.health < 100 && player.hunger > 35) {
    player.health = clampNumber(player.health + HEALTH_REGEN_PER_S * dt, 0, 100);
  }
  if (player.warmth <= 0) player.health = clampNumber(player.health - 1.4 * dt, 0, 100);
}

export function eatBerries(player) {
  if (player.inventory.berries <= 0) return false;
  if (player.hunger >= 99 && player.health >= 99) return false;
  player.inventory.berries -= 1;
  player.hunger = clampNumber(player.hunger + 26, 0, 100);
  player.health = clampNumber(player.health + 6, 0, 100);
  addFloater(player, '+26 FOOD  +6 HP', '#ffb3a0');
  return true;
}

export function hurtPlayer(player, damage) {
  player.health = clampNumber(player.health - damage, 0, 100);
  player.hurtFlash = 1;
  addFloater(player, `-${damage} HP`, '#ff7a6a');
}

// A large, readable survivor: hooded ember-orange cloak, backpack, axe in
// hand, boots mid-stride, and a soft shadow so they pop off the grass.
export function drawPlayer(ctx, player, elapsed) {
  const bob = player.moving ? Math.sin(player.walkPhase) * 3 : Math.sin(elapsed * 2) * 1.2;
  const swingAngle = player.swing > 0 ? Math.sin(player.swing * Math.PI) * -1.1 : 0;
  ctx.save();
  ctx.translate(player.x, player.y);
  // A faint warm glow at the belt lantern, so the survivor reads at night.
  const glow = ctx.createRadialGradient(0, -28, 4, 0, -28, 52);
  glow.addColorStop(0, 'rgba(255,190,90,0.22)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -28, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 30, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  const step = player.moving ? Math.sin(player.walkPhase) * 9 : 0;
  // Boots and legs.
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(-13 + step * 0.4, -16 + bob * 0.3, 10, 18);
  ctx.fillRect(3 - step * 0.4, -16 - bob * 0.3, 10, 18);
  // Cloak body, wider than tall, with a shaded fold down the middle.
  ctx.fillStyle = player.hurtFlash > 0.4 ? '#d96a5a' : PALETTE.playerCloak;
  ctx.beginPath();
  ctx.moveTo(-24, 4);
  ctx.quadraticCurveTo(-30, -34, -16, -48);
  ctx.lineTo(16, -48);
  ctx.quadraticCurveTo(30, -34, 24, 4);
  ctx.quadraticCurveTo(0, 10, -24, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.moveTo(-4, -46);
  ctx.lineTo(4, -46);
  ctx.lineTo(6, 2);
  ctx.lineTo(-6, 2);
  ctx.closePath();
  ctx.fill();
  // Belt and satchel.
  ctx.fillStyle = '#5d3a1e';
  ctx.fillRect(-22, -18, 44, 6);
  ctx.fillStyle = '#8a6a3a';
  ctx.fillRect(14 * player.facing - 6, -26, 12, 14);
  // Hooded head with a warm face, big enough to read at a glance.
  ctx.fillStyle = PALETTE.playerHood;
  ctx.beginPath();
  ctx.arc(0, -58 + bob * 0.4, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.skin;
  ctx.beginPath();
  ctx.arc(3 * player.facing, -56 + bob * 0.4, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1a10';
  ctx.beginPath();
  ctx.arc(6 * player.facing, -58 + bob * 0.4, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Arm + axe, swinging when gathering.
  ctx.save();
  ctx.translate(16 * player.facing, -34 + bob * 0.3);
  ctx.rotate(swingAngle * player.facing);
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(14 * player.facing, -16);
  ctx.stroke();
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath();
  ctx.moveTo(14 * player.facing, -16);
  ctx.lineTo(26 * player.facing, -22);
  ctx.lineTo(26 * player.facing, -8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // A small ember lantern glow at the belt so the player reads at night.
  ctx.fillStyle = 'rgba(255,190,90,0.9)';
  ctx.beginPath();
  ctx.arc(-14, -10, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Floating pickup / damage text above the player.
  ctx.save();
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  for (const floater of player.floaters) {
    ctx.globalAlpha = Math.max(0, floater.life / 1.4);
    ctx.fillStyle = floater.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 4;
    ctx.strokeText(floater.text, floater.x, floater.y);
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.restore();
}

export function updateFloaters(player, dt) {
  for (const floater of player.floaters) {
    floater.life -= dt;
    floater.y -= 26 * dt;
  }
  player.floaters = player.floaters.filter((f) => f.life > 0);
}

export function playerRadius() {
  return PLAYER_RADIUS;
}
