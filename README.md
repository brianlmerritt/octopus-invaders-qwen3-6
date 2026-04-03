# Octopus Invaders

A neon space shooter built with vanilla JavaScript and Canvas. No libraries. No frameworks.

## How to Run

```bash
cd space-shooter
python3 -m http.server 3001
```

Then open http://localhost:3001 in your browser.

## Controls

- **Mouse Move** - Move the ship (smooth lerp tracking)
- **Left Click** - Fire weapons (hold for rapid fire)
- **ESC** - Pause / Resume

## Project Structure

```
space-shooter/
├── index.html          Entry point. Script imports in dependency order
├── css/
│   └── styles.css      Fullscreen canvas, hidden cursor, no-select
├── js/
│   ├── config.js       Color palette, speeds, enemy stats, all tuning constants
│   ├── audio.js        Web Audio API procedural sounds (laser, explosions, powerup, etc.)
│   ├── particles.js    Explosion, ink splatter, trails, sparks, powerup sparkle systems
│   ├── background.js   4-layer parallax (stars, nebula, planets, comets)
│   ├── enemies.js      Pixel octopus enemies (grid-based fillRect), wave spawning, boss logic
│   ├── player.js       Ship rendering, mouse tracking, weapons, upgrade tiers
│   ├── ui.js           HUD (score/level/combo/y=40), start/gameover screens, health bar
│   └── game.js         Main game loop, state machine, collision detection
└── README.md           This file
```

## Screenshots

![Screenshot placeholder - click to start screen with pixel octopus previews](screenshot.png)

## Gameplay

- Top-down vertical infinite scrolling space shooter
- Pixelated octopus aliens spawn in wave patterns from the top
- Boss every 5 levels with tentacle attacks and multi-phase health bar
- Ship upgrades every 3 levels with improved weapons
- Collect powerups from bosses to activate UNLEASH MODE (5s of spread beams, 3x score)
- Combo counter for consecutive kills without getting hit
