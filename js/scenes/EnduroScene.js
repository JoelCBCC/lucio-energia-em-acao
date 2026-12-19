import { SoundFX } from "../audio/SoundFX.js";
import { Progress } from "../state/Progress.js";
import { playMusic, stopAllMusic } from "../audio/MusicManager.js";

// Fase Bônus — Maringá (Enduro Noturno com sprites reais, curvas, chuva/trovões, checkpoints 25%/75% e chegada!)
export class EnduroScene extends Phaser.Scene {
  constructor() {
    super("EnduroScene");
  }

  init(data) {
    // Permite retomar do último checkpoint alcançado (25% ou 75%) se avariar a caminhonete
    this.startDistance = (data && data.resumeDistance) || 0;
    this.savedCheckpointPct = (data && data.savedCheckpointPct) || 0;
  }

  preload() {
    if (!this.textures.exists("maringa_bg")) {
      this.load.image("maringa_bg", "assets/backgrounds/maringa_bg.png");
    }
    if (!this.textures.exists("enduro_finish_arch")) {
      this.load.image("enduro_finish_arch", "assets/sprites/enduro/finish_arch.png");
    }
    const uiKit = [
      "hud_vida_0",
      "hud_vida_1",
      "hud_vida_2",
      "hud_vida_3",
      "hud_vida_4",
      "hud_vida_5",
      "hud_velocidade_clean",
      "panel_modal_clean",
      "btn_reiniciar",
      "btn_voltar_normal",
      "btn_voltar_hover",
      "btn_voltar_down",
      "btn_gold_normal",
      "btn_gold_hover",
      "btn_gold_down",
    ];
    uiKit.forEach((k) => {
      if (!this.textures.exists(`ui_${k}`)) {
        this.load.image(`ui_${k}`, `assets/ui/kit/${k}.png`);
      }
    });
    ["continuar", "mapa"].forEach((name) => {
      ["normal", "hover", "down"].forEach((st) => {
        const key = `btn_${name}_${st}`;
        if (!this.textures.exists(key)) {
          this.load.image(key, `assets/ui/${key}.png`);
        }
      });
    });
    if (!this.cache.audio.exists("sfx_pneu")) {
      this.load.audio(
        "sfx_pneu",
        "assets/audio/floraphonic-rubber-tire-screech-2-202531.mp3"
      );
    }
    const audioFiles = [
      ["sfx_horn1", "assets/audio/mixkit-car-horn-718.mp3"],
      ["sfx_horn2", "assets/audio/mixkit-car-double-horn-719.mp3"],
      ["sfx_ignition", "assets/audio/mixkit-car-start-ignition-1559.mp3"],
      ["sfx_explosion", "assets/audio/mixkit-car-explosion-debris-1562.mp3"],
      ["sfx_driveby", "assets/audio/mixkit-fast-car-drive-by-1538.mp3"],
      ["sfx_rain_car", "assets/audio/mixkit-heavy-rain-on-car-glass-interior-1248.mp3"],
      ["bgm_maringa", "assets/audio/jonasblakewood-racing-racing-music-317934.mp3"],
    ];
    audioFiles.forEach(([key, path]) => {
      if (!this.cache.audio.exists(key)) {
        this.load.audio(key, path);
      }
    });
    const sprites = [
      "truck_center",
      "truck_right",
      "truck_left",
      "arvore",
      "tronco",
      "galho",
      "poste_faisca",
      "poste_trafo",
      "fios",
    ];
    sprites.forEach((key) => {
      if (!this.textures.exists(`enduro_${key}`)) {
        this.load.image(`enduro_${key}`, `assets/sprites/enduro/${key}.png`);
      }
    });
  }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.fadeIn(350, 5, 10, 22);

    this.createExtraTextures();

    // Perspectiva da pista
    this.horizonY = 232;
    this.bottomY = height;
    this.roadTopHalfW = 54;
    this.roadBottomHalfW = 355;

    // Estado da corrida (dobro da distância para uma viagem mais completa!)
    this.finished = false;
    this.gameOver = false;
    this.cityLit = false;
    this.targetDistance = 5600;
    this.distance = this.startDistance;
    this.cp25Reached = this.savedCheckpointPct >= 25;
    this.cp75Reached = this.savedCheckpointPct >= 75;
    this.helmetSpawned = this.savedCheckpointPct >= 75;

    this.speed = 62;
    this.stripeOffset = 0;
    this.hp = 4;
    this.maxHp = 4;
    this.invulnerableUntil = 0;

    // Curvas da pista + sons contínuos (chuva no vidro do carro + marulho de pneu nas curvas)
    this.currentCurve = 0;

    // Música oficial de fundo da fase de Maringá com fade-in suave de 1.6s (continua tocando mesmo após vencer!)
    playMusic(this, "bgm_maringa", 0.30, 1600);

    // Som de chuva caindo ouvido de dentro da caminhonete (o tempo todo na fase)
    this.rainLoopSound = this.cache.audio.exists("sfx_rain_car")
      ? this.sound.add("sfx_rain_car", { loop: true, volume: 0.34 })
      : null;
    if (this.rainLoopSound) {
      this.rainLoopSound.play();
    }

    // Som do motor ligando ao iniciar a corrida!
    if (this.cache.audio.exists("sfx_ignition")) {
      this.sound.play("sfx_ignition", { volume: 0.52 });
    }

    this.events.once("shutdown", () => this.stopAllEnduroAudio());
    this.events.once("destroy", () => this.stopAllEnduroAudio());

    // Pistas: -1 (Esquerda), 0 (Centro), 1 (Direita)
    this.playerLane = 0;
    this.playerLanePos = 0;
    this.playerY = 456;
    this.steerVisualTimer = 0;
    this.steerVisualDir = 0;

    // Obstáculos (cada um tem um sprite Phaser real!)
    this.obstacles = [];
    this.nextSpawnAt = this.time.now + 950;

    // Placas verdes de rodovia nas laterais escuras da pista (região de Maringá!)
    this.roadSigns = this.createRoadsideSigns();

    // 1. Fundo ilustrado de Maringá (com a Catedral!)
    this.bgMaringa = this.add
      .tileSprite(width / 2, 128, width, 260, "maringa_bg")
      .setDepth(0);
    // Ajustar escala vertical para encaixar a Catedral lindamente acima do horizonte
    this.bgMaringa.setTileScale(1, 0.49);

    // Camada de apagão noturno sobre Maringá (clareia nos checkpoints e acende 100% na chegada!)
    const initDarkness = this.cp75Reached ? 0.28 : this.cp25Reached ? 0.48 : 0.68;
    this.nightOverlay = this.add
      .rectangle(0, 0, width, this.horizonY + 14, 0x030814, initDarkness)
      .setOrigin(0, 0)
      .setDepth(2);

    // Camadas gráficas da pista, pórtico de chegada e faróis
    this.roadGfx = this.add.graphics().setDepth(4);
    this.finishArch = this.createFinishArchContainer();
    this.headlightGfx = this.add.graphics().setDepth(14);

    // 2. Caminhonete da Copel (sprite real com 3 poses + leve tint noturno para integrar ao asfalto!)
    this.truckShadow = this.add.ellipse(480, this.playerY + 52, 138, 24, 0x000000, 0.62).setDepth(15);
    this.truckSprite = this.add
      .sprite(480, this.playerY, "enduro_truck_center")
      .setScale(0.68)
      .setTint(0xd8e4f5)
      .setDepth(18);

    // 3. Chuva noturna + Trovões aleatórios
    this.rainEmitter = this.add.particles(0, 0, "enduro_rain", {
      x: { min: -40, max: 1080 },
      y: -20,
      lifespan: 720,
      speedY: { min: 600, max: 820 },
      speedX: { min: -160, max: -95 },
      quantity: 5,
      alpha: { start: 0.65, end: 0.15 },
    });
    this.rainEmitter.setDepth(28);

    this.thunderTimer = this.time.addEvent({
      delay: 5400,
      loop: true,
      callback: () => {
        if (this.finished || this.gameOver) return;
        if (Math.random() < 0.75) {
          this.triggerThunder();
        }
      },
    });

    // 4. HUD
    this.createHUD();
    this.updateHpUI();

    // Controles
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
    });

    this.input.keyboard.on("keydown-LEFT", () => this.changeLane(-1));
    this.input.keyboard.on("keydown-A", () => this.changeLane(-1));
    this.input.keyboard.on("keydown-RIGHT", () => this.changeLane(1));
    this.input.keyboard.on("keydown-D", () => this.changeLane(1));
    this.input.keyboard.on("keydown-R", () => this.scene.restart({ resumeDistance: 0, savedCheckpointPct: 0 }));
    this.input.keyboard.on("keydown-M", () => this.exitToWorldMap());
    this.input.keyboard.on("keydown-P", () => this.togglePause());
    this.input.keyboard.on("keydown-ESC", () => this.togglePause());

    this.isPaused = false;
    this.pauseOverlay = null;

    this.touchAccel = false;
    this.touchBrake = false;
    if (this.sys.game.device.input.touch) {
      this.createTouchControls();
    }

    const startMsg =
      this.savedCheckpointPct > 0
        ? `⚡ RETOMANDO DO CHECKPOINT ${this.savedCheckpointPct}%!\nSiga firme até a linha de chegada em Maringá!`
        : "★ FASE BÔNUS — MARINGÁ À NOITE!\nDesvie dos obstáculos sob chuva e trovões até a chegada!";
    this.showBanner(startMsg);
  }

  createExtraTextures() {
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    if (!this.textures.exists("enduro_rain")) {
      g.clear();
      g.fillStyle(0xb8e0ff, 0.78);
      g.fillRect(0, 0, 2, 16);
      g.generateTexture("enduro_rain", 2, 16);
    }

    if (!this.textures.exists("enduro_semaforo")) {
      g.clear();
      g.fillStyle(0x4b5869, 1);
      g.fillRect(36, 56, 12, 84);
      g.lineStyle(3, 0x111824, 1);
      g.strokeRect(36, 56, 12, 84);
      g.fillStyle(0x1b222c, 1);
      g.fillRoundedRect(20, 6, 44, 86, 8);
      g.lineStyle(3, 0xffc400, 1);
      g.strokeRoundedRect(20, 6, 44, 86, 8);
      g.fillStyle(0x521818, 1);
      g.fillCircle(42, 24, 9);
      g.fillStyle(0xffd000, 1);
      g.fillCircle(42, 49, 10);
      g.fillStyle(0x164224, 1);
      g.fillCircle(42, 74, 9);
      g.generateTexture("enduro_semaforo", 84, 142);
    }

    if (!this.textures.exists("enduro_capacete")) {
      // Capacete branco de eletricista (item bônus de 50% que restaura 100% da saúde!)
      g.clear();
      // Aura brilhante verde/dourada
      g.fillStyle(0x52ff9a, 0.28);
      g.fillCircle(64, 60, 56);
      g.lineStyle(4, 0xffe066, 0.9);
      g.strokeCircle(64, 60, 48);
      // Casco branco do capacete
      g.fillStyle(0xffffff, 1);
      g.fillCircle(64, 62, 34);
      g.fillRoundedRect(24, 62, 80, 14, 7);
      g.lineStyle(4, 0x16202e, 1);
      g.strokeCircle(64, 62, 34);
      g.fillStyle(0xffffff, 1);
      g.fillRoundedRect(22, 62, 84, 14, 7);
      g.strokeRoundedRect(22, 62, 84, 14, 7);
      // Nervura central do capacete
      g.lineStyle(3, 0xcad6e6, 1);
      g.lineBetween(56, 30, 56, 62);
      g.lineBetween(72, 30, 72, 62);
      // Símbolo laranja de raio na frente (estilo Lúcio/Copel)
      g.fillStyle(0xff8c00, 1);
      g.fillTriangle(62, 38, 52, 52, 62, 52);
      g.fillTriangle(66, 60, 76, 46, 66, 46);
      g.generateTexture("enduro_capacete", 128, 120);
    }

    g.destroy();
  }

  createRoadsideSigns() {
    const configs = [
      { pct: 0.20, side: 1, cidade: "Marialva", sub: "Saída à 200m  ↗" },
      { pct: 0.40, side: 1, cidade: "Mandaguari", sub: "Saída à 200m  ↗" },
      { pct: 0.60, side: -1, cidade: "Cianorte", sub: "↖  Saída à 200m" },
      { pct: 0.80, side: -1, cidade: "Sarandi", sub: "↖  Saída à 200m" },
    ];

    return configs.map((cfg) => {
      const container = this.add.container(0, 0).setVisible(false).setDepth(7);

      // Postes metálicos
      const postL = this.add.rectangle(-58, 52, 8, 72, 0x9aaec4).setStrokeStyle(2, 0x1b2636);
      const postR = this.add.rectangle(58, 52, 8, 72, 0x9aaec4).setStrokeStyle(2, 0x1b2636);

      // Placa verde rodoviária estilo BR-376 com moldura branca refletiva
      const boardOuter = this.add.rectangle(0, 0, 210, 74, 0x0b7a3e).setStrokeStyle(3, 0x063d1f);
      const boardInner = this.add.rectangle(0, 0, 198, 62, 0x0b7a3e).setStrokeStyle(3, 0xffffff);

      const cityTxt = this.add
        .text(0, -13, cfg.cidade, {
          fontFamily: "Segoe UI, sans-serif",
          fontSize: "22px",
          fontStyle: "bold",
          color: "#ffffff",
        })
        .setOrigin(0.5);

      const subTxt = this.add
        .text(0, 15, cfg.sub, {
          fontFamily: "Segoe UI, sans-serif",
          fontSize: "14px",
          fontStyle: "bold",
          color: "#e6ffec",
        })
        .setOrigin(0.5);

      container.add([postL, postR, boardOuter, boardInner, cityTxt, subTxt]);

      return {
        targetDist: this.targetDistance * cfg.pct,
        side: cfg.side,
        container,
      };
    });
  }

  updateRoadsideSigns() {
    if (!this.roadSigns) return;
    const viewSpan = 340;

    this.roadSigns.forEach((sign) => {
      const distAhead = sign.targetDist - this.distance;
      if (distAhead < -35 || distAhead > viewSpan) {
        sign.container.setVisible(false);
        return;
      }

      const z = Phaser.Math.Clamp(1 - distAhead / viewSpan, 0.02, 1.08);
      const proj = this.project(0, Math.min(1.08, z));
      const scale = Phaser.Math.Linear(0.14, 1.08, proj.p);
      const offsetFromEdge = 92 * scale + 18;
      const x = proj.centerX + sign.side * (proj.halfW * 1.12 + offsetFromEdge);
      const y = proj.y - 84 * scale;

      sign.container
        .setVisible(true)
        .setPosition(x, y)
        .setScale(scale)
        .setDepth(6 + Math.floor(z * 9))
        .setAlpha(Phaser.Math.Clamp(0.45 + proj.p * 0.65, 0.45, 1));
    });
  }

  createFinishArchContainer() {
    // Pórtico de chegada cartoon em imagem real (finish_arch.png)
    const arch = this.add
      .image(480, this.horizonY, "enduro_finish_arch")
      .setOrigin(0.5, 1)
      .setVisible(false)
      .setDepth(13);
    return arch;
  }

  triggerThunder() {
    this.cameras.main.flash(140, 210, 232, 255);
    this.cameras.main.shake(140, 0.004);
    SoundFX.elNinoAlert();
  }

  drawCartoonPanel(x, y, w, h, opts = {}) {
    const {
      originX = 0,
      originY = 0,
      radius = 12,
      fill = 0x0b1930,
      fillAlpha = 0.88,
      borderColor = 0xffc400,
      borderAlpha = 0.85,
      depth = 35,
    } = opts;

    const left = x - w * originX;
    const top = y - h * originY;
    const g = this.add.graphics().setDepth(depth);

    g.fillStyle(0x040914, 0.5);
    g.fillRoundedRect(left + 2, top + 3, w, h, radius);
    g.fillStyle(fill, fillAlpha);
    g.fillRoundedRect(left, top, w, h, radius);
    g.fillStyle(0xffffff, 0.10);
    g.fillRoundedRect(left + 3, top + 2, w - 6, Math.min(12, h * 0.25), Math.max(4, radius - 3));
    g.lineStyle(3, 0x050b17, 0.95);
    g.strokeRoundedRect(left, top, w, h, radius);
    g.lineStyle(1.8, borderColor, borderAlpha);
    g.strokeRoundedRect(left + 1.5, top + 1.5, w - 3, h - 3, Math.max(4, radius - 1));
    return g;
  }

  createHUD() {
    // Painel esquerdo: Placa real VIDA / EPI (estados 0..5 para a integridade da caminhonete!)
    this.vidaImg = this.add.image(14, 10, "ui_hud_vida_5").setOrigin(0, 0).setScale(0.68).setDepth(35);

    this.isPaused = false;
    this.pauseOverlay = null;

    // Painel direito: Velocímetro real (ui_hud_velocidade_clean) + Progresso
    this.add
      .image(946, 10, "ui_hud_velocidade_clean")
      .setOrigin(1, 0)
      .setScale(0.95)
      .setDepth(35);

    this.speedText = this.add
      .text(884, 58, "62 km/h", {
        fontFamily: "Fredoka, Nunito, system-ui, sans-serif",
        fontSize: "19px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#091829",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(36);

    this.progressText = this.add
      .text(942, 100, "Chegada Maringá: 0%  •  CP 25% / 75%", {
        fontFamily: "Nunito, system-ui, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#52ff9a",
        stroke: "#071124",
        strokeThickness: 4,
      })
      .setOrigin(1, 0)
      .setDepth(36);

    // Banner central
    this.bannerText = this.add
      .text(480, 132, "", {
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "20px",
        fontStyle: "bold",
        color: "#ffe066",
        stroke: "#071124",
        strokeThickness: 6,
        align: "center",
      })
      .setOrigin(0.5)
      .setAlpha(0)
      .setDepth(40);
  }

  showBanner(msg) {
    this.bannerText.setText(msg).setAlpha(1).setY(132);
    this.tweens.killTweensOf(this.bannerText);
    this.tweens.add({
      targets: this.bannerText,
      alpha: 0,
      y: 112,
      delay: 2100,
      duration: 600,
    });
  }

  updateHpUI() {
    const clamped = Phaser.Math.Clamp(Math.round(this.hp), 0, 5);
    if (this.vidaImg && this.textures.exists(`ui_hud_vida_${clamped}`)) {
      this.vidaImg.setTexture(`ui_hud_vida_${clamped}`);
    }
  }

  stopAllEnduroAudio() {
    SoundFX.stopCurveTireWash();
    if (this.rainLoopSound && this.rainLoopSound.isPlaying) {
      this.rainLoopSound.stop();
    }
  }

  exitToWorldMap() {
    this.stopAllEnduroAudio();
    stopAllMusic(this);
    this.scene.start("WorldMapScene");
  }

  playLaneChangeScreech() {
    if (!this.cache.audio.exists("sfx_pneu")) return;
    const sfx = this.sound.add("sfx_pneu", {
      volume: 0.45,
      rate: Phaser.Math.FloatBetween(1.12, 1.28),
    });
    sfx.play();
    // Fade-out rápido para soar como uma troca rápida de faixa
    this.tweens.add({
      targets: sfx,
      volume: 0,
      delay: 140,
      duration: 180,
      onComplete: () => {
        sfx.stop();
        sfx.destroy();
      },
    });
  }

  createTouchControls() {
    const makeBtn = (x, y, radius, label, color = 0x102342) => {
      const bg = this.add
        .circle(x, y, radius, color, 0.55)
        .setStrokeStyle(2.5, 0xffffff, 0.7)
        .setInteractive({ useHandCursor: true })
        .setDepth(45);
      this.add
        .text(x, y, label, {
          fontFamily: "Segoe UI, sans-serif",
          fontSize: "24px",
          fontStyle: "bold",
          color: "#ffffff",
        })
        .setOrigin(0.5)
        .setAlpha(0.9)
        .setDepth(46);
      return bg;
    };

    const leftBtn = makeBtn(76, 466, 36, "◀");
    const rightBtn = makeBtn(168, 466, 36, "▶");
    const brakeBtn = makeBtn(786, 466, 36, "▼", 0x6b2020);
    const accelBtn = makeBtn(880, 456, 42, "▲", 0x264b18);

    leftBtn.on("pointerdown", () => {
      leftBtn.setAlpha(0.9);
      this.changeLane(-1);
    });
    leftBtn.on("pointerup", () => leftBtn.setAlpha(0.55));
    leftBtn.on("pointerout", () => leftBtn.setAlpha(0.55));

    rightBtn.on("pointerdown", () => {
      rightBtn.setAlpha(0.9);
      this.changeLane(1);
    });
    rightBtn.on("pointerup", () => rightBtn.setAlpha(0.55));
    rightBtn.on("pointerout", () => rightBtn.setAlpha(0.55));

    accelBtn.on("pointerdown", () => {
      accelBtn.setAlpha(0.9);
      this.touchAccel = true;
    });
    accelBtn.on("pointerup", () => {
      accelBtn.setAlpha(0.55);
      this.touchAccel = false;
    });
    accelBtn.on("pointerout", () => {
      accelBtn.setAlpha(0.55);
      this.touchAccel = false;
    });

    brakeBtn.on("pointerdown", () => {
      brakeBtn.setAlpha(0.9);
      this.touchBrake = true;
    });
    brakeBtn.on("pointerup", () => {
      brakeBtn.setAlpha(0.55);
      this.touchBrake = false;
    });
    brakeBtn.on("pointerout", () => {
      brakeBtn.setAlpha(0.55);
      this.touchBrake = false;
    });
  }

  changeLane(delta) {
    if (this.finished || this.gameOver) return;
    const next = Phaser.Math.Clamp(this.playerLane + delta, -1, 1);
    if (next !== this.playerLane) {
      this.playerLane = next;
      this.steerVisualDir = delta;
      this.steerVisualTimer = 240;
      this.playLaneChangeScreech();
    }
  }

  // Define a curva da estrada conforme o progresso (0..1)
  getTargetCurve(pct) {
    if (pct < 0.12) return 0; // saída reta
    if (pct < 0.25) return 0.72; // curva à direita até o CP 25%
    if (pct < 0.34) return 0; // reta do CP 25%
    if (pct < 0.50) return -0.92; // curva acentuada à esquerda
    if (pct < 0.64) return 0.95; // S para a direita!
    if (pct < 0.74) return -0.65; // curva à esquerda antes do CP 75%
    if (pct < 0.80) return 0; // reta do CP 75%
    if (pct < 0.91) return 1.05; // curvão final em alta velocidade!
    return 0; // reta final da linha de chegada!
  }

  // Centro X da estrada na profundidade z (0 = horizonte, 1 = base da tela)
  getRoadCenterX(z) {
    const p = Math.pow(z, 1.85);
    return 480 + this.currentCurve * Math.pow(1 - p, 2) * 195;
  }

  // Projeta (lane -1..1, z 0..1) em coordenadas de tela com curva real!
  project(lane, z) {
    const p = Math.pow(z, 1.85);
    const y = Phaser.Math.Linear(this.horizonY, this.bottomY, p);
    const halfW = Phaser.Math.Linear(this.roadTopHalfW, this.roadBottomHalfW, p);
    const centerX = this.getRoadCenterX(z);
    const x = centerX + (lane * halfW * 2) / 3;
    const scale = Phaser.Math.Linear(0.14, 1.05, p);
    return { x, y, centerX, halfW, scale, p };
  }

  drawRoad() {
    const { width, height } = this.scale;
    const g = this.roadGfx;
    g.clear();

    // Gramado noturno nas laterais
    g.fillStyle(this.cityLit ? 0x163826 : 0x06120c, 1);
    g.fillRect(0, this.horizonY, width, height - this.horizonY);

    // Desenhar a estrada em fatias horizontais (para suportar curvas suaves reais!)
    const slices = 36;
    for (let i = 0; i < slices; i++) {
      const z1 = i / slices;
      const z2 = (i + 1) / slices;
      const p1 = Math.pow(z1, 1.85);
      const p2 = Math.pow(z2, 1.85);
      const y1 = Phaser.Math.Linear(this.horizonY, height, p1);
      const y2 = Phaser.Math.Linear(this.horizonY, height, p2);
      const c1 = this.getRoadCenterX(z1);
      const c2 = this.getRoadCenterX(z2);
      const hw1 = Phaser.Math.Linear(this.roadTopHalfW, this.roadBottomHalfW, p1);
      const hw2 = Phaser.Math.Linear(this.roadTopHalfW, this.roadBottomHalfW, p2);

      // Alternância sutil no asfalto e acostamento estilo Enduro/OutRun
      const band = Math.floor((z1 * 12 - this.stripeOffset * 12) + 100) % 2 === 0;

      // Acostamento zebra vermelho/branco nas curvas
      const rumble1 = hw1 * 1.07;
      const rumble2 = hw2 * 1.07;
      g.fillStyle(band ? (this.cityLit ? 0xd93b3b : 0x692020) : (this.cityLit ? 0xeef2f7 : 0x5c6878), 1);
      g.beginPath();
      g.moveTo(c1 - rumble1, y1);
      g.lineTo(c1 + rumble1, y1);
      g.lineTo(c2 + rumble2, y2 + 1);
      g.lineTo(c2 - rumble2, y2 + 1);
      g.closePath();
      g.fillPath();

      // Asfalto principal
      g.fillStyle(
        this.cityLit
          ? band ? 0x2a3647 : 0x243040
          : band ? 0x151d29 : 0x111722,
        1
      );
      g.beginPath();
      g.moveTo(c1 - hw1, y1);
      g.lineTo(c1 + hw1, y1);
      g.lineTo(c2 + hw2, y2 + 1);
      g.lineTo(c2 - hw2, y2 + 1);
      g.closePath();
      g.fillPath();

      // Faixas divisórias das 3 pistas
      if (band) {
        g.lineStyle(Math.max(1.5, 4 * p2), this.cityLit ? 0xffd84d : 0x9c8838, 0.85);
        g.lineBetween(c1 - hw1 / 3, y1, c2 - hw2 / 3, y2);
        g.lineBetween(c1 + hw1 / 3, y1, c2 + hw2 / 3, y2);
      }
    }

    // Postes laterais passando em perspectiva acompanhando a curva!
    const poleCount = 6;
    for (let i = 0; i < poleCount; i++) {
      const z = ((i + this.stripeOffset) / poleCount) % 1;
      if (z < 0.08) continue;
      const { y, centerX, halfW, p } = this.project(0, z);
      const poleH = 105 * p + 12;
      const poleW = Math.max(2, 7 * p);
      const lx = centerX - halfW * 1.15 - 8;
      const rx = centerX + halfW * 1.15 + 8;

      g.fillStyle(this.cityLit ? 0x627894 : 0x263242, 1);
      g.fillRect(lx - poleW / 2, y - poleH, poleW, poleH);
      g.fillRect(rx - poleW / 2, y - poleH, poleW, poleH);

      if (this.cityLit) {
        g.fillStyle(0xffe66b, 0.35);
        g.fillCircle(lx + 8 * p, y - poleH + 4, 18 * p + 4);
        g.fillCircle(rx - 8 * p, y - poleH + 4, 18 * p + 4);
        g.fillStyle(0xfff6a3, 1);
        g.fillCircle(lx + 8 * p, y - poleH + 4, 4 * p + 1.5);
        g.fillCircle(rx - 8 * p, y - poleH + 4, 4 * p + 1.5);
      }
    }

    // Faixa de Checkpoint na pista (25% e 75%)
    this.drawPaintedLineIfVisible(this.targetDistance * 0.25, "checkpoint");
    this.drawPaintedLineIfVisible(this.targetDistance * 0.75, "checkpoint");

    // Linha de Chegada quadriculada + pórtico cartoon (100%)
    if (this.finishArch) this.finishArch.setVisible(false);
    this.drawPaintedLineIfVisible(this.targetDistance, "finish");
  }

  drawPaintedLineIfVisible(targetDist, type) {
    const viewSpan = 240;
    const distAhead = targetDist - this.distance;
    if (distAhead < -25 || distAhead > viewSpan) return;

    const z = Phaser.Math.Clamp(1 - distAhead / viewSpan, 0.02, 0.99);
    const { y, centerX, halfW, p } = this.project(0, z);
    const g = this.roadGfx;
    const lineH = Math.max(5, 22 * p);

    if (type === "finish") {
      // Faixa quadriculada preta e branca pintada na pista
      const cols = 12;
      const cellW = (halfW * 2) / cols;
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < cols; col++) {
          const isWhite = (row + col) % 2 === 0;
          g.fillStyle(isWhite ? 0xffffff : 0x11151c, 1);
          g.fillRect(
            centerX - halfW + col * cellW,
            y - lineH + row * (lineH / 2),
            cellW + 0.5,
            lineH / 2 + 0.5
          );
        }
      }
      // Pórtico cartoon em perspectiva acompanhando a largura exata da pista!
      if (this.finishArch) {
        const archScale = Phaser.Math.Clamp(halfW / 240, 0.22, 1.5);
        this.finishArch.setVisible(true).setPosition(centerX, y).setScale(archScale);
      }
    } else {
      // Faixa amarela/verde brilhante de Checkpoint pintada no chão
      g.fillStyle(0x2dff8f, 0.85);
      g.fillRect(centerX - halfW, y - lineH * 0.6, halfW * 2, lineH * 0.6);
      g.fillStyle(0xffe066, 0.95);
      g.fillRect(centerX - halfW, y - lineH * 0.25, halfW * 2, lineH * 0.25);
    }
  }

  spawnObstacle() {
    const keys = [
      "enduro_arvore",
      "enduro_tronco",
      "enduro_galho",
      "enduro_poste_faisca",
      "enduro_poste_trafo",
      "enduro_fios",
      "enduro_semaforo",
    ];
    const lane = Phaser.Math.Between(-1, 1);
    const key = Phaser.Utils.Array.GetRandom(keys);
    this.createObstacleObj(key, lane);

    // Conforme avança a fase, mais chance de bloquear 2 pistas (sempre deixando 1 livre!)
    const pct = this.distance / this.targetDistance;
    const doubleChance = Phaser.Math.Linear(0.15, 0.58, pct);
    if (Math.random() < doubleChance) {
      const otherLanes = [-1, 0, 1].filter((l) => l !== lane);
      const secondLane = Phaser.Utils.Array.GetRandom(otherLanes);
      const secondKey = Phaser.Utils.Array.GetRandom(keys);
      this.createObstacleObj(secondKey, secondLane);
    }
  }

  createObstacleObj(textureKey, lane) {
    const sprite = this.add
      .image(480, this.horizonY, textureKey)
      .setOrigin(0.5, 0.88)
      .setScale(0.12)
      .setTint(0xbccae0)
      .setDepth(8);

    this.obstacles.push({
      sprite,
      lane,
      z: 0.02,
      hit: false,
    });
  }

  spawnHelmetBonus() {
    const lane = Phaser.Math.Between(-1, 1);
    const sprite = this.add
      .image(480, this.horizonY, "enduro_capacete")
      .setOrigin(0.5, 0.85)
      .setScale(0.14)
      .setDepth(9);

    this.obstacles.push({
      sprite,
      lane,
      z: 0.02,
      hit: false,
      isPickup: true,
    });

    this.showBanner("⛑️ CAPACETE BÔNUS NA PISTA (50%)!\nPegue para restaurar 100% da saúde da caminhonete!");
  }

  onCollectHelmet() {
    this.hp = this.maxHp;
    this.updateHpUI();
    SoundFX.checkpoint();
    this.cameras.main.flash(240, 90, 255, 160);
    this.showBanner("⛑️ CAPACETE COLETADO!\nSaúde da caminhonete 100% restaurada!");
  }

  updateTruckVisual(time, dt) {
    const pos = this.project(this.playerLanePos, 0.87);
    const tx = pos.x;
    const ty = this.playerY;

    // Escolher qual dos 3 sprites da caminhonete mostrar (orientação corrigida!)
    if (this.steerVisualTimer > 0) {
      this.steerVisualTimer -= dt * 1000;
      this.truckSprite.setTexture(
        this.steerVisualDir > 0 ? "enduro_truck_left" : "enduro_truck_right"
      );
    } else if (Math.abs(this.currentCurve) > 0.35) {
      this.truckSprite.setTexture(
        this.currentCurve > 0 ? "enduro_truck_left" : "enduro_truck_right"
      );
    } else {
      this.truckSprite.setTexture("enduro_truck_center");
    }

    const blinking = time < this.invulnerableUntil && Math.floor(time / 70) % 2 === 0;
    this.truckSprite.setPosition(tx, ty).setVisible(!blinking);
    this.truckShadow.setPosition(tx, ty + 52).setVisible(!blinking);

    // Faróis iluminando a pista escura à frente!
    const hg = this.headlightGfx;
    hg.clear();
    if (!this.cityLit) {
      const farX = this.getRoadCenterX(0.35) + this.playerLanePos * 60;
      hg.fillStyle(0xfff2a6, 0.16);
      hg.beginPath();
      hg.moveTo(tx - 40, ty - 16);
      hg.lineTo(farX - 110, this.horizonY + 48);
      hg.lineTo(farX + 110, this.horizonY + 48);
      hg.lineTo(tx + 40, ty - 16);
      hg.closePath();
      hg.fillPath();
    }
  }

  onHitObstacle(time) {
    if (time < this.invulnerableUntil) return;
    this.invulnerableUntil = time + 1100;
    this.hp = Math.max(0, this.hp - 1);
    this.speed = Math.max(46, this.speed - 22);
    this.updateHpUI();

    // Buzina ao bater em obstáculos (alternando entre buzina simples e dupla)
    const hornKey = Math.random() < 0.5 ? "sfx_horn1" : "sfx_horn2";
    if (this.cache.audio.exists(hornKey)) {
      this.sound.play(hornKey, { volume: 0.5 });
    } else {
      SoundFX.hurt();
    }
    this.cameras.main.shake(220, 0.01);
    this.cameras.main.flash(180, 255, 70, 70);

    if (this.hp <= 0) {
      this.triggerGameOver();
    }
  }

  triggerCheckpoint(pct) {
    SoundFX.checkpoint();
    if (this.cache.audio.exists("sfx_driveby")) {
      this.sound.play("sfx_driveby", { volume: 0.55 });
    }
    this.hp = Math.min(this.maxHp, this.hp + 1);
    this.updateHpUI();
    this.savedCheckpointPct = pct;
    this.cameras.main.flash(220, 120, 255, 180);

    // Clareia um pouco a cidade de Maringá no horizonte
    const nextAlpha = pct >= 75 ? 0.28 : 0.48;
    this.tweens.add({
      targets: this.nightOverlay,
      alpha: nextAlpha,
      duration: 500,
    });

    this.showBanner(`⚡ CHECKPOINT ${pct}% ALCANÇADO!\n+1 Integridade • Velocidade aumentando!`);
  }

  triggerGameOver() {
    this.gameOver = true;
    this.stopAllEnduroAudio();
    if (this.cache.audio.exists("sfx_explosion")) {
      this.sound.play("sfx_explosion", { volume: 0.6 });
    }
    const container = this.add.container(480, 270).setDepth(50);
    const dim = this.add.rectangle(0, 0, 960, 540, 0x050e1f, 0.74).setInteractive();
    const modal = this.add.image(0, 0, "ui_panel_modal_clean").setScale(0.92);

    const title = this.add
      .text(0, -148, "FIM DE PISTA!", {
        fontFamily: "Fredoka, Nunito, system-ui, sans-serif",
        fontSize: "21px",
        fontStyle: "bold",
        color: "#ff7a7a",
        stroke: "#071124",
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    const cpNote =
      this.savedCheckpointPct > 0
        ? `Você pode retomar do Checkpoint ${this.savedCheckpointPct}%!`
        : "Desvie das árvores, postes e semáforos até a chegada!";

    const sub = this.add
      .text(0, -48, `💥 CAMINHONETE AVARIADA!\n\n${cpNote}`, {
        fontFamily: "Nunito, system-ui, sans-serif",
        fontSize: "16px",
        fontStyle: "bold",
        color: "#e2ecff",
        align: "center",
        wordWrap: { width: 340 },
      })
      .setOrigin(0.5);

    const resumeDist =
      this.savedCheckpointPct === 75
        ? this.targetDistance * 0.75
        : this.savedCheckpointPct === 25
        ? this.targetDistance * 0.25
        : 0;

    const retryBtn = this.add
      .image(0, 44, "ui_btn_gold_normal")
      .setScale(1.62, 1.16)
      .setInteractive({ useHandCursor: true });

    const retryTxt = this.add
      .text(
        0,
        44,
        this.savedCheckpointPct > 0
          ? `↻ RETOMAR CHECKPOINT ${this.savedCheckpointPct}%`
          : "↻ TENTAR NOVAMENTE",
        {
          fontFamily: "Fredoka, Nunito, system-ui, sans-serif",
          fontSize: "15px",
          fontStyle: "bold",
          color: "#2b1600",
          stroke: "#ffe680",
          strokeThickness: 2,
        }
      )
      .setOrigin(0.5);

    const doRetry = () => {
      retryBtn.setTexture("ui_btn_gold_down").setScale(1.58, 1.12);
      this.scene.restart({
        resumeDistance: resumeDist,
        savedCheckpointPct: this.savedCheckpointPct,
      });
    };

    retryBtn.on("pointerover", () => retryBtn.setTexture("ui_btn_gold_hover").setScale(1.56, 1.06));
    retryBtn.on("pointerout", () => retryBtn.setTexture("ui_btn_gold_normal").setScale(1.62, 1.16));
    retryBtn.on("pointerdown", doRetry);
    this.input.keyboard.once("keydown-ENTER", doRetry);

    const mapBtn = this.add
      .image(0, 118, "ui_btn_voltar_normal")
      .setScale(0.94)
      .setInteractive({ useHandCursor: true });
    mapBtn.on("pointerover", () => mapBtn.setTexture("ui_btn_voltar_hover").setScale(0.98));
    mapBtn.on("pointerout", () => mapBtn.setTexture("ui_btn_voltar_normal").setScale(0.94));
    mapBtn.on("pointerdown", () => {
      mapBtn.setTexture("ui_btn_voltar_down").setScale(0.91);
      this.exitToWorldMap();
    });

    container.add([dim, modal, title, sub, retryBtn, retryTxt, mapBtn]);
  }

  triggerVictory() {
    this.finished = true;
    this.cityLit = true;
    this.stopAllEnduroAudio();

    // Limpar obstáculos restantes
    this.obstacles.forEach((ob) => ob.sprite.destroy());
    this.obstacles = [];

    Progress.markCompleted("maringa");
    SoundFX.victory();
    this.cameras.main.flash(500, 255, 240, 160);
    if (this.rainEmitter) this.rainEmitter.stop();
    if (this.thunderTimer) this.thunderTimer.remove(false);

    // Acende 100% do fundo de Maringá e ilumina a caminhonete!
    this.truckSprite.clearTint();
    this.tweens.add({
      targets: this.nightOverlay,
      alpha: 0,
      duration: 700,
    });

    this.time.delayedCall(700, () => {
      const container = this.add.container(480, 270).setDepth(50);
      const dim = this.add.rectangle(0, 0, 960, 540, 0x050e1f, 0.58).setInteractive();
      const modal = this.add.image(0, 0, "ui_panel_modal_clean").setScale(0.92);

      const title = this.add
        .text(0, -148, "MARINGÁ ENERGIZADA!", {
          fontFamily: "Fredoka, Nunito, system-ui, sans-serif",
          fontSize: "19px",
          fontStyle: "bold",
          color: "#ffd84d",
          stroke: "#071124",
          strokeThickness: 5,
        })
        .setOrigin(0.5);

      const sub = this.add
        .text(0, -34, "Você cruzou a linha de chegada\ne iluminou a Cidade Canção!", {
          fontFamily: "Nunito, system-ui, sans-serif",
          fontSize: "18px",
          fontStyle: "bold",
          color: "#ffffff",
          align: "center",
        })
        .setOrigin(0.5);

      const mapBtn = this.add
        .image(0, 74, "btn_mapa_normal")
        .setScale(0.88)
        .setInteractive({ useHandCursor: true });

      mapBtn.on("pointerover", () => mapBtn.setTexture("btn_mapa_hover").setScale(0.92));
      mapBtn.on("pointerout", () => mapBtn.setTexture("btn_mapa_normal").setScale(0.88));
      mapBtn.on("pointerdown", () => {
        mapBtn.setTexture("btn_mapa_down").setScale(0.85);
        this.exitToWorldMap();
      });
      this.input.keyboard.once("keydown-ENTER", () => this.exitToWorldMap());

      const replayBtn = this.add
        .image(0, 134, "ui_btn_reiniciar")
        .setScale(0.86)
        .setInteractive({ useHandCursor: true });

      replayBtn.on("pointerover", () => replayBtn.setScale(0.91));
      replayBtn.on("pointerout", () => replayBtn.setScale(0.86));
      replayBtn.on("pointerdown", () =>
        this.scene.restart({ resumeDistance: 0, savedCheckpointPct: 0 })
      );

      container.add([dim, modal, title, sub, mapBtn, replayBtn]);
    });
  }

  togglePause() {
    if (this.finished || this.gameOver) return;
    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      SoundFX.stopCurveTireWash();
      if (this.rainEmitter) this.rainEmitter.pause();
      if (this.thunderTimer) this.thunderTimer.paused = true;
      this.showPauseOverlay();
    } else {
      if (this.rainEmitter) this.rainEmitter.resume();
      if (this.thunderTimer) this.thunderTimer.paused = false;
      if (this.pauseOverlay) {
        this.pauseOverlay.destroy();
        this.pauseOverlay = null;
      }
    }
  }

  showPauseOverlay() {
    if (this.pauseOverlay) this.pauseOverlay.destroy();
    const container = this.add.container(480, 270).setDepth(80);
    const dim = this.add.rectangle(0, 0, 960, 540, 0x050e1f, 0.72).setInteractive();
    const modal = this.add.image(0, 0, "ui_panel_modal_clean").setScale(0.92);

    const title = this.add
      .text(0, -148, "JOGO PAUSADO", {
        fontFamily: "Fredoka, Nunito, system-ui, sans-serif",
        fontSize: "22px",
        fontStyle: "bold",
        color: "#ffd84d",
        stroke: "#071124",
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    const btn1 = this.add
      .image(0, -48, "btn_continuar_normal")
      .setScale(0.92)
      .setInteractive({ useHandCursor: true });
    btn1.on("pointerover", () => btn1.setTexture("btn_continuar_hover").setScale(0.96));
    btn1.on("pointerout", () => btn1.setTexture("btn_continuar_normal").setScale(0.92));
    btn1.on("pointerdown", () => {
      btn1.setTexture("btn_continuar_down").setScale(0.89);
      this.togglePause();
    });

    const btn2 = this.add
      .image(0, 32, "ui_btn_reiniciar")
      .setScale(1.0)
      .setInteractive({ useHandCursor: true });
    btn2.on("pointerover", () => btn2.setScale(1.05));
    btn2.on("pointerout", () => btn2.setScale(1.0));
    btn2.on("pointerdown", () => {
      this.isPaused = false;
      this.scene.restart({ resumeDistance: 0, savedCheckpointPct: 0 });
    });

    const btn3 = this.add
      .image(0, 108, "ui_btn_voltar_normal")
      .setScale(0.96)
      .setInteractive({ useHandCursor: true });
    btn3.on("pointerover", () => btn3.setTexture("ui_btn_voltar_hover").setScale(1.0));
    btn3.on("pointerout", () => btn3.setTexture("ui_btn_voltar_normal").setScale(0.96));
    btn3.on("pointerdown", () => {
      btn3.setTexture("ui_btn_voltar_down").setScale(0.93);
      this.isPaused = false;
      this.exitToWorldMap();
    });

    container.add([dim, modal, title, btn1, btn2, btn3]);
    this.pauseOverlay = container;
  }

  update(time, delta) {
    if (this.isPaused) return;
    const dt = Math.min(0.05, delta / 1000);

    if (this.finished || this.gameOver) {
      this.drawRoad();
      this.updateTruckVisual(time, dt);
      return;
    }

    const pct = Phaser.Math.Clamp(this.distance / this.targetDistance, 0, 1);

    // Dificuldade crescente: velocidade base aumenta de 64 km/h até 128 km/h até o final!
    const baseCruise = Phaser.Math.Linear(64, 128, pct);
    const minSpd = Math.max(46, baseCruise - 22);
    const maxSpd = baseCruise + 28;

    if (this.cursors.up.isDown || this.keys.up.isDown || this.touchAccel) {
      this.speed = Math.min(maxSpd, this.speed + 65 * dt);
    } else if (this.cursors.down.isDown || this.keys.down.isDown || this.touchBrake) {
      this.speed = Math.max(minSpd, this.speed - 75 * dt);
    } else {
      this.speed = Phaser.Math.Linear(this.speed, baseCruise, 2.2 * dt);
    }

    // Avançar distância, faixas e curva suave da pista
    this.distance += this.speed * dt;
    this.stripeOffset = (this.stripeOffset + (this.speed / 19) * dt) % 1;

    const targetCurve = this.getTargetCurve(pct);
    this.currentCurve = Phaser.Math.Linear(this.currentCurve, targetCurve, 1.8 * dt);

    // Marulho contínuo e imperceptível de pneu no asfalto molhado durante as curvas
    const curveMag = Math.abs(this.currentCurve);
    if (curveMag > 0.30 && this.speed > 55) {
      const speedRatio = Phaser.Math.Clamp((this.speed - 55) / 85, 0, 1);
      SoundFX.setCurveTireWash(curveMag, speedRatio);
    } else {
      SoundFX.stopCurveTireWash();
    }

    // Fundo de Maringá desliza acompanhando as curvas da estrada!
    this.bgMaringa.tilePositionX += this.currentCurve * this.speed * 0.45 * dt;

    // Checkpoints em 25% e 75% + Capacete Bônus de Saúde em 50%
    if (!this.cp25Reached && pct >= 0.25) {
      this.cp25Reached = true;
      this.triggerCheckpoint(25);
    }
    if (!this.helmetSpawned && pct >= 0.50) {
      this.helmetSpawned = true;
      this.spawnHelmetBonus();
    }
    if (!this.cp75Reached && pct >= 0.75) {
      this.cp75Reached = true;
      this.triggerCheckpoint(75);
    }

    // Movimento lateral suave da caminhonete entre as 3 pistas
    this.playerLanePos = Phaser.Math.Linear(
      this.playerLanePos,
      this.playerLane,
      Math.min(1, 13 * dt)
    );

    // Spawn de obstáculos cada vez mais intenso até o fim (para antes da linha de chegada)
    if (time >= this.nextSpawnAt && this.distance < this.targetDistance - 210) {
      this.spawnObstacle();
      const spawnDelay = Phaser.Math.Linear(1050, 480, pct);
      this.nextSpawnAt = time + spawnDelay;
    }

    // Atualizar obstáculos em perspectiva e checar colisão
    const zSpeed = this.speed / 122;
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const ob = this.obstacles[i];
      ob.z += zSpeed * dt;

      const proj = this.project(ob.lane, Math.min(1.15, ob.z));
      ob.sprite
        .setPosition(proj.x, proj.y)
        .setScale(proj.scale * 0.62)
        .setDepth(6 + Math.floor(ob.z * 10));

      if (!ob.hit && ob.z >= 0.79 && ob.z <= 0.93 && Math.abs(this.playerLanePos - ob.lane) < 0.44) {
        ob.hit = true;
        if (ob.isPickup) {
          this.onCollectHelmet();
          ob.sprite.destroy();
          this.obstacles.splice(i, 1);
          continue;
        } else {
          this.onHitObstacle(time);
        }
      }

      if (ob.z > 1.14) {
        ob.sprite.destroy();
        this.obstacles.splice(i, 1);
      }
    }

    // Atualizar HUD
    const pctInt = Math.min(100, Math.round(pct * 100));
    const cpStatus = this.cp75Reached ? "CP 75% ✓" : this.cp25Reached ? "CP 25% ✓" : "CP 25% / 75%";
    this.progressText.setText(`Chegada Maringá: ${pctInt}%  •  ${cpStatus}`);
    this.speedText.setText(`${Math.round(this.speed)} km/h`);

    // Renderizar estrada, placas rodoviárias laterais e caminhonete
    this.drawRoad();
    this.updateRoadsideSigns();
    this.updateTruckVisual(time, dt);

    // Cruzou a linha de chegada!
    if (this.distance >= this.targetDistance) {
      this.triggerVictory();
    }
  }
}
