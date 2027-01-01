# Project Ballistico (v0.2.1)

A monochrome zine-style football career RPG built with React, TypeScript, Vite, and Tailwind CSS, paired with a Godot 4.x GDScript port.
Play through a 2-beat daily loop, attribute-gated d20 events, active status modifiers, UK U18 cash/loan rules, High Street gear & pawn, away-day hotel chaos, live table-synced news wire, symmetric rivalries, club morale/meltdowns, squad respect, 5 origin traits, and a 20-club 38-week EPL season (domestic cups & continental frozen for 0.2.1).

## Run & Test
- Install & develop: `npm install && npm run dev`
- Run unit tests: `npm test`
- Build production bundle: `npm run build`

## Godot 4.x Port
The mirrored GDScript project lives under `godot/` (`project.godot`, `scenes/Main.tscn`, `scripts/GameManager.gd`, `scripts/Main.gd`) with byte-for-byte synced JSON data in `godot/data/` (`clubs.json`, `events.json`, `items.json`, `news_pool.json`).
