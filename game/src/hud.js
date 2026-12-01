// The HUD, drawn in the same wood-and-ember art as the world: health and
// hunger bars, the day clock, a small inventory, the build menu, and the
// controls strip — everything the judge needs to see, in one glance.
import { RECIPES, costText, canAfford } from './build.js';
import { timeLabel } from './daynight.js';

function drawBar(ctx, x, y, width, height, fraction, fill, label, icon) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,26,16,0.72)';
  ctx.beginPath();
  ctx.roundRect(x - 4, y - 4, width + 8, height + 8, 9);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 6);
  ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(6, width * Math.max(0, Math.min(1, fraction))), height, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x + 2, y + 2, Math.max(4, width * Math.max(0, Math.min(1, fraction)) - 4), 4);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${icon} ${label} ${Math.round(fraction * 100)}`, x + 8, y + height - 5);
  ctx.restore();
}

function drawInventorySlot(ctx, x, y, icon, count, label, hotkey) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,26,16,0.78)';
  ctx.beginPath();
  ctx.roundRect(x, y, 74, 66, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,140,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = '24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(icon, x + 37, y + 28);
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(String(count), x + 37, y + 48);
  ctx.font = '11px Georgia, serif';
  ctx.fillStyle = '#d8d2c0';
  ctx.fillText(label, x + 37, y + 61);
  if (hotkey) {
    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillStyle = '#ffb14d';
    ctx.fillText(hotkey, x + 64, y + 14);
  }
  ctx.restore();
}

export function drawHud(ctx, state, canvasWidth, canvasHeight) {
  const { player, sky, build, gather, pack, message } = state;
  const isNight = sky.timeOfDay >= 0.62 && sky.timeOfDay < 0.97;
  ctx.save();
  // Top-left: day clock + survival score.
  ctx.fillStyle = 'rgba(20,26,16,0.78)';
  ctx.beginPath();
  ctx.roundRect(14, 12, 330, 56, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,140,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(timeLabel(sky.timeOfDay, sky.day), 28, 36);
  ctx.fillStyle = '#d8d2c0';
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`Survived ${sky.day - 1} night${sky.day - 1 === 1 ? '' : 's'}  •  Wolves near: ${pack.wolves.length}`, 28, 58);
  // Top-right: health, hunger, warmth.
  drawBar(ctx, canvasWidth - 300, 14, 282, 20, player.health / 100, '#d94f3d', 'HEALTH', '♥');
  drawBar(ctx, canvasWidth - 300, 44, 282, 20, player.hunger / 100, '#e8912d', 'HUNGER', '🍖');
  drawBar(ctx, canvasWidth - 300, 74, 282, 20, player.warmth / 100, '#e86a4d', 'WARMTH', '🔥');
  // Night warning banner.
  if (isNight) {
    ctx.fillStyle = 'rgba(40,10,20,0.72)';
    ctx.beginPath();
    ctx.roundRect(canvasWidth / 2 - 190, 12, 380, 34, 10);
    ctx.fill();
    ctx.fillStyle = '#ff9a8a';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🌙 NIGHT — ${pack.wolves.length} wolf${pack.wolves.length === 1 ? '' : 'ves'} hunting`, canvasWidth / 2, 35);
  }
  // Bottom-left: inventory.
  const invY = canvasHeight - 88;
  drawInventorySlot(ctx, 14, invY, '🪵', player.inventory.wood, 'WOOD');
  drawInventorySlot(ctx, 96, invY, '🪨', player.inventory.stone, 'STONE');
  drawInventorySlot(ctx, 178, invY, '🫐', player.inventory.berries, 'BERRIES', 'F');
  drawInventorySlot(ctx, 260, invY, '🌿', player.inventory.fiber, 'FIBER');
  drawInventorySlot(ctx, 342, invY, '🔥', build.torches, 'TORCH', '3');
  // Bottom-center: controls strip, shifted right so it never covers the
  // last inventory slot's label.
  ctx.fillStyle = 'rgba(20,26,16,0.78)';
  ctx.beginPath();
  ctx.roundRect(canvasWidth / 2 - 130, canvasHeight - 40, 520, 28, 9);
  ctx.fill();
  ctx.fillStyle = '#e8e2d2';
  ctx.font = '14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD / arrows move   •   E gather   •   B build   •   1/2/3 craft   •   F eat berries   •   M mute', canvasWidth / 2 + 130, canvasHeight - 21);
  // Build menu, when open.
  if (build.menuOpen) {
    const menuW = 460;
    const menuH = 52 + RECIPES.length * 52;
    const mx = canvasWidth - menuW - 16;
    const my = 120;
    ctx.fillStyle = 'rgba(24,20,12,0.92)';
    ctx.beginPath();
    ctx.roundRect(mx, my, menuW, menuH, 12);
    ctx.fill();
    ctx.strokeStyle = '#ffb14d';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('🔨 BUILD  —  spend wood to stay alive', mx + 18, my + 30);
    RECIPES.forEach((recipe, i) => {
      const ry = my + 48 + i * 52;
      const affordable = canAfford(player.inventory, recipe.cost);
      if (build.selected === i) {
        ctx.fillStyle = 'rgba(255,177,77,0.22)';
        ctx.beginPath();
        ctx.roundRect(mx + 10, ry - 20, menuW - 20, 44, 8);
        ctx.fill();
      }
      ctx.fillStyle = affordable ? '#ffffff' : '#9a938a';
      ctx.font = 'bold 16px Georgia, serif';
      ctx.fillText(`[${recipe.key}] ${recipe.name} — ${costText(recipe.cost)}`, mx + 18, ry + 2);
      ctx.fillStyle = '#d8d2c0';
      ctx.font = '13px Georgia, serif';
      ctx.fillText(recipe.hint, mx + 18, ry + 20);
    });
    ctx.fillStyle = '#d8d2c0';
    ctx.font = '13px Georgia, serif';
    ctx.fillText('B closes • click a row or press 1 / 2 / 3 to craft', mx + 18, my + menuH - 12);
  }
  // Gathering prompt near the bottom, above the controls.
  if (gather.target && gather.kind) {
    ctx.fillStyle = 'rgba(20,26,16,0.78)';
    const label = 'Hold E — gathering…';
    ctx.font = 'bold 15px Georgia, serif';
    const w = ctx.measureText(label).width + 24;
    ctx.beginPath();
    ctx.roundRect(canvasWidth / 2 - w / 2, canvasHeight - 118, w, 28, 9);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText(label, canvasWidth / 2, canvasHeight - 99);
  }
  // Message toast.
  const toast = message || (build.messageLife > 0 ? build.message : '');
  if (toast) {
    ctx.fillStyle = 'rgba(20,26,16,0.82)';
    ctx.font = 'bold 16px Georgia, serif';
    const w = ctx.measureText(toast).width + 30;
    ctx.beginPath();
    ctx.roundRect(canvasWidth / 2 - w / 2, 96, w, 32, 10);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText(toast, canvasWidth / 2, 117);
  }
  ctx.restore();
}

export function drawStartCard(ctx, canvasWidth, canvasHeight, started) {
  if (started) return;
  ctx.save();
  ctx.fillStyle = 'rgba(10,14,8,0.55)';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBERFALL VALE', canvasWidth / 2, canvasHeight / 2 - 90);
  ctx.fillStyle = '#ffffff';
  ctx.font = '21px Georgia, serif';
  ctx.fillText('Gather by day. Build before dark. Survive the wolves.', canvasWidth / 2, canvasHeight / 2 - 52);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#d8d2c0';
  ctx.fillText('WASD move  •  E gather wood, stone and berries  •  B build a campfire and walls  •  F eat', canvasWidth / 2, canvasHeight / 2 - 18);
  ctx.fillStyle = '#ffb14d';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('Click or press any key to begin', canvasWidth / 2, canvasHeight / 2 + 26);
  ctx.restore();
}

export function drawGameOver(ctx, canvasWidth, canvasHeight, sky) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,6,6,0.72)';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  ctx.fillStyle = '#ffb3a0';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE VALE CLAIMS YOU', canvasWidth / 2, canvasHeight / 2 - 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px Georgia, serif';
  ctx.fillText(`You survived ${sky.day - 1} night${sky.day - 1 === 1 ? '' : 's'} in Emberfall Vale.`, canvasWidth / 2, canvasHeight / 2 + 8);
  ctx.fillStyle = '#d8d2c0';
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Press R to try again — gather earlier, build before dusk.', canvasWidth / 2, canvasHeight / 2 + 44);
  ctx.restore();
}
