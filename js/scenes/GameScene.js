import { FASE_1_GUARATUBA } from "../levels/fases_parana.js";
import { Eletricista } from "../entities/Eletricista.js";
import { InimigoPatrulha, BossTransformador } from "../entities/Inimigos.js";
import { SoundFX } from "../audio/SoundFX.js";
import { Progress } from "../state/Progress.js";
import { preloadCharacters, getCharacterData } from "../state/Character.js";
import { getDifficultyData } from "../state/Difficulty.js";
import {
  saveStageScore,
  getTotalCampaignScore,
  addRankingEntry,
} from "../state/Ranking.js";
import {
  MAIN_BGM_KEY,
  MAIN_BGM_PATH,
  playMainMusic,
  playMusic,
} from "../audio/MusicManager.js";

export class GameScene extends Phaser.Scene {
  constructor() {
    super("GameScene");
  }

  init(data) {
    this.level = (data && data.levelData) || FASE_1_GUARATUBA;
  }

  preload() {
    const bgs = ["praia_bg", "cidade_bg", "fazenda_bg", "cataratas_bg"];
    bgs.forEach((key) => {
      if (!this.textures.exists(key)) {
        this.load.image(key, `assets/backgrounds/${key}.png`);
      }
    });
    const postes = ["poste_rede", "poste_trafo", "poste_luz"];
    postes.forEach((key) => {
      if (!this.textures.exists(key)) {
        this.load.image(key, `assets/sprites/postes/${key}.png`);
      }
    });
    preloadCharacters(this);
    if (!this.textures.exists("escada")) {
      this.load.image("escada", "assets/sprites/escada.png");
    }
    for (let i = 0; i < 4; i++) {
      const bKey = `boss_stage_${i}`;
      if (!this.textures.exists(bKey)) {
        this.load.image(bKey, `assets/sprites/boss/${bKey}.png`);
      }
    }
    const birdKeys = ["gaivota", "andorinha", "sabia", "tucano", "pardal"];
    birdKeys.forEach((b) => {
      if (!this.textures.exists(`bird_${b}`)) {
        this.load.spritesheet(`bird_${b}`, `assets/sprites/passaros/${b}.png`, {
          frameWidth: 96,
          frameHeight: 96,
        });
      }
    });
    if (!this.cache.audio.exists(MAIN_BGM_KEY)) {
      this.load.audio(MAIN_BGM_KEY, MAIN_BGM_PATH);
    }
    if (this.level.musica && !this.cache.audio.exists(this.level.musica.key)) {
      this.load.audio(this.level.musica.key, this.level.musica.path);
    }
  }

  create() {
    if (this.level.musica) {
      playMusic(this, this.level.musica.key, 0.30, 1500);
    } else {
      playMainMusic(this, 0.28, 1200);
    }
    this.levelCompleted = false;
    this.activatedCheckpoints = new Set();
    this.respawnPoint = { ...this.level.spawn };
    this.litUntilX = 0;
    this.phaseScore = 0;
    this.phaseStartTime = this.time.now;
    this.elNinoActive = false;
    this.elNinoStartX = this.level.worldWidth * 0.25;
    this.elNinoEndX = this.level.worldWidth * 0.75;

    this.physics.world.setBounds(0, 0, this.level.worldWidth, this.level.worldHeight + 120);

    // 1. Texturas procedurais
    this.createProceduralTextures();

    // 2. Fundos em paralaxe com transição suave entre cenários
    this.createParallaxAndPowerPoles();

    // 3. Chão, postes-plataforma (cruzetas onde o Lúcio pula estilo Donkey Kong!) e poças energizadas
    this.createWorldGeometry();

    // 3.5 Escadas encostadas nos postes (apenas Londrina, Cascavel e Foz do Iguaçu)
    this.createLadders();

    // 4. Placas de rodovia (início e chegada na cidade)
    this.createHighwaySigns();

    // 5. Checkpoints (Religadores de Rede)
    this.createCheckpoints();

    // 6. Jogador (Eletricista)
    this.player = new Eletricista(
      this,
      this.level.spawn.x,
      this.level.spawn.y,
      this.level.clima
    );
    this.player.setDepth(20);

    // 7. Inimigos comuns e Boss Final
    this.createEnemiesAndBoss();

    // 8. Camada de apagão
    this.blackoutOverlay = this.add
      .rectangle(0, 0, 960, 540, 0x051026, 0.32)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(35);

    // 9. Efeitos climáticos (Chuva, Vento e Raios)
    this.createWeatherEffects();

    // 10. Colisões
    this.setupCollisions();

    // 11. Câmera suave
    this.cameras.main.setBounds(0, 0, this.level.worldWidth, this.level.worldHeight);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.setDeadzone(110, 60);

    // Atalhos rápidos
    this.input.keyboard.on("keydown-R", () => {
      this.scene.restart({ levelData: this.level });
    });
    this.input.keyboard.on("keydown-M", () => {
      this.returnToWorldMap();
    });

    // Sincronizar estado inicial com a UIScene
    this.time.delayedCall(60, () => {
      this.events.emit("level-init", {
        nome: this.level.nome,
        subtitulo: this.level.subtitulo,
        climaTipo: this.level.clima.raios ? "raios" : this.level.clima.tipo,
        hp: this.player.hp,
        maxHp: this.player.maxHp,
        energyPct: 0,
        score: this.phaseScore,
      });
    });
  }

  returnToWorldMap() {
    this.scene.stop("UIScene");
    this.scene.start("WorldMapScene");
  }

  createProceduralTextures() {
    if (this.textures.exists("pulso")) return;

    const g = this.make.graphics({ x: 0, y: 0, add: false });

    g.clear();
    g.fillStyle(0x38e8ff, 1);
    g.fillRoundedRect(0, 2, 24, 12, 6);
    g.fillStyle(0xffffff, 1);
    g.fillRoundedRect(5, 5, 14, 6, 3);
    g.generateTexture("pulso", 24, 16);

    g.clear();
    g.fillStyle(0xffffff, 1);
    g.fillCircle(4, 4, 4);
    g.generateTexture("spark", 8, 8);

    g.clear();
    g.fillStyle(0xb5deff, 0.78);
    g.fillRect(0, 0, 2, 16);
    g.generateTexture("raindrop", 2, 16);

    g.clear();
    g.fillStyle(0xdff4ff, 0.55);
    g.fillRoundedRect(0, 0, 44, 3, 2);
    g.generateTexture("windstreak", 44, 3);

    g.clear();
    g.fillStyle(0xff4747, 1);
    g.fillCircle(24, 24, 18);
    g.lineStyle(4, 0xffe600, 1);
    g.strokeCircle(24, 24, 18);
    g.fillStyle(0x111111, 1);
    g.fillCircle(17, 21, 3.5);
    g.fillCircle(31, 21, 3.5);
    g.fillStyle(0xffe600, 1);
    g.fillTriangle(24, 0, 19, 9, 29, 9);
    g.fillTriangle(24, 48, 19, 39, 29, 39);
    g.fillTriangle(0, 24, 9, 19, 9, 29);
    g.fillTriangle(48, 24, 39, 19, 39, 29);
    g.generateTexture("inimigo_curto", 48, 48);

    g.clear();
    g.fillStyle(0x2d4363, 1);
    g.fillRoundedRect(4, 12, 48, 24, 9);
    g.lineStyle(3, 0x0f1a2b, 1);
    g.strokeRoundedRect(4, 12, 48, 24, 9);
    g.fillStyle(0xff4242, 1);
    g.fillCircle(28, 24, 7);
    g.fillStyle(0x9ee2ff, 1);
    g.fillRect(0, 6, 56, 5);
    g.generateTexture("inimigo_drone", 56, 40);

    g.clear();
    g.fillStyle(0x3a4d66, 1);
    g.fillRoundedRect(10, 28, 108, 132, 10);
    g.lineStyle(5, 0x16202e, 1);
    g.strokeRoundedRect(10, 28, 108, 132, 10);
    g.fillStyle(0xc0d4eb, 1);
    g.fillRect(26, 6, 14, 24);
    g.fillRect(57, 6, 14, 24);
    g.fillRect(88, 6, 14, 24);
    g.fillStyle(0xff2a2a, 1);
    g.fillRoundedRect(28, 52, 72, 32, 7);
    g.fillStyle(0xffd84d, 1);
    g.fillTriangle(68, 96, 50, 122, 64, 122);
    g.fillTriangle(60, 144, 78, 118, 64, 118);
    g.generateTexture("boss_transformador", 128, 166);

    g.clear();
    g.fillStyle(0xff5e00, 1);
    g.fillCircle(14, 14, 13);
    g.fillStyle(0xfff066, 1);
    g.fillCircle(14, 14, 7);
    g.generateTexture("orb_boss", 28, 28);

    g.clear();
    g.fillStyle(0x63768f, 1);
    g.fillRect(20, 22, 14, 102);
    g.lineStyle(3, 0x1a2636, 1);
    g.strokeRect(20, 22, 14, 102);
    g.fillStyle(0x283547, 1);
    g.fillRoundedRect(8, 50, 38, 38, 6);
    g.fillStyle(0xff3b3b, 1);
    g.fillCircle(27, 69, 8);
    g.fillStyle(0x475970, 1);
    g.fillRoundedRect(4, 14, 46, 12, 4);
    g.generateTexture("checkpoint_off", 54, 124);

    g.clear();
    g.fillStyle(0x7c94b3, 1);
    g.fillRect(20, 22, 14, 102);
    g.lineStyle(3, 0x1a2636, 1);
    g.strokeRect(20, 22, 14, 102);
    g.fillStyle(0x283547, 1);
    g.fillRoundedRect(8, 50, 38, 38, 6);
    g.fillStyle(0x2dff8f, 1);
    g.fillCircle(27, 69, 8);
    g.fillStyle(0xffe65c, 1);
    g.fillRoundedRect(4, 14, 46, 14, 4);
    g.generateTexture("checkpoint_on", 54, 124);

    g.destroy();
  }

  createParallaxAndPowerPoles() {
    // Sistema de transição suave (crossfade) entre zonas de cenário (ex: Praia -> Cidade, Cidade -> Fazenda -> Cidade, Fazenda -> Cataratas)
    const zones = this.level.bgZones || [{ startX: 0, key: "cidade_bg" }];
    this.bgZones = zones;
    this.currentBgKey = zones[0].key;

    this.bgPrimary = this.add
      .tileSprite(480, 270, 960, 540, this.currentBgKey)
      .setScrollFactor(0)
      .setDepth(0);

    this.bgSecondary = this.add
      .tileSprite(480, 270, 960, 540, this.currentBgKey)
      .setScrollFactor(0)
      .setAlpha(0)
      .setDepth(1);

    // Postes distantes de iluminação ligados por cabos (em segundo plano sutil para não competir com os postes-plataforma)
    this.streetLights = [];
  }

  updateBackgroundZone() {
    if (!this.bgZones || this.bgZones.length <= 1) return;

    let targetKey = this.bgZones[0].key;
    for (const z of this.bgZones) {
      if (this.player.x >= z.startX) {
        targetKey = z.key;
      }
    }

    if (targetKey !== this.currentBgKey) {
      this.currentBgKey = targetKey;
      this.bgSecondary.setTexture(targetKey).setAlpha(0);
      this.tweens.killTweensOf(this.bgSecondary);
      this.tweens.add({
        targets: this.bgSecondary,
        alpha: 1,
        duration: 1100,
        ease: "Sine.easeInOut",
        onComplete: () => {
          this.bgPrimary.setTexture(targetKey);
          this.bgSecondary.setAlpha(0);
        },
      });
    }
  }

  // Placas de rodovia brasileiras (verde com borda branca e postes metálicos)
  createHighwaySigns() {
    const drawSign = (sign) => {
      if (!sign) return;
      const x = sign.x;
      const groundY = 472;
      const boardY = 315;
      const boardW = 210;
      const boardH = 68;

      const g = this.add.graphics().setDepth(8);
      // Dois postes metálicos fincados no chão
      g.fillStyle(0x9fb0c4, 1);
      g.fillRect(x - 62, boardY + 26, 8, groundY - (boardY + 26));
      g.fillRect(x + 54, boardY + 26, 8, groundY - (boardY + 26));
      g.lineStyle(2, 0x263547, 1);
      g.strokeRect(x - 62, boardY + 26, 8, groundY - (boardY + 26));
      g.strokeRect(x + 54, boardY + 26, 8, groundY - (boardY + 26));

      // Placa verde rodoviária estilo BR/PR
      g.fillStyle(0x0b7a3e, 1);
      g.fillRoundedRect(x - boardW / 2, boardY - boardH / 2, boardW, boardH, 8);
      g.lineStyle(4, 0xffffff, 1);
      g.strokeRoundedRect(
        x - boardW / 2 + 4,
        boardY - boardH / 2 + 4,
        boardW - 8,
        boardH - 8,
        5
      );
      g.lineStyle(2, 0x063d1f, 1);
      g.strokeRoundedRect(x - boardW / 2, boardY - boardH / 2, boardW, boardH, 8);

      this.add
        .text(x, boardY - 11, sign.titulo, {
          fontFamily: "Segoe UI, sans-serif",
          fontSize: "20px",
          fontStyle: "bold",
          color: "#ffffff",
        })
        .setOrigin(0.5)
        .setDepth(9);

      this.add
        .text(x, boardY + 14, `${sign.sub}  ➔`, {
          fontFamily: "Segoe UI, sans-serif",
          fontSize: "11px",
          fontStyle: "bold",
          color: "#e2ffe8",
        })
        .setOrigin(0.5)
        .setDepth(9);
    };

    drawSign(this.level.placaInicio);
    drawSign(this.level.placaChegada);
  }

  lightUpSector(upToX) {
    this.litUntilX = Math.max(this.litUntilX, upToX);

    this.streetLights.forEach((sl) => {
      if (!sl.lit && sl.x <= this.litUntilX) {
        sl.lit = true;
        sl.bulb.setFillStyle(0xfff176);
        this.tweens.add({
          targets: sl.halo,
          alpha: 0.34,
          duration: 500,
        });
      }
    });

    const pct = Math.min(1, this.litUntilX / this.level.worldWidth);
    this.tweens.add({
      targets: this.blackoutOverlay,
      alpha: Math.max(0.02, 0.32 * (1 - pct)),
      duration: 600,
    });
  }

  createWorldGeometry() {
    this.platforms = this.physics.add.staticGroup();
    const tema = this.level.tema || {};
    const isRural = tema.estiloChao === "rural";

    const g = this.add.graphics().setDepth(9);

    this.level.groundSegments.forEach((seg) => {
      const ground = this.add
        .rectangle(seg.x + seg.width / 2, 506, seg.width, 68, 0x000000, 0)
        .setDepth(8);
      this.physics.add.existing(ground, true);
      this.platforms.add(ground);

      if (!isRural) {
        // --- CHÃO URBANO 2D CARTOON (Topo de calçada + Subsolo em blocos de pedra, estilo referência) ---
        // 1. Junta escura de fundo entre os blocos
        g.fillStyle(0x161f2b, 1);
        g.fillRect(seg.x, 478, seg.width, 62);

        // 2. Duas fileiras de blocos de pedra/alvenaria indo até o fim exato do segmento
        const row1Y = 483;
        const row2Y = 513;
        const endX = seg.x + seg.width - 3;
        let bx = seg.x + 3;
        let idx = 0;
        while (bx < endX) {
          let bw = 44 + ((idx * 17) % 26);
          if (endX - (bx + bw) < 18) bw = endX - bx;
          const tone = idx % 2 === 0 ? 0x3b4d63 : 0x334459;

          // Bloco fileira 1
          g.fillStyle(tone, 1);
          g.fillRoundedRect(bx, row1Y, bw, 25, 4);
          g.fillStyle(0x556c87, 0.75);
          g.fillRoundedRect(bx + 2, row1Y + 2, Math.max(4, bw - 4), 5, 2);

          bx += bw + 4;
          idx++;
        }

        // Fileira 2 independente (deslocada para efeito de alvenaria, indo até o fim exato)
        let bx2 = seg.x + 3;
        let idx2 = 0;
        while (bx2 < endX) {
          let bw2 = idx2 === 0 ? 24 : 44 + ((idx2 * 23) % 24);
          if (endX - (bx2 + bw2) < 18) bw2 = endX - bx2;
          g.fillStyle(idx2 % 2 === 0 ? 0x2d3c4f : 0x36475c, 1);
          g.fillRoundedRect(bx2, row2Y, bw2, 23, 4);
          g.fillStyle(0x4a607a, 0.65);
          g.fillRoundedRect(bx2 + 2, row2Y + 2, Math.max(4, bw2 - 4), 4, 2);
          bx2 += bw2 + 4;
          idx2++;
        }

        // 3. Topo de calçada/cimento (y: 468..480)
        g.fillStyle(0x8399b3, 1);
        g.fillRect(seg.x, 468, seg.width, 12);
        g.fillStyle(0xb5cae0, 0.65);
        g.fillRect(seg.x, 468, seg.width, 4);
        g.lineStyle(2, 0x161f2b, 1);
        g.lineBetween(seg.x, 480, seg.x + seg.width, 480);

        // Contorno externo limpo
        g.lineStyle(3, 0x101721, 1);
        g.strokeRect(seg.x, 468, seg.width, 72);
      } else {
        // --- CHÃO RURAL 2D CARTOON (Grama dentada + Subsolo em blocos de rocha/terra) ---
        // 1. Junta escura de fundo
        g.fillStyle(0x21150d, 1);
        g.fillRect(seg.x, 478, seg.width, 62);

        // 2. Duas fileiras de blocos de rocha/terra indo até o fim exato do segmento
        const row1Y = 484;
        const row2Y = 514;
        const endX = seg.x + seg.width - 3;
        let bx = seg.x + 3;
        let idx = 0;
        while (bx < endX) {
          let bw = 46 + ((idx * 19) % 24);
          if (endX - (bx + bw) < 18) bw = endX - bx;
          const tone = idx % 2 === 0 ? 0x734a2e : 0x633e25;

          g.fillStyle(tone, 1);
          g.fillRoundedRect(bx, row1Y, bw, 25, 5);
          g.fillStyle(0x946340, 0.7);
          g.fillRoundedRect(bx + 2, row1Y + 2, Math.max(4, bw - 4), 5, 2);

          bx += bw + 4;
          idx++;
        }

        let bx2 = seg.x + 3;
        let idx2 = 0;
        while (bx2 < endX) {
          let bw2 = idx2 === 0 ? 26 : 46 + ((idx2 * 21) % 22);
          if (endX - (bx2 + bw2) < 18) bw2 = endX - bx2;
          g.fillStyle(idx2 % 2 === 0 ? 0x54341e : 0x613d24, 1);
          g.fillRoundedRect(bx2, row2Y, bw2, 22, 5);
          g.fillStyle(0x805436, 0.55);
          g.fillRoundedRect(bx2 + 2, row2Y + 2, Math.max(4, bw2 - 4), 4, 2);
          bx2 += bw2 + 4;
          idx2++;
        }

        // 3. Grama vibrante com borda dentada caindo sobre a terra
        g.fillStyle(0x529c36, 1);
        g.fillRect(seg.x, 468, seg.width, 13);
        g.fillStyle(0x7be053, 1);
        g.fillRect(seg.x, 468, seg.width, 6);
        g.fillStyle(0xb6f794, 0.45);
        g.fillRect(seg.x, 468, seg.width, 2);

        // Dentinhos de grama irregulares sobre os blocos de terra
        g.fillStyle(0x529c36, 1);
        for (let dx = seg.x + 6; dx < seg.x + seg.width - 10; dx += 14) {
          g.fillTriangle(dx - 5, 480, dx + 5, 480, dx, 487 + ((dx * 3) % 4));
        }

        // Contorno externo
        g.lineStyle(3, 0x161c12, 1);
        g.strokeRect(seg.x, 468, seg.width, 72);
      }
    });

    // Postes-Plataforma SEM DISTORÇÃO (proporção 1:1 original!): o Lúcio sobe pela escada nos postes altos e pula de cruzeta em cruzeta!
    this.wireSpans = [];
    const orderedPlatforms = this.level.platforms.slice().sort((a, b) => a.x - b.x);

    orderedPlatforms.forEach((p, idx) => {
      const useLightPole = idx % 2 === 1;
      const key = useLightPole ? "poste_luz" : "poste_rede";

      // Escala 100% UNIFORME (nunca achata nem distorce a arte!)
      const uniformScale = 0.88;
      // A cruzeta superior fica a ~32px do topo do sprite em escala 1
      const spriteTopY = p.y - 30 * uniformScale;
      const spriteBottomY = spriteTopY + 290 * uniformScale;

      // Se o poste for alto sobre uma vala, estende o tronco reto abaixo da base sem distorcer a arte
      if (spriteBottomY < 540) {
        const extG = this.add.graphics().setDepth(5);
        extG.fillStyle(0x9b968a, 1);
        extG.fillRect(p.x - 10, spriteBottomY - 6, 20, 546 - spriteBottomY);
        extG.lineStyle(3, 0x1a1e24, 1);
        extG.lineBetween(p.x - 10, spriteBottomY - 6, p.x - 10, 540);
        extG.lineBetween(p.x + 10, spriteBottomY - 6, p.x + 10, 540);
      }

      const poleImg = this.add
        .image(p.x, spriteTopY, key)
        .setOrigin(useLightPole ? 0.36 : 0.5, 0)
        .setScale(uniformScale)
        .setDepth(6);

      // Se o poste tiver luminária, ela acende quando o Lúcio religa o setor!
      if (useLightPole) {
        const lampX = p.x + 62 * uniformScale;
        const lampY = spriteTopY + 86 * uniformScale;
        const halo = this.add.circle(lampX, lampY + 10, 52, 0xffe46b, 0).setDepth(7);
        const bulb = this.add.circle(lampX, lampY, 6, 0x5c6d82, 0.7).setDepth(7);
        this.streetLights.push({ x: p.x, halo, bulb, poleSprite: poleImg, lit: false });
      }

      // Cabos elétricos conectando esta cruzeta à próxima (começam rompidos e são consertados ao passar!)
      if (idx < orderedPlatforms.length - 1) {
        const nextP = orderedPlatforms[idx + 1];
        if (nextP.x - p.x < 420) {
          const span = {
            p1: p,
            p2: nextP,
            gfx: this.add.graphics().setDepth(5),
            repaired: false,
          };
          this.drawWireSpan(span);
          this.wireSpans.push(span);
        }
      }

      // Hitbox invisível exatamente na cruzeta do poste — colisão ONE-WAY (pula de baixo e pousa por cima!)
      const platWidth = Math.max(p.width || 110, 108);
      const plat = this.add
        .rectangle(p.x, p.y + 6, platWidth, 14, 0x000000, 0)
        .setDepth(9);
      this.physics.add.existing(plat, true);
      plat.body.checkCollision.up = true;
      plat.body.checkCollision.down = false;
      plat.body.checkCollision.left = false;
      plat.body.checkCollision.right = false;
      this.platforms.add(plat);
    });

    // Obstáculos de poça azul removidos para manter a jogabilidade limpa e fluida
    this.hazards = this.physics.add.staticGroup();
  }

  createLadders() {
    this.ladders = [];
    const list = this.level.ladders || [];

    list.forEach((ld) => {
      const height = Math.max(100, ld.bottomY - ld.topY + 18);
      const scale = height / 220;

      const sprite = this.add
        .image(ld.x, ld.bottomY + 2, "escada")
        .setOrigin(0.5, 1)
        .setScale(scale)
        .setDepth(8);

      const hint = this.add
        .text(ld.x, ld.bottomY - 125, "↑ Subir", {
          fontFamily: "Segoe UI, sans-serif",
          fontSize: "12px",
          fontStyle: "bold",
          color: "#ffe066",
          backgroundColor: "#0a162bd9",
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(22)
        .setVisible(false);

      this.ladders.push({ ...ld, sprite, hint });
    });
  }

  handleLadderInteraction() {
    if (!this.ladders || this.ladders.length === 0) return;

    const upPressed =
      this.player.cursors.up.isDown ||
      this.player.keys.up.isDown ||
      this.player.touch.up;

    let nearAny = false;
    this.ladders.forEach((ld) => {
      const nearX = Math.abs(this.player.x - ld.x) < 44;
      const nearY =
        this.player.body.bottom >= ld.topY + 12 &&
        this.player.body.bottom <= ld.bottomY + 14;

      if (nearX && nearY && !this.player.climbingLadder) {
        nearAny = true;
        ld.hint.setVisible(true);
        if (upPressed) {
          ld.hint.setVisible(false);
          this.player.startClimbing(ld);
        }
      } else {
        ld.hint.setVisible(false);
      }
    });

    this.events.emit("ladder-nearby", nearAny || Boolean(this.player.climbingLadder));
  }

  createCheckpoints() {
    this.checkpoints = this.physics.add.staticGroup();

    this.level.checkpoints.forEach((cp) => {
      // Poste real com Transformador e placa "ALTA TENSÃO" como Checkpoint / Religador!
      const sprite = this.checkpoints.create(cp.x, 474, "poste_trafo");
      sprite.setOrigin(0.5, 1).setScale(0.76).setTint(0x9fb2cc).setDepth(11);
      sprite.refreshBody();
      sprite.checkpointData = cp;
      sprite.activated = false;

      // LED indicador de status (vermelho = apagão, verde = religado!)
      const led = this.add
        .circle(cp.x + 12, 372, 9, 0xff3b3b, 0.95)
        .setStrokeStyle(2, 0x111a26)
        .setDepth(13);
      const halo = this.add.circle(cp.x + 12, 372, 28, 0x2dff8f, 0).setDepth(12);
      sprite.led = led;
      sprite.halo = halo;

      this.add
        .text(cp.x, 236, `⚡ ${cp.label}`, {
          fontFamily: "system-ui, -apple-system, Roboto, sans-serif",
          fontSize: "16px",
          fontStyle: "bold",
          color: "#ffffff",
          backgroundColor: "#0a162bcc",
          padding: { x: 8, y: 4 },
        })
        .setOrigin(0.5)
        .setDepth(12);
    });
  }

  createEnemiesAndBoss() {
    this.enemies = this.physics.add.group();
    this.level.enemies.forEach((cfg) => {
      if (cfg.tipo === "drone") return; // Drones removidos; agora temos pássaros cruzando a tela!
      const enemy = new InimigoPatrulha(this, cfg);
      this.enemies.add(enemy);
    });

    this.boss = new BossTransformador(this, this.level.boss);

    // Pássaros horizontais estilo Bullet Bill do Super Mario World!
    this.setupFlyingBirds();
  }

  setupFlyingBirds() {
    const birdList = ["gaivota", "andorinha", "sabia", "tucano", "pardal"];
    birdList.forEach((b) => {
      if (!this.anims.exists(`fly_${b}`) && this.textures.exists(`bird_${b}`)) {
        this.anims.create({
          key: `fly_${b}`,
          frames: this.anims.generateFrameNumbers(`bird_${b}`, { start: 0, end: 4 }),
          frameRate: 11,
          repeat: -1,
        });
      }
    });

    this.birds = this.physics.add.group({ allowGravity: false });

    const diff = getDifficultyData();
    this.birdSpawnTimer = this.time.addEvent({
      delay: diff.birdDelay,
      loop: true,
      callback: () => {
        if (this.levelCompleted || !this.player || !this.player.active) return;
        // Não spawna pássaros durante a luta final contra o Boss
        if (this.boss && this.boss.engaged) return;
        this.spawnHorizontalBird();
        if (diff.birdDouble > 0 && Math.random() < diff.birdDouble) {
          this.time.delayedCall(420, () => {
            if (!this.levelCompleted && this.player && this.player.active && !(this.boss && this.boss.engaged)) {
              this.spawnHorizontalBird();
            }
          });
        }
      },
    });
  }

  spawnHorizontalBird() {
    // Regras de espécie por fase:
    // Fase 1 (Guaratuba): apenas gaivota | Fase 5 (Foz): apenas tucano | Demais: andorinha, sabiá ou pardal
    let species = "andorinha";
    let scale = 0.52;
    if (this.level.id === 1) {
      species = "gaivota";
      scale = 0.62;
    } else if (this.level.id === 5) {
      species = "tucano";
      scale = 0.64;
    } else {
      species = Phaser.Utils.Array.GetRandom(["andorinha", "sabia", "pardal"]);
      scale = species === "pardal" ? 0.50 : 0.54;
    }

    const cam = this.cameras.main;
    const spawnX = cam.scrollX + cam.width + 48;
    const targetY = Phaser.Math.Clamp(
      this.player.y + Phaser.Math.Between(-55, 10),
      180,
      420
    );

    // Pequeno aviso na borda direita (0.42s) antes do pássaro cortar a tela
    const warn = this.add
      .text(cam.width - 26, targetY, "⚠️", { fontSize: "20px" })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(32);

    this.tweens.add({
      targets: warn,
      alpha: 0.2,
      duration: 130,
      yoyo: true,
      repeat: 2,
      onComplete: () => {
        warn.destroy();
        if (this.levelCompleted || !this.scene.isActive()) return;

        const bird = this.birds.create(spawnX, targetY, `bird_${species}`, 0);
        if (!bird) return;

        bird.setScale(scale);
        bird.setDepth(16);
        bird.body.setAllowGravity(false);
        // Hitbox justa ao corpo do pássaro (não às pontas das asas) para pulos justos!
        bird.body.setSize(46, 34);
        bird.body.setOffset(25, 31);

        const speed = Phaser.Math.Between(265, 325);
        bird.setVelocityX(-speed);
        if (this.anims.exists(`fly_${species}`)) {
          bird.play(`fly_${species}`);
        }
      },
    });
  }

  createWeatherEffects() {
    if (this.level.clima.tipo === "chuva") {
      this.weatherEmitter = this.add.particles(0, 0, "raindrop", {
        x: { min: -50, max: 1050 },
        y: -20,
        lifespan: 900,
        speedY: { min: 480, max: 680 },
        speedX: { min: -120, max: -80 },
        quantity: 4,
        alpha: { start: 0.6, end: 0.15 },
      });
      this.weatherEmitter.setScrollFactor(0);
      this.weatherEmitter.setDepth(40);
    } else if (this.level.clima.tipo === "vento") {
      this.weatherEmitter = this.add.particles(0, 0, "windstreak", {
        x: 990,
        y: { min: 30, max: 460 },
        lifespan: 1200,
        speedX: { min: -760, max: -520 },
        speedY: { min: -15, max: 15 },
        quantity: 1,
        frequency: 95,
        alpha: { start: 0.55, end: 0 },
      });
      this.weatherEmitter.setScrollFactor(0);
      this.weatherEmitter.setDepth(40);
    }

    // Camada extra de tempestade do El Niño (25% a 75% da fase)
    this.elNinoOverlay = this.add
      .rectangle(0, 0, 960, 540, 0x1a0b2e, 0)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(36);

    this.elNinoWindEmitter = this.add.particles(0, 0, "windstreak", {
      x: 990,
      y: { min: 25, max: 465 },
      lifespan: 850,
      speedX: { min: -1050, max: -760 },
      speedY: { min: 35, max: 95 },
      quantity: 2,
      frequency: 55,
      tint: 0xffe49e,
      alpha: { start: 0.75, end: 0 },
      emitting: false,
    });
    this.elNinoWindEmitter.setScrollFactor(0);
    this.elNinoWindEmitter.setDepth(41);

    this.elNinoRainEmitter = this.add.particles(0, 0, "raindrop", {
      x: { min: 0, max: 1200 },
      y: -20,
      lifespan: 650,
      speedY: { min: 650, max: 850 },
      speedX: { min: -460, max: -340 },
      quantity: 5,
      alpha: { start: 0.72, end: 0.15 },
      emitting: false,
    });
    this.elNinoRainEmitter.setScrollFactor(0);
    this.elNinoRainEmitter.setDepth(41);

    // Tempestade com Raios (Fases 3 e 5): aviso visual antes de o raio cair!
    if (this.level.clima.raios) {
      this.lightningTimer = this.time.addEvent({
        delay: getDifficultyData().lightningDelay,
        loop: true,
        callback: () => {
          if (this.levelCompleted || !this.player || !this.player.active) return;
          const strikeX = Phaser.Math.Clamp(
            this.player.x + Phaser.Math.Between(-90, 140),
            240,
            this.level.worldWidth - 160
          );
          this.triggerLightningStrike(strikeX);
        },
      });
    }
  }

  triggerLightningStrike(x) {
    // Aviso visual antes do raio cair
    const warn = this.add
      .text(x, 120, "⚠️⚡", { fontSize: "28px" })
      .setOrigin(0.5)
      .setDepth(32);
    const guide = this.add
      .rectangle(x, 295, 36, 355, 0xffe066, 0.18)
      .setDepth(31);

    this.tweens.add({
      targets: [warn, guide],
      alpha: 0.05,
      duration: 150,
      yoyo: true,
      repeat: 3,
      onComplete: () => {
        warn.destroy();
        guide.destroy();
        if (this.levelCompleted || !this.scene.isActive()) return;

        // Clarão e raio caindo!
        const bolt = this.add
          .rectangle(x, 240, 22, 465, 0xfff899, 0.95)
          .setStrokeStyle(4, 0x38e8ff)
          .setDepth(33);
        this.cameras.main.flash(110, 220, 240, 255);
        this.spawnSparkBurst(x, 465, 0xffe066, 16);
        SoundFX.hitEnemy();

        if (this.player && Math.abs(this.player.x - x) < 38) {
          this.damagePlayer(1, this.player.x < x ? -180 : 180);
        }

        this.time.delayedCall(180, () => bolt.destroy());
      },
    });
  }

  setupCollisions() {
    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.collider(this.enemies, this.platforms);

    this.physics.add.overlap(this.player, this.checkpoints, (_, cpSprite) => {
      if (cpSprite.activated) return;
      cpSprite.activated = true;
      cpSprite.clearTint();
      if (cpSprite.led) cpSprite.led.setFillStyle(0x2dff8f);
      if (cpSprite.halo) {
        this.tweens.add({ targets: cpSprite.halo, alpha: 0.35, duration: 400 });
      }

      const data = cpSprite.checkpointData;
      this.activatedCheckpoints.add(data.id);
      this.respawnPoint = { x: data.x, y: data.y - 70 };
      this.player.healFull();

      SoundFX.checkpoint();
      this.spawnSparkBurst(cpSprite.x, cpSprite.y - 24, 0xffe066, 22);
      this.lightUpSector(data.setorFim);

      const pct = Math.round(
        (this.activatedCheckpoints.size / (this.level.checkpoints.length + 1)) * 100
      );
      this.addScore(150);
      this.events.emit("checkpoint-activated", {
        label: data.label,
        energyPct: pct,
      });
    });

    this.physics.add.overlap(this.player, this.hazards, () => {
      this.damagePlayer(1, -this.player.facing * 200);
    });

    this.physics.add.overlap(this.player, this.enemies, (_, enemy) => {
      const dir = this.player.x < enemy.x ? -220 : 220;
      this.damagePlayer(1, dir);
    });

    // Colisão com pássaros voando na horizontal (pode desviar pulando ou afugentar com Ctrl!)
    this.physics.add.overlap(this.player, this.birds, (_, bird) => {
      if (!bird || !bird.active) return;
      bird.destroy();
      this.damagePlayer(1, -220);
    });

    this.physics.add.overlap(this.player.projectiles, this.birds, (bolt, bird) => {
      if (!bolt || !bolt.active || !bird || !bird.active) return;
      bolt.destroy();
      this.spawnSparkBurst(bird.x, bird.y, 0xffe066, 10);
      SoundFX.hitEnemy();
      this.addScore(80);
      bird.destroy();
    });

    this.physics.add.overlap(this.player.projectiles, this.enemies, (bolt, enemy) => {
      if (!bolt || !bolt.active) return;
      bolt.destroy();
      if (enemy.hit(1)) {
        this.addScore(100);
      }
    });

    // No Phaser 3, ao colidir Sprite com Group, o Sprite sempre vem primeiro no callback
    this.physics.add.overlap(this.boss, this.player.projectiles, (boss, bolt) => {
      if (!bolt || !bolt.active) return;
      bolt.destroy();
      const defeated = boss.hit(1);
      if (defeated) {
        this.addScore(500);
        this.onLevelVictory();
      }
    });

    this.physics.add.overlap(this.player, this.boss, () => {
      if (!this.boss.defeated) {
        this.damagePlayer(1, -260);
      }
    });
    this.physics.add.overlap(this.player, this.boss.orbs, (_, orb) => {
      if (!orb || !orb.active) return;
      orb.destroy();
      this.damagePlayer(1, -220);
    });
  }

  damagePlayer(amount, knockbackX) {
    const damaged = this.player.takeDamage(amount, knockbackX, this.time.now);
    if (damaged && this.player.hp <= 0) {
      this.respawnAtCheckpoint();
    }
  }

  addScore(points) {
    this.phaseScore = Math.max(0, this.phaseScore + points);
    this.events.emit("score-changed", this.phaseScore);
  }

  respawnAtCheckpoint() {
    this.cameras.main.flash(220, 255, 80, 80);
    if (this.boss && this.boss.orbs) {
      this.boss.orbs.clear(true, true);
    }
    // Perdeu e voltou de checkpoint -> zera os pontos da fase atual
    this.phaseScore = 0;
    this.phaseStartTime = this.time.now;
    this.events.emit("score-changed", 0);
    this.player.setPosition(this.respawnPoint.x, this.respawnPoint.y);
    this.player.setVelocity(0, 0);
    this.player.healFull();
  }

  spawnSparkBurst(x, y, color = 0xffd84d, count = 12) {
    const emitter = this.add.particles(x, y, "spark", {
      speed: { min: 60, max: 220 },
      scale: { start: 1, end: 0 },
      lifespan: 380,
      tint: color,
      emitting: false,
    });
    emitter.setDepth(30);
    emitter.explode(count);
    this.time.delayedCall(450, () => emitter.destroy());
  }

  onLevelVictory() {
    if (this.levelCompleted) return;
    this.levelCompleted = true;

    Progress.markCompleted(this.level.id);
    SoundFX.victory();
    this.lightUpSector(this.level.worldWidth + 200);
    if (this.weatherEmitter) this.weatherEmitter.stop();
    if (this.elNinoWindEmitter) this.elNinoWindEmitter.stop();
    if (this.elNinoRainEmitter) this.elNinoRainEmitter.stop();
    if (this.lightningTimer) this.lightningTimer.remove(false);
    if (this.birdSpawnTimer) this.birdSpawnTimer.remove(false);

    // Calcula pontuação final da fase: pontos acumulados + bônus de tempo + bônus de saúde
    const elapsedSec = Math.max(0, (this.time.now - this.phaseStartTime) / 1000);
    const timeBonus = Math.max(0, Math.round(1500 - elapsedSec * 12));
    const hpBonus = this.player.hp * 200;
    const finalStageScore = this.phaseScore + timeBonus + hpBonus;
    this.phaseScore = finalStageScore;
    saveStageScore(this.level.id, finalStageScore);
    this.events.emit("score-changed", finalStageScore);

    // Fase 5 (Foz do Iguaçu) -> Tela de Triunfo Final com Ranking Top 10!
    if (this.level.id === 5) {
      const totalScore = getTotalCampaignScore();
      const charName = getCharacterData().nome;
      const { entry } = addRankingEntry(totalScore, charName);
      this.time.delayedCall(900, () => {
        this.scene.stop("UIScene");
        this.scene.start("VictoryScene", {
          totalScore,
          entryId: entry.id,
          characterName: charName,
        });
      });
      return;
    }

    this.events.emit("level-victory", {
      nome: this.level.nome,
      energyPct: 100,
      stageScore: finalStageScore,
    });
  }

  updateElNinoZone() {
    if (this.levelCompleted) return;
    const inside =
      this.player.x >= this.elNinoStartX && this.player.x <= this.elNinoEndX;

    if (inside !== this.elNinoActive) {
      this.elNinoActive = inside;
      this.player.elNinoActive = inside;

      if (inside) {
        SoundFX.elNinoAlert();
        this.cameras.main.flash(180, 255, 190, 90);
        this.cameras.main.shake(260, 0.006);
        this.elNinoWindEmitter.start();
        this.elNinoRainEmitter.start();
        this.tweens.add({
          targets: this.elNinoOverlay,
          alpha: 0.24,
          duration: 450,
        });
      } else {
        this.elNinoWindEmitter.stop();
        this.elNinoRainEmitter.stop();
        this.tweens.add({
          targets: this.elNinoOverlay,
          alpha: 0,
          duration: 500,
        });
      }

      this.events.emit("el-nino-state", {
        active: inside,
        passed: this.player.x > this.elNinoEndX,
      });
    }
  }

  drawWireSpan(span) {
    const { p1, p2, gfx, repaired } = span;
    gfx.clear();

    if (repaired) {
      // Cabo inteiro religado em curva suave entre os dois postes
      const midX = (p1.x + p2.x) / 2;
      const midY = Math.max(p1.y, p2.y) + 34;
      const curve = new Phaser.Curves.QuadraticBezier(
        new Phaser.Math.Vector2(p1.x, p1.y + 4),
        new Phaser.Math.Vector2(midX, midY),
        new Phaser.Math.Vector2(p2.x, p2.y + 4)
      );
      gfx.lineStyle(2.5, 0x162233, 0.88);
      curve.draw(gfx, 18);
    } else {
      // Cabo rompido: duas pontas curtas penduradas para baixo
      const leftDrop = new Phaser.Curves.QuadraticBezier(
        new Phaser.Math.Vector2(p1.x, p1.y + 4),
        new Phaser.Math.Vector2(p1.x + 26, p1.y + 38),
        new Phaser.Math.Vector2(p1.x + 36, p1.y + 68)
      );
      const rightDrop = new Phaser.Curves.QuadraticBezier(
        new Phaser.Math.Vector2(p2.x, p2.y + 4),
        new Phaser.Math.Vector2(p2.x - 26, p2.y + 38),
        new Phaser.Math.Vector2(p2.x - 36, p2.y + 68)
      );
      gfx.lineStyle(2, 0x162233, 0.78);
      leftDrop.draw(gfx, 10);
      rightDrop.draw(gfx, 10);
    }
  }

  updateWireSpans() {
    if (!this.wireSpans || !this.player) return;
    for (const span of this.wireSpans) {
      if (!span.repaired && this.player.x >= span.p2.x - 10) {
        span.repaired = true;
        this.drawWireSpan(span);
        const midX = (span.p1.x + span.p2.x) / 2;
        const midY = Math.max(span.p1.y, span.p2.y) + 22;
        this.spawnSparkBurst(midX, midY, 0xffe066, 5);
      }
    }
  }

  update(time) {
    this.handleLadderInteraction();
    this.player.update(time);
    this.updateWireSpans();
    this.updateElNinoZone();

    // Paralaxe nos 2 fundos (para crossfade suave entre cenários)
    const scrollOffset = this.cameras.main.scrollX * 0.32;
    if (this.bgPrimary) this.bgPrimary.tilePositionX = scrollOffset;
    if (this.bgSecondary) this.bgSecondary.tilePositionX = scrollOffset;
    this.updateBackgroundZone();

    if (this.player.y > this.level.worldHeight + 40) {
      this.respawnAtCheckpoint();
    }

    this.enemies.getChildren().slice().forEach((enemy) => {
      if (enemy && enemy.active) enemy.update(time);
    });

    // Limpar pássaros que já atravessaram toda a tela pela esquerda
    const camLeft = this.cameras.main.scrollX - 90;
    this.birds.getChildren().slice().forEach((bird) => {
      if (bird && bird.active && bird.x < camLeft) {
        bird.destroy();
      }
    });

    if (!this.boss.engaged && this.player.x >= this.level.boss.triggerX) {
      this.boss.engage(time);
    }
    this.boss.update(time, this.player);
  }
}
