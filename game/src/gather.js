// Gathering: chop wood, mine stone, pick berries. Each node has a
// limited yield, a progress ring while you work, and a clear payoff.
import { GATHER_RANGE, GATHER_TIME_S } from './config.js';
import { distanceBetween } from './random.js';
import { addFloater } from './player.js';

export function createGatherState() {
  return { target: null, kind: null, progress: 0, cooldown: 0 };
}

export function nearestGatherable(vale, player) {
  let best = null;
  let bestDistance = GATHER_RANGE;
  for (const tree of vale.trees) {
    if (tree.wood <= 0) continue;
    const d = distanceBetween(tree, player);
    if (d < bestDistance) { best = tree; bestDistance = d; }
  }
  for (const rock of vale.rocks) {
    if (rock.stone <= 0) continue;
    const d = distanceBetween(rock, player);
    if (d < bestDistance) { best = rock; bestDistance = d; }
  }
  for (const bush of vale.bushes) {
    if (bush.berries <= 0) continue;
    const d = distanceBetween(bush, player);
    if (d < bestDistance) { best = bush; bestDistance = d; }
  }
  if (!best) return null;
  if (vale.trees.includes(best)) return { node: best, kind: 'wood' };
  if (vale.rocks.includes(best)) return { node: best, kind: 'stone' };
  return { node: best, kind: 'berries' };
}

export function gatherKindLabel(kind) {
  if (kind === 'wood') return 'Chopping wood…';
  if (kind === 'stone') return 'Mining stone…';
  return 'Picking berries…';
}

export function updateGathering(state, vale, player, input, dt, onPickup) {
  if (state.cooldown > 0) state.cooldown -= dt;
  const found = nearestGatherable(vale, player);
  if (!input.gather || !found) {
    state.target = null;
    state.kind = null;
    state.progress = 0;
    return found;
  }
  if (state.target !== found.node) {
    state.target = found.node;
    state.kind = found.kind;
    state.progress = 0;
  }
  state.progress += dt / GATHER_TIME_S;
  player.swing = 1;
  player.swingTarget = found.node;
  if (state.progress >= 1) {
    state.progress = 0;
    state.cooldown = 0.25;
    const node = found.node;
    if (found.kind === 'wood' && node.wood > 0) {
      node.wood -= 1;
      player.inventory.wood += 1;
      addFloater(player, '+1 WOOD', '#ffd76a');
      onPickup('wood');
    } else if (found.kind === 'stone' && node.stone > 0) {
      node.stone -= 1;
      player.inventory.stone += 1;
      addFloater(player, '+1 STONE', '#cfd4da');
      onPickup('stone');
    } else if (found.kind === 'berries' && node.berries > 0) {
      node.berries -= 1;
      player.inventory.berries += 2;
      addFloater(player, '+2 BERRIES', '#ff8fa0');
      onPickup('berries');
    }
  }
  return found;
}

// The progress ring and the "E — chop" prompt over the node being worked.
export function drawGatherPrompt(ctx, state, player) {
  if (!state.target || !state.kind) return;
  const node = state.target;
  ctx.save();
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  const label = gatherKindLabel(state.kind);
  ctx.fillStyle = 'rgba(20,26,16,0.78)';
  const w = ctx.measureText(label).width + 22;
  ctx.beginPath();
  ctx.roundRect(node.x - w / 2, node.y - 118, w, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(label, node.x, node.y - 99);
  if (state.progress > 0) {
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(node.x, node.y - 78, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(node.x, node.y - 78, 15, -Math.PI / 2, -Math.PI / 2 + state.progress * Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  void player;
}
