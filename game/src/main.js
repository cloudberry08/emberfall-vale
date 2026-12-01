// Emberfall Vale: the game loop, input, camera and render order.
// A 2D canvas survival game — gather by day, build before dark, survive
// the wolves at night. No network, no libraries, just these modules.
import { WORLD_WIDTH, WORLD_HEIGHT } from './config.js';
import { makeSeededRandom } from './random.js';
import { generateVale, drawWorld, drawClouds } from './world.js';
import { createPlayer, movePlayer, drainNeeds, eatBerries, drawPlayer, updateFloaters, hurtPlayer } from './player.js';
import { createGatherState, updateGathering, drawGatherPrompt } from './gather.js';
import { createBuildState, tryBuild, nearestCampfire, updateBuild, drawStructures } from './build.js';
import { createWolfPack, updateWolves, drawWolf, drawWolfWarnings, spawnNightWolves } from './enemies.js';
import { createSkyState, advanceClock, isNightTime, drawSky, drawNightDarkness, drawRain, drawEmbers } from './daynight.js';
import { drawHud, drawStartCard, drawGameOver } from './hud.js';
import { createSoundBank, enableSound, playPickupSound, playBuildSound, playBiteSound, playWolfHowl, toggleMute } from './audio.js';
import { stageScreenshotShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shotName = params.get('shot');
const random = makeSeededRandom(seed);

const vale = generateVale(seed);
const player = createPlayer(vale.campfireSite.x, vale.campfireSite.y + 140);
const gather = createGatherState();
const build = createBuildState();
const pack = createWolfPack();
const sky = createSkyState(seed);
const sound = createSoundBank();

const state = {
  vale, player, gather, build, pack, sky,
  started: false, over: false, freezeClock: false,
  elapsed: 0, message: '', messageLife: 0, wolvesHowled: false,
};

const input = { left: false, right: false, up: false, down: false, gather: false };
const camera = { x: 0, y: 0 };

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function readKeys(event, down) {
  const key = event.key.toLowerCase();
  if (key === 'arrowleft' || key === 'a') input.left = down;
  if (key === 'arrowright' || key === 'd') input.right = down;
  if (key === 'arrowup' || key === 'w') input.up = down;
  if (key === 'arrowdown' || key === 's') input.down = down;
  if (key === 'e') input.gather = down;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
}

window.addEventListener('keydown', (event) => {
  readKeys(event, true);
  const key = event.key.toLowerCase();
  if (!state.started) {
    state.started = true;
    enableSound(sound);
    state.message = 'Gather wood and stone — build a campfire before dusk';
    state.messageLife = 5;
  }
  if (key === 'b') build.menuOpen = !build.menuOpen;
  if (key === '1') { if (tryBuild(build, player, 'campfire')) playBuildSound(sound); }
  if (key === '2') { if (tryBuild(build, player, 'wall')) playBuildSound(sound); }
  if (key === '3') { if (tryBuild(build, player, 'torch')) playBuildSound(sound); }
  if (key === 'f') eatBerries(player);
  if (key === 'm') { const muted = toggleMute(sound); state.message = muted ? 'Sound muted' : 'Sound on'; state.messageLife = 1.5; }
  if (key === 'r' && state.over) restartGame();
});
window.addEventListener('keyup', (event) => readKeys(event, false));
canvas.addEventListener('pointerdown', (event) => {
  if (!state.started) {
    state.started = true;
    enableSound(sound);
    state.message = 'Gather wood and stone — build a campfire before dusk';
    state.messageLife = 5;
    return;
  }
  if (build.menuOpen) {
    const rect = canvas.getBoundingClientRect();
    const mx = event.clientX - rect.left;
    const my = event.clientY - rect.top;
    const menuX = canvas.width - 460 - 16;
    if (mx > menuX && mx < menuX + 460 && my > 168 && my < 168 + 156) {
      const index = Math.floor((my - 168) / 52);
      const recipe = ['campfire', 'wall', 'torch'][index];
      if (recipe && tryBuild(build, player, recipe)) playBuildSound(sound);
    }
  }
});

function restartGame() {
  player.x = vale.campfireSite.x;
  player.y = vale.campfireSite.y + 140;
  player.health = 100;
  player.hunger = 100;
  player.warmth = 100;
  player.inventory = { wood: 0, stone: 0, berries: 2, fiber: 0 };
  build.campfires = [];
  build.walls = [];
  build.torches = 0;
  pack.wolves = [];
  sky.timeOfDay = 0.28;
  sky.day = 1;
  state.over = false;
  state.message = 'A new dawn in the vale — gather early this time';
  state.messageLife = 4;
}

function updateCamera(dt) {
  // The camera leads the player's movement, so danger arrives on screen
  // before it arrives at the player.
  const leadX = player.vx * 0.22;
  const leadY = player.vy * 0.22;
  const targetX = player.x + leadX - canvas.width / 2;
  const targetY = player.y + leadY - canvas.height / 2;
  camera.x += (targetX - camera.x) * Math.min(1, dt * 4);
  camera.y += (targetY - camera.y) * Math.min(1, dt * 4);
  camera.x = Math.max(-20, Math.min(WORLD_WIDTH - canvas.width + 20, camera.x));
  camera.y = Math.max(-20, Math.min(WORLD_HEIGHT - canvas.height + 20, camera.y));
}

function updateGame(dt) {
  state.elapsed += dt;
  if (!state.started || state.over) return;
  if (!state.freezeClock) advanceClock(sky, dt);
  const night = isNightTime(sky.timeOfDay);
  if (night && !state.wolvesHowled) {
    state.wolvesHowled = true;
    playWolfHowl(sound);
    state.message = 'Night falls — wolves are coming. Stay near firelight!';
    state.messageLife = 4;
    spawnNightWolves(pack, player, random, 2);
  }
  if (!night) state.wolvesHowled = false;
  movePlayer(player, input, dt, WORLD_WIDTH, WORLD_HEIGHT);
  const fire = nearestCampfire(build, player, 190);
  if (!state.freezeClock) drainNeeds(player, dt, Boolean(fire));
  if (state.freezeClock) {
    // A staged screenshot keeps its gather pose: no input, no reset.
    player.swing = 0.8;
  } else {
    updateGathering(gather, vale, player, input, dt, (kind) => playPickupSound(sound, kind));
  }
  updateBuild(build, dt, state.elapsed);
  // A staged screenshot holds its wolves exactly where the maker put them.
  if (!state.freezeClock) updateWolves(pack, player, build, dt, night, state.elapsed, () => playBiteSound(sound));
  updateFloaters(player, dt);
  if (state.messageLife > 0) state.messageLife -= dt;
  if (player.health <= 0) {
    state.over = true;
    statusLine.textContent = 'Game over. The vale claims you.';
  }
  updateCamera(dt);
}

function renderGame() {
  const night = isNightTime(sky.timeOfDay);
  ctx.save();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawSky(ctx, sky, camera, canvas.width);
  ctx.translate(-camera.x, -camera.y);
  drawWorld(ctx, vale, camera, sky.timeOfDay, night, state.elapsed);
  drawClouds(ctx, vale, state.elapsed, night);
  drawStructures(ctx, build, state.elapsed, night);
  // Y-sorted actors: player and wolves share one depth order.
  const actors = [{ y: player.y, draw: () => drawPlayer(ctx, player, state.elapsed) }];
  for (const wolf of pack.wolves) actors.push({ y: wolf.y, draw: () => drawWolf(ctx, wolf, night) });
  actors.sort((a, b) => a.y - b.y);
  for (const actor of actors) actor.draw();
  drawGatherPrompt(ctx, gather, player);
  ctx.restore();
  // Firelight holes in the night darkness, centred on screen positions.
  const lightSpots = [];
  if (night) {
    for (const fire of build.campfires) {
      lightSpots.push({ x: fire.x - camera.x, y: fire.y - camera.y - 14, radius: 230 });
    }
    if (build.torches > 0) lightSpots.push({ x: player.x - camera.x, y: player.y - camera.y - 20, radius: 150 });
    lightSpots.push({ x: player.x - camera.x, y: player.y - camera.y - 20, radius: 135 });
  }
  drawNightDarkness(ctx, sky, canvas.width, canvas.height, lightSpots);
  const fireScreen = build.campfires.length > 0
    ? { x: build.campfires[0].x - camera.x, y: build.campfires[0].y - camera.y }
    : null;
  drawEmbers(ctx, sky, 1 / 60, canvas.width, canvas.height, fireScreen);
  drawRain(ctx, sky, 1 / 60, canvas.width, canvas.height);
  drawWolfWarnings(ctx, pack, camera, canvas.width, canvas.height);
  drawHud(ctx, state, canvas.width, canvas.height);
  drawStartCard(ctx, canvas.width, canvas.height, state.started);
  if (state.over) drawGameOver(ctx, canvas.width, canvas.height, sky);
  if (state.started) {
    statusLine.textContent = `Day ${sky.day}, health ${Math.round(player.health)}, hunger ${Math.round(player.hunger)}, wood ${player.inventory.wood}, stone ${player.inventory.stone}, berries ${player.inventory.berries}, wolves ${pack.wolves.length}.`;
  }
}

let lastTime = performance.now();
function gameLoop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  updateGame(dt);
  renderGame();
  requestAnimationFrame(gameLoop);
}

// A read-only handle for play-testing (movement, gathering, building):
// the page's own state, exposed so a test can watch the game run.
window.__emberfall = state;

if (shotName) {
  stageScreenshotShot(state, shotName);
  updateCamera(1);
  camera.x = Math.max(-20, Math.min(WORLD_WIDTH - canvas.width + 20, player.x - canvas.width / 2));
  camera.y = Math.max(-20, Math.min(WORLD_HEIGHT - canvas.height + 20, player.y - canvas.height / 2));
  // One staged render immediately so a screenshot never catches a blank frame.
  renderGame();
}
requestAnimationFrame(gameLoop);
void hurtPlayer;
