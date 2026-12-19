import { SoundFX } from "../audio/SoundFX.js";
import { MAIN_BGM_KEY, MAIN_BGM_PATH, playMainMusic } from "../audio/MusicManager.js";
import { CHARACTERS, getCharacter, setCharacter } from "../state/Character.js";

export class CharacterSelectScene extends Phaser.Scene {
  constructor() {
    super("CharacterSelectScene");
  }

  preload() {
    ["lucio", "lucia"].forEach((id) => {
      ["off", "on"].forEach((st) => {
        const key = `char_${id}_${st}`;
        if (!this.textures.exists(key)) {
          this.load.image(key, `assets/ui/${key}.png`);
        }
      });
    });
    ["normal", "hover", "down"].forEach((st) => {
      const key = `btn_continuar_${st}`;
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

    // Fundo estilizado
    if (this.textures.exists("praia_bg")) {
      this.add.image(width / 2, height / 2, "praia_bg").setDisplaySize(width, height).setAlpha(0.25);
    }
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x061024, 0x061024, 0x10274d, 0x10274d, 0.88);
    bg.fillRect(0, 0, width, height);

    this.add
      .text(width / 2, 58, "ESCOLHA SEU PERSONAGEM", {
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "34px",
        fontStyle: "bold",
        color: "#ffd84d",
        stroke: "#071126",
        strokeThickness: 7,
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, 98, "Com quem você vai restabelecer a energia do Paraná?", {
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "16px",
        color: "#c8defa",
      })
      .setOrigin(0.5);

    this.selectedId = getCharacter();
    this.cards = {};

    ["lucio", "lucia"].forEach((id, i) => {
      const cx = width / 2 + (i === 0 ? -165 : 165);
      const cy = 258;

      const img = this.add
        .image(cx, cy, `char_${id}_off`)
        .setInteractive({ useHandCursor: true });

      const label = this.add
        .text(cx, cy + 145, CHARACTERS[id].nome.toUpperCase(), {
          fontFamily: "Segoe UI, sans-serif",
          fontSize: "22px",
          fontStyle: "bold",
          color: "#ffffff",
          stroke: "#071126",
          strokeThickness: 5,
        })
        .setOrigin(0.5);

      img.on("pointerdown", () => {
        if (this.selectedId === id) {
          this.confirm();
        } else {
          this.select(id);
        }
      });

      this.cards[id] = { img, label };
    });

    // Botão Continuar estilizado (normal, hover e pressionado)
    const btn = this.add
      .image(width / 2, 472, "btn_continuar_normal")
      .setInteractive({ useHandCursor: true });

    btn.on("pointerover", () => {
      btn.setTexture("btn_continuar_hover").setScale(1.03);
    });
    btn.on("pointerout", () => {
      btn.setTexture("btn_continuar_normal").setScale(1);
    });
    btn.on("pointerdown", () => {
      btn.setTexture("btn_continuar_down").setScale(0.98);
      this.confirm();
    });

    this.refresh();

    this.input.keyboard.on("keydown-LEFT", () => this.select("lucio"));
    this.input.keyboard.on("keydown-A", () => this.select("lucio"));
    this.input.keyboard.on("keydown-RIGHT", () => this.select("lucia"));
    this.input.keyboard.on("keydown-D", () => this.select("lucia"));
    this.input.keyboard.once("keydown-ENTER", () => this.confirm());
    this.input.keyboard.once("keydown-SPACE", () => this.confirm());
  }

  select(id) {
    if (this.selectedId === id) return;
    this.selectedId = id;
    setCharacter(id);
    SoundFX.checkpoint();
    this.refresh();
  }

  refresh() {
    ["lucio", "lucia"].forEach((id) => {
      const active = id === this.selectedId;
      const c = this.cards[id];
      c.img.setTexture(`char_${id}_${active ? "on" : "off"}`);
      c.img.setScale(active ? 1.05 : 0.94);
      c.img.setAlpha(active ? 1 : 0.78);
      c.label.setColor(active ? "#ffd84d" : "#9db3d1");
    });
  }

  confirm() {
    if (this.leaving) return;
    this.leaving = true;
    setCharacter(this.selectedId);
    SoundFX.checkpoint();
    this.cameras.main.fadeOut(320, 7, 16, 36);
    this.cameras.main.once("camerafadeoutcomplete", () => {
      this.scene.start("DifficultySelectScene");
    });
  }
}
