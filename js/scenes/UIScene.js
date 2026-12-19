export class UIScene extends Phaser.Scene {
  constructor() {
    super("UIScene");
  }

  drawCartoonPanel(x, y, w, h, opts = {}) {
    const {
      originX = 0,
      originY = 0,
      radius = 12,
      fill = 0x0b1930,
      fillAlpha = 0.86,
      borderColor = 0xffc400,
      borderAlpha = 0.85,
      depth = 0,
    } = opts;

    const left = x - w * originX;
    const top = y - h * originY;
    const g = this.add.graphics().setDepth(depth);

    // Sombra suave cartoon
    g.fillStyle(0x040914, 0.5);
    g.fillRoundedRect(left + 2, top + 3, w, h, radius);

    // Fundo principal
    g.fillStyle(fill, fillAlpha);
    g.fillRoundedRect(left, top, w, h, radius);

    // Brilho sutil no topo
    g.fillStyle(0xffffff, 0.10);
    g.fillRoundedRect(left + 3, top + 2, w - 6, Math.min(12, h * 0.25), Math.max(4, radius - 3));

    // Contorno externo escuro + borda interna colorida
    g.lineStyle(3, 0x050b17, 0.95);
    g.strokeRoundedRect(left, top, w, h, radius);
    g.lineStyle(1.8, borderColor, borderAlpha);
    g.strokeRoundedRect(left + 1.5, top + 1.5, w - 3, h - 3, Math.max(4, radius - 1));

    return g;
  }

  preload() {
    const kit = [
      "hud_vida_0",
      "hud_vida_1",
      "hud_vida_2",
      "hud_vida_3",
      "hud_vida_4",
      "hud_vida_5",
      "hud_energia_0",
      "hud_energia_25",
      "hud_energia_50",
      "hud_energia_75",
      "hud_energia_100",
      "hud_pontos_clean",
      "panel_modal_clean",
      "boss_bar_frame",
      "elnino_badge",
      "btn_reiniciar",
      "btn_voltar_normal",
      "btn_voltar_hover",
      "btn_voltar_down",
    ];
    kit.forEach((k) => {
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
  }

  create() {
    const gameScene = this.scene.get("GameScene");

    // 1. HUD Superior Esquerda: Placa real VIDA / EPI (estados 0..5) + Placa PONTOS (Fredoka + Nunito)
    this.vidaImg = this.add.image(14, 10, "ui_hud_vida_5").setOrigin(0, 0).setScale(0.68);

    this.add.image(14, 96, "ui_hud_pontos_clean").setOrigin(0, 0).setScale(0.72);
    this.scoreText = this.add
      .text(106, 134, "0", {
        fontFamily: "Fredoka, Nunito, system-ui, sans-serif",
        fontSize: "20px",
        fontStyle: "bold",
        color: "#ffd84d",
        stroke: "#2b1a08",
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    // Atalhos de teclado (M = Mapa, P / ESC = Pause) sem cápsulas poluindo o topo
    this.isPaused = false;
    this.pauseOverlay = null;
    this.input.keyboard.on("keydown-P", () => this.togglePause(gameScene));
    this.input.keyboard.on("keydown-ESC", () => this.togglePause(gameScene));

    // 2. HUD Superior Direita: Placa real ENERGIA (estados 0/25/50/75/100) + Clima discreto
    this.energiaImg = this.add.image(946, 10, "ui_hud_energia_0").setOrigin(1, 0).setScale(0.68);

    this.energyText = this.add
      .text(916, 76, "0%", {
        fontFamily: "Fredoka, Nunito, system-ui, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#52ff9a",
        stroke: "#071124",
        strokeThickness: 4,
      })
      .setOrigin(1, 0);

    this.weatherText = this.add
      .text(938, 102, "🌧️ Chuva Litorânea", {
        fontFamily: "Nunito, system-ui, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#c8e4ff",
        stroke: "#071124",
        strokeThickness: 4,
      })
      .setOrigin(1, 0);

    // Banner central de avisos
    this.bannerText = this.add
      .text(480, 125, "", {
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "22px",
        fontStyle: "bold",
        color: "#ffe066",
        stroke: "#071124",
        strokeThickness: 6,
        align: "center",
      })
      .setOrigin(0.5)
      .setAlpha(0);

    // Indicador persistente de alerta do El Niño com arte dedicada no centro do topo
    this.elNinoBadge = this.add.container(480, 44).setVisible(false);
    const elArt = this.add.image(0, 0, "ui_elnino_badge").setScale(0.84);
    this.elNinoBadgeText = this.add
      .text(42, 0, "EL NIÑO\nVENTO FORTE", {
        fontFamily: "Fredoka, Nunito, system-ui, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#ffe8a3",
        stroke: "#2b0505",
        strokeThickness: 4,
        align: "center",
      })
      .setOrigin(0.5);
    this.elNinoBadge.add([elArt, this.elNinoBadgeText]);

    // Barra de vida do Boss com moldura industrial cartoon (compacta na faixa inferior)
    this.bossContainer = this.add.container(480, 510).setVisible(false);
    this.bossMaxBarW = 244;
    const bossFrame = this.add.image(0, 0, "ui_boss_bar_frame").setScale(0.72);
    this.bossBarFill = this.add
      .rectangle(-97, 0, this.bossMaxBarW, 20, 0xff3b3b)
      .setOrigin(0, 0.5);
    this.bossLabel = this.add
      .text(0, -37, "⚠️ TRANSFORMADOR EM SOBRECARGA", {
        fontFamily: "Fredoka, Nunito, system-ui, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#ff9b9b",
        stroke: "#071124",
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    this.bossContainer.add([bossFrame, this.bossBarFill, this.bossLabel]);

    // Listeners limpos (remove antigos se a cena reiniciar)
    gameScene.events.off("level-init");
    gameScene.events.off("player-hp-changed");
    gameScene.events.off("checkpoint-activated");
    gameScene.events.off("boss-engaged");
    gameScene.events.off("boss-hp-changed");
    gameScene.events.off("level-victory");
    gameScene.events.off("el-nino-state");
    gameScene.events.off("score-changed");
    gameScene.events.off("ladder-nearby");

    gameScene.events.on("level-init", (data) => {
      const icon =
        data.climaTipo === "raios" ? "⛈️" : data.climaTipo === "vento" ? "💨" : "🌧️";
      this.weatherText.setText(`${icon} ${data.subtitulo}`);
      this.updateHp(data.hp, data.maxHp);
      this.scoreText.setText(`${data.score || 0}`);
      this.updateEnergyBar(data.energyPct || 0);
      this.bossContainer.setVisible(false);
      this.elNinoBadge.setVisible(false);
      this.tweens.killTweensOf(this.elNinoBadge);
      if (this.victoryOverlay) {
        this.victoryOverlay.destroy();
        this.victoryOverlay = null;
      }
    });

    gameScene.events.on("el-nino-state", ({ active, passed }) => {
      if (active) {
        this.elNinoBadge.setVisible(true).setAlpha(1);
        this.tweens.killTweensOf(this.elNinoBadge);
        this.tweens.add({
          targets: this.elNinoBadge,
          alpha: 0.65,
          duration: 420,
          yoyo: true,
          repeat: -1,
        });
        this.showElNinoComboBanner();
      } else {
        this.tweens.killTweensOf(this.elNinoBadge);
        this.elNinoBadge.setVisible(false);
        if (passed) {
          this.showBanner("🌤️ Zona do El Niño superada!\nSiga firme até o fim da fase!");
        }
      }
    });

    gameScene.events.on("player-hp-changed", (hp, maxHp) => {
      this.updateHp(hp, maxHp);
    });

    gameScene.events.on("score-changed", (score) => {
      this.scoreText.setText(`${score}`);
    });

    gameScene.events.on("checkpoint-activated", ({ label, energyPct }) => {
      this.updateEnergyBar(energyPct);
      this.showBanner(`⚡ ${label} RELIGADO!\nEnergia restaurada: ${energyPct}%`);
    });

    gameScene.events.on("boss-engaged", ({ nome, hp, maxHp }) => {
      this.bossLabel.setText(`⚠️ ${nome}`);
      this.bossBarFill.width = this.bossMaxBarW * (hp / maxHp);
      this.bossContainer.setVisible(true);
      this.showBanner(`⚠️ ${nome}!\nUse CTRL para estabilizar a rede!`);
    });

    gameScene.events.on("boss-hp-changed", (hp, maxHp) => {
      this.bossBarFill.width = Math.max(0, this.bossMaxBarW * (hp / maxHp));
    });

    gameScene.events.on("level-victory", ({ nome, energyPct }) => {
      this.updateEnergyBar(energyPct);
      this.bossContainer.setVisible(false);
      this.showVictoryOverlay(nome, gameScene);
    });

    // Controles virtuais por toque (somente em dispositivos touch)
    if (this.sys.game.device.input.touch) {
      this.createTouchControls(gameScene);
    }
  }

  createTouchControls(gameScene) {
    const makeBtn = (x, y, radius, label, color = 0x102342) => {
      const bg = this.add
        .circle(x, y, radius, color, 0.55)
        .setStrokeStyle(2.5, 0xffffff, 0.7)
        .setInteractive({ useHandCursor: true })
        .setDepth(45);
      const txt = this.add
        .text(x, y, label, {
          fontFamily: "Segoe UI, sans-serif",
          fontSize: "24px",
          fontStyle: "bold",
          color: "#ffffff",
        })
        .setOrigin(0.5)
        .setAlpha(0.9)
        .setDepth(46);
      return { bg, txt };
    };

    const leftBtn = makeBtn(76, 466, 36, "◀");
    const rightBtn = makeBtn(168, 466, 36, "▶");
    const shootBtn = makeBtn(782, 466, 36, "⚡", 0x1b3a6b);
    const jumpBtn = makeBtn(880, 456, 42, "⤴", 0x264b18);
    const climbBtn = makeBtn(880, 362, 34, "↑", 0x6b4b10);
    climbBtn.bg.setVisible(false);
    climbBtn.txt.setVisible(false);

    const bindHold = (btn, onDown, onUp) => {
      btn.bg.on("pointerdown", () => {
        btn.bg.setAlpha(0.9);
        onDown();
      });
      btn.bg.on("pointerup", () => {
        btn.bg.setAlpha(0.55);
        onUp();
      });
      btn.bg.on("pointerout", () => {
        btn.bg.setAlpha(0.55);
        onUp();
      });
    };

    bindHold(
      leftBtn,
      () => {
        if (gameScene.player) gameScene.player.touch.left = true;
      },
      () => {
        if (gameScene.player) gameScene.player.touch.left = false;
      }
    );

    bindHold(
      rightBtn,
      () => {
        if (gameScene.player) gameScene.player.touch.right = true;
      },
      () => {
        if (gameScene.player) gameScene.player.touch.right = false;
      }
    );

    bindHold(
      jumpBtn,
      () => {
        if (gameScene.player) {
          gameScene.player.touch.jumpDown = true;
          gameScene.player.touch.jumpJustPressed = true;
        }
      },
      () => {
        if (gameScene.player) gameScene.player.touch.jumpDown = false;
      }
    );

    bindHold(
      climbBtn,
      () => {
        if (gameScene.player) gameScene.player.touch.up = true;
      },
      () => {
        if (gameScene.player) gameScene.player.touch.up = false;
      }
    );

    shootBtn.bg.on("pointerdown", () => {
      shootBtn.bg.setAlpha(0.9);
      if (gameScene.player) gameScene.player.touch.shootJustPressed = true;
    });
    shootBtn.bg.on("pointerup", () => shootBtn.bg.setAlpha(0.55));
    shootBtn.bg.on("pointerout", () => shootBtn.bg.setAlpha(0.55));

    gameScene.events.on("ladder-nearby", (visible) => {
      climbBtn.bg.setVisible(visible);
      climbBtn.txt.setVisible(visible);
    });
  }

  updateHp(hp, maxHp) {
    const clamped = Phaser.Math.Clamp(Math.round(hp), 0, 5);
    if (this.vidaImg && this.textures.exists(`ui_hud_vida_${clamped}`)) {
      this.vidaImg.setTexture(`ui_hud_vida_${clamped}`);
    }
  }

  updateEnergyBar(pct) {
    const clamped = Phaser.Math.Clamp(pct, 0, 100);
    const step = Math.round(clamped / 25) * 25;
    if (this.energiaImg && this.textures.exists(`ui_hud_energia_${step}`)) {
      this.energiaImg.setTexture(`ui_hud_energia_${step}`);
    }
    if (this.energyText) {
      this.energyText.setText(`${clamped}%`);
    }
  }

  showElNinoComboBanner() {
    // Anúncio estilo combo de jogo de luta (Street Fighter / MvC): entra em impacto cruzado!
    const container = this.add.container(480, 175).setDepth(70);

    const slashBg = this.add.graphics();
    slashBg.fillStyle(0x050b17, 0.72);
    slashBg.fillRoundedRect(-300, -40, 608, 84, 10);
    slashBg.fillStyle(0xa81818, 0.94);
    slashBg.fillRoundedRect(-304, -44, 608, 84, 10);
    slashBg.lineStyle(3, 0xffd84d, 1);
    slashBg.strokeRoundedRect(-304, -44, 608, 84, 10);
    slashBg.setAngle(-3);

    const mainTxt = this.add
      .text(-520, -12, "⚡ EL NIÑO ATIVADO! ⚡", {
        fontFamily: "system-ui, -apple-system, Roboto, sans-serif",
        fontSize: "34px",
        fontStyle: "bold",
        color: "#ffe65c",
        stroke: "#2b0505",
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setAngle(-3)
      .setScale(1.35);

    const subTxt = this.add
      .text(520, 22, "TEMPESTADE EXTREMA • VENTO CONTRA ◄◄◄", {
        fontFamily: "system-ui, -apple-system, Roboto, sans-serif",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#2b0505",
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setAngle(-3);

    container.add([slashBg, mainTxt, subTxt]);
    slashBg.setScale(0.1, 1);

    // Faixa abre no centro + textos cruzam em impacto!
    this.tweens.add({
      targets: slashBg,
      scaleX: 1,
      duration: 180,
      ease: "Back.easeOut",
    });

    this.tweens.add({
      targets: mainTxt,
      x: 0,
      scale: 1,
      duration: 240,
      ease: "Back.easeOut",
    });

    this.tweens.add({
      targets: subTxt,
      x: 0,
      duration: 260,
      ease: "Back.easeOut",
    });

    // Sai deslizando após 1.8s
    this.time.delayedCall(1850, () => {
      if (!container.active) return;
      this.tweens.add({
        targets: container,
        x: -540,
        alpha: 0,
        duration: 280,
        ease: "Cubic.easeIn",
        onComplete: () => container.destroy(),
      });
    });
  }

  showBanner(message) {
    this.bannerText.setText(message).setAlpha(1).setY(125);
    this.tweens.killTweensOf(this.bannerText);
    this.tweens.add({
      targets: this.bannerText,
      alpha: 0,
      y: 105,
      delay: 1900,
      duration: 600,
    });
  }

  showVictoryOverlay(nomeFase, gameScene) {
    const container = this.add.container(480, 270).setDepth(75);
    const dim = this.add.rectangle(0, 0, 960, 540, 0x050e1f, 0.72).setInteractive();
    const modal = this.add.image(0, 0, "ui_panel_modal_clean").setScale(0.92);

    const title = this.add
      .text(0, -148, "FASE CONCLUÍDA!", {
        fontFamily: "Fredoka, Nunito, system-ui, sans-serif",
        fontSize: "21px",
        fontStyle: "bold",
        color: "#ffd84d",
        stroke: "#071124",
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    const sub = this.add
      .text(0, -34, `${nomeFase}\nEnergia 100% restabelecida!`, {
        fontFamily: "Nunito, system-ui, sans-serif",
        fontSize: "19px",
        fontStyle: "bold",
        color: "#ffffff",
        align: "center",
      })
      .setOrigin(0.5);

    const nextBtn = this.add
      .image(0, 74, "btn_mapa_normal")
      .setScale(0.88)
      .setInteractive({ useHandCursor: true });

    nextBtn.on("pointerover", () => nextBtn.setTexture("btn_mapa_hover").setScale(0.92));
    nextBtn.on("pointerout", () => nextBtn.setTexture("btn_mapa_normal").setScale(0.88));
    nextBtn.on("pointerdown", () => {
      nextBtn.setTexture("btn_mapa_down").setScale(0.85);
      gameScene.returnToWorldMap();
    });

    const replayBtn = this.add
      .image(0, 134, "ui_btn_reiniciar")
      .setScale(0.86)
      .setInteractive({ useHandCursor: true });

    replayBtn.on("pointerover", () => replayBtn.setScale(0.91));
    replayBtn.on("pointerout", () => replayBtn.setScale(0.86));
    replayBtn.on("pointerdown", () => {
      gameScene.scene.restart({ levelData: gameScene.level });
    });

    container.add([dim, modal, title, sub, nextBtn, replayBtn]);
    this.victoryOverlay = container;
  }

  togglePause(gameScene) {
    if (this.victoryOverlay || gameScene.levelCompleted) return;

    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      gameScene.scene.pause();
      this.showPauseOverlay(gameScene);
    } else {
      gameScene.scene.resume();
      if (this.pauseOverlay) {
        this.pauseOverlay.destroy();
        this.pauseOverlay = null;
      }
    }
  }

  showPauseOverlay(gameScene) {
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
      this.togglePause(gameScene);
    });

    const btn2 = this.add
      .image(0, 32, "ui_btn_reiniciar")
      .setScale(1.0)
      .setInteractive({ useHandCursor: true });
    btn2.on("pointerover", () => btn2.setScale(1.05));
    btn2.on("pointerout", () => btn2.setScale(1.0));
    btn2.on("pointerdown", () => {
      this.togglePause(gameScene);
      gameScene.scene.restart({ levelData: gameScene.level });
    });

    const btn3 = this.add
      .image(0, 108, "ui_btn_voltar_normal")
      .setScale(0.96)
      .setInteractive({ useHandCursor: true });
    btn3.on("pointerover", () => btn3.setTexture("ui_btn_voltar_hover").setScale(1.0));
    btn3.on("pointerout", () => btn3.setTexture("ui_btn_voltar_normal").setScale(0.96));
    btn3.on("pointerdown", () => {
      btn3.setTexture("ui_btn_voltar_down").setScale(0.93);
      this.togglePause(gameScene);
      gameScene.returnToWorldMap();
    });

    container.add([dim, modal, title, btn1, btn2, btn3]);
    this.pauseOverlay = container;
  }
}
