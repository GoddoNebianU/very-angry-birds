import type { BirdType } from "./types";

export interface ShotSpec {
  bird: BirdType;
  /** Slingshot pull in world units; launch velocity is the opposite vector. */
  pull: [number, number];
  /** Seconds after launch to fire the ability. */
  abilityAt?: number;
}

export interface LevelSolution {
  id: number;
  shots: ShotSpec[];
  note: { en: string; zh: string };
}

/**
 * Designed solutions. These are the shots used by the headless playability
 * test and describe the intended path through each level; alternate paths are
 * documented in DESIGN-PLAYABILITY.md.
 */
export const SOLUTIONS: LevelSolution[] = [
  {
    id: 1,
    note: { en: "A low red shot breaks the near post and drops the roof.", zh: "低平红鸟打断近柱，屋顶随之落下。" },
    shots: [{ bird: "red", pull: [-1.4, -0.55] }],
  },
  {
    id: 2,
    note: { en: "Dash into the near tower; a second red finishes the fall.", zh: "冲刺打近塔，第二只红鸟收尾。" },
    shots: [
      { bird: "yellow", pull: [-1.7, -0.55], abilityAt: 1.1 },
      { bird: "red", pull: [-1.2, -0.7] },
    ],
  },
  {
    id: 3,
    note: { en: "Split over the ice span to shatter both roofs at once.", zh: "在冰跨上方分裂，一次打碎两层屋顶。" },
    shots: [{ bird: "blue", pull: [-1.85, -0.7], abilityAt: 0.7 }],
  },
  {
    id: 4,
    note: { en: "Bomb detonates inside the stone frame and throws the wood crown.", zh: "黑鸟在石框内引爆，掀翻木冠。" },
    shots: [{ bird: "black", pull: [-1.7, -0.7], abilityAt: 1.5 }],
  },
  {
    id: 5,
    note: { en: "The egg lands in the covered left pocket; the chain reaches the right tower.", zh: "蛋落进左侧掩体，连锁波及右塔。" },
    shots: [{ bird: "white", pull: [-2, 0.1], abilityAt: 1.5 }],
  },
  {
    id: 6,
    note: { en: "Hal clears the wall, loops at x≈50, and returns through all three pigs.", zh: "绿鸟越过高墙，在 x≈50 回旋，返程连穿三猪。" },
    shots: [{ bird: "green", pull: [-1.78, -1.0], abilityAt: 3.05 }],
  },
  {
    id: 7,
    note: { en: "Inflate inside the gate; the Blues split the upper crown.", zh: "橙鸟在门洞膨胀，蓝鸟分裂打塔冠。" },
    shots: [
      { bird: "orange", pull: [-1.4, -0.9], abilityAt: 0.5 },
      { bird: "blue", pull: [-2, -0.4], abilityAt: 0.9 },
    ],
  },
  {
    id: 8,
    note: { en: "Float past the crown and drop straight onto it.", zh: "飘过塔冠后垂直落上去。" },
    shots: [{ bird: "pink", pull: [-1.55, -0.9], abilityAt: 1.8 }],
  },
  {
    id: 9,
    note: { en: "Bomb the near pier; the whole span folds onto the pigs underneath.", zh: "炸近端桥墩，整段桥面压向桥下猪群。" },
    shots: [{ bird: "black", pull: [-1.7, -0.7], abilityAt: 1.5 }],
  },
  {
    id: 10,
    note: { en: "Hal loops through the open right side, then orange wedges the roof.", zh: "绿鸟从右侧开口回旋，橙鸟再撑起屋顶。" },
    shots: [
      { bird: "green", pull: [-1.7, -0.9], abilityAt: 2.5 },
      { bird: "orange", pull: [-1.7, -0.7], abilityAt: 1.1 },
    ],
  },
  {
    id: 11,
    note: { en: "Blues mark both towers; Matilda drops the last egg into the left pocket.", zh: "蓝鸟压住双塔，白鸟把最后一蛋投进左塔。" },
    shots: [
      { bird: "blue", pull: [-1.55, -0.9], abilityAt: 1.1 },
      { bird: "white", pull: [-2, -0.25], abilityAt: 0.9 },
    ],
  },
  {
    id: 12,
    note: { en: "Orange breaks the stone-wood seam; the bomb finishes the fault line.", zh: "橙鸟撑裂石木接缝，黑鸟炸断断层。" },
    shots: [
      { bird: "orange", pull: [-1.85, -0.7], abilityAt: 2.1 },
      { bird: "black", pull: [-1.85, 0.1], abilityAt: 2.5 },
    ],
  },
  {
    id: 13,
    note: { en: "Stella floats into the crown; Chuck dashes through the exposed middle.", zh: "粉鸟飘上塔冠，黄鸟冲刺穿透暴露的中层。" },
    shots: [
      { bird: "pink", pull: [-1.85, -0.7], abilityAt: 2.1 },
      { bird: "yellow", pull: [-1.85, 0.1], abilityAt: 1.5 },
    ],
  },
  {
    id: 14,
    note: { en: "Blues span both roofs; the bomb folds the stone feet.", zh: "蓝鸟覆盖双屋顶，黑鸟炸塌石脚。" },
    shots: [
      { bird: "blue", pull: [-1.4, -0.7], abilityAt: 1.1 },
      { bird: "black", pull: [-2, -0.4], abilityAt: 2.1 },
    ],
  },
  {
    id: 15,
    note: { en: "Arcing bomb opens the lintel; orange inflates the gap and drops the runner.", zh: "黑鸟高抛炸开门楣，橙鸟撑开缝隙并压住外侧的猪。" },
    shots: [
      { bird: "black", pull: [-1, -1.3], abilityAt: 2.5 },
      { bird: "orange", pull: [-1.85, -0.7], abilityAt: 1.8 },
    ],
  },
  {
    id: 16,
    note: { en: "Chuck peels the crown, the Blues split the shoulders, and the collapse finds the core.", zh: "黄鸟剥开冰冠，蓝鸟分裂打肩，塌方直捣核心。" },
    shots: [
      { bird: "yellow", pull: [-1.7, -0.4], abilityAt: 0.5 },
      { bird: "blue", pull: [-1.7, -0.4], abilityAt: 0.3 },
    ],
  },
];
