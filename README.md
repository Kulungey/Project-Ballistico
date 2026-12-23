<div align="center">

<img src="https://capsule-render.vercel.app/api?type=rect&color=111111&height=180&text=PROJECT%20BALLISTICO&fontSize=48&fontAlignY=40&desc=Tabletop%20RPG-Inspired%202D%20Football%20Career%20Sim%20%E2%80%94%20Build%200.2.2&descAlignY=62&fontColor=F4F3EE" width="100%" />

</div>

<!-- readme-gen:start:badges -->
<p align="center">
  <img src="https://img.shields.io/badge/build-0.2.2--demo-111111?style=flat-square" alt="Build 0.2.2 Demo" />
  <img src="https://img.shields.io/badge/schema-v2-F4F3EE?style=flat-square&labelColor=111111" alt="Schema v2" />
  <img src="https://img.shields.io/badge/clubs-20%20EPL-111111?style=flat-square" alt="20 Clubs" />
  <img src="https://img.shields.io/badge/offline--first-100%25%20JSON-F4F3EE?style=flat-square&labelColor=111111" alt="Offline JSON" />
  <img src="https://img.shields.io/badge/license-MIT-111111?style=flat-square" alt="MIT License" />
</p>
<!-- readme-gen:end:badges -->

<!-- readme-gen:start:tech-stack -->
<p align="center">
  <img src="https://skillicons.dev/icons?i=ts,react,vite,tailwind,godot&theme=dark" alt="Tech Stack" />
</p>
<!-- readme-gen:end:tech-stack -->

> Most football career games either bury match outcomes behind opaque spreadsheets or reduce your career to arcade flick minigames. **Project Ballistico** drops you into a monochrome newsprint locker room where every training session, derby stare-down, loan negotiation, and 90th-minute counter-attack runs on open **d20 + modifier vs. DC** rolls.

<img src="https://capsule-render.vercel.app/api?type=rect&color=111111&height=2" width="100%" />

## Highlights

<table>
<tr>
<td width="50%" valign="top">

### Transparent d20 Engine
Every action shows your exact modifier breakdown, DC target, and segmented odds bar before you roll—no black-box simulation RNG.

</td>
<td width="50%" valign="top">

### 20-Club League & 3-Tier Rivalries
Symmetric `NEUTRAL`, `[GRUDGE]`, and `[BITTER RIVALS]` tags across 20 parody clubs with Berger round-robin fixtures (19-week half-season demo / 38-week full season).

</td>
</tr>
<tr>
<td width="50%" valign="top">

### Origin Traits & Squad Politics
Pick 1 of 5 Origin Traits at creation (`Academy Golden Boy`, `Street Cage Baller`, `Old Head`, `Grafter`, `Silver-Tongued Maverick`). Navigate `HARD_LEADER`, `CHILL_VET`, and `QUIET_GRINDER` approval.

</td>
<td width="50%" valign="top">

### U18 Bank, Loans & Minigames
Realistic UK U18 `£0` balance floor with a `-£25` emergency buffer. Ask your mate for a `0%` buddy loan, risk a `20%/wk` cash advance, play text-only **Blackjack**, or meet a hustler in **Street RPS**.

</td>
</tr>
</table>

<img src="https://capsule-render.vercel.app/api?type=rect&color=111111&height=2" width="100%" />

## Quick Start

### React / TypeScript Prototype (`0.2.2`)

```bash
git clone https://github.com/{owner}/{repo}.git
cd {repo}
npm install
npm run dev
```

Run automated tests (Vitest):

```bash
npm test
```

### Godot 4 Desktop Build (Phase 2 Target)

Open `godot/project.godot` in **Godot 4.x** and press `F5` to run the mirrored desktop client. Both stacks read identical JSON data contracts from `src/data/` and `godot/data/`.

<img src="https://capsule-render.vercel.app/api?type=rect&color=111111&height=2" width="100%" />

<!-- readme-gen:start:architecture -->
## Architecture

Both the React/TypeScript prototype and the target Godot 4 desktop client share the same offline JSON data layer and mirror the deterministic simulation rules 1:1.

```mermaid
graph LR
    A[React + TS Prototype] --> C[Core Logic & d20 Engine]
    B[Godot 4 Desktop Client] --> C
    C --> D[(clubs.json)]
    C --> E[(events.json)]
    C --> F[(items.json)]
    C --> G[(news_pool.json)]
    C --> H[(save_slot.json v2)]
```
<!-- readme-gen:end:architecture -->

<!-- readme-gen:start:tree -->
## Project Structure

```text
project-ballistico/
├── src/
│   ├── components/       # Newsprint UI (CareerHub, MatchDayScreen, CasinoModal, PlayerCreation...)
│   ├── data/             # clubs.json, events.json, items.json, news_pool.json
│   └── game/             # engine.ts, economy.ts, statuses.ts, minigames.ts, sound.ts, fixtures.ts
├── godot/
│   ├── data/             # Byte-for-byte mirror of src/data/
│   ├── scenes/           # Main.tscn
│   └── scripts/          # GameManager.gd, Main.gd
├── package.json
└── README.md
```
<!-- readme-gen:end:tree -->

<!-- readme-gen:start:health -->
## Project Health

| Category | Status | Score |
|:---------|:------:|------:|
| Core Systems (0.2.2) | ████████████████████ | 100% |
| Data Parity (TS <-> GD) | ████████████████████ | 100% |
| Unit Tests (Vitest) | ████████████████░░░░ | 80% |
| Zero-Scroll UI (1280x720) | ████████████████████ | 100% |
| Godot 4 Scene Wiring | ████████░░░░░░░░░░░░ | 40% |

> **Overall: 84%** — Playable Prototype Frozen for FYP Proposal / Phase 2 Godot Port
<!-- readme-gen:end:health -->

<img src="https://capsule-render.vercel.app/api?type=rect&color=111111&height=2" width="100%" />

## License

Distributed under the **MIT License**. Built as a BSc (Hons) Computing Final Year Project (**CS6P05NI**), Islington College / London Metropolitan University.

<!-- readme-gen:start:footer -->
<div align="center">

<img src="https://capsule-render.vercel.app/api?type=rect&color=111111&height=60&text=FULL%20TIME%20%E2%80%94%20PROJECT%20BALLISTICO&fontSize=16&fontColor=F4F3EE" width="100%" />

</div>
<!-- readme-gen:end:footer -->
