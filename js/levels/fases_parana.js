// As 5 fases da jornada pelo Paraná: Litoral (Guaratuba) -> Curitiba -> Londrina -> Cascavel -> Foz do Iguaçu

export const FASE_1_GUARATUBA = {
  id: 1,
  nome: "Fase 1 — Guaratuba → Curitiba",
  subtitulo: "Chuva Litorânea • Piso Escorregadio",
  musica: {
    key: "bgm_guaratuba",
    path: "assets/audio/figaro-reggae-music-feel-the-vibe-in-here-217727.mp3",
  },
  worldWidth: 3600,
  worldHeight: 540,
  placaInicio: { x: 185, titulo: "GUARATUBA", sub: "LITORAL DO PARANÁ" },
  placaChegada: { x: 2465, titulo: "CURITIBA", sub: "CHEGANDO NA CAPITAL" },
  bgZones: [
    { startX: 0, key: "praia_bg" },
    { startX: 1850, key: "cidade_bg" },
  ],
  tema: {
    asfalto: 0x263242,
    calcaTopo: 0xd9c28c, // calçadão / areia no início
    estiloChao: "cidade",
  },
  clima: {
    tipo: "chuva",
    pisoEscorregadio: true,
    ventoX: 0,
    raios: false,
  },
  spawn: { x: 105, y: 360 },
  groundSegments: [
    { x: 0, width: 520 },
    { x: 1180, width: 380 },
    { x: 2220, width: 320 },
    { x: 2540, width: 1060 },
  ],
  // Postes interagíveis (sem distorção!): o Lúcio sobe pela escada nos postes altos e pula de cruzeta em cruzeta!
  platforms: [
    { x: 470, y: 260, width: 120 },
    { x: 655, y: 335, width: 120 },
    { x: 845, y: 290, width: 120 },
    { x: 1035, y: 335, width: 120 },
    { x: 1510, y: 260, width: 120 },
    { x: 1700, y: 335, width: 120 },
    { x: 1890, y: 285, width: 120 },
    { x: 2080, y: 335, width: 120 },
    // Postes na arena do Boss para desviar das descargas
    { x: 2820, y: 355, width: 120 },
    { x: 3040, y: 300, width: 120 },
  ],
  ladders: [
    { x: 438, topX: 470, topY: 260, bottomY: 472 },
    { x: 1478, topX: 1510, topY: 260, bottomY: 472 },
  ],
  checkpoints: [
    { id: 1, x: 1265, y: 460, label: "Paranaguá", setorFim: 1550 },
    { id: 2, x: 2310, y: 460, label: "Serra do Mar", setorFim: 2550 },
    { id: 3, x: 2650, y: 460, label: "São José dos Pinhais", setorFim: 2740 },
  ],
  hazards: [],
  enemies: [
    { tipo: "curto", x: 280, y: 430, minX: 210, maxX: 330, speed: 90 },
  ],
  boss: {
    nome: "TRANSFORMADOR DA SERRA",
    triggerX: 2680,
    x: 3360,
    y: 388,
    maxHp: 10,
  },
};

export const FASE_2_CURITIBA = {
  id: 2,
  nome: "Fase 2 — Curitiba → Londrina",
  subtitulo: "Ventania nos Campos • Rajadas no Ar",
  musica: {
    key: "bgm_curitiba",
    path: "assets/audio/the_mountain-city-joy-131405.mp3",
  },
  worldWidth: 3800,
  worldHeight: 540,
  placaInicio: { x: 185, titulo: "CURITIBA", sub: "SAÍDA • BR-376 NORTE" },
  placaChegada: { x: 2560, titulo: "LONDRINA", sub: "CHEGANDO NO NORTE DO PR" },
  bgZones: [
    { startX: 0, key: "cidade_bg" },
    { startX: 780, key: "fazenda_bg" },
    { startX: 2600, key: "cidade_bg" },
  ],
  tema: {
    asfalto: 0x3b3026,
    calcaTopo: 0x5c8a3c,
    estiloChao: "rural",
  },
  clima: {
    tipo: "vento",
    pisoEscorregadio: false,
    ventoX: -120,
    raios: false,
  },
  spawn: { x: 105, y: 360 },
  groundSegments: [
    { x: 0, width: 520 },
    { x: 1200, width: 380 },
    { x: 2280, width: 420 },
    { x: 2770, width: 1030 },
  ],
  platforms: [
    { x: 470, y: 260, width: 120 },
    { x: 665, y: 340, width: 120 },
    { x: 860, y: 290, width: 120 },
    { x: 1055, y: 335, width: 120 },
    { x: 1530, y: 260, width: 120 },
    { x: 1720, y: 340, width: 120 },
    { x: 1915, y: 285, width: 120 },
    { x: 2115, y: 335, width: 120 },
    { x: 3020, y: 355, width: 120 },
    { x: 3240, y: 295, width: 120 },
  ],
  ladders: [
    { x: 438, topX: 470, topY: 260, bottomY: 472 },
    { x: 1498, topX: 1530, topY: 260, bottomY: 472 },
  ],
  checkpoints: [
    { id: 1, x: 1280, y: 460, label: "Campos Gerais", setorFim: 1580 },
    { id: 2, x: 2420, y: 460, label: "Norte Pioneiro", setorFim: 2700 },
    { id: 3, x: 2820, y: 460, label: "Acesso Londrina", setorFim: 2950 },
  ],
  hazards: [],
  enemies: [
    { tipo: "curto", x: 1340, y: 430, minX: 1240, maxX: 1390, speed: 110 },
  ],
  boss: {
    nome: "SUBESTAÇÃO NORTE EM PANE",
    triggerX: 2900,
    x: 3560,
    y: 388,
    maxHp: 13,
  },
};

export const FASE_3_LONDRINA = {
  id: 3,
  nome: "Fase 3 — Londrina → Cascavel",
  subtitulo: "Tempestade de Raios • Zona Rural",
  musica: {
    key: "bgm_londrina",
    path: "assets/audio/hitslab-retro-arcade-game-music-396890.mp3",
  },
  worldWidth: 3900,
  worldHeight: 540,
  placaInicio: { x: 185, titulo: "LONDRINA", sub: "SAÍDA • RUMO AO OESTE" },
  placaChegada: { x: 2610, titulo: "CASCAVEL", sub: "CHEGANDO NO OESTE DO PR" },
  bgZones: [
    { startX: 0, key: "cidade_bg" },
    { startX: 760, key: "fazenda_bg" },
    { startX: 2700, key: "cidade_bg" },
  ],
  tema: {
    asfalto: 0x382c24,
    calcaTopo: 0x628c3e,
    estiloChao: "rural",
  },
  clima: {
    tipo: "chuva",
    pisoEscorregadio: true,
    ventoX: -45,
    raios: true, // raios com aviso visual no céu!
  },
  spawn: { x: 105, y: 360 },
  groundSegments: [
    { x: 0, width: 520 },
    { x: 1220, width: 400 },
    { x: 2320, width: 420 },
    { x: 2880, width: 1020 },
  ],
  platforms: [
    { x: 470, y: 260, width: 120 },
    { x: 665, y: 340, width: 120 },
    { x: 865, y: 290, width: 120 },
    { x: 1065, y: 335, width: 120 },
    { x: 1570, y: 260, width: 120 },
    { x: 1765, y: 330, width: 120 },
    { x: 1960, y: 280, width: 120 },
    { x: 2160, y: 330, width: 120 },
    { x: 3120, y: 355, width: 120 },
    { x: 3350, y: 295, width: 120 },
  ],
  ladders: [
    { x: 438, topX: 470, topY: 260, bottomY: 472 },
    { x: 1538, topX: 1570, topY: 260, bottomY: 472 },
    { x: 3092, topX: 3120, topY: 355, bottomY: 472 },
  ],
  checkpoints: [
    { id: 1, x: 1300, y: 460, label: "Lavouras do Norte", setorFim: 1620 },
    { id: 2, x: 2460, y: 460, label: "Linha Campo Mourão", setorFim: 2740 },
    { id: 3, x: 2930, y: 460, label: "Trevo de Cascavel", setorFim: 3060 },
  ],
  hazards: [],
  enemies: [
    { tipo: "curto", x: 270, y: 430, minX: 210, maxX: 330, speed: 115 },
    { tipo: "curto", x: 1360, y: 430, minX: 1260, maxX: 1420, speed: 120 },
  ],
  boss: {
    nome: "TORRE DE ALTA TENSÃO OESTE",
    triggerX: 3010,
    x: 3660,
    y: 388,
    maxHp: 15,
  },
};

export const FASE_4_CASCAVEL = {
  id: 4,
  nome: "Fase 4 — Cascavel → Foz do Iguaçu",
  subtitulo: "Vento e Garoa • Parque Nacional",
  musica: {
    key: "bgm_cascavel",
    path: "assets/audio/maksymmalko-game-game-music-581017.mp3",
  },
  worldWidth: 3900,
  worldHeight: 540,
  placaInicio: { x: 185, titulo: "CASCAVEL", sub: "SAÍDA • BR-277 OESTE" },
  placaChegada: { x: 2610, titulo: "FOZ DO IGUAÇU", sub: "CATARATAS DO IGUAÇU" },
  bgZones: [
    { startX: 0, key: "cidade_bg" },
    { startX: 720, key: "fazenda_bg" },
    { startX: 2420, key: "cataratas_bg" },
  ],
  tema: {
    asfalto: 0x2a3542,
    calcaTopo: 0x4e8c4c,
    estiloChao: "rural",
  },
  clima: {
    tipo: "vento",
    pisoEscorregadio: true,
    ventoX: -115,
    raios: false,
  },
  spawn: { x: 105, y: 360 },
  groundSegments: [
    { x: 0, width: 520 },
    { x: 1220, width: 400 },
    { x: 2320, width: 420 },
    { x: 2880, width: 1020 },
  ],
  platforms: [
    { x: 470, y: 260, width: 120 },
    { x: 665, y: 340, width: 120 },
    { x: 865, y: 290, width: 120 },
    { x: 1065, y: 335, width: 120 },
    { x: 1570, y: 260, width: 120 },
    { x: 1765, y: 330, width: 120 },
    { x: 1960, y: 280, width: 120 },
    { x: 2160, y: 330, width: 120 },
    { x: 3120, y: 355, width: 120 },
    { x: 3350, y: 295, width: 120 },
  ],
  ladders: [
    { x: 438, topX: 470, topY: 260, bottomY: 472 },
    { x: 1538, topX: 1570, topY: 260, bottomY: 472 },
    { x: 3092, topX: 3120, topY: 355, bottomY: 472 },
  ],
  checkpoints: [
    { id: 1, x: 1300, y: 460, label: "Saída Cascavel", setorFim: 1620 },
    { id: 2, x: 2460, y: 460, label: "Parque do Iguaçu", setorFim: 2740 },
    { id: 3, x: 2930, y: 460, label: "Mirante Cataratas", setorFim: 3060 },
  ],
  hazards: [],
  enemies: [
    { tipo: "curto", x: 1350, y: 430, minX: 1260, maxX: 1420, speed: 125 },
  ],
  boss: {
    nome: "DISJUNTOR DAS CATARATAS",
    triggerX: 3010,
    x: 3660,
    y: 388,
    maxHp: 17,
  },
};

export const FASE_5_FOZ = {
  id: 5,
  nome: "Fase 5 — Foz do Iguaçu (Final)",
  subtitulo: "Tempestade nas Cataratas • Desafio Final",
  musica: {
    key: "bgm_foz",
    path: "assets/audio/the_mountain-retro-game-593063.mp3",
  },
  worldWidth: 3600,
  worldHeight: 540,
  placaInicio: { x: 185, titulo: "FOZ DO IGUAÇU", sub: "CATARATAS • REDE PRINCIPAL" },
  placaChegada: { x: 2700, titulo: "USINA CENTRAL", sub: "RESTABELEÇA O PARANÁ!" },
  bgZones: [
    { startX: 0, key: "cataratas_bg" },
  ],
  tema: {
    asfalto: 0x263442,
    calcaTopo: 0x7b96b0,
    estiloChao: "cidade",
  },
  clima: {
    tipo: "chuva",
    pisoEscorregadio: true,
    ventoX: -85,
    raios: true,
  },
  spawn: { x: 105, y: 360 },
  groundSegments: [
    { x: 0, width: 520 },
    { x: 1180, width: 380 },
    { x: 2220, width: 320 },
    { x: 2540, width: 1060 },
  ],
  platforms: [
    { x: 470, y: 260, width: 120 },
    { x: 655, y: 335, width: 120 },
    { x: 845, y: 290, width: 120 },
    { x: 1035, y: 335, width: 120 },
    { x: 1510, y: 260, width: 120 },
    { x: 1700, y: 330, width: 120 },
    { x: 1890, y: 280, width: 120 },
    { x: 2080, y: 330, width: 120 },
    { x: 2810, y: 355, width: 120 },
    { x: 3035, y: 295, width: 120 },
  ],
  ladders: [
    { x: 438, topX: 470, topY: 260, bottomY: 472 },
    { x: 1478, topX: 1510, topY: 260, bottomY: 472 },
    { x: 2782, topX: 2810, topY: 355, bottomY: 472 },
  ],
  checkpoints: [
    { id: 1, x: 1265, y: 460, label: "Passarela das Cataratas", setorFim: 1560 },
    { id: 2, x: 2310, y: 460, label: "Subestação Iguaçu", setorFim: 2550 },
    { id: 3, x: 2590, y: 460, label: "Pátio da Usina", setorFim: 2740 },
  ],
  hazards: [],
  enemies: [
    { tipo: "curto", x: 1320, y: 430, minX: 1220, maxX: 1370, speed: 135 },
  ],
  boss: {
    nome: "MEGA TRANSFORMADOR DO PARANÁ",
    triggerX: 2660,
    x: 3360,
    y: 388,
    maxHp: 20,
  },
};

export const ALL_LEVELS = [
  FASE_1_GUARATUBA,
  FASE_2_CURITIBA,
  FASE_3_LONDRINA,
  FASE_4_CASCAVEL,
  FASE_5_FOZ,
];
