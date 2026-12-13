import { LEVELS } from "./levels";

export type Lang = "en" | "zh";

const LANG_KEY = "vab:lang";

const en = {
  "doc.title": "Very Angry Birds · 8 Birds, 16 Levels",
  "canvas.label":
    "Very Angry Birds game. Drag the bird on the slingshot to aim, release to launch, tap or press Space in flight to use the bird's ability, and knock down every green pig.",
  "canvas.fallback": "Your browser needs Canvas 2D to run this game.",
  "noscript": "This game needs JavaScript enabled.",
  "hud.level": "Level {n}",
  "hud.score": "Score",
  "hud.birds": "Birds left: {n}",
  "hud.none": "None",
  "ability.use": '<span class="key">Space</span> or tap: {action}',
  "ability.auto": '<span class="key">Space</span> or tap in flight',
  "sound.mute": "Mute sound",
  "sound.unmute": "Unmute sound",
  "restart.label": "Restart level",
  "restart.title": "Restart (R)",
  "menu.open": "Open level select",
  "menu.openTitle": "Level select (Esc)",
  "hint.retry": "Next bird — check the level tip",
  "menu.tagline": "Eight birds, sixteen hand-built forts. Pull, aim, release — then trigger the right ability at the right moment.",
  "menu.resume": "Resume game",
  "menu.keys":
    "Arrows aim · Space launches / ability · tap in flight · drag empty space to pan · R restarts · M mutes",
  "menu.reset": "Clear progress",
  "menu.resetConfirm": "Click again to clear",
  "menu.language": "Language",
  "menu.motion": "Motion effects",
  "menu.motionOn": "on",
  "menu.motionOff": "off",
  "menu.roster": "Bird roster",
  "menu.rosterSummary": "Eight abilities, one launch each",
  "menu.formation": "Fixed formation per level · clear one to unlock the next",
  "menu.progress": "{done} / {total} levels cleared · {stars} stars",
  "level.locked": "Clear the previous level to unlock",
  "level.best": "Best {score}",
  "level.noRecord": "No record · {n} birds",
  "level.ariaLocked": "Level {n}, {name}, locked",
  "level.ariaPlayed": "Level {n}, {name}, {stars} stars, best {score}",
  "level.ariaNew": "Level {n}, {name}, {stars} stars, no record",
  "level.formationAria": "Formation: {birds}",
  "bird.guideAria": "{name}: {ability}",
  "result.wonKicker": "Level complete",
  "result.lostKicker": "Out of birds",
  "result.lostTitle": "The pigs survived",
  "result.score": "Score",
  "result.starsAria": "{n} stars",
  "result.best": "Best {score}",
  "result.newBest": "New best!",
  "result.noRecord": "No record",
  "result.bonus": "{n} birds left, +{bonus} bonus",
  "result.allBirds": "Every bird has flown",
  "result.chain": "Best chain ×{n}",
  "result.oneShot": "One-shot clear!",
  "result.retry": "Try again",
  "result.levels": "Level select",
  "result.next": "Next level",
} as const;

type Key = keyof typeof en;

const zh: Record<Key, string> = {
  "doc.title": "非常愤怒的小鸟 · 8 种鸟 16 关",
  "canvas.label":
    "非常愤怒的小鸟游戏画面。拖动弹弓上的小鸟瞄准，松手发射；飞行中点击或按空格使用技能，击倒所有绿猪。",
  "canvas.fallback": "你的浏览器需要 Canvas 2D 支持才能运行这个游戏。",
  "noscript": "这个游戏需要启用 JavaScript 才能运行。",
  "hud.level": "第 {n} 关",
  "hud.score": "得分",
  "hud.birds": "剩余 {n} 只小鸟",
  "hud.none": "无",
  "ability.use": '<span class="key">空格</span>或点击：{action}',
  "ability.auto": '<span class="key">空格</span>或飞行中点击',
  "sound.mute": "关闭声音",
  "sound.unmute": "打开声音",
  "restart.label": "重新开始本关",
  "restart.title": "重玩 (R)",
  "menu.open": "打开关卡选择",
  "menu.openTitle": "关卡选择 (Esc)",
  "hint.retry": "换下一只鸟——看看本关提示",
  "menu.tagline":
    "八种鸟、十六座手工堡垒。拖拽、瞄准、发射，然后在正确时机触发正确技能。",
  "menu.resume": "继续游戏",
  "menu.keys":
    "方向键瞄准 · 空格发射/技能 · 飞行中点击 · 拖动空白看远端 · R 重玩 · M 静音",
  "menu.reset": "清除进度",
  "menu.resetConfirm": "再点一次清除",
  "menu.language": "语言",
  "menu.motion": "动态效果",
  "menu.motionOn": "开",
  "menu.motionOff": "关",
  "menu.roster": "鸟种图鉴",
  "menu.rosterSummary": "八种能力，每只鸟只有一次机会",
  "menu.formation": "每关固定编队 · 通关一关解锁下一关",
  "menu.progress": "已通关 {done} / {total} 关 · {stars} 颗星",
  "level.locked": "通关上一关后解锁",
  "level.best": "最高 {score} 分",
  "level.noRecord": "尚无记录 · {n} 只鸟",
  "level.ariaLocked": "第 {n} 关 {name}，未解锁",
  "level.ariaPlayed": "第 {n} 关 {name}，{stars} 颗星，最高分 {score}",
  "level.ariaNew": "第 {n} 关 {name}，{stars} 颗星，尚无记录",
  "level.formationAria": "编队：{birds}",
  "bird.guideAria": "{name}：{ability}",
  "result.wonKicker": "关卡完成",
  "result.lostKicker": "小鸟用完了",
  "result.lostTitle": "猪还活着",
  "result.score": "得分",
  "result.starsAria": "{n} 颗星",
  "result.best": "最高分 {score}",
  "result.newBest": "新纪录！",
  "result.noRecord": "尚无记录",
  "result.bonus": "还剩 {n} 只小鸟，计入 {bonus} 分奖励",
  "result.allBirds": "所有小鸟都上场了",
  "result.chain": "最佳连击 ×{n}",
  "result.oneShot": "一发通关！",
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
  const level = LEVELS.find((entry) => entry.id === id);
  return level ? level.name[current] : `Level ${id}`;
}

export function localized(text: { en: string; zh: string }): string {
  return text[current];
}
