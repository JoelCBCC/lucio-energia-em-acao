// Dados da Fase 1: fácil de editar ou duplicar para criar novas fases
export const FASE_1 = {
  id: 1,
  nome: "Fase 1 — Bairro Centro",
  subtitulo: "Chuva Leve • Piso Escorregadio",
  worldWidth: 3600,
  worldHeight: 540,
  clima: {
    tipo: "chuva", // "chuva", "vento", "tempestade"
    intensidade: 1,
    pisoEscorregadio: true, // reduz atrito horizontal (inércia estilo fases de chuva/gelo)
    ventoX: 0,
  },
  spawn: { x: 110, y: 380 },

  // Segmentos de chão (x, largura). Espaços entre eles criam buracos/valas!
  groundSegments: [
    { x: 0, width: 760 },
    { x: 860, width: 680 },
    { x: 1660, width: 720 },
    { x: 2500, width: 1100 }, // inclui a arena do Boss
  ],

  // Plataformas elevadas (plataformas de manutenção, andaimes, transformadores)
  platforms: [
    { x: 350, y: 375, width: 150 },
    { x: 580, y: 310, width: 140 },
    { x: 785, y: 385, width: 90 }, // ponte sobre a vala 1
    { x: 1050, y: 355, width: 170 },
    { x: 1300, y: 280, width: 160 },
    { x: 1580, y: 375, width: 100 }, // ponte sobre a vala 2
    { x: 1860, y: 350, width: 170 },
    { x: 2120, y: 275, width: 160 },
    { x: 2420, y: 375, width: 100 }, // ponte sobre a vala 3
    // Plataformas da arena do Boss para desviar de descargas
    { x: 2820, y: 365, width: 130 },
    { x: 3060, y: 300, width: 140 },
  ],

  // Checkpoints (Religadores de Rede): acendem a iluminação daquele setor!
  checkpoints: [
    { id: 1, x: 670, y: 460, label: "Religador Setor A", setorFim: 1150 },
    { id: 2, x: 1470, y: 460, label: "Religador Setor B", setorFim: 2050 },
    { id: 3, x: 2310, y: 460, label: "Subestação Norte", setorFim: 2720 },
  ],

  // Poças energizadas no chão
  hazards: [
    { x: 1140, y: 466, width: 76 },
    { x: 1960, y: 466, width: 84 },
  ],

  // Inimigos comuns
  enemies: [
    { tipo: "curto", x: 500, y: 430, minX: 380, maxX: 620, speed: 95 },
    { tipo: "drone", x: 1180, y: 245, minX: 1000, maxX: 1400, speed: 115 },
    { tipo: "curto", x: 1820, y: 430, minX: 1700, maxX: 1920, speed: 110 },
    { tipo: "drone", x: 2180, y: 215, minX: 1980, maxX: 2340, speed: 125 },
  ],

  // Arena e Boss Final da Fase
  boss: {
    nome: "TRANSFORMADOR EM SOBRECARGA",
    triggerX: 2680,
    arenaMinX: 2620,
    x: 3360,
    y: 388,
    maxHp: 10,
  },
};
