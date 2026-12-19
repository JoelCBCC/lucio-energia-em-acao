// Fase 2: Serra & Zona Rural — Ventania Forte
export const FASE_2 = {
  id: 2,
  nome: "Fase 2 — Serra & Zona Rural",
  subtitulo: "Ventania Forte • Rajadas no Ar",
  worldWidth: 3800,
  worldHeight: 540,
  tema: {
    ceuTopo: 0x0d2238,
    ceuBase: 0x244c6b,
    asfalto: 0x3b3026, // estrada de terra/cascalho rural
    calcaTopo: 0x5c8a3c, // grama no topo
    plataforma: 0x5a432e,
    plataformaBorda: 0xa9845c,
  },
  clima: {
    tipo: "vento",
    intensidade: 1,
    pisoEscorregadio: false,
    ventoX: -125, // empurra o personagem para trás, principalmente no ar!
  },
  spawn: { x: 110, y: 360 },

  groundSegments: [
    { x: 0, width: 640 },
    { x: 770, width: 520 },
    { x: 1430, width: 540 },
    { x: 2120, width: 520 },
    { x: 2770, width: 1030 }, // arena do Boss
  ],

  platforms: [
    { x: 340, y: 365, width: 140 },
    { x: 560, y: 295, width: 130 },
    { x: 705, y: 380, width: 105 },
    { x: 980, y: 345, width: 150 },
    { x: 1210, y: 270, width: 150 },
    { x: 1360, y: 370, width: 110 },
    { x: 1650, y: 340, width: 160 },
    { x: 1920, y: 265, width: 150 },
    { x: 2045, y: 375, width: 110 },
    { x: 2350, y: 335, width: 160 },
    { x: 2690, y: 370, width: 115 },
    // Arena do Boss
    { x: 3020, y: 355, width: 140 },
    { x: 3250, y: 285, width: 140 },
  ],

  checkpoints: [
    { id: 1, x: 560, y: 460, label: "Poste Serra Sul", setorFim: 1100 },
    { id: 2, x: 1520, y: 460, label: "Religador Fazenda", setorFim: 2050 },
    { id: 3, x: 2540, y: 460, label: "Torre Mirante", setorFim: 2900 },
  ],

  hazards: [
    { x: 1020, y: 466, width: 82 },
    { x: 1750, y: 466, width: 88 },
    { x: 2340, y: 466, width: 84 },
  ],

  enemies: [
    { tipo: "drone", x: 470, y: 250, minX: 300, maxX: 600, speed: 120 },
    { tipo: "curto", x: 920, y: 430, minX: 810, maxX: 1000, speed: 115 },
    { tipo: "drone", x: 1680, y: 225, minX: 1480, maxX: 1900, speed: 135 },
    { tipo: "curto", x: 2240, y: 430, minX: 2150, maxX: 2320, speed: 120 },
    { tipo: "drone", x: 2450, y: 210, minX: 2220, maxX: 2600, speed: 140 },
  ],

  boss: {
    nome: "TORRE DE ALTA TENSÃO INSTÁVEL",
    triggerX: 2900,
    arenaMinX: 2840,
    x: 3560,
    y: 388,
    maxHp: 14,
  },
};
