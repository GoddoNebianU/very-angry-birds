# Very Angry Birds

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Bun](https://img.shields.io/badge/Bun-1.4-000000?logo=bun&logoColor=white)](https://bun.sh/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![planck.js](https://img.shields.io/badge/planck.js-1.5-4B8BBE)](https://piqnt.com/planck.js/)
[![Canvas 2D](https://img.shields.io/badge/Canvas-2D-E34F26)](https://developer.mozilla.org/docs/Web/API/Canvas_API)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Deploy](https://github.com/GoddoNebianU/very-angry-birds/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/GoddoNebianU/very-angry-birds/actions/workflows/deploy-pages.yml)

[English](README.md)

一个用 Canvas 2D、planck.js（Box2D 2.x 的 JavaScript 移植）和 Bun 写的弹弓物理游戏。拖住弹弓上的小鸟，松手把它甩出去，看木梁、冰柱和石柱在真实刚体碰撞下折断、倒塌，把藏在里面的绿猪压扁。三关、三种小鸟技能、程序化绘制的手绘场景，没有任何外部图片或音频文件。

在线游玩：<https://goddonebianu.github.io/very-angry-birds/>

![关卡选择](screenshots/menu-zh.png)

![瞄准与弹弓](screenshots/aiming-zh.png)

![结构倒塌](screenshots/impact-zh.png)

## 功能

- **默认英文，可切中文** — 主菜单和结算界面都有 EN / 中文 切换。切换会立即更新所有可见文案，把选择保存到 `localStorage`，并同步 `document.documentElement.lang`（`en` / `zh-CN`）。
- **真实弹弓手感** — 拉伸量严格换算成初速度（`MAX_PULL` 2.05、`SLING_POWER` 10.5），预览轨迹与飞行使用同一重力常数。
- **刚体结构破坏** — 固定 60 Hz 步进；每帧读取 `post-solve` 接触冲量，按木材、冰、石三种材质的阈值与强度累积伤害。
- **持续参与碰撞的碎片** — 结构断裂后生成带角速度的碎片刚体，碎片能继续砸猪；同时最多 80 块，9 秒后回收。
- **三种小鸟** — 红鸟无技能；黄鸟空中冲刺；黑鸟爆炸（半径 4.3，按距离衰减）。每只鸟只能触发一次。
- **压死也算数** — 倒下的横梁、滚落的石块都会杀死绿猪，不要求直接命中。
- **成绩与星级** — 每只猪 5000 分，通关时每只剩余小鸟奖励 10000 分；每关独立的三档星级阈值。
- **进度持久化** — 最高分、星级、解锁状态、静音开关和语言都存在 `localStorage`。
- **程序化美术与音效** — 场景、小鸟、绿猪、UI 全部用 Canvas 与 CSS 绘制；音效由 Web Audio 实时合成。
- **完整操作路径** — 鼠标 / 触屏拖拽、键盘瞄准、重玩、静音、关卡菜单与结算面板，均带 ARIA 标签。

## 关卡

| 关卡 | 名称 | 结构 | 绿猪 | 小鸟 | 三星阈值 |
| ---- | ---- | ---- | ---: | ---- | -------: |
| 1 | 木头哨站 | 木柱 + 横梁，右侧冰块 | 2 | 红 × 3 | 30 000 |
| 2 | 冰塔 | 冰柱撑木梁，双层塔 | 3 | 红、黄、红、黄 | 36 000 |
| 3 | 石堡 | 石柱承重，上层冰块与木顶 | 4 | 红、黄、黑、红 | 38 000 |

关卡按顺序解锁；通关后下一关开放。

## 操作

| 输入 | 功能 |
| ---- | ---- |
| 拖拽弹弓上的小鸟 | 瞄准并拉伸，松手发射 |
| 拖拽空白处 | 平移镜头 |
| `↑` `↓` | 调整发射角度 |
| `←` `→` | 调整力度 |
| `Space` | 瞄准时发射；飞行中触发技能 |
| 点击画面 | 飞行中触发技能 |
| `R` | 重玩本关 |
| `M` | 开关声音 |
| `Esc` | 打开 / 关闭关卡菜单 |

触屏与鼠标共用同一套指针事件；触屏的抓取半径比鼠标更大（2.1 vs 1.25 世界单位）。

## 技术栈

| 层次 | 选择 |
| ---- | ---- |
| 运行时与开发服务器 | [Bun](https://bun.sh) 1.4（`Bun.serve`、HTML 入口打包） |
| 语言 | TypeScript 7（`strict`） |
| 物理 | [planck.js](https://piqnt.com/planck.js/) 1.5.1（Box2D 2.x 移植） |
| 渲染 | Canvas 2D，全部图形程序化绘制 |
| 音频 | Web Audio API，运行时合成 |
| 样式 | 原生 CSS（无框架） |
| 持久化 | `localStorage` |
| Pages 构建 | Vite 8.4.2，`base: "./"` |
| 部署 | GitHub Actions → GitHub Pages（`configure-pages`、`upload-pages-artifact`、`deploy-pages`） |

## 快速开始

环境要求：**Bun 1.4+**。

```bash
bun install
bun run dev
```

打开 <http://localhost:5187>。默认端口由 `PORT` 覆盖：

```bash
PORT=5199 bun run dev
```

构建静态产物：

```bash
bun run build        # Bun 构建；输出到 dist/，可直接由任意静态服务器托管
bun run build:pages  # Vite 构建，资源使用相对路径，供 GitHub Pages 使用
bun run start        # 启动 Bun 开发服务器（与 dev 相同）
```

`.github/workflows/deploy-pages.yml` 在每次推送到 `main` 时运行 `bun run build:pages` 并部署 `dist/`，也可以通过 `workflow_dispatch` 手动触发。

## 验证

在 2026-12-13 的当前提交上实测：

| 命令 | 结果 |
| ---- | ---- |
| `bun run typecheck` | 通过，无诊断（tsc 7.0.2） |
| `bun run build` | 通过，11 个模块；入口 JS 0.27 MB，CSS 10.29 KB |
| `bun run build:pages` | 通过；Vite 8.4.2，13 个模块，JS 267.76 kB，CSS 10.17 kB |
| 浏览器冒烟测试 | 1280×800 无头 Chromium：默认英文；切换中文后菜单、HUD、结算界面立即更新，刷新后保持；第一关一发得分 6000 并击塌结构 |

截图由同一版本的无头 Chromium 在 1280×800 下截取，未做合成或修饰。

## 许可

[MIT](LICENSE) © 2026 GoddoNebianU
