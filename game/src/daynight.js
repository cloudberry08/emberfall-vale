// The day-night rhythm: the clock that decides what is safe, the sky
// that shows it, the weather that changes the mood, and the embers that
// drift over the vale when the fire is lit.
import { DAY_LENGTH_S, NIGHT_START, NIGHT_END } from './config.js';

export function createSkyState(seed) {
  return {
    timeOfDay: 0.28,
    day: 1,
    rain: 0,
    rainDrops: Array.from({ length: 130 }, (_, i) => ({
      x: (i * 97) % 1280, y: (i * 173) % 720, speed: 520 + (i % 5) * 60,
    })),
    embers: Array.from({ length: 42 }, (_, i) => ({
      x: (i * 61) % 1280, y: (i * 89) % 720, size: 1.5 + (i % 4) * 0.7, drift: (i % 7) - 3,
    })),
    seed,
  };
}

export function isNightTime(timeOfDay) {
  return timeOfDay >= NIGHT_START && timeOfDay < NIGHT_END;
}

export function timeLabel(timeOfDay, day) {
  const hour = Math.floor(6 + timeOfDay * 24) % 24;
  const minute = Math.floor((timeOfDay * 24 * 60) % 60);
  const padded = String(minute).padStart(2, '0');
  const phase = isNightTime(timeOfDay) ? 'Night' : timeOfDay < 0.18 ? 'Dawn' : timeOfDay < 0.55 ? 'Day' : 'Dusk';
  return `Day ${day} — ${phase} ${hour}:${padded}`;
}

export function advanceClock(sky, dt) {
  sky.timeOfDay += dt / DAY_LENGTH_S;
  if (sky.timeOfDay >= 1) {
    sky.timeOfDay -= 1;
    sky.day += 1;
  }
  // Rain comes and goes in slow waves across the days.
  const wave = Math.sin(sky.timeOfDay * Math.PI * 4 + sky.day * 1.7);
  sky.rain = wave > 0.55 ? (wave - 0.55) * 1.8 : 0;
}

export function skyColors(timeOfDay) {
  if (isNightTime(timeOfDay)) return { top: '#0a1226', mid: '#131c33', glow: '#1d2c4d', darkness: 0.52 };
  if (timeOfDay < 0.14) return { top: '#f2a35e', mid: '#e88a5a', glow: '#ffd9a0', darkness: 0.08 };
  if (timeOfDay < 0.55) return { top: '#7ec3e8', mid: '#a8d8f0', glow: '#eaf7ff', darkness: 0 };
  if (timeOfDay < NIGHT_START) return { top: '#e88a5a', mid: '#c96a4e', glow: '#ffb37a', darkness: 0.12 };
  return { top: '#2a1e3a', mid: '#3a2a4a', glow: '#6a4a6a', darkness: 0.3 };
}

export function drawSky(ctx, sky, camera, canvasWidth) {
  const colors = skyColors(sky.timeOfDay);
  const g = ctx.createLinearGradient(0, 0, 0, 170);
  g.addColorStop(0, colors.top);
  g.addColorStop(1, colors.mid);
  ctx.fillStyle = g;
  ctx.fillRect(camera.x - 40, camera.y - 40, canvasWidth + 80, 180);
  // Sun or moon riding the sky arc, plus stars at night.
  const t = sky.timeOfDay;
  const sunX = camera.x + 80 + t * (canvasWidth - 160);
  const sunY = camera.y - 10 + Math.sin(t * Math.PI) * 60;
  if (isNightTime(t)) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 60; i++) {
      const sx = camera.x + ((i * 211) % canvasWidth);
      const sy = camera.y + ((i * 97) % 110);
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(i * 2.3 + t * 40));
      ctx.globalAlpha = twinkle;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f2ead0';
    ctx.beginPath();
    ctx.arc(sunX, sunY + 30, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d8d0b4';
    ctx.beginPath();
    ctx.arc(sunX - 8, sunY + 24, 6, 0, Math.PI * 2);
    ctx.arc(sunX + 9, sunY + 38, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 70);
    glow.addColorStop(0, 'rgba(255,220,120,0.95)');
    glow.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 24, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The night darkness lives on its own offscreen canvas: the light holes
// are punched out of that layer only, so the fire and the player beneath
// stay bright instead of being erased with the dark.
let darknessLayer = null;

export function drawNightDarkness(ctx, sky, canvasWidth, canvasHeight, lightSpots) {
  const colors = skyColors(sky.timeOfDay);
  if (colors.darkness <= 0) return;
  if (!darknessLayer || darknessLayer.width !== canvasWidth || darknessLayer.height !== canvasHeight) {
    darknessLayer = document.createElement('canvas');
    darknessLayer.width = canvasWidth;
    darknessLayer.height = canvasHeight;
  }
  const layer = darknessLayer.getContext('2d');
  layer.clearRect(0, 0, canvasWidth, canvasHeight);
  layer.fillStyle = `rgba(6,10,28,${colors.darkness})`;
  layer.fillRect(0, 0, canvasWidth, canvasHeight);
  layer.globalCompositeOperation = 'destination-out';
  for (const spot of lightSpots) {
    const g = layer.createRadialGradient(spot.x, spot.y, 10, spot.x, spot.y, spot.radius);
    g.addColorStop(0, 'rgba(0,0,0,0.95)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    layer.fillStyle = g;
    layer.beginPath();
    layer.arc(spot.x, spot.y, spot.radius, 0, Math.PI * 2);
    layer.fill();
  }
  layer.globalCompositeOperation = 'source-over';
  ctx.drawImage(darknessLayer, 0, 0);
}

export function drawRain(ctx, sky, dt, canvasWidth, canvasHeight) {
  if (sky.rain <= 0) return;
  ctx.save();
  ctx.strokeStyle = `rgba(190,210,235,${0.35 + sky.rain * 0.3})`;
  ctx.lineWidth = 1.4;
  for (const drop of sky.rainDrops) {
    drop.y += drop.speed * dt;
    drop.x += 60 * dt;
    if (drop.y > canvasHeight) { drop.y = -20; drop.x = Math.random() * canvasWidth; }
    ctx.beginPath();
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - 4, drop.y + 16);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawEmbers(ctx, sky, dt, canvasWidth, canvasHeight, fireScreen) {
  if (!fireScreen) return;
  ctx.save();
  // Embers rise in a narrow cone straight above the fire, never scattered
  // across the screen: each one keeps a fixed sideways offset from the fire.
  for (const ember of sky.embers) {
    if (ember.offsetX === undefined) ember.offsetX = (Math.random() - 0.5) * 70;
    if (ember.height === undefined) ember.height = Math.random() * 130;
    ember.height += 34 * dt;
    if (ember.height > 130) {
      ember.height = 0;
      ember.offsetX = (Math.random() - 0.5) * 70;
    }
    const x = fireScreen.x + ember.offsetX + Math.sin(ember.height * 0.09) * 5;
    const y = fireScreen.y - ember.height;
    if (x < 0 || x > canvasWidth || y < 0) continue;
    ctx.fillStyle = ember.size > 3 ? '#ffb14d' : '#ff7a3c';
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(x, y, ember.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  void canvasHeight;
}
