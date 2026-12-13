export type Material = "wood" | "ice" | "stone";
export type BirdType = "red" | "yellow" | "black";

export interface BlockDef {
  x: number;
  y: number;
  w: number;
  h: number;
  mat: Material;
  angle?: number;
}

export interface PigDef {
  x: number;
  y: number;
  r?: number;
}

export interface PropDef {
  type: "tree" | "bush" | "rock";
  x: number;
  scale?: number;
}

export interface LevelDef {
  id: number;
  name: string;
  tagline: string;
  worldWidth: number;
  cameraStart: number;
  slingX: number;
  birds: BirdType[];
  stars: [number, number, number];
  blocks: BlockDef[];
  pigs: PigDef[];
  props: PropDef[];
}

export const MATERIALS = {
  wood: {
    density: 0.9,
    friction: 0.55,
    restitution: 0.08,
    hp: 34,
    damage: 4.2,
    threshold: 2.4,
  },
  ice: {
    density: 0.6,
    friction: 0.14,
    restitution: 0.05,
    hp: 19,
    damage: 6.2,
    threshold: 1.8,
  },
  stone: {
    density: 2.3,
    friction: 0.72,
    restitution: 0.02,
    hp: 82,
    damage: 2,
    threshold: 3.2,
  },
} as const;

export const BIRD_STATS = {
  red: { r: 0.42, density: 2.6, label: "红鸟", ability: null },
  yellow: { r: 0.4, density: 2.25, label: "黄鸟", ability: "冲刺" },
  black: { r: 0.46, density: 3.1, label: "黑鸟", ability: "爆炸" },
} as const;
