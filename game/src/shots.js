// Staged scenes for the maker's own screenshots: each one sets the clock,
// the player's place and pockets, the structures and the wolves so a single
// real render of the running game shows exactly what the shot is about.
// These run only when the page is opened with ?shot=<name>.
import { spawnWolf } from './enemies.js';

function findTreeNear(vale, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const tree of vale.trees) {
    const d = Math.hypot(tree.x - x, tree.y - y);
    if (d < bestDistance) { best = tree; bestDistance = d; }
  }
  return best;
}

function placePlayerNear(state, x, y) {
  state.player.x = x;
  state.player.y = y;
}

function addCampfireAt(state, x, y) {
  state.build.campfires.push({ x, y, lit: true, flame: 0 });
}

function addWallAt(state, x, y) {
  state.build.walls.push({ x, y, hp: 40 });
}

export function stageScreenshotShot(state, shotName) {
  const { vale, player, build, pack, sky, gather } = state;
  state.started = true;
  state.over = false;
  if (shotName === 'day') {
    sky.timeOfDay = 0.32;
    sky.day = 1;
    placePlayerNear(state, vale.campfireSite.x + 40, vale.campfireSite.y + 120);
    player.inventory = { wood: 8, stone: 5, berries: 4, fiber: 2 };
    player.health = 96;
    player.hunger = 82;
    addCampfireAt(state, vale.campfireSite.x - 60, vale.campfireSite.y + 40);
    addWallAt(state, vale.campfireSite.x + 130, vale.campfireSite.y + 30);
    state.message = 'Day 1 — gather wood and stone, build before dusk';
    state.messageLife = 99;
  } else if (shotName === 'night') {
    sky.timeOfDay = 0.78;
    sky.day = 1;
    placePlayerNear(state, vale.campfireSite.x + 30, vale.campfireSite.y + 90);
    player.inventory = { wood: 3, stone: 2, berries: 1, fiber: 0 };
    player.health = 84;
    player.hunger = 61;
    player.warmth = 88;
    addCampfireAt(state, vale.campfireSite.x - 70, vale.campfireSite.y + 30);
    addWallAt(state, vale.campfireSite.x + 150, vale.campfireSite.y + 10);
    const fireX = vale.campfireSite.x - 70;
    const fireY = vale.campfireSite.y + 30;
    spawnWolf(pack, fireX + 210, fireY - 60);
    spawnWolf(pack, fireX - 220, fireY + 30);
    spawnWolf(pack, fireX + 130, fireY + 210);
    spawnWolf(pack, fireX - 160, fireY - 190);
    pack.spawnTimer = 999;
    state.wolvesHowled = true;
    state.message = 'Night — stay by the fire, the wolves are circling';
    state.messageLife = 99;
  } else if (shotName === 'gather') {
    sky.timeOfDay = 0.36;
    sky.day = 1;
    const tree = findTreeNear(vale, vale.campfireSite.x - 260, vale.campfireSite.y - 60);
    placePlayerNear(state, tree.x + 62, tree.y + 26);
    player.inventory = { wood: 5, stone: 3, berries: 2, fiber: 1 };
    player.health = 98;
    player.hunger = 88;
    player.swing = 0.7;
    gather.target = tree;
    gather.kind = 'wood';
    gather.progress = 0.62;
    state.message = 'Hold E to chop — every swing is a wall or a fire';
    state.messageLife = 99;
  } else if (shotName === 'build') {
    sky.timeOfDay = 0.48;
    sky.day = 1;
    placePlayerNear(state, vale.campfireSite.x + 50, vale.campfireSite.y + 110);
    player.inventory = { wood: 11, stone: 6, berries: 3, fiber: 2 };
    player.health = 94;
    player.hunger = 76;
    addCampfireAt(state, vale.campfireSite.x - 70, vale.campfireSite.y + 30);
    addWallAt(state, vale.campfireSite.x + 140, vale.campfireSite.y + 20);
    addWallAt(state, vale.campfireSite.x + 140, vale.campfireSite.y + 90);
    build.menuOpen = true;
    build.selected = 1;
    state.message = 'Build menu — a wall costs 4 wood and buys you the night';
    state.messageLife = 99;
  }
  // Freeze the clock for the shot so the light never drifts mid-render.
  state.freezeClock = true;
  state.elapsed = 6;
}
