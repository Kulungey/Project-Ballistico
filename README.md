# Project Ballistico (v0.1.6)

A monochrome zine-style football career RPG built with React, TypeScript, Vite, and Tailwind CSS, paired with a Godot 4.x GDScript port.
Play through a 2-beat daily loop, d20 matchday events, scholar wages, High Street gear shops, derbies, and contract reviews across 10 parody clubs.

## Run & Test
- Install & develop: `npm install && npm run dev`
- Run unit tests: `npm test`
- Build production bundle: `npm run build`

## Godot 4.x Port
The mirrored GDScript project lives under `godot/` (`project.godot`, `scenes/Main.tscn`, `scripts/GameManager.gd`, `scripts/Main.gd`) with byte-for-byte synced JSON data in `godot/data/` (`clubs.json`, `events.json`, `items.json`).
