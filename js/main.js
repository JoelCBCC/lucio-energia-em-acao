import { MenuScene } from "./scenes/MenuScene.js";
import { CharacterSelectScene } from "./scenes/CharacterSelectScene.js";
import { DifficultySelectScene } from "./scenes/DifficultySelectScene.js";
import { WorldMapScene } from "./scenes/WorldMapScene.js";
import { GameScene } from "./scenes/GameScene.js";
import { UIScene } from "./scenes/UIScene.js";
import { EnduroScene } from "./scenes/EnduroScene.js";
import { VictoryScene } from "./scenes/VictoryScene.js";

const config = {
  type: Phaser.AUTO,
  parent: "game-container",
  width: 960,
  height: 540,
  backgroundColor: "#0a1324",
  render: {
    antialias: true,
    pixelArt: false,
    roundPixels: false,
  },
  resolution: Math.min(window.devicePixelRatio || 1, 2),
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: {
    activePointers: 4,
  },
  physics: {
    default: "arcade",
    arcade: {
      gravity: { y: 1280 },
      debug: false,
    },
  },
  scene: [
    MenuScene,
    CharacterSelectScene,
    DifficultySelectScene,
    WorldMapScene,
    GameScene,
    UIScene,
    EnduroScene,
    VictoryScene,
  ],
};

window.game = new Phaser.Game(config);
