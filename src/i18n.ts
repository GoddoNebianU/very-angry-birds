export type Lang = "en" | "zh";

const LANG_KEY = "vab:lang";
const LEVEL_NAMES = {
  en: ["Wooden Outpost", "Ice Tower", "Stone Fort"],
  zh: ["木头哨站", "冰塔", "石堡"],
} as const;

const en = {
  "doc.title": "Very Angry Birds · Physics Slingshot",
  "canvas.label":
    "Very Angry Birds game. Drag the bird on the slingshot to aim, release to launch, and knock down every green pig.",
  "canvas.fallback": "Your browser needs Canvas 2D to run this game.",
  "noscript": "This game needs JavaScript enabled.",
  "hud.level": "Level {n}",
  "hud.levelName": "{name}",
  "hud.score": "Score",
  "hud.birds": "Birds left: {n}",
  "hud.none": "None",
  "bird.red": "Red bird",
  "bird.yellow": "Yellow bird (dash)",
  "bird.black": "Black bird (bomb)",
  "ability.boost": '<span class="key">Space</span> or click: dash',
  "ability.bomb": '<span class="key">Space</span> or click: detonate',
  "sound.mute": "Mute sound",
  "sound.unmute": "Unmute sound",
  "restart.label": "Restart level",
  "restart.title": "Restart (R)",
  "menu.open": "Open level select",
  "menu.openTitle": "Level select (Esc)",
  "hint.aim": "Drag the bird to aim, release to launch",
  "hint.weak": "Aim for the support column beside the pigs",
  "hint.retry": "Try again with the next bird",
  "menu.tagline": "Pull, aim, release — then watch the wood and ice bring themselves down.",
  "menu.resume": "Resume game",
  "menu.keys": "Arrows aim · Space launches / ability · drag empty space to pan · R restarts",
  "menu.reset": "Clear progress",
  "menu.resetConfirm": "Click again to clear",
  "menu.language": "Language",
  "level.locked": "Clear the previous level to unlock",
  "level.best": "Best {score}",
  "level.noRecord": "No record · {n} birds",
  "level.ariaLocked": "Level {n}, {name}, locked",
  "level.ariaPlayed": "Level {n}, {name}, {stars} stars, best {score}",
  "level.ariaNew": "Level {n}, {name}, {stars} stars, no record",
  "result.wonKicker": "Level complete",
  "result.lostKicker": "Out of birds",
  "result.lostTitle": "The pigs survived",
  "result.score": "Score",
  "result.starsAria": "{n} stars",
  "result.best": "Best {score}",
  "result.noRecord": "No record",
  "result.bonus": "{n} birds left, +{bonus} bonus",
  "result.allBirds": "Every bird has flown",
  "result.tip": "Next time, break the support columns and let the roof fall",
  "result.retry": "Try again",
  "result.levels": "Level select",
  "result.next": "Next level",
} as const;

type Key = keyof typeof en;

const zh: Record<Key, string> = {
  "doc.title": "Very Angry Birds · 物理弹弓",
  "canvas.label":
    "愤怒的小鸟游戏画面。拖动弹弓上的小鸟瞄准，松开发射，击倒所有绿猪。",
  "canvas.fallback": "你的浏览器需要 Canvas 2D 支持才能运行这个游戏。",
  "noscript": "这个游戏需要启用 JavaScript 才能运行。",
  "hud.level": "第 {n} 关",
  "hud.levelName": "{name}",
  "hud.score": "得分",
  "hud.birds": "剩余 {n} 只小鸟",
  "hud.none": "无",
  "bird.red": "红鸟",
  "bird.yellow": "黄鸟（冲刺）",
  "bird.black": "黑鸟（爆炸）",
  "ability.boost": '<span class="key">空格</span>或点击：冲刺',
  "ability.bomb": '<span class="key">空格</span>或点击：引爆',
  "sound.mute": "关闭声音",
  "sound.unmute": "打开声音",
  "restart.label": "重新开始本关",
  "restart.title": "重玩 (R)",
  "menu.open": "打开关卡选择",
  "menu.openTitle": "关卡选择 (Esc)",
  "hint.aim": "拖拽小鸟瞄准，松手发射",
  "hint.weak": "瞄准猪旁边的承重柱",
  "hint.retry": "换一只鸟，再试一次",
  "menu.tagline": "拖拽、瞄准、发射，然后看木头和冰自己塌下来。",
  "menu.resume": "继续游戏",
  "menu.keys": "方向键瞄准 · 空格发射/技能 · 拖动空白看远端 · R 重玩",
  "menu.reset": "清除进度",
  "menu.resetConfirm": "再点一次清除",
  "menu.language": "语言",
  "level.locked": "通关上一关后解锁",
  "level.best": "最高 {score} 分",
  "level.noRecord": "尚无记录 · {n} 只鸟",
  "level.ariaLocked": "第 {n} 关 {name}，未解锁",
  "level.ariaPlayed": "第 {n} 关 {name}，{stars} 颗星，最高分 {score}",
  "level.ariaNew": "第 {n} 关 {name}，{stars} 颗星，尚无记录",
  "result.wonKicker": "关卡完成",
  "result.lostKicker": "小鸟用完了",
  "result.lostTitle": "猪还活着",
  "result.score": "得分",
  "result.starsAria": "{n} 颗星",
  "result.best": "最高分 {score}",
  "result.noRecord": "尚无记录",
  "result.bonus": "还剩 {n} 只小鸟，计入 {bonus} 分奖励",
  "result.allBirds": "所有小鸟都上场了",
  "result.tip": "下次先打断承重柱，让屋顶自己砸下来",
  "result.retry": "再试一次",
  "result.levels": "关卡选择",
  "result.next": "下一关",
};

const STRINGS: Record<Lang, Record<Key, string>> = { en, zh };

function readLang(): Lang {
  try {
    return localStorage.getItem(LANG_KEY) === "zh" ? "zh" : "en";
  } catch {
    return "en";
  }
}

let current: Lang = readLang();
const listeners = new Set<(lang: Lang) => void>();

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang) {
  if (lang === current) return;
  current = lang;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* language choice is best-effort when storage is blocked */
  }
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  for (const fn of listeners) fn(lang);
}

export function onLangChange(fn: (lang: Lang) => void) {
  listeners.add(fn);
}

export function applyDocumentLang() {
  document.documentElement.lang = current === "zh" ? "zh-CN" : "en";
}

export function t(key: Key, params?: Record<string, string | number>): string {
  let text = STRINGS[current][key];
  if (params) {
    for (const [name, value] of Object.entries(params)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

export function levelName(id: number): string {
  return LEVEL_NAMES[current][id - 1] ?? `Level ${id}`;
}
