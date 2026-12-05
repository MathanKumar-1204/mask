/**
 * Original pixel-art masks. All effects are cosmetic (colours, glow, trail),
 * so leaderboards stay fair regardless of the mask equipped.
 */
export const MASKS = [
  {
    id: "explorer",
    name: "Explorer Mask",
    description: "The weathered mask every temple runner starts with.",
    unlock: { type: "default" },
    colors: { main: "#FF8C42", dark: "#A3471B", glow: "#F9E547", plume: "#39FF88" },
    trail: "#FF8C42",
  },
  {
    id: "shadow",
    name: "Shadow Mask",
    description: "Carved from night-stone. Leaves a violet afterimage.",
    unlock: { type: "coins", price: 150 },
    colors: { main: "#4C2A85", dark: "#24123F", glow: "#A855F7", plume: "#A855F7" },
    trail: "#A855F7",
  },
  {
    id: "neon",
    name: "Neon Mask",
    description: "Hums with arcade electricity. Cyan light trail.",
    unlock: { type: "coins", price: 300 },
    colors: { main: "#0E7490", dark: "#083344", glow: "#00E5FF", plume: "#FF3B5C" },
    trail: "#00E5FF",
  },
  {
    id: "crystal",
    name: "Crystal Mask",
    description: "Grown in the Crystal Caverns. Sparkles as you slide.",
    unlock: { type: "coins", price: 500 },
    colors: { main: "#A5F3FC", dark: "#3B82A0", glow: "#FFFFFF", plume: "#A855F7" },
    trail: "#A5F3FC",
  },
  {
    id: "golden",
    name: "Golden Mask",
    description: "Awarded to true treasure hunters (1,000 lifetime coins).",
    unlock: { type: "achievement", achievement: "treasure_hunter" },
    colors: { main: "#F9E547", dark: "#A16207", glow: "#FFFFFF", plume: "#FF8C42" },
    trail: "#F9E547",
  },
  {
    id: "phantom",
    name: "Phantom Mask",
    description: "Worn by those who outlast the Surge for 2 minutes.",
    unlock: { type: "achievement", achievement: "survivor" },
    colors: { main: "#E5E7EB", dark: "#6B7280", glow: "#39FF88", plume: "#E5E7EB" },
    trail: "#39FF88",
  },
];

export const MASK_BY_ID = Object.fromEntries(MASKS.map((m) => [m.id, m]));

export function getMask(id) {
  return MASK_BY_ID[id] || MASKS[0];
}
