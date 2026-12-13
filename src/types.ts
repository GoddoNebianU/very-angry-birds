export type Material = "wood" | "ice" | "stone";

export type BirdType =
  | "red"
  | "yellow"
  | "black"
  | "blue"
  | "white"
  | "green"
  | "orange"
  | "pink";

export type Localized = { en: string; zh: string };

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
  type: "tree" | "bush" | "rock" | "ruin";
  x: number;
  scale?: number;
}

export interface LevelDef {
  id: number;
  chapter: number;
  worldWidth: number;
  cameraStart: number;
  /** Aiming view height; wide forts zoom out so the target is readable. */
  viewHeight?: number;
  slingX: number;
  name: Localized;
  hint: Localized;
  tip: Localized;
  birds: BirdType[];
  stars: [number, number, number];
  blocks: BlockDef[];
  pigs: PigDef[];
  props: PropDef[];
}

export interface ChapterDef {
  id: number;
  name: Localized;
  blurb: Localized;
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
  red: { r: 0.42, density: 2.6 },
  yellow: { r: 0.34, density: 2.05 },
  black: { r: 0.46, density: 3.2 },
  blue: { r: 0.3, density: 1.8 },
  white: { r: 0.44, density: 2.4 },
  green: { r: 0.36, density: 1.9 },
  orange: { r: 0.36, density: 2.2 },
  pink: { r: 0.34, density: 1.7 },
} as const;

export const BIRD_ORDER: BirdType[] = [
  "red",
  "yellow",
  "black",
  "blue",
  "white",
  "green",
  "orange",
  "pink",
];
