// Emberfall Vale tuning: every number the rest of the game balances on.
// One day lasts DAY_LENGTH_S seconds of play; night is the dangerous third.
export const WORLD_WIDTH = 2600;
export const WORLD_HEIGHT = 1900;
export const DAY_LENGTH_S = 150;
export const NIGHT_START = 0.62;
export const NIGHT_END = 0.97;
export const PLAYER_SPEED = 235;
export const PLAYER_RADIUS = 26;
export const GATHER_RANGE = 92;
export const GATHER_TIME_S = 0.9;
export const WOLF_SPEED = 132;
export const WOLF_ATTACK_RANGE = 52;
export const WOLF_BITE_DAMAGE = 9;
export const HUNGER_DRAIN_PER_S = 0.55;
export const HUNGER_EAT_RESTORE = 26;
export const HEALTH_REGEN_PER_S = 1.6;
export const STARVE_DAMAGE_PER_S = 2.2;
export const CAMPFIRE_COST = { wood: 5, stone: 3 };
export const WALL_COST = { wood: 4 };
export const TORCH_COST = { wood: 2, berries: 1 };
export const MAX_WOLVES_AT_NIGHT = 5;
export const STARTING_INVENTORY = { wood: 0, stone: 0, berries: 2, fiber: 0 };

export const PALETTE = {
  grassDay: '#5d8a3c',
  grassNight: '#1d2f1e',
  dirt: '#7a5a38',
  pine: '#2e5d33',
  pineDark: '#1e4023',
  oak: '#4d7a2e',
  rock: '#8d8d94',
  rockDark: '#5f5f66',
  berry: '#c23b4e',
  fireCore: '#ffd76a',
  fireMid: '#ff8c2e',
  fireEdge: '#e2481f',
  wolf: '#6f6f78',
  wolfDark: '#45454e',
  playerCloak: '#b4552d',
  playerHood: '#7a3a1e',
  skin: '#e8b98a',
};
