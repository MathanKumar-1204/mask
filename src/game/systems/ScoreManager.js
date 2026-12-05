import { GAME_CONFIG } from "../config/gameConfig.js";
import { computeClassicScore, computeEndlessScore, computeStars } from "./scoring.js";

const S = GAME_CONFIG.scoring;

/** Tracks run statistics and publishes them to the React HUD store. */
export class ScoreManager {
  constructor(scene, mode, meta = {}) {
    this.scene = scene;
    this.mode = mode;
    this.meta = meta; // classic: { levelId, coinsTotal, parTimeMs }
    this.coins = 0;
    this.orbs = 0; // collected this run
    this.energy = 0; // spendable orbs for the Mask Pulse
    this.secrets = 0;
    this.deaths = 0;
    this.timeMs = 0;
    this.rows = 0;
    this.lastPublishedTime = -1;
  }

  addCoin() {
    this.coins++;
    this.publish();
  }

  addOrb() {
    this.orbs++;
    this.energy++;
    this.publish();
  }

  addSecret() {
    this.secrets++;
    this.publish();
  }

  spendEnergy(n) {
    if (this.energy < n) return false;
    this.energy -= n;
    this.publish();
    return true;
  }

  tick(dtMs) {
    this.timeMs += dtMs;
    const tenth = Math.floor(this.timeMs / 100);
    if (tenth !== this.lastPublishedTime) {
      this.lastPublishedTime = tenth;
      this.scene.hud.set({ timeMs: tenth * 100 });
    }
  }

  setRows(rows) {
    if (rows > this.rows) {
      this.rows = rows;
      this.publish();
    }
  }

  get liveScore() {
    if (this.mode === "endless") return computeEndlessScore(this).total;
    return this.coins * S.coin + this.orbs * S.orb + this.secrets * S.secret;
  }

  publish() {
    this.scene.hud.set({
      score: this.liveScore,
      coins: this.coins,
      orbs: this.energy,
      secrets: this.secrets,
      rows: this.rows,
    });
  }

  summary(completed) {
    const timeMs = Math.round(this.timeMs);
    if (this.mode === "endless") {
      const s = computeEndlessScore({ rows: this.rows, timeMs, coins: this.coins, orbs: this.orbs });
      return { mode: "endless", rows: this.rows, timeMs, coins: this.coins, orbs: this.orbs, deaths: this.deaths, score: s.total, breakdown: s.breakdown };
    }
    const { levelId, coinsTotal, parTimeMs } = this.meta;
    const s = completed
      ? computeClassicScore({ coins: this.coins, orbs: this.orbs, secrets: this.secrets, deaths: this.deaths, timeMs, parTimeMs })
      : { total: this.liveScore, breakdown: {} };
    return {
      mode: "classic",
      levelId,
      completed,
      coins: this.coins,
      coinsTotal,
      orbs: this.orbs,
      secrets: this.secrets,
      deaths: this.deaths,
      timeMs,
      parTimeMs,
      score: s.total,
      breakdown: s.breakdown,
      stars: completed ? computeStars({ coins: this.coins, coinsTotal, timeMs, parTimeMs }) : 0,
    };
  }
}
