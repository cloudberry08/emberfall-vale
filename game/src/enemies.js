// Wolves: the night threat. They stalk from the dark, circle a campfire
// instead of charging through it, chew on walls, and bite when close.
// A wolf that can be seen coming is a fair fight; the camera and the
// red warning at the screen edge make sure it is seen.
import { WOLF_SPEED, WOLF_ATTACK_RANGE, WOLF_BITE_DAMAGE, MAX_WOLVES_AT_NIGHT } from './config.js';
import { clampNumber, distanceBetween } from './random.js';
import { hurtPlayer } from './player.js';

export function createWolfPack() {
  return { wolves: [], spawnTimer: 4, biteTimer: 0 };
}

export function spawnWolf(pack, x, y) {
  pack.wolves.push({
    x, y, phase: Math.random() * Math.PI * 2,
    state: 'stalk',
    biteCooldown: 0,
    hp: 30,
    flash: 0,
  });
}

export function spawnNightWolves(pack, player, random, count) {
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const dist = 620 + random() * 260;
    spawnWolf(pack, player.x + Math.cos(angle) * dist, player.y + Math.sin(angle) * dist * 0.7);
  }
}

function wolfNearFire(wolf, campfires) {
  return campfires.some((fire) => Math.hypot(wolf.x - fire.x, wolf.y - fire.y) < 150);
}

export function updateWolves(pack, player, build, dt, isNight, elapsed, onBite) {
  if (isNight) {
    pack.spawnTimer -= dt;
    if (pack.spawnTimer <= 0 && pack.wolves.length < MAX_WOLVES_AT_NIGHT) {
      pack.spawnTimer = 9 + Math.random() * 6;
      const angle = Math.random() * Math.PI * 2;
      spawnWolf(pack, player.x + Math.cos(angle) * 700, player.y + Math.sin(angle) * 480);
    }
  }
  for (const wolf of pack.wolves) {
    wolf.phase += dt * 9;
    if (wolf.biteCooldown > 0) wolf.biteCooldown -= dt;
    if (wolf.flash > 0) wolf.flash -= dt;
    const distToPlayer = distanceBetween(wolf, player);
    // A wall between wolf and player gets chewed instead of the player.
    let blockedByWall = null;
    for (const wall of build.walls) {
      if (Math.hypot(wolf.x - wall.x, wolf.y - wall.y) < 70 && Math.hypot(player.x - wall.x, player.y - wall.y) < 190) {
        blockedByWall = wall;
        break;
      }
    }
    if (blockedByWall) {
      wolf.state = 'chew';
      const dx = blockedByWall.x - wolf.x;
      const dy = blockedByWall.y - wolf.y;
      const len = Math.hypot(dx, dy) || 1;
      wolf.x += (dx / len) * WOLF_SPEED * 0.4 * dt;
      wolf.y += (dy / len) * WOLF_SPEED * 0.4 * dt;
      if (wolf.biteCooldown <= 0) {
        wolf.biteCooldown = 1.1;
        blockedByWall.hp -= 6;
      }
      continue;
    }
    if (wolfNearFire(wolf, build.campfires)) {
      // Circle the firelight warily instead of charging in.
      wolf.state = 'circle';
      const fire = build.campfires[0];
      const angle = Math.atan2(wolf.y - fire.y, wolf.x - fire.x) + dt * 0.55;
      const radius = 165;
      wolf.x = fire.x + Math.cos(angle) * radius;
      wolf.y = fire.y + Math.sin(angle) * radius * 0.8;
      continue;
    }
    wolf.state = distToPlayer < 240 ? 'hunt' : 'stalk';
    const speed = wolf.state === 'hunt' ? WOLF_SPEED * 1.25 : WOLF_SPEED * 0.7;
    const dx = player.x - wolf.x;
    const dy = player.y - wolf.y;
    const len = Math.hypot(dx, dy) || 1;
    wolf.x += (dx / len) * speed * dt;
    wolf.y += (dy / len) * speed * dt;
    wolf.x = clampNumber(wolf.x, 40, 2560);
    wolf.y = clampNumber(wolf.y, 90, 1860);
    if (distToPlayer < WOLF_ATTACK_RANGE && wolf.biteCooldown <= 0) {
      wolf.biteCooldown = 1.3;
      hurtPlayer(player, WOLF_BITE_DAMAGE);
      onBite();
    }
  }
  build.walls = build.walls.filter((wall) => wall.hp > 0);
  if (!isNight && elapsed > 4) {
    // Dawn: the pack melts back into the treeline.
    pack.wolves = pack.wolves.filter((wolf) => distanceBetween(wolf, player) < 500);
    if (pack.wolves.length > 0 && Math.random() < dt * 0.5) pack.wolves.shift();
  }
  void elapsed;
}

// A grey wolf with a dark back, pale belly, pointed ears and glowing eyes
// — easy to tell apart from the player at a glance, day or night.
export function drawWolf(ctx, wolf, isNight) {
  const runBob = Math.sin(wolf.phase) * 3;
  const facing = wolf.x < 1300 ? 1 : -1;
  ctx.save();
  ctx.translate(wolf.x, wolf.y);
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 30, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  const legSwing = Math.sin(wolf.phase) * 7;
  ctx.strokeStyle = '#45454e';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-14, -6); ctx.lineTo(-14 + legSwing, 4);
  ctx.moveTo(14, -6); ctx.lineTo(14 - legSwing, 4);
  ctx.moveTo(-4, -4); ctx.lineTo(-4 - legSwing, 4);
  ctx.moveTo(6, -4); ctx.lineTo(6 + legSwing, 4);
  ctx.stroke();
  ctx.fillStyle = wolf.flash > 0 ? '#c8c8d0' : '#6f6f78';
  ctx.beginPath();
  ctx.ellipse(0, -14 + runBob * 0.4, 30, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8d8d96';
  ctx.beginPath();
  ctx.ellipse(-4, -10, 20, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail.
  ctx.strokeStyle = '#45454e';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-28, -18);
  ctx.quadraticCurveTo(-42, -24 + runBob, -38, -8);
  ctx.stroke();
  // Head, ears, snout.
  ctx.fillStyle = '#6f6f78';
  ctx.beginPath();
  ctx.arc(28 * facing, -26 + runBob * 0.4, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(20 * facing, -36);
  ctx.lineTo(24 * facing, -48);
  ctx.lineTo(30 * facing, -36);
  ctx.closePath();
  ctx.moveTo(30 * facing, -37);
  ctx.lineTo(36 * facing, -48);
  ctx.lineTo(40 * facing, -36);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#45454e';
  ctx.beginPath();
  ctx.ellipse(40 * facing, -22 + runBob * 0.4, 9, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Glowing eyes — the first thing you see of a wolf in the dark.
  ctx.fillStyle = isNight ? '#ffd23e' : '#ff5a3c';
  ctx.beginPath();
  ctx.arc(30 * facing, -29 + runBob * 0.4, 2.6, 0, Math.PI * 2);
  ctx.arc(36 * facing, -29 + runBob * 0.4, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawWolfWarnings(ctx, pack, camera, canvasWidth, canvasHeight) {
  for (const wolf of pack.wolves) {
    const onScreen = wolf.x > camera.x - 20 && wolf.x < camera.x + canvasWidth + 20
      && wolf.y > camera.y - 20 && wolf.y < camera.y + canvasHeight + 20;
    if (onScreen) continue;
    const cx = Math.max(40, Math.min(canvasWidth - 40, wolf.x - camera.x));
    const cy = Math.max(40, Math.min(canvasHeight - 40, wolf.y - camera.y));
    ctx.save();
    ctx.fillStyle = '#ff5a3c';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 12);
    ctx.lineTo(cx + 11, cy + 8);
    ctx.lineTo(cx - 11, cy + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', cx, cy + 5);
    ctx.restore();
  }
}
