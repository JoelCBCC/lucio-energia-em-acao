import { MAIN_BGM_KEY, MAIN_BGM_PATH, playMainMusic } from "../audio/MusicManager.js";

export class MenuScene extends Phaser.Scene {
  constructor() {
    super("MenuScene");
  }

  preload() {
    this.load.image("loading_bg", "Loading.jpg");
    this.load.spritesheet("eletricista", "assets/sprites/eletricista.png", {
      frameWidth: 128,
      frameHeight: 128,
    });
    this.load.image("mapa_parana", "assets/backgrounds/mapa_parana.png");
    this.load.image("praia_bg", "assets/backgrounds/praia_bg.png");
    this.load.image("cidade_bg", "assets/backgrounds/cidade_bg.png");
    this.load.image("fazenda_bg", "assets/backgrounds/fazenda_bg.png");
    this.load.image("cataratas_bg", "assets/backgrounds/cataratas_bg.png");
    if (!this.cache.audio.exists(MAIN_BGM_KEY)) {
      this.load.audio(MAIN_BGM_KEY, MAIN_BGM_PATH);
    }
  }

  create() {
    const { width, height } = this.scale;
    this.transitioning = false;
    this.cameras.main.fadeIn(350, 7, 16, 36);
    playMainMusic(this);

    // Nova tela de abertura em alta resolução (Lúcio & Lúcia)
    this.add.image(width / 2, height / 2, "loading_bg").setDisplaySize(width, height);

    // Preenche exatamente dentro da moldura da barra que já existe na arte Loading.jpg
    const barW = 392;
    const barY = 482;
    const barFill = this.add
      .rectangle(width / 2 - barW / 2, barY, 4, 12, 0xffd84d, 0.92)
      .setOrigin(0, 0.5);

    const goToCharacterSelect = () => {
      if (this.transitioning) return;
      this.transitioning = true;
      this.cameras.main.fadeOut(450, 7, 16, 36);
      this.cameras.main.once("camerafadeoutcomplete", () => {
        this.scene.start("CharacterSelectScene");
      });
    };

    this.tweens.add({
      targets: barFill,
      width: barW,
      duration: 2400,
      ease: "Cubic.easeInOut",
      onComplete: goToCharacterSelect,
    });

    this.input.once("pointerdown", goToCharacterSelect);
    this.input.keyboard.once("keydown-ENTER", goToCharacterSelect);
    this.input.keyboard.once("keydown-SPACE", goToCharacterSelect);
  }
}
