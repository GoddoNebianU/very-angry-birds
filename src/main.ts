import { Renderer, type CameraState, type DrawInfo, type ScenePhase } from "./render";
import { GameWorld, type BirdEntity } from "./world";
import { CHAPTERS, LEVELS } from "./levels";
import { BIRDS } from "./birds";
import { Sfx } from "./audio";
import {
  applyDocumentLang,
  getLang,
  levelName,
  localized,
  onLangChange,
  setLang,
  t,
  type Lang,
} from "./i18n";
import {
  AIM_VIEW_HEIGHT,
  FLIGHT_VIEW_HEIGHT,
  MAX_PULL,
  SLING_ANCHOR_Y,
  SLING_POWER,
} from "./constants";
import type { BirdType } from "./types";

const PROGRESS_KEY = "vab:progress";
const MOTION_KEY = "vab:motion";
const STEP = 1 / 60;

interface BestScore {
  score: number;
  stars: number;
}

type Progress = Record<number, BestScore>;

interface DebugApi {
  state(): {
    phase: ScenePhase;
    level: number;
    score: number;
    pigs: number;
    queue: number;
    stars: number;
    combo: number;
    active: { x: number; y: number; speed: number; type: BirdType } | null;
    result: "won" | "lost" | null;
  };
  start(levelId: number): void;
  launch(pullX: number, pullY: number): boolean;
  ability(): boolean;
  restart(): void;
}

declare global {
  interface Window {
    __vab?: DebugApi;
  }
}

function loadProgress(): Progress {
  const out: Progress = {};
  const raw = localStorage.getItem(PROGRESS_KEY);
  if (!raw) return out;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return out;
  }
  if (!parsed || typeof parsed !== "object") return out;
  for (const level of LEVELS) {
    const entry = (parsed as Record<string, unknown>)[String(level.id)];
    if (!entry || typeof entry !== "object") continue;
    if (!("score" in entry) || !("stars" in entry)) continue;
    if (typeof entry.score !== "number" || typeof entry.stars !== "number") continue;
    out[level.id] = {
      score: Math.max(0, Math.floor(entry.score)),
      stars: Math.max(0, Math.min(3, Math.floor(entry.stars))),
    };
  }
  return out;
}

function byId(id: string): HTMLElement {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element #${id}`);
  return node;
}

class Game {
  private canvas: HTMLCanvasElement;
  private renderer: Renderer;
  private sfx = new Sfx();

  private world: GameWorld | null = null;
  private menuWorld: GameWorld;
  private level = LEVELS[0];
  private levelIndex = 0;
  private phase: ScenePhase = "menu";
  private camera: CameraState = {
    x: LEVELS[0].cameraStart,
    viewHeight: LEVELS[0].viewHeight ?? AIM_VIEW_HEIGHT,
  };
  private aimView = LEVELS[0].viewHeight ?? AIM_VIEW_HEIGHT;

  private queue: BirdType[] = [];
  private activeBirds: BirdEntity[] = [];
  private pull = { x: 0, y: 0 };

  private dragging = false;
  private panning = false;
  private panStartCam = 0;
  private panStartClient = 0;
  private manualCamera = false;

  private accumulator = 0;
  private lastFrame = performance.now();
  private flightTime = 0;
  private stillTime = 0;
  private clearedTimer = 0;
  private nextBirdTimer = 0;
  private loseTimer = 0;
  private resultTimer = 0;
  private resultShown = false;

  private progress: Progress = loadProgress();
  private menuOpen = true;
  private resultOpen = false;
  private motionOn = localStorage.getItem(MOTION_KEY) !== "0";

  private hud = byId("hud");
  private hudLevel = byId("hudLevel");
  private hudLevelName = byId("hudLevelName");
  private hudScore = byId("hudScore");
  private hudScoreLabel = byId("hudScoreLabel");
  private menuTag = byId("menuTag");
  private menuKeys = byId("menuKeys");
  private menuProgress = byId("menuProgress");
  private menuFormation = byId("menuFormation");
  private menuRosterLabel = byId("menuRosterLabel");
  private menuRosterSummary = byId("menuRosterSummary");
  private birdList = byId("birdList");
  private resultScoreLabel = byId("resultScoreLabel");
  private birdTokens = byId("birdTokens");
  private gameHint = byId("gameHint");
  private abilityHint = byId("abilityHint");
  private menuOverlay = byId("menuOverlay");
  private levelList = byId("levelList");
  private resultOverlay = byId("resultOverlay");
  private resultKicker = byId("resultKicker");
  private resultTitle = byId("resultTitle");
  private resultStars = byId("resultStars");
  private resultScore = byId("resultScore");
  private resultBest = byId("resultBest");
  private resultNote = byId("resultNote");
  private btnNext = byId("btnNext");
  private btnResultRetry = byId("btnResultRetry");
  private btnResultLevels = byId("btnResultLevels");
  private btnResume = byId("btnResume");
  private btnReset = byId("btnReset");
  private btnMotion = byId("btnMotion");
  private iconSoundOn = byId("iconSoundOn");
  private iconSoundOff = byId("iconSoundOff");
  private btnSound = byId("btnSound");

  private lastQueueSig = "";
  private lastScore = -1;
  private lastAbilitySig = "";
  private hintKind: "level" | "retry" | null = null;
  private hintTimer = 0;
  private resetArmed = false;
  private resetTimer = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.renderer.setMotionEnabled(this.motionOn);
    this.menuWorld = new GameWorld(LEVELS[0]);
    this.bindUi();
    this.renderLevelCards();
    this.renderBirdGuide();
    this.syncSoundButton();
    this.syncMotionButton();
    this.updateHud(true);
    this.applyLanguage();
    onLangChange(() => this.applyLanguage());
    this.hud.inert = true;
    this.canvas.inert = true;
    window.addEventListener("resize", () => this.renderer.resize());
    requestAnimationFrame(this.loop);
    window.__vab = {
      state: () => this.debugState(),
      start: (levelId) => {
        const idx = LEVELS.findIndex((l) => l.id === levelId);
        if (idx >= 0) this.startLevel(idx);
      },
      launch: (px, py) => {
        if (this.phase !== "aiming") return false;
        this.pull = { x: px, y: py };
        this.launch();
        return true;
      },
      ability: () => this.useAbility(),
      restart: () => this.startLevel(this.levelIndex),
    };
  }

  private bindUi() {
    this.canvas.addEventListener("pointerdown", this.onPointerDown);
    this.canvas.addEventListener("pointermove", this.onPointerMove);
    this.canvas.addEventListener("pointerup", this.onPointerUp);
    this.canvas.addEventListener("pointercancel", this.onPointerCancel);
    window.addEventListener("keydown", this.onKeyDown);

    byId("btnRestart").addEventListener("click", () => {
      this.sfx.init();
      this.sfx.click();
      this.startLevel(this.levelIndex);
    });
    byId("btnMenu").addEventListener("click", () => {
      this.sfx.init();
      this.openMenu();
    });
    this.btnSound.addEventListener("click", () => {
      this.sfx.init();
      this.sfx.setMuted(!this.sfx.muted);
      this.syncSoundButton();
      this.sfx.click();
      this.canvas.focus();
    });
    this.btnMotion.addEventListener("click", () => {
      this.sfx.init();
      this.motionOn = !this.motionOn;
      this.renderer.setMotionEnabled(this.motionOn);
      try {
        localStorage.setItem(MOTION_KEY, this.motionOn ? "1" : "0");
      } catch {
        /* setting is best-effort */
      }
      this.syncMotionButton();
      this.sfx.click();
    });
    this.btnResultRetry.addEventListener("click", () => {
      this.sfx.init();
      this.sfx.click();
      this.startLevel(this.levelIndex);
    });
    this.btnResultLevels.addEventListener("click", () => {
      this.sfx.init();
      this.sfx.click();
      this.openMenu();
    });
    this.btnNext.addEventListener("click", () => {
      this.sfx.init();
      this.sfx.click();
      const next = this.levelIndex + 1;
      if (next < LEVELS.length) this.startLevel(next);
    });
    this.btnResume.addEventListener("click", () => {
      this.sfx.init();
      this.sfx.click();
      this.closeMenu();
    });
    this.btnReset.addEventListener("click", () => this.handleReset());
    document.querySelectorAll<HTMLButtonElement>("[data-lang]").forEach((button) => {
      button.addEventListener("click", () => {
        const lang: Lang = button.dataset.lang === "zh" ? "zh" : "en";
        setLang(lang);
      });
    });
  }

  private applyLanguage() {
    applyDocumentLang();
    document.title = t("doc.title");
    this.canvas.setAttribute("aria-label", t("canvas.label"));
    this.hudScoreLabel.textContent = t("hud.score");
    this.resultScoreLabel.textContent = t("result.score");
    this.menuTag.textContent = t("menu.tagline");
    this.menuKeys.textContent = t("menu.keys");
    this.menuFormation.textContent = t("menu.formation");
    this.menuRosterLabel.textContent = t("menu.roster");
    this.menuRosterSummary.textContent = t("menu.rosterSummary");
    this.btnResume.textContent = t("menu.resume");
    this.btnReset.textContent = this.resetArmed ? t("menu.resetConfirm") : t("menu.reset");
    this.btnResultRetry.textContent = t("result.retry");
    this.btnResultLevels.textContent = t("result.levels");
    this.btnNext.textContent = t("result.next");
    this.syncMotionButton();

    const restart = byId("btnRestart");
    restart.setAttribute("aria-label", t("restart.label"));
    restart.setAttribute("title", t("restart.title"));
    const menu = byId("btnMenu");
    menu.setAttribute("aria-label", t("menu.open"));
    menu.setAttribute("title", t("menu.openTitle"));

    const lang = getLang();
    document.querySelectorAll<HTMLElement>("[data-lang-group]").forEach((group) => {
      group.setAttribute("aria-label", t("menu.language"));
    });
    document.querySelectorAll<HTMLButtonElement>("[data-lang]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.lang === lang));
    });

    this.lastQueueSig = "";
    this.lastAbilitySig = "";
    this.updateHud(true);
    this.renderLevelCards();
    this.renderBirdGuide();
    if (this.resultOpen) this.renderResult(this.phase === "won");
    if (this.hintKind === "level") this.gameHint.textContent = localized(this.level.hint);
    else if (this.hintKind === "retry") this.gameHint.textContent = t("hint.retry");
    this.syncSoundButton();
  }

  private onPointerDown = (e: PointerEvent) => {
    this.sfx.init();
    if (this.menuOpen || this.resultOpen) return;
    if (this.phase === "flying") {
      this.useAbility();
      return;
    }
    if (this.phase !== "aiming" || !this.world) return;

    const p = this.renderer.screenToWorld(e.clientX, e.clientY, this.camera);
    const bx = this.level.slingX + this.pull.x;
    const by = SLING_ANCHOR_Y + this.pull.y;
    const grabRadius = e.pointerType === "touch" ? 2.1 : 1.25;
    if (Math.hypot(p.x - bx, p.y - by) <= grabRadius) {
      this.dragging = true;
      this.canvas.setPointerCapture(e.pointerId);
      this.canvas.classList.add("dragging");
      this.hideGameHint();
      this.updatePull(p.x, p.y);
      return;
    }

    this.panning = true;
    this.panStartCam = this.camera.x;
    this.panStartClient = e.clientX;
    this.canvas.setPointerCapture(e.pointerId);
    this.canvas.classList.add("dragging");
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.menuOpen || this.resultOpen) return;
    if (this.dragging) {
      const p = this.renderer.screenToWorld(e.clientX, e.clientY, this.camera);
      this.updatePull(p.x, p.y);
    } else if (this.panning) {
      const ppm = this.renderer.H / this.camera.viewHeight;
      this.camera.x = this.clampCameraX(this.camera.x - (e.clientX - this.panStartClient) / ppm);
      this.manualCamera = true;
    }
  };

  private onPointerUp = () => {
    if (this.dragging) {
      this.dragging = false;
      this.canvas.classList.remove("dragging");
      if (Math.hypot(this.pull.x, this.pull.y) > 0.22) this.launch();
      else this.pull = { x: 0, y: 0 };
    }
    if (this.panning) {
      this.panning = false;
      this.canvas.classList.remove("dragging");
    }
  };

  private onPointerCancel = () => {
    this.dragging = false;
    this.panning = false;
    this.pull = { x: 0, y: 0 };
    this.canvas.classList.remove("dragging");
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key === "m" || e.key === "M") {
      this.sfx.init();
      this.sfx.setMuted(!this.sfx.muted);
      this.syncSoundButton();
      return;
    }

    if (this.resultOpen && (e.key === "r" || e.key === "R")) {
      this.sfx.init();
      this.startLevel(this.levelIndex);
      e.preventDefault();
      return;
    }

    if (e.key === "Escape") {
      if (this.resultOpen) {
        this.closeResult();
        this.openMenu();
      } else if (this.menuOpen) {
        if (
          this.world &&
          (this.phase === "aiming" || this.phase === "flying" || this.phase === "waiting")
        ) {
          this.closeMenu();
        }
      } else if (this.world) {
        this.openMenu();
      }
      e.preventDefault();
      return;
    }
    if (this.menuOpen || this.resultOpen) return;

    const target = document.activeElement;
    const onButton = target instanceof HTMLButtonElement || target instanceof HTMLAnchorElement;
    if (onButton && (e.key === " " || e.key === "Enter")) return;

    if (
      e.key === " " ||
      e.key === "ArrowUp" ||
      e.key === "ArrowDown" ||
      e.key === "ArrowLeft" ||
      e.key === "ArrowRight"
    ) {
      e.preventDefault();
    }

    if (e.key === "r" || e.key === "R") {
      this.sfx.init();
      this.startLevel(this.levelIndex);
      return;
    }
    if (e.key === " ") {
      if (this.phase === "aiming") this.launch();
      else if (this.phase === "flying") this.useAbility();
      return;
    }
    if (this.phase !== "aiming") return;
    if (e.key === "ArrowUp") this.adjustAim(0.06, 0);
    else if (e.key === "ArrowDown") this.adjustAim(-0.06, 0);
    else if (e.key === "ArrowRight") this.adjustAim(0, 0.12);
    else if (e.key === "ArrowLeft") this.adjustAim(0, -0.12);
    else return;
    this.hideGameHint();
  };

  private adjustAim(angleDelta: number, powerDelta: number) {
    let launchX = -this.pull.x;
    let launchY = -this.pull.y;
    let power = Math.hypot(launchX, launchY);
    let angle = power > 0.1 ? Math.atan2(launchY, launchX) : 0.7;
    if (power < 0.1) power = 1.5;
    angle = Math.max(0.15, Math.min(1.4, angle + angleDelta));
    power = Math.max(0.5, Math.min(MAX_PULL, power + powerDelta));
    this.pull = { x: -Math.cos(angle) * power, y: -Math.sin(angle) * power };
  }

  private updatePull(x: number, y: number) {
    let dx = x - this.level.slingX;
    let dy = y - SLING_ANCHOR_Y;
    const len = Math.hypot(dx, dy);
    if (len > MAX_PULL) {
      dx = (dx / len) * MAX_PULL;
      dy = (dy / len) * MAX_PULL;
    }
    if (SLING_ANCHOR_Y + dy < 0.4) dy = 0.4 - SLING_ANCHOR_Y;
    this.pull = { x: dx, y: dy };
    this.manualCamera = false;
  }

  private launch() {
    if (!this.world || this.phase !== "aiming" || this.queue.length === 0) return;
    const len = Math.hypot(this.pull.x, this.pull.y);
    if (len < 0.18) return;

    const type = this.queue.shift();
    if (!type) return;
    const startX = this.level.slingX + this.pull.x;
    const startY = SLING_ANCHOR_Y + this.pull.y;
    const bird = this.world.launchBird(
      type,
      startX,
      startY,
      -this.pull.x * SLING_POWER,
      -this.pull.y * SLING_POWER,
    );
    this.activeBirds = [bird];
    this.phase = "flying";
    this.flightTime = 0;
    this.stillTime = 0;
    this.manualCamera = false;
    this.pull = { x: 0, y: 0 };
    for (const other of this.world.birds) other.trail = [];
    this.sfx.launch();
    this.renderer.shake(2.5);
    this.hideGameHint();
    this.updateHud(true);
    this.updateAbilityHint(true);
  }

  private useAbility(): boolean {
    if (!this.world || this.phase !== "flying") return false;
    const bird = this.activeBirds.find(
      (candidate) =>
        candidate.type !== "red" &&
        !candidate.abilityUsed &&
        this.world!.birds.includes(candidate),
    );
    if (!bird) return false;
    this.world.useAbility(bird);
    this.activeBirds = [...this.world.birds];
    this.sfx.ability(bird.type);
    this.updateAbilityHint(true);
    return true;
  }

  private startLevel(index: number) {
    const level = LEVELS[index];
    if (!level) return;
    this.sfx.init();
    this.level = level;
    this.levelIndex = index;
    this.world = new GameWorld(level);
    this.phase = "aiming";
    this.queue = [...level.birds];
    this.activeBirds = [];
    this.pull = { x: 0, y: 0 };
    this.dragging = false;
    this.panning = false;
    this.manualCamera = false;
    this.accumulator = 0;
    this.flightTime = 0;
    this.stillTime = 0;
    this.clearedTimer = 0;
    this.nextBirdTimer = 0;
    this.loseTimer = 0;
    this.resultShown = false;
    this.aimView = level.viewHeight ?? AIM_VIEW_HEIGHT;
    this.camera.viewHeight = this.aimView;
    this.camera.x = this.aimingCameraX();
    this.renderer.reset();
    this.closeResult();
    this.closeMenu();
    this.lastQueueSig = "";
    this.lastScore = -1;
    this.syncSoundButton();
    this.updateHud(true);
    this.showLevelHint();
    this.updateAbilityHint(true);
    this.canvas.focus();
  }

  private showLevelHint() {
    this.hintKind = "level";
    this.gameHint.textContent = localized(this.level.hint);
    this.gameHint.classList.remove("fade");
    window.clearTimeout(this.hintTimer);
    this.hintTimer = window.setTimeout(() => this.gameHint.classList.add("fade"), 5200);
  }

  private showRetryHint() {
    this.hintKind = "retry";
    this.gameHint.textContent = t("hint.retry");
    this.gameHint.classList.remove("fade");
    window.clearTimeout(this.hintTimer);
    this.hintTimer = window.setTimeout(() => this.gameHint.classList.add("fade"), 3200);
  }

  private hideGameHint() {
    window.clearTimeout(this.hintTimer);
    this.gameHint.classList.add("fade");
  }

  private finishLevel(won: boolean) {
    if (this.phase === "won" || this.phase === "lost") return;
    if (!this.world) return;
    this.resultShown = false;
    this.resultTimer = 0.45;
    this.activeBirds = [];
    this.dragging = false;
    this.panning = false;
    this.pull = { x: 0, y: 0 };

    if (won) {
      const bonus = this.queue.length * 10000;
      if (bonus > 0) {
        this.world.score += bonus;
        this.renderer.addScore(this.level.slingX + 0.8, SLING_ANCHOR_Y + 1.4, bonus);
      }
      this.phase = "won";
      const stars = this.starCount(this.world.score);
      const prev = this.progress[this.level.id];
      this.progress[this.level.id] = {
        score: Math.max(prev?.score ?? 0, this.world.score),
        stars: Math.max(prev?.stars ?? 0, stars),
      };
      try {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(this.progress));
      } catch {
        /* progress is optional when storage is blocked */
      }
      this.renderLevelCards();
      this.sfx.win();
    } else {
      this.phase = "lost";
      this.sfx.lose();
    }
    this.updateAbilityHint(true);
    this.updateHud(true);
  }

  private starCount(score: number) {
    const thresholds = this.level.stars;
    if (score >= thresholds[2]) return 3;
    if (score >= thresholds[1]) return 2;
    return 1;
  }

  private endShot() {
    if (this.phase !== "flying") return;
    this.phase = "waiting";
    this.activeBirds = [];
    this.nextBirdTimer = 0.75;
    this.loseTimer = 0.6;
    this.updateAbilityHint(true);
  }

  private prepareNextBird() {
    if (!this.world) return;
    if (this.world.pigsAlive === 0) return;
    if (this.queue.length === 0) return;
    this.phase = "aiming";
    this.pull = { x: 0, y: 0 };
    this.manualCamera = false;
    this.flightTime = 0;
    this.stillTime = 0;
    for (const bird of [...this.world.birds]) this.world.removeBird(bird);
    this.activeBirds = [];
    this.updateHud(true);
    this.updateAbilityHint(true);
    this.showRetryHint();
  }

  private loop = (now: number) => {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    if (!this.menuOpen) {
      this.update(dt);
      this.renderer.update(dt);
    }
    this.render();
    requestAnimationFrame(this.loop);
  };

  private update(dt: number) {
    if (!this.world) return;

    this.accumulator = Math.min(this.accumulator + dt, 0.12);
    let steps = 0;
    while (this.accumulator >= STEP && steps < 4) {
      this.world.update(STEP);
      this.accumulator -= STEP;
      steps += 1;
      this.consumeEvents();
    }

    this.activeBirds = this.activeBirds.filter((bird) => this.world!.birds.includes(bird));

    if (this.phase === "flying") {
      this.flightTime += dt;
      const birds = this.world.birds;
      if (birds.length === 0) {
        this.stillTime += dt;
        if (this.stillTime > 0.9) this.endShot();
      } else {
        const moving = birds.some((bird) => bird.body.getLinearVelocity().length() >= 0.4);
        if (!moving) this.stillTime += dt;
        else this.stillTime = 0;
        const allOut = birds.every((bird) => {
          const p = bird.body.getPosition();
          return p.x < -6 || p.x > this.level.worldWidth + 12 || p.y < -4;
        });
        const lead = birds[0].body.getPosition();
        const out = lead.x < -6 || lead.x > this.level.worldWidth + 12 || lead.y < -4;
        if (this.stillTime > 1.05 || allOut || out || this.flightTime > 13) this.endShot();
      }
    } else if (this.phase === "waiting") {
      if (this.queue.length === 0) {
        this.loseTimer -= dt;
        if (this.loseTimer <= 0) this.finishLevel(false);
      } else {
        this.nextBirdTimer -= dt;
        if (this.nextBirdTimer <= 0) this.prepareNextBird();
      }
    }

    if (this.phase !== "won" && this.phase !== "lost" && this.world.pigsAlive === 0) {
      this.clearedTimer += dt;
      if (this.clearedTimer > 0.75) this.finishLevel(true);
    } else if (this.world.pigsAlive > 0) {
      this.clearedTimer = 0;
    }

    if ((this.phase === "won" || this.phase === "lost") && !this.resultShown) {
      this.resultTimer -= dt;
      if (this.resultTimer <= 0) this.showResult(this.phase === "won");
    }

    this.updateCamera(dt);
    this.updateHud();
    this.updateAbilityHint();
  }

  private aimingCameraX() {
    const viewW = this.renderer.H > 0 ? (this.renderer.W / this.renderer.H) * this.aimView : 0;
    if (!viewW) return this.level.cameraStart;
    const start = this.level.cameraStart;
    const slingFrac = (this.level.slingX - (start - viewW / 2)) / viewW;
    if (slingFrac < 2.4 / viewW) return this.level.slingX + viewW * 0.4;
    return start;
  }

  private updateCamera(dt: number) {
    if (!this.manualCamera) {
      let targetX = this.aimingCameraX();
      const lead = this.activeBirds[0];
      if (this.phase === "flying" && lead) {
        targetX = lead.body.getPosition().x + 2.7;
      } else if (this.phase === "flying" || this.phase === "won" || this.phase === "lost") {
        targetX = this.camera.x;
      }
      const k = 1 - Math.exp(-dt * (this.phase === "flying" ? 4.2 : 5.4));
      this.camera.x += (targetX - this.camera.x) * k;
    }
    this.camera.x = this.clampCameraX(this.camera.x);

    const targetVH = this.phase === "flying" ? FLIGHT_VIEW_HEIGHT : this.aimView;
    const kv = 1 - Math.exp(-dt * 2.6);
    this.camera.viewHeight += (targetVH - this.camera.viewHeight) * kv;
  }

  private clampCameraX(x: number) {
    if (this.renderer.H === 0) return x;
    const viewW = (this.renderer.W / this.renderer.H) * this.camera.viewHeight;
    const min = viewW / 2 - 6;
    const max = this.level.worldWidth - viewW / 2 + 6;
    if (min > max) return this.level.worldWidth / 2;
    return Math.max(min, Math.min(max, x));
  }

  private consumeEvents() {
    if (!this.world) return;
    for (const e of this.world.drainEvents()) {
      if (e.t === "impact") {
        this.sfx.impact(e.j, e.surface);
        if (e.j > 2.2) this.renderer.impactBurst(e.x, e.y, e.j, e.surface);
        if (e.j > 17) this.renderer.shake(Math.min(6, (e.j - 17) * 0.22));
      } else if (e.t === "block-break") {
        this.sfx.breakBlock(e.mat);
        this.renderer.breakBurst(e.x, e.y, e.mat, e.w, e.h);
        this.renderer.shake(3.5);
      } else if (e.t === "pig-dead") {
        this.sfx.pigDeath();
        this.renderer.pigBurst(e.x, e.y, e.r);
        this.renderer.shake(4);
      } else if (e.t === "explosion") {
        this.sfx.explosion();
        this.renderer.explosionBurst(e.x, e.y, e.radius);
      } else if (e.t === "score") {
        this.renderer.addScore(e.x, e.y, e.amount);
      } else if (e.t === "combo") {
        this.renderer.addCombo(e.x, e.y, e.count);
        this.sfx.combo(e.count);
      } else if (e.t === "boost") {
        this.renderer.boostBurst(e.x, e.y);
        this.renderer.shake(2);
      } else if (e.t === "split") {
        this.renderer.abilityBurst(e.x, e.y, "#7bd0ff", 20);
      } else if (e.t === "egg-drop") {
        this.renderer.eggBurst(e.x, e.y);
      } else if (e.t === "boomerang") {
        this.renderer.abilityBurst(e.x, e.y, "#b8f27f", 16);
      } else if (e.t === "inflate") {
        this.renderer.inflateBurst(e.x, e.y);
      } else if (e.t === "bubble") {
        this.renderer.bubbleBurst(e.x, e.y);
      } else if (e.t === "bubble-pop") {
        this.renderer.bubblePop(e.x, e.y);
      }
    }
  }

  private render() {
    const world = this.world ?? this.menuWorld;
    const info: DrawInfo = {
      phase: this.phase,
      pull: this.pull,
      birdType: this.queue[0] ?? null,
      queue: this.queue,
      time: this.renderer.time,
    };
    this.renderer.draw(world, this.camera, info);
  }

  private updateHud(force = false) {
    const levelText = t("hud.level", { n: this.level.id });
    if (this.hudLevel.textContent !== levelText) {
      this.hudLevel.textContent = levelText;
    }
    const name = levelName(this.level.id);
    if (this.hudLevelName.textContent !== name) {
      this.hudLevelName.textContent = name;
    }
    const score = this.world?.score ?? 0;
    if (force || score !== this.lastScore) {
      this.lastScore = score;
      this.hudScore.textContent = String(score);
    }
    const sig = `${this.level.id}:${this.queue.join(",")}`;
    if (force || sig !== this.lastQueueSig) {
      this.lastQueueSig = sig;
      this.birdTokens.replaceChildren();
      for (const type of this.queue) {
        const tok = document.createElement("span");
        tok.className = "tok";
        tok.style.background = BIRDS[type].color;
        tok.title = localized(BIRDS[type].name);
        this.birdTokens.append(tok);
      }
      if (this.queue.length === 0) {
        const none = document.createElement("span");
        none.className = "hud-kicker";
        none.textContent = t("hud.none");
        this.birdTokens.append(none);
      }
      this.birdTokens.setAttribute("aria-label", t("hud.birds", { n: this.queue.length }));
    }
  }

  private updateAbilityHint(force = false) {
    let show = false;
    let text = "";
    const bird = this.activeBirds.find(
      (candidate) =>
        candidate.type !== "red" &&
        !candidate.abilityUsed &&
        this.world !== null &&
        this.world.birds.includes(candidate),
    );
    if (!this.menuOpen && this.phase === "flying" && bird) {
      show = true;
      text = t("ability.use", { action: localized(BIRDS[bird.type].action) });
    }
    const sig = show ? text : "";
    if (!force && sig === this.lastAbilitySig) return;
    this.lastAbilitySig = sig;
    this.abilityHint.hidden = !show;
    if (show) this.abilityHint.innerHTML = text;
  }

  private openMenu() {
    this.closeResult();
    this.menuOpen = true;
    this.renderLevelCards();
    this.menuOverlay.classList.add("open");
    document.body.classList.add("menu-open");
    this.hud.inert = true;
    this.canvas.inert = true;
    this.abilityHint.hidden = true;
    this.btnResume.hidden = !(
      this.world &&
      (this.phase === "aiming" || this.phase === "flying" || this.phase === "waiting")
    );
    const focusTarget = this.btnResume.hidden
      ? this.levelList.querySelector<HTMLButtonElement>("button:not(:disabled)")
      : this.btnResume;
    requestAnimationFrame(() => focusTarget?.focus());
  }

  private closeMenu() {
    if (!this.menuOpen) return;
    this.menuOpen = false;
    this.menuOverlay.classList.remove("open");
    document.body.classList.remove("menu-open");
    this.hud.inert = false;
    this.canvas.inert = false;
    if (!this.resultOpen) this.canvas.focus();
  }

  private renderResult(won: boolean) {
    const score = this.world?.score ?? 0;
    const best = this.progress[this.level.id];
    const stars = won ? this.starCount(score) : 0;
    this.resultKicker.textContent = t(won ? "result.wonKicker" : "result.lostKicker");
    this.resultTitle.textContent = won ? levelName(this.level.id) : t("result.lostTitle");
    this.resultStars.innerHTML = [0, 1, 2]
      .map((i) => `<span class="${i < stars ? "on" : ""}">★</span>`)
      .join("");
    this.resultStars.setAttribute("aria-label", t("result.starsAria", { n: stars }));
    this.resultScore.textContent = String(score);
    this.resultBest.textContent = best
      ? t("result.best", { score: best.score }) + (won && score >= best.score ? ` · ${t("result.newBest")}` : "")
      : t("result.noRecord");
    const combo = this.world?.maxCombo ?? 0;
    const chain = combo > 1 ? ` · ${t("result.chain", { n: combo })}` : "";
    const usedShots = this.level.birds.length - this.queue.length;
    const oneShot = won && usedShots === 1 ? ` · ${t("result.oneShot")}` : "";
    this.resultNote.textContent = won
      ? `${
          this.queue.length > 0
            ? t("result.bonus", { n: this.queue.length, bonus: this.queue.length * 10000 })
            : t("result.allBirds")
        }${chain}${oneShot}`
      : `${localized(this.level.tip)}${chain}`;
    this.btnNext.hidden = !won || this.levelIndex >= LEVELS.length - 1;
  }

  private showResult(won: boolean) {
    if (this.resultShown) return;
    this.resultShown = true;
    this.renderResult(won);
    this.resultOverlay.hidden = false;
    this.resultOverlay.classList.add("open");
    this.resultOpen = true;
    this.hud.inert = true;
    this.canvas.inert = true;
    const focusTarget = this.btnNext.hidden ? this.btnResultRetry : this.btnNext;
    requestAnimationFrame(() => focusTarget.focus());
  }

  private closeResult() {
    if (!this.resultOpen) {
      this.resultOverlay.hidden = true;
      this.resultOverlay.classList.remove("open");
      return;
    }
    this.resultOpen = false;
    this.resultOverlay.hidden = true;
    this.resultOverlay.classList.remove("open");
    if (!this.menuOpen) {
      this.hud.inert = false;
      this.canvas.inert = false;
      this.canvas.focus();
    }
  }

  private renderLevelCards() {
    this.levelList.replaceChildren();
    let done = 0;
    let totalStars = 0;
    for (const level of LEVELS) {
      const best = this.progress[level.id];
      if (best) done += 1;
      totalStars += best?.stars ?? 0;
    }
    this.menuProgress.textContent = t("menu.progress", {
      done,
      total: LEVELS.length,
      stars: totalStars,
    });

    for (const chapter of CHAPTERS) {
      const group = document.createElement("div");
      group.className = "chapter-group";
      const head = document.createElement("div");
      head.className = "chapter-head";
      head.innerHTML = `<strong>${localized(chapter.name)}</strong><small>${localized(chapter.blurb)}</small>`;
      group.append(head);

      for (const level of LEVELS.filter((entry) => entry.chapter === chapter.id)) {
        const index = LEVELS.indexOf(level);
        const unlocked = index === 0 || this.progress[LEVELS[index - 1].id] !== undefined;
        const best = this.progress[level.id];
        const stars = best?.stars ?? 0;
        const card = document.createElement("button");
        card.type = "button";
        card.className = "level-card";
        if (!unlocked) card.classList.add("locked");
        if (this.world && this.level.id === level.id && !this.resultOpen) card.classList.add("current");
        card.disabled = !unlocked;
        const starsHtml = [0, 1, 2]
          .map((i) => `<span class="${i < stars ? "on" : ""}">★</span>`)
          .join("");
        const name = levelName(level.id);
        const detail = !unlocked
          ? t("level.locked")
          : best
            ? t("level.best", { score: best.score })
            : t("level.noRecord", { n: level.birds.length });
        const formation = level.birds
          .map((type) => `<i class="mini-tok" style="background:${BIRDS[type].color}" title="${localized(BIRDS[type].name)}"></i>`)
          .join("");
        card.innerHTML = `
          <span class="level-no">${String(level.id).padStart(2, "0")}</span>
          <span class="level-main">
            <strong>${name}</strong>
            <small>${detail}</small>
            <span class="level-formation" aria-hidden="true">${formation}</span>
          </span>
          <span class="level-stars" aria-hidden="true">${starsHtml}</span>
        `;
        const aria = unlocked
          ? best
            ? t("level.ariaPlayed", { n: level.id, name, stars, score: best.score })
            : t("level.ariaNew", { n: level.id, name, stars })
          : t("level.ariaLocked", { n: level.id, name });
        card.setAttribute("aria-label", aria);
        const formationNames = level.birds.map((type) => localized(BIRDS[type].name)).join(", ");
        card.setAttribute("title", t("level.formationAria", { birds: formationNames }));
        if (unlocked) {
          card.addEventListener("click", () => {
            this.sfx.init();
            this.sfx.click();
            this.startLevel(index);
          });
        }
        group.append(card);
      }
      this.levelList.append(group);
    }
  }

  private renderBirdGuide() {
    this.birdList.replaceChildren();
    for (const bird of Object.values(BIRDS)) {
      const item = document.createElement("li");
      item.className = "bird-entry";
      item.innerHTML = `
        <i class="bird-dot" style="background:${bird.color}" aria-hidden="true"></i>
        <span class="bird-entry-main">
          <strong>${localized(bird.name)}</strong>
          <small>${localized(bird.ability)}</small>
          <em>${localized(bird.timing)}</em>
        </span>
      `;
      item.setAttribute(
        "aria-label",
        t("bird.guideAria", { name: localized(bird.name), ability: localized(bird.ability) }),
      );
      this.birdList.append(item);
    }
  }

  private handleReset() {
    if (!this.resetArmed) {
      this.resetArmed = true;
      this.btnReset.textContent = t("menu.resetConfirm");
      window.clearTimeout(this.resetTimer);
      this.resetTimer = window.setTimeout(() => {
        this.resetArmed = false;
        this.btnReset.textContent = t("menu.reset");
      }, 3200);
      return;
    }
    this.resetArmed = false;
    window.clearTimeout(this.resetTimer);
    this.btnReset.textContent = t("menu.reset");
    this.progress = {};
    try {
      localStorage.removeItem(PROGRESS_KEY);
    } catch {
      /* nothing to clear when storage is blocked */
    }
    this.renderLevelCards();
    this.sfx.click();
  }

  private syncSoundButton() {
    const muted = this.sfx.muted;
    this.iconSoundOn.hidden = muted;
    this.iconSoundOff.hidden = !muted;
    this.btnSound.setAttribute("aria-label", t(muted ? "sound.unmute" : "sound.mute"));
    this.btnSound.setAttribute("title", `${t(muted ? "sound.unmute" : "sound.mute")} (M)`);
  }

  private syncMotionButton() {
    this.btnMotion.textContent = `${t("menu.motion")}: ${t(this.motionOn ? "menu.motionOn" : "menu.motionOff")}`;
    this.btnMotion.setAttribute("aria-pressed", String(this.motionOn));
    this.btnMotion.setAttribute("aria-label", `${t("menu.motion")} (${t(this.motionOn ? "menu.motionOn" : "menu.motionOff")})`);
  }

  private debugState() {
    const bird = this.activeBirds[0];
    const v = bird?.body.getLinearVelocity();
    const active = bird
      ? {
          x: bird.body.getPosition().x,
          y: bird.body.getPosition().y,
          speed: v ? v.length() : 0,
          type: bird.type,
        }
      : null;
    const result: "won" | "lost" | null =
      this.phase === "won" ? "won" : this.phase === "lost" ? "lost" : null;
    return {
      phase: this.phase,
      level: this.level.id,
      score: this.world?.score ?? 0,
      pigs: this.world?.pigsAlive ?? 0,
      queue: this.queue.length,
      stars: this.world ? this.starCount(this.world.score) : 0,
      combo: this.world?.maxCombo ?? 0,
      active,
      result,
    };
  }
}

const canvas = document.getElementById("game");
if (!(canvas instanceof HTMLCanvasElement)) throw new Error("Missing #game canvas");
new Game(canvas);
