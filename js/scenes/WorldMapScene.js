import { WORLD_NODES, Progress } from "../state/Progress.js";
import { SoundFX } from "../audio/SoundFX.js";
import { MAIN_BGM_KEY, MAIN_BGM_PATH, playMainMusic } from "../audio/MusicManager.js";
import {
  CHARACTERS,
  getCharacter,
  preloadCharacters,
} from "../state/Character.js";

export class WorldMapScene extends Phaser.Scene {
  constructor() {
    super("WorldMapScene");
  }

  preload() {
    if (!this.textures.exists("mapa_parana")) {
      this.load.image("mapa_parana", "assets/backgrounds/mapa_parana.png");
    }
    ["normal", "hover", "down"].forEach((st) => {
      const k = `ui_btn_gold_${st}`;
      if (!this.textures.exists(k)) {
        this.load.image(k, `assets/ui/kit/btn_gold_${st}.png`);
      }
    });
    preloadCharacters(this);
    if (!this.cache.audio.exists(MAIN_BGM_KEY)) {
      this.load.audio(MAIN_BGM_KEY, MAIN_BGM_PATH);
    }
  }

  create() {
    const { width, height } = this.scale;
    this.isWalking = false;
    this.cameras.main.fadeIn(420, 7, 16, 36);
    playMainMusic(this);

    // Fundo ilustrado do Mapa do Paraná
    this.add.image(width / 2, height / 2, "mapa_parana").setDisplaySize(width, height);

    // Cabeçalho superior
    this.add
      .rectangle(width / 2, 26, width, 52, 0x081326, 0.78)
      .setStrokeStyle(1, 0xffd84d, 0.4);

    this.add.text(20, 14, "🗺️ ROTA DA ENERGIA — PARANÁ", {
      fontFamily: "Segoe UI, sans-serif",
      fontSize: "20px",
      fontStyle: "bold",
      color: "#ffd84d",
    });

    this.add
      .text(width - 18, 18, "← → ou clique na cidade  •  ENTER para jogar", {
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "13px",
        color: "#d4e6ff",
      })
      .setOrigin(1, 0);

    // Linhas de transmissão conectando Guaratuba -> Curitiba -> Londrina -> Cascavel -> Foz
    this.drawPowerLines();

    // Nós das 5 cidades + Fase Bônus Maringá
    WORLD_NODES.forEach((node) => {
      const unlocked = Progress.isUnlocked(node.id);
      const completed = Progress.isCompleted(node.id);

      const baseColor = completed
        ? 0x2dff8f
        : node.isBonus
        ? 0xa855f7
        : unlocked
        ? 0xffc400
        : 0x5c6d82;
      const ring = this.add
        .circle(node.x, node.y, node.isBonus ? 22 : 21, baseColor, 0.96)
        .setStrokeStyle(4, node.isBonus ? 0xffe066 : 0xffffff)
        .setDepth(10);

      if (unlocked) {
        ring.setInteractive({ useHandCursor: true });
        ring.on("pointerdown", () => this.selectNode(node.id, true));
      }

      const label = completed ? "✓" : node.isBonus ? "★" : unlocked ? `${node.id}` : "🔒";
      this.add
        .text(node.x, node.y, label, {
          fontFamily: "Segoe UI, sans-serif",
          fontSize: "18px",
          fontStyle: "bold",
          color: node.isBonus && !completed ? "#ffe066" : unlocked ? "#091324" : "#d0dae8",
        })
        .setOrigin(0.5)
        .setDepth(11);

      // Plaquinha com o nome da cidade
      const labelOffsetY = node.id === 3 || node.isBonus ? -33 : 31;
      this.add
        .text(node.x, node.y + labelOffsetY, node.nome, {
          fontFamily: "Segoe UI, sans-serif",
          fontSize: "13px",
          fontStyle: "bold",
          color: node.isBonus ? "#ffe066" : "#ffffff",
          backgroundColor: node.isBonus ? "#2b104ad9" : "#0a162bd9",
          padding: { x: 7, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(11);

      if (unlocked && !completed) {
        this.tweens.add({
          targets: ring,
          scale: 1.15,
          duration: 620,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });
      }
    });

    // Posição inicial do eletricista no mapa
    let startId = Progress.currentNodeId;
    if (!Progress.isUnlocked(startId)) startId = 1;
    this.selectedId = startId;

    const startNode = WORLD_NODES.find((n) => n.id === this.selectedId);
    this.heroIcon = this.add
      .sprite(startNode.x, startNode.y - 32, CHARACTERS[getCharacter()].base, 0)
      .setScale(0.55)
      .setDepth(20);

    this.tweens.add({
      targets: this.heroIcon,
      y: startNode.y - 38,
      duration: 550,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    this.createBottomCard();
    this.updateBottomCard();

    // Controles por teclado (seta esquerda ou direita navega na sequência das fases!)
    this.input.keyboard.on("keydown-RIGHT", () => this.moveSelection(1));
    this.input.keyboard.on("keydown-D", () => this.moveSelection(1));
    this.input.keyboard.on("keydown-LEFT", () => this.moveSelection(-1));
    this.input.keyboard.on("keydown-A", () => this.moveSelection(-1));
    this.input.keyboard.on("keydown-ENTER", () => this.enterSelectedStage());
    this.input.keyboard.on("keydown-SPACE", () => this.enterSelectedStage());
  }

  // Seletor de personagem: Lúcio ou Lúcia
  createCharacterSelector() {
    const x0 = 16;
    const y0 = 62;
    this.add
      .rectangle(x0, y0, 214, 128, 0x081326, 0.86)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, 0xffd84d, 0.6)
      .setDepth(30);

    this.add
      .text(x0 + 107, y0 + 12, "ESCOLHA SEU PERSONAGEM (C)", {
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "11px",
        fontStyle: "bold",
        color: "#ffd84d",
      })
      .setOrigin(0.5)
      .setDepth(31);

    this.charCards = {};
    ["lucio", "lucia"].forEach((id, i) => {
      const cx = x0 + 56 + i * 102;
      const cy = y0 + 70;
      const card = this.add
        .rectangle(cx, cy, 92, 96, 0x12264a, 0.95)
        .setStrokeStyle(3, 0x4b83d6)
        .setInteractive({ useHandCursor: true })
        .setDepth(31);
      const portrait = this.add
        .sprite(cx, cy - 6, CHARACTERS[id].base, 0)
        .setScale(0.58)
        .setDepth(32);
      const name = this.add
        .text(cx, cy + 38, CHARACTERS[id].nome, {
          fontFamily: "Segoe UI, sans-serif",
          fontSize: "13px",
          fontStyle: "bold",
          color: "#ffffff",
          backgroundColor: "#081326cc",
          padding: { x: 5, y: 1 },
        })
        .setOrigin(0.5)
        .setDepth(33);
      card.on("pointerdown", () => this.selectCharacter(id));
      this.charCards[id] = { card, portrait, name };
    });
    this.refreshCharacterSelector();
  }

  refreshCharacterSelector() {
    const current = getCharacter();
    Object.entries(this.charCards).forEach(([id, c]) => {
      const active = id === current;
      c.card.setStrokeStyle(3, active ? 0xffd84d : 0x4b83d6);
      c.card.setFillStyle(active ? 0x2a3f1a : 0x12264a, 0.95);
      c.portrait.setAlpha(active ? 1 : 0.55);
      c.name.setColor(active ? "#ffd84d" : "#c8d6ea");
    });
  }

  selectCharacter(id) {
    if (!CHARACTERS[id] || this.isWalking) return;
    setCharacter(id);
    this.heroIcon.setTexture(CHARACTERS[id].base, 0);
    this.refreshCharacterSelector();
    SoundFX.checkpoint();
  }

  // Seletor de dificuldade: Fácil, Médio ou Difícil
  createDifficultySelector() {
    const x0 = 16;
    const y0 = 198;
    this.add
      .rectangle(x0, y0, 214, 66, 0x081326, 0.86)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, 0xffd84d, 0.6)
      .setDepth(30);

    this.add
      .text(x0 + 107, y0 + 12, "DIFICULDADE", {
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "11px",
        fontStyle: "bold",
        color: "#ffd84d",
      })
      .setOrigin(0.5)
      .setDepth(31);

    this.diffBtns = {};
    ["facil", "medio", "dificil"].forEach((id, i) => {
      const bx = x0 + 38 + i * 69;
      const by = y0 + 42;
      const d = DIFFICULTIES[id];

      const btn = this.add
        .rectangle(bx, by, 63, 28, 0x12264a, 0.95)
        .setStrokeStyle(2, 0x4b83d6)
        .setInteractive({ useHandCursor: true })
        .setDepth(31);

      const txt = this.add
        .text(bx, by, d.nome, {
          fontFamily: "Segoe UI, sans-serif",
          fontSize: "12px",
          fontStyle: "bold",
          color: "#c8d6ea",
        })
        .setOrigin(0.5)
        .setDepth(32);

      btn.on("pointerdown", () => this.selectDifficulty(id));
      this.diffBtns[id] = { btn, txt, cor: d.cor };
    });

    this.refreshDifficultySelector();
  }

  refreshDifficultySelector() {
    const current = getDifficulty();
    Object.entries(this.diffBtns).forEach(([id, b]) => {
      const active = id === current;
      b.btn.setStrokeStyle(2.5, active ? b.cor : 0x4b83d6);
      b.btn.setFillStyle(active ? 0x1f365c : 0x12264a, 0.98);
      b.txt.setColor(active ? "#ffffff" : "#9db3d1");
    });
  }

  selectDifficulty(id) {
    if (!DIFFICULTIES[id]) return;
    setDifficulty(id);
    this.refreshDifficultySelector();
    SoundFX.checkpoint();
  }

  drawPowerLines() {
    const g = this.add.graphics().setDepth(5);
    const mainNodes = WORLD_NODES.filter((n) => !n.isBonus);
    for (let i = 0; i < mainNodes.length - 1; i++) {
      const a = mainNodes[i];
      const b = mainNodes[i + 1];
      const energized = Progress.isCompleted(a.id);

      g.lineStyle(9, 0x091324, 0.72);
      g.lineBetween(a.x, a.y, b.x, b.y);

      g.lineStyle(5, energized ? 0xffe047 : 0x697c96, 1);
      g.lineBetween(a.x, a.y, b.x, b.y);
    }

    // Ramal especial da Fase Bônus: Londrina -> Maringá (a oeste de Londrina)
    const londrina = WORLD_NODES.find((n) => n.id === 3);
    const maringa = WORLD_NODES.find((n) => n.id === "maringa");
    if (londrina && maringa) {
      const bonusDone = Progress.isCompleted("maringa");
      g.lineStyle(8, 0x1b0a33, 0.75);
      g.lineBetween(londrina.x, londrina.y, maringa.x, maringa.y);
      g.lineStyle(4, bonusDone ? 0x52ff9a : 0xd88cff, 1);
      g.lineBetween(londrina.x, londrina.y, maringa.x, maringa.y);
    }
  }

  createBottomCard() {
    const y = 482;

    this.cardTitle = this.add
      .text(32, y - 30, "", {
        fontFamily: "Fredoka, Nunito, system-ui, sans-serif",
        fontSize: "19px",
        fontStyle: "bold",
        color: "#ffd84d",
        stroke: "#071126",
        strokeThickness: 6,
      })
      .setDepth(26);

    this.cardDesc = this.add
      .text(32, y + 3, "", {
        fontFamily: "Nunito, system-ui, sans-serif",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#071126",
        strokeThickness: 5,
      })
      .setDepth(26);

    this.playBtn = this.add
      .image(846, y - 6, "ui_btn_gold_normal")
      .setScale(1.06)
      .setInteractive({ useHandCursor: true })
      .setDepth(26);

    this.playBtnText = this.add
      .text(846, y - 6, "▶ JOGAR", {
        fontFamily: "Fredoka, Nunito, system-ui, sans-serif",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#2b1600",
        stroke: "#ffe680",
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setDepth(27);

    this.playBtn.on("pointerover", () => {
      if (this.canPlaySelected()) {
        this.playBtn.setTexture("ui_btn_gold_hover").setScale(1.02);
      }
    });
    this.playBtn.on("pointerout", () => {
      this.updateBottomCard();
    });
    this.playBtn.on("pointerdown", () => {
      if (this.canPlaySelected()) {
        this.playBtn.setTexture("ui_btn_gold_down").setScale(1.04);
      }
      this.enterSelectedStage();
    });
  }

  canPlaySelected() {
    const node = WORLD_NODES.find((n) => n.id === this.selectedId);
    return Boolean(node && node.playable && Progress.isUnlocked(node.id));
  }

  updateBottomCard() {
    const node = WORLD_NODES.find((n) => n.id === this.selectedId);
    if (!node) return;

    const completed = Progress.isCompleted(node.id);
    const statusTag = completed ? "  •  ✅ CONCLUÍDA" : `  (${node.climaLabel})`;

    const prefix = node.isBonus ? "★ FASE BÔNUS: Maringá" : `Fase ${node.id}: ${node.regiao}`;
    this.cardTitle.setText(`${prefix}${statusTag}`);
    this.cardDesc.setText(node.descricao);

    if (this.canPlaySelected()) {
      this.playBtn.setTexture("ui_btn_gold_normal").setScale(1.06).clearTint();
      this.playBtnText.setText(completed ? "↻ REJOGAR" : "▶ JOGAR");
      this.playBtnText.setColor("#2b1600").setStroke("#ffe680", 2);
    } else {
      this.playBtn.setTexture("ui_btn_gold_normal").setScale(1.06).setTint(0x5b6a82);
      this.playBtnText.setText("🔒 BLOQUEADA");
      this.playBtnText.setColor("#dce6f5").setStroke("#091324", 3);
    }
  }

  moveSelection(delta) {
    if (this.isWalking) return;
    const unlockedNodes = WORLD_NODES.filter((n) => Progress.isUnlocked(n.id));
    const idx = unlockedNodes.findIndex((n) => n.id === this.selectedId);
    if (idx === -1) return;
    const nextIdx = (idx + delta + unlockedNodes.length) % unlockedNodes.length;
    this.selectNode(unlockedNodes[nextIdx].id, false);
  }

  selectNode(targetId, enterIfSame) {
    if (this.isWalking || !Progress.isUnlocked(targetId)) return;

    if (targetId === this.selectedId) {
      if (enterIfSame) this.enterSelectedStage();
      return;
    }

    const target = WORLD_NODES.find((n) => n.id === targetId);
    if (!target) return;

    this.isWalking = true;
    this.selectedId = targetId;
    Progress.setCurrentNode(targetId);

    this.tweens.killTweensOf(this.heroIcon);
    this.heroIcon.setFlipX(target.x < this.heroIcon.x);
    this.heroIcon.setFrame(1);
    SoundFX.jump();

    this.tweens.add({
      targets: this.heroIcon,
      x: target.x,
      y: target.y - 32,
      duration: 420,
      ease: "Quad.easeInOut",
      onComplete: () => {
        this.isWalking = false;
        this.heroIcon.setFrame(0);
        this.tweens.add({
          targets: this.heroIcon,
          y: target.y - 38,
          duration: 550,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });
        this.updateBottomCard();
      },
    });
  }

  enterSelectedStage() {
    if (this.isWalking || !this.canPlaySelected()) return;
    const node = WORLD_NODES.find((n) => n.id === this.selectedId);
    if (!node) return;

    SoundFX.checkpoint();
    if (node.sceneKey === "EnduroScene") {
      this.scene.start("EnduroScene");
      return;
    }
    if (!node.levelData) return;
    this.scene.start("GameScene", { levelData: node.levelData });
    this.scene.launch("UIScene");
  }
}
