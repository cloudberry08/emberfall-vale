// Building and crafting: a campfire that warms and scares wolves, wooden
// walls that block them, and a torch that lights the dark. Spending wood
// to stay safe is the game's central trade-off.
import { CAMPFIRE_COST, WALL_COST, TORCH_COST } from './config.js';
import { addFloater } from './player.js';

export const RECIPES = [
  { id: 'campfire', name: 'Campfire', cost: CAMPFIRE_COST, hint: 'Warmth + light, wolves keep their distance', key: '1' },
  { id: 'wall', name: 'Wooden Wall', cost: WALL_COST, hint: 'Blocks wolves — place it between you and them', key: '2' },
  { id: 'torch', name: 'Torch', cost: TORCH_COST, hint: 'Carry light with you into the night', key: '3' },
];

export function createBuildState() {
  return {
    menuOpen: false,
    selected: 0,
    campfires: [],
    walls: [],
    torches: 0,
    ghost: null,
    message: '',
    messageLife: 0,
  };
}

export function canAfford(inventory, cost) {
  return Object.entries(cost).every(([item, amount]) => (inventory[item] || 0) >= amount);
}

export function payCost(inventory, cost) {
  for (const [item, amount] of Object.entries(cost)) inventory[item] -= amount;
}

export function costText(cost) {
  return Object.entries(cost).map(([item, amount]) => `${amount} ${item}`).join(' + ');
}

export function tryBuild(build, player, recipeId) {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;
  if (!canAfford(player.inventory, recipe.cost)) {
    build.message = `Need ${costText(recipe.cost)} for a ${recipe.name}`;
    build.messageLife = 2.4;
    return false;
  }
  payCost(player.inventory, recipe.cost);
  if (recipe.id === 'campfire') {
    const spot = { x: player.x + 74 * player.facing, y: player.y + 26, lit: true, flame: 0 };
    build.campfires.push(spot);
    addFloater(player, 'CAMPFIRE BUILT', '#ffb14d');
    build.message = 'Campfire lit — warmth returns, wolves hesitate';
  } else if (recipe.id === 'wall') {
    const spot = { x: player.x + 66 * player.facing, y: player.y, hp: 40 };
    build.walls.push(spot);
    addFloater(player, 'WALL RAISED', '#d8b078');
    build.message = 'Wall raised — it will hold a wolf for a while';
  } else {
    build.torches += 1;
    addFloater(player, 'TORCH LIT', '#ffe9a8');
    build.message = 'Torch lit — the dark shrinks around you';
  }
  build.messageLife = 3;
  return true;
}

export function nearestCampfire(build, player, range) {
  let best = null;
  let bestDistance = range;
  for (const fire of build.campfires) {
    const d = Math.hypot(fire.x - player.x, fire.y - player.y);
    if (d < bestDistance) { best = fire; bestDistance = d; }
  }
  return best;
}

export function updateBuild(build, dt, elapsed) {
  for (const fire of build.campfires) fire.flame = elapsed;
  if (build.messageLife > 0) build.messageLife -= dt;
}

// Campfires glow, walls are chunky planked timber, torches flicker.
export function drawStructures(ctx, build, elapsed, isNight) {
  for (const fire of build.campfires) {
    const flicker = 1 + Math.sin(elapsed * 9 + fire.x) * 0.12 + Math.sin(elapsed * 23) * 0.06;
    const glowRadius = (isNight ? 210 : 130) * flicker;
    const glow = ctx.createRadialGradient(fire.x, fire.y - 14, 8, fire.x, fire.y - 14, glowRadius);
    glow.addColorStop(0, 'rgba(255,190,90,0.55)');
    glow.addColorStop(0.5, 'rgba(255,120,40,0.18)');
    glow.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.save();
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(fire.x, fire.y - 14, glowRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5f5f66';
    ctx.beginPath();
    ctx.ellipse(fire.x, fire.y + 4, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6b4a2c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(fire.x - 18, fire.y - 2);
    ctx.lineTo(fire.x + 18, fire.y - 8);
    ctx.moveTo(fire.x - 18, fire.y - 8);
    ctx.lineTo(fire.x + 18, fire.y - 2);
    ctx.stroke();
    const h = 40 * flicker;
    ctx.fillStyle = '#e2481f';
    ctx.beginPath();
    ctx.moveTo(fire.x - 13, fire.y - 6);
    ctx.quadraticCurveTo(fire.x - 6, fire.y - 22 - h * 0.5, fire.x, fire.y - 12 - h);
    ctx.quadraticCurveTo(fire.x + 6, fire.y - 22 - h * 0.5, fire.x + 13, fire.y - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff8c2e';
    ctx.beginPath();
    ctx.moveTo(fire.x - 8, fire.y - 6);
    ctx.quadraticCurveTo(fire.x - 3, fire.y - 18 - h * 0.4, fire.x, fire.y - 10 - h * 0.7);
    ctx.quadraticCurveTo(fire.x + 3, fire.y - 18 - h * 0.4, fire.x + 8, fire.y - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.ellipse(fire.x, fire.y - 10, 4.5, 8 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const wall of build.walls) {
    ctx.save();
    ctx.translate(wall.x, wall.y);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 26, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(-24, -52, 48, 58);
    ctx.fillStyle = '#8f653c';
    ctx.fillRect(-24, -52, 48, 14);
    ctx.fillRect(-24, -26, 48, 12);
    ctx.strokeStyle = '#5d3a1e';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 16, -52);
      ctx.lineTo(i * 16, 6);
      ctx.stroke();
    }
    ctx.fillStyle = '#a8b0b8';
    ctx.beginPath();
    ctx.arc(-14, -46, 3, 0, Math.PI * 2);
    ctx.arc(14, -46, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
