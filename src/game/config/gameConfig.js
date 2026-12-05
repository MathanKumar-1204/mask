/** Centralized gameplay configuration shared by the engine, UI and server verification. */
export const GAME_CONFIG = Object.freeze({
  tileSize: 16,
  viewWidth: 384, // 24 tiles
  viewHeight: 288, // 18 tiles
  backgroundColor: "#080B12",

  player: {
    speed: 15, // tiles per second while sliding
    boostMultiplier: 1.7,
    inputQueueSize: 2,
    respawnInvulnMs: 1400,
    deathAnimMs: 750,
  },

  classic: {
    startingLives: 3,
    maxLives: 5,
  },

  powerups: {
    speedMs: 5000,
    magnetMs: 8000,
    magnetRadius: 3.5, // tiles
    slowMs: 6000,
    slowFactor: 0.4,
    shieldGraceMs: 900,
  },

  ability: {
    // "Mask Pulse": spend energy orbs to stun nearby enemies
    cost: 2,
    radius: 4.5,
    stunMs: 3000,
    invulnMs: 800,
  },

  traps: {
    timedSpike: { period: 2600, upMs: 1100, warnMs: 500 },
    laser: { period: 3200, onMs: 1400, warnMs: 600 },
    crusher: { period: 3600, closedMs: 1300, warnMs: 700 },
  },

  enemies: {
    patrolSpeed: 3.2,
    sawSpeed: 4,
    chaserSpeed: 2.6,
    chaserRepathMs: 250,
    chaserActivateRange: 9,
    guardianSpeed: 2.2,
    guardianPulseEvery: 3600,
    guardianPulseWarnMs: 900,
    guardianPulseRadius: 2.2,
    hitRadius: 0.62,
  },

  endless: {
    width: 15,
    chunkRows: 16,
    voidStartSpeed: 0.85, // rows per second
    voidAccel: 0.022, // rows per second, per second
    voidMaxSpeed: 4.2,
    voidMaxLag: 13, // void is pulled up to stay within this many rows of the player
    voidStartRow: -6,
    voidGraceMs: 2000, // the Surge waits this long before rising
    maxCoinsPerRow: 3,
  },

  scoring: {
    coin: 10,
    orb: 50,
    secret: 250,
    levelComplete: 500,
    noDeathBonus: 300,
    timeBonusPerSecond: 20,
    endlessRow: 10,
    endlessSecond: 5,
  },
});

export const MAX_SLIDE_SPEED = GAME_CONFIG.player.speed * GAME_CONFIG.player.boostMultiplier;
