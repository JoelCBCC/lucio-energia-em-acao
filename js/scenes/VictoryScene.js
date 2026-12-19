import { SoundFX } from "../audio/SoundFX.js";
import { playMainMusic } from "../audio/MusicManager.js";
import { loadRanking } from "../state/Ranking.js";

export class VictoryScene extends Phaser.Scene {
  constructor() {
    super("VictoryScene");
  }

  init(data) {
    this.finalScore = (data && data.totalScore) || 0;
    this.entryId = data && data.entryId;
    this.characterName = (data && data.characterName) || "Lúcio";
  }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.fadeIn(480, 7, 16, 36);
    playMainMusic(this, 0.28, 1200);

    // Fundo festivo
    if (this.textures.exists("cataratas_bg")) {
      this.add.image(width / 2, height / 2, "cataratas_bg").setDisplaySize(width, height).setAlpha(0.28);
    }
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x061024, 0x061024, 0x0e2a4a, 0x0e2a4a, 0.88);
    bg.fillRect(0, 0, width, height);

    // Título de Triunfo Final
    this.add
      .text(width / 2, 40, "🏆 PARANÁ 100% ENERGIZADO! 🏆", {
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "34px",
        fontStyle: "bold",
        color: "#52ff9a",
        stroke: "#071126",
        strokeThickness: 7,
      })
      .setOrigin(0.5);

    this.add
      .text(
        width / 2,
        78,
        `Parabéns! ${this.characterName} concluiu a jornada • Sua Pontuação: ${this.finalScore.toLocaleString("pt-BR")} pts`,
        {
          fontFamily: "Segoe UI, sans-serif",
          fontSize: "16px",
          fontStyle: "bold",
          color: "#ffd84d",
        }
      )
      .setOrigin(0.5);

    // Painel do Ranking Top 10
    const panelW = 680;
    const panelH = 310;
    const panelY = 266;
    this.add
      .rectangle(width / 2, panelY, panelW, panelH, 0x09162e, 0.92)
      .setStrokeStyle(2, 0xffd84d);

    this.add
      .text(width / 2, panelY - 134, "RANKING TOP 10", {
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "17px",
        fontStyle: "bold",
        color: "#ffd84d",
      })
      .setOrigin(0.5);

    // Cabeçalho da tabela
    const colPos = width / 2 - 280;
    const colChar = width / 2 - 140;
    const colPts = width / 2 + 60;
    const colDate = width / 2 + 250;
    const headY = panelY - 104;

    const headStyle = {
      fontFamily: "Segoe UI, sans-serif",
      fontSize: "12px",
      fontStyle: "bold",
      color: "#8eb4e6",
    };
    this.add.text(colPos, headY, "#", headStyle).setOrigin(0.5);
    this.add.text(colChar, headY, "PERSONAGEM", headStyle).setOrigin(0.5);
    this.add.text(colPts, headY, "PONTUAÇÃO", headStyle).setOrigin(0.5);
    this.add.text(colDate, headY, "DATA", headStyle).setOrigin(0.5);

    const top10 = loadRanking();
    top10.forEach((item, idx) => {
      const ry = panelY - 78 + idx * 23;
      const isCurrent = this.entryId && item.id === this.entryId;

      if (isCurrent) {
        this.add.rectangle(width / 2, ry, panelW - 24, 21, 0x1e4620, 0.85);
      }

      const rowColor = isCurrent ? "#52ff9a" : idx === 0 ? "#ffd84d" : "#dceaff";
      const rowStyle = {
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "13px",
        fontStyle: isCurrent || idx === 0 ? "bold" : "normal",
        color: rowColor,
      };

      this.add.text(colPos, ry, `${idx + 1}º`, rowStyle).setOrigin(0.5);
      this.add.text(colChar, ry, item.character, rowStyle).setOrigin(0.5);
      this.add
        .text(colPts, ry, `${item.score.toLocaleString("pt-BR")} pts`, rowStyle)
        .setOrigin(0.5);
      this.add.text(colDate, ry, item.date, rowStyle).setOrigin(0.5);
    });

    // Aviso de Fase Bônus desbloqueada
    this.add
      .text(width / 2, 442, "★ FASE BÔNUS DESBLOQUEADA: Maringá (Enduro Noturno) já está liberada no Mapa!", {
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#e6b8ff",
      })
      .setOrigin(0.5);

    // Botão Ir para o Mapa
    const btn = this.add
      .rectangle(width / 2, 492, 310, 48, 0xffc400)
      .setStrokeStyle(2.5, 0xffffff)
      .setInteractive({ useHandCursor: true });

    const btnTxt = this.add
      .text(width / 2, 492, "🗺️  IR PARA O MAPA DO PARANÁ", {
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "17px",
        fontStyle: "bold",
        color: "#091324",
      })
      .setOrigin(0.5);

    const goMap = () => {
      SoundFX.checkpoint();
      this.scene.start("WorldMapScene");
    };

    btn.on("pointerover", () => {
      btn.setFillStyle(0xffe066).setScale(1.03);
      btnTxt.setScale(1.03);
    });
    btn.on("pointerout", () => {
      btn.setFillStyle(0xffc400).setScale(1);
      btnTxt.setScale(1);
    });
    btn.on("pointerdown", goMap);
    this.input.keyboard.once("keydown-ENTER", goMap);
  }
}
