# NEON VOID 🎮

A fast-paced neon arcade dodge game. Survive the falling walls as speed increases each level.

## 📁 File Structure

```
neon-void/
├── index.html   ← Main HTML structure
├── style.css    ← All styling & animations
├── game.js      ← All game logic
└── README.md    ← This file
```

## 🎮 Controls

| Input         | Action      |
|---------------|-------------|
| ← Arrow / A   | Move Left   |
| → Arrow / D   | Move Right  |
| Touch & Drag  | Mobile Move |


## 🔧 Customization if you want to work on this code as well once you clone the repo

- **Change speed**: Edit `getSpeed()` in game.js
- **Change colors**: Edit the `hue` variable or `colors` array in `spawnWall()`
- **Change gap size**: Edit `minGap` / `maxGap` in `spawnWall()`
- **Change levels**: Edit the score threshold in `getLevel()` (currently every 8 points)
