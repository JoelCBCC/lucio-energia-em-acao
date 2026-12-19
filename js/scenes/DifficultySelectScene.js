import { SoundFX } from "../audio/SoundFX.js";
import { MAIN_BGM_KEY, MAIN_BGM_PATH, playMainMusic } from "../audio/MusicManager.js";
import { CHARACTERS, getCharacter } from "../state/Character.js";
import { getDifficulty, setDifficulty } from "../state/Difficulty.js";

const LEVELS = ["facil", "medio", "dificil"];

export class DifficultySelectScene extends Phaser.Scene {
  constructor() {
    super("DifficultySelectScene");
  }

  preload() {
    const charId = getCharacter(); // "lucio" ou "lucia"
    LEVELS.forEach((lv) => {
      ["off", "on"].forEach((st) => {
        const key = `diff_${charId}_${lv}_${st}`;
        if (!this.textures.exists(key)) {
          this.load.image(key, `assets/ui/${key}.png`);
        }
      });
    });
    ["normal", "hover", "down"].forEach((st) => {
      const key = `btn_mapa_${st}`;
      if (!this.textures.exists(key)) {
        this.load.image(key, `assets/ui/${key}.png`);
      }
    });
    if (!this.cache.audio.exists(MAIN_BGM_KEY)) {
      this.load.audio(MAIN_BGM_KEY, MAIN_BGM_PATH);
    }
  }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.fadeIn(360, 7, 16, 36);
    playMainMusic(this);

    this.charId = getCharacter();
    const charNome = CHARACTERS[this.charId].nome;

    if (this.textures.exists("praia_bg")) {
      this.add.image(width / 2, height / 2, "praia_bg").setDisplaySize(width, height).setAlpha(0.25);
    }
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x061024, 0x061024, 0x10274d, 0x10274d, 0.88);
    bg.fillRect(0, 0, width, height);

    this.add
      .text(width / 2, 58, "SELECIONE A DIFICULDADE", {
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "34px",
        fontStyle: "bold",
        color: "#ffd84d",
        stroke: "#071126",
        strokeThickness: 7,
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, 98, `Personagem: ${charNome}  •  Define pássaros, raios e força do vento`, {
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "16px",
        color: "#c8defa",
      })
      .setOrigin(0.5);

    this.selectedDiff = getDifficulty();
    this.cards = {};

    LEVELS.forEach((lv, i) => {
      const cx = width / 2 + (i - 1) * 245;
      const cy = 264;

      const img = this.add
        .image(cx, cy, `diff_${this.charId}_${lv}_off`)
        .setInteractive({ useHandCursor: true });

      img.on("pointerdown", () => {
        if (this.selectedDiff === lv) {
          this.confirm();
        } else {
          this.select(lv);
        }
      });

      this.cards[lv] = img;
    });

    // Botão Ir para o Mapa estilizado (normal, hover e pressionado)
    const btn = this.add
      .image(width / 2, 468, "btn_mapa_normal")
      .setInteractive({ useHandCursor: true });

    btn.on("pointerover", () => {
      btn.setTexture("btn_mapa_hover").setScale(1.03);
    });
    btn.on("pointerout", () => {
      btn.setTexture("btn_mapa_normal").setScale(1);
    });
    btn.on("pointerdown", () => {
      btn.setTexture("btn_mapa_down").setScale(0.98);
      this.confirm();
    });

    this.refresh();

    this.input.keyboard.on("keydown-LEFT", () => this.step(-1));
    this.input.keyboard.on("keydown-A", () => this.step(-1));
    this.input.keyboard.on("keydown-RIGHT", () => this.step(1));
    this.input.keyboard.on("keydown-D", () => this.step(1));
    this.input.keyboard.once("keydown-ENTER", () => this.confirm());
    this.input.keyboard.once("keydown-SPACE", () => this.confirm());
  }

  step(delta) {
    const idx = LEVELS.indexOf(this.selectedDiff);
    const next = LEVELS[(idx + delta + LEVELS.length) % LEVELS.length];
    this.select(next);
  }

  select(lv) {
    if (this.selectedDiff === lv) return;
    this.selectedDiff = lv;
    setDifficulty(lv);
    SoundFX.checkpoint();
    this.refresh();
  }

  refresh() {
    LEVELS.forEach((lv) => {
      const active = lv === this.selectedDiff;
      const img = this.cards[lv];
      img.setTexture(`diff_${this.charId}_${lv}_${active ? "on" : "off"}`);
      img.setScale(active ? 1.06 : 0.94);
      img.setAlpha(active ? 1 : 0.78);
    });
  }

  confirm() {
    if (this.leaving) return;
    this.leaving = true;
    setDifficulty(this.selectedDiff);
    SoundFX.checkpoint();
    this.cameras.main.fadeOut(360, 7, 16, 36);
    this.cameras.main.once("camerafadeoutcomplete", () => {
      this.scene.start("WorldMapScene");
    });
  }
}
