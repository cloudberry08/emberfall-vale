// The vale itself: generation of trees, rocks, berry bushes and ponds,
// plus all the ground and scenery drawing with texture and shading.
import { WORLD_WIDTH, WORLD_HEIGHT, PALETTE } from './config.js';
import { makeSeededRandom, rangeRandom, pickFrom } from './random.js';

export function generateVale(seed) {
  const random = makeSeededRandom(seed);
  const trees = [];
  const rocks = [];
  const bushes = [];
  const tufts = [];
  const flowers = [];
  const ponds = [
    { x: 2050, y: 420, rx: 190, ry: 110 },
    { x: 420, y: 1520, rx: 150, ry: 90 },
  ];
  for (let i = 0; i < 64; i++) {
    const x = rangeRandom(random, 90, WORLD_WIDTH - 90);
    const y = rangeRandom(random, 120, WORLD_HEIGHT - 90);
    if (ponds.some((p) => Math.hypot((x - p.x) / p.rx, (y - p.y) / p.ry) < 1.25)) continue;
    if (Math.hypot(x - WORLD_WIDTH / 2, y - WORLD_HEIGHT / 2) < 190) continue;
    trees.push({
      x, y,
      kind: pickFrom(random, ['pine', 'pine', 'oak', 'birch']),
      size: rangeRandom(random, 0.8, 1.35),
      wood: 3,
      sway: random() * Math.PI * 2,
    });
  }
  for (let i = 0; i < 26; i++) {
    rocks.push({
      x: rangeRandom(random, 80, WORLD_WIDTH - 80),
      y: rangeRandom(random, 120, WORLD_HEIGHT - 80),
      size: rangeRandom(random, 0.7, 1.5),
      stone: 3,
    });
  }
  for (let i = 0; i < 22; i++) {
    bushes.push({
      x: rangeRandom(random, 80, WORLD_WIDTH - 80),
      y: rangeRandom(random, 120, WORLD_HEIGHT - 80),
      size: rangeRandom(random, 0.85, 1.3),
      berries: 3,
    });
  }
  for (let i = 0; i < 420; i++) {
    tufts.push({
      x: rangeRandom(random, 40, WORLD_WIDTH - 40),
      y: rangeRandom(random, 90, WORLD_HEIGHT - 40),
      lean: rangeRandom(random, -0.4, 0.4),
      tone: pickFrom(random, ['#6fa04a', '#557f35', '#7fae55', '#4a7030']),
    });
  }
  for (let i = 0; i < 90; i++) {
    flowers.push({
      x: rangeRandom(random, 50, WORLD_WIDTH - 50),
      y: rangeRandom(random, 100, WORLD_HEIGHT - 50),
      color: pickFrom(random, ['#e8d44d', '#d96a8b', '#e8e8e8', '#c98ae0']),
    });
  }
  return {
    seed, trees, rocks, bushes, tufts, flowers, ponds,
    campfireSite: { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2 },
    clouds: Array.from({ length: 9 }, (_, i) => ({
      x: random() * WORLD_WIDTH, y: 60 + random() * 260,
      speed: 6 + random() * 10, scale: rangeRandom(random, 0.8, 1.8), seed: i,
    })),
  };
}

function drawGround(ctx, vale, camera, timeOfDay, isNight) {
  const g = ctx.createLinearGradient(0, camera.y, 0, camera.y + 720);
  if (isNight) {
    g.addColorStop(0, '#22331f');
    g.addColorStop(1, '#141f14');
  } else if (timeOfDay < 0.18) {
    g.addColorStop(0, '#7a8a4a');
    g.addColorStop(1, '#5d7a3c');
  } else {
    g.addColorStop(0, '#6a9a48');
    g.addColorStop(1, '#4f7a34');
  }
  ctx.fillStyle = g;
  ctx.fillRect(camera.x - 40, camera.y - 40, 1360, 800);
  // Mown patches and dirt clearings give the grass a lived-in texture.
  ctx.save();
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 26; i++) {
    const px = ((i * 397) % WORLD_WIDTH);
    const py = ((i * 251) % WORLD_HEIGHT);
    ctx.fillStyle = i % 3 === 0 ? PALETTE.dirt : '#3f6428';
    ctx.beginPath();
    ctx.ellipse(px, py, 90 + (i % 5) * 22, 46 + (i % 4) * 14, (i % 7) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  for (const pond of vale.ponds) {
    ctx.save();
    ctx.fillStyle = isNight ? '#16283d' : '#3f7fa8';
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y - 12, pond.rx * 0.62, pond.ry * 0.42, 0, Math.PI * 1.05, Math.PI * 1.75);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.ellipse(pond.x - 30, pond.y + 18, pond.rx * 0.4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Grass tufts and flowers: cheap speckles that make the ground read rich.
  for (const tuft of vale.tufts) {
    if (tuft.x < camera.x - 30 || tuft.x > camera.x + 1310) continue;
    if (tuft.y < camera.y - 30 || tuft.y > camera.y + 750) continue;
    ctx.strokeStyle = tuft.tone;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tuft.x - 5, tuft.y);
    ctx.lineTo(tuft.x - 7 + tuft.lean * 10, tuft.y - 11);
    ctx.moveTo(tuft.x, tuft.y);
    ctx.lineTo(tuft.x + tuft.lean * 10, tuft.y - 13);
    ctx.moveTo(tuft.x + 5, tuft.y);
    ctx.lineTo(tuft.x + 7 + tuft.lean * 10, tuft.y - 10);
    ctx.stroke();
  }
  for (const flower of vale.flowers) {
    if (flower.x < camera.x - 20 || flower.x > camera.x + 1300) continue;
    if (flower.y < camera.y - 20 || flower.y > camera.y + 740) continue;
    ctx.fillStyle = flower.color;
    ctx.beginPath();
    ctx.arc(flower.x, flower.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(flower.x, flower.y, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTree(ctx, tree, elapsed) {
  const sway = Math.sin(elapsed * 0.9 + tree.sway) * 3 * tree.size;
  const s = tree.size;
  ctx.save();
  ctx.translate(tree.x, tree.y);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 26 * s, 9 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4a2c';
  ctx.fillRect(-6 * s, -34 * s, 12 * s, 38 * s);
  ctx.fillStyle = '#7d5a38';
  ctx.fillRect(-6 * s, -34 * s, 4 * s, 38 * s);
  if (tree.kind === 'birch') {
    ctx.fillStyle = '#e8e2d2';
    ctx.fillRect(-6 * s, -34 * s, 12 * s, 38 * s);
    ctx.fillStyle = '#3a3a3a';
    ctx.fillRect(-6 * s, -22 * s, 12 * s, 3 * s);
    ctx.fillRect(-6 * s, -10 * s, 12 * s, 3 * s);
    ctx.fillStyle = '#a8d35e';
    ctx.beginPath();
    ctx.arc(sway, -58 * s, 26 * s, 0, Math.PI * 2);
    ctx.arc(sway - 18 * s, -44 * s, 18 * s, 0, Math.PI * 2);
    ctx.arc(sway + 18 * s, -44 * s, 18 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (tree.kind === 'oak') {
    ctx.fillStyle = PALETTE.oak;
    ctx.beginPath();
    ctx.arc(sway, -62 * s, 30 * s, 0, Math.PI * 2);
    ctx.arc(sway - 24 * s, -46 * s, 20 * s, 0, Math.PI * 2);
    ctx.arc(sway + 24 * s, -46 * s, 20 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d8f3a';
    ctx.beginPath();
    ctx.arc(sway - 10 * s, -70 * s, 18 * s, 0, Math.PI * 2);
    ctx.arc(sway + 14 * s, -56 * s, 14 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = PALETTE.pineDark;
    for (let tier = 0; tier < 3; tier++) {
      const w = (44 - tier * 11) * s;
      const yTop = (-96 + tier * 26) * s;
      ctx.beginPath();
      ctx.moveTo(sway - w / 2, yTop + 34 * s);
      ctx.lineTo(sway, yTop);
      ctx.lineTo(sway + w / 2, yTop + 34 * s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.pine;
    for (let tier = 0; tier < 3; tier++) {
      const w = (36 - tier * 10) * s;
      const yTop = (-92 + tier * 26) * s;
      ctx.beginPath();
      ctx.moveTo(sway - w / 2 + 4 * s, yTop + 30 * s);
      ctx.lineTo(sway + 3 * s, yTop + 2 * s);
      ctx.lineTo(sway + w / 2 - 2 * s, yTop + 30 * s);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawRock(ctx, rock) {
  const s = rock.size;
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 30 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.moveTo(-28 * s, 4);
  ctx.lineTo(-18 * s, -26 * s);
  ctx.lineTo(4 * s, -32 * s);
  ctx.lineTo(26 * s, -12 * s);
  ctx.lineTo(28 * s, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a9a9b0';
  ctx.beginPath();
  ctx.moveTo(-18 * s, -26 * s);
  ctx.lineTo(4 * s, -32 * s);
  ctx.lineTo(12 * s, -14 * s);
  ctx.lineTo(-8 * s, -8 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.rockDark;
  ctx.beginPath();
  ctx.moveTo(4 * s, -32 * s);
  ctx.lineTo(26 * s, -12 * s);
  ctx.lineTo(28 * s, 4);
  ctx.lineTo(8 * s, 2);
  ctx.closePath();
  ctx.fill();
  if (rock.stone <= 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14 * s, -18 * s);
    ctx.lineTo(10 * s, -6 * s);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBush(ctx, bush, elapsed) {
  const s = bush.size;
  const wobble = Math.sin(elapsed * 1.4 + bush.x) * 1.5;
  ctx.save();
  ctx.translate(bush.x, bush.y);
  ctx.fillStyle = '#2c5a24';
  ctx.beginPath();
  ctx.arc(0, -12 * s, 24 * s, 0, Math.PI * 2);
  ctx.arc(-18 * s, -6 * s, 15 * s, 0, Math.PI * 2);
  ctx.arc(18 * s, -6 * s, 15 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3c7a30';
  ctx.beginPath();
  ctx.arc(wobble - 8 * s, -18 * s, 12 * s, 0, Math.PI * 2);
  ctx.arc(wobble + 10 * s, -14 * s, 10 * s, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < bush.berries; i++) {
    const angle = (i / 3) * Math.PI * 2 + 0.6;
    ctx.fillStyle = PALETTE.berry;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * 16 * s, -12 * s + Math.sin(angle) * 10 * s, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * 16 * s - 1.5, -13.5 * s + Math.sin(angle) * 10 * s, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawWorld(ctx, vale, camera, timeOfDay, isNight, elapsed) {
  drawGround(ctx, vale, camera, timeOfDay, isNight);
  const drawables = [];
  for (const tree of vale.trees) if (tree.wood > 0) drawables.push({ y: tree.y, draw: () => drawTree(ctx, tree, elapsed) });
  for (const rock of vale.rocks) drawables.push({ y: rock.y, draw: () => drawRock(ctx, rock) });
  for (const bush of vale.bushes) drawables.push({ y: bush.y, draw: () => drawBush(ctx, bush, elapsed) });
  drawables.sort((a, b) => a.y - b.y);
  for (const item of drawables) item.draw();
  // The vale's edge: dark pine ridge so the world feels enclosed.
  ctx.save();
  ctx.fillStyle = isNight ? '#0e1a12' : '#33502a';
  ctx.beginPath();
  ctx.moveTo(camera.x - 40, camera.y - 40);
  for (let x = camera.x - 40; x < camera.x + 1360; x += 90) {
    const h = 60 + ((x * 7) % 50);
    ctx.lineTo(x, camera.y - 40 + (110 - h) * 0.4);
    ctx.lineTo(x + 45, camera.y - 40);
  }
  ctx.lineTo(camera.x + 1360, camera.y - 40);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawClouds(ctx, vale, elapsed, isNight) {
  ctx.save();
  ctx.globalAlpha = isNight ? 0.16 : 0.5;
  ctx.fillStyle = '#ffffff';
  for (const cloud of vale.clouds) {
    const x = ((cloud.x + elapsed * cloud.speed) % (WORLD_WIDTH + 400)) - 200;
    ctx.beginPath();
    ctx.ellipse(x, cloud.y, 70 * cloud.scale, 20 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 40 * cloud.scale, cloud.y + 6, 50 * cloud.scale, 16 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 44 * cloud.scale, cloud.y + 8, 44 * cloud.scale, 14 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
