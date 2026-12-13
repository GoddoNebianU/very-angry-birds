import type { BirdType, Localized } from "./types";

export interface BirdInfo {
  type: BirdType;
  name: Localized;
  ability: Localized;
  action: Localized;
  timing: Localized;
  color: string;
  hasAbility: boolean;
}

export const BIRDS: Record<BirdType, BirdInfo> = {
  red: {
    type: "red",
    name: { en: "Red", zh: "红鸟" },
    ability: { en: "No ability — a heavy, honest projectile.", zh: "无技能——扎实可靠的重弹。" },
    action: { en: "no ability", zh: "无技能" },
    timing: { en: "Fly straight and let mass do the work.", zh: "直接命中，靠质量取胜。" },
    color: "#d93a2b",
    hasAbility: false,
  },
  yellow: {
    type: "yellow",
    name: { en: "Chuck", zh: "黄鸟" },
    ability: {
      en: "Dash: snaps forward along the current flight line.",
      zh: "冲刺：沿当前飞行方向瞬间加速。",
    },
    action: { en: "dash", zh: "冲刺" },
    timing: {
      en: "Trigger after the arc peaks, before the wall.",
      zh: "在弹道最高点后、撞墙前触发。",
    },
    color: "#f2c230",
    hasAbility: true,
  },
  black: {
    type: "black",
    name: { en: "Bomb", zh: "黑鸟" },
    ability: {
      en: "Detonate: 4.3-unit blast, strongest against stone.",
      zh: "引爆：半径 4.3，对石头最有效。",
    },
    action: { en: "detonate", zh: "引爆" },
    timing: { en: "Detonate just before contact, inside the frame.", zh: "接触前一刻引爆，钻进结构内部。" },
    color: "#3c3a3a",
    hasAbility: true,
  },
  blue: {
    type: "blue",
    name: { en: "The Blues", zh: "蓝鸟" },
    ability: {
      en: "Split: three light birds fan out in flight.",
      zh: "分裂：空中一分为三，呈扇形散开。",
    },
    action: { en: "split", zh: "分裂" },
    timing: { en: "Split early over a wide ice roof.", zh: "在宽阔的冰屋顶上方提前分裂。" },
    color: "#3a8fd9",
    hasAbility: true,
  },
  white: {
    type: "white",
    name: { en: "Matilda", zh: "白鸟" },
    ability: {
      en: "Egg drop: a fused egg falls and explodes below; the bird rebounds.",
      zh: "投蛋：引信蛋下坠爆炸，白鸟向上反弹。",
    },
    action: { en: "drop egg", zh: "投蛋" },
    timing: { en: "Drop above a covered pig, not at ground level.", zh: "在掩体猪的正上方投蛋，不要贴地。" },
    color: "#f2efe4",
    hasAbility: true,
  },
  green: {
    type: "green",
    name: { en: "Hal", zh: "绿鸟" },
    ability: {
      en: "Boomerang: reverses course with lift, hitting from behind.",
      zh: "回旋：带升力反向飞行，从背后命中。",
    },
    action: { en: "boomerang", zh: "回旋" },
    timing: { en: "Trigger after passing the target, then loop back.", zh: "飞过目标后触发，再折返命中。" },
    color: "#4fa832",
    hasAbility: true,
  },
  orange: {
    type: "orange",
    name: { en: "Bubbles", zh: "橙鸟" },
    ability: {
      en: "Inflate: doubles in size and shoves the frame apart.",
      zh: "膨胀：体积翻倍，把结构撑开。",
    },
    action: { en: "inflate", zh: "膨胀" },
    timing: { en: "Trigger inside a narrow gap or under a beam.", zh: "钻进窄缝或横梁下方再触发。" },
    color: "#f08a24",
    hasAbility: true,
  },
  pink: {
    type: "pink",
    name: { en: "Stella", zh: "粉鸟" },
    ability: {
      en: "Bubble: floats upward for 1.4 s, then drops.",
      zh: "气泡：升空漂浮 1.4 秒，然后落下。",
    },
    action: { en: "bubble", zh: "气泡" },
    timing: { en: "Rise over a tall wall, then pop above the roof.", zh: "升过高墙，在屋顶上方结束漂浮。" },
    color: "#e86ba6",
    hasAbility: true,
  },
};
