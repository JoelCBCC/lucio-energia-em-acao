import {
  FASE_1_GUARATUBA,
  FASE_2_CURITIBA,
  FASE_3_LONDRINA,
  FASE_4_CASCAVEL,
  FASE_5_FOZ,
} from "../levels/fases_parana.js";

const STORAGE_KEY = "energia_em_acao_parana_v2";

// Sequência geográfica real no Mapa do Paraná:
// 1. Litoral (Guaratuba) -> 2. Curitiba -> 3. Londrina -> 4. Cascavel -> 5. Foz do Iguaçu
export const WORLD_NODES = [
  {
    id: 1,
    nome: "Guaratuba",
    regiao: "Litoral → Curitiba",
    climaLabel: "🌧️ Chuva Litorânea",
    descricao: "Saia da praia de Guaratuba, suba a serra e chegue em Curitiba!",
    x: 785,
    y: 345,
    playable: true,
    levelData: FASE_1_GUARATUBA,
  },
  {
    id: 2,
    nome: "Curitiba",
    regiao: "Curitiba → Londrina",
    climaLabel: "💨 Ventania nos Campos",
    descricao: "Deixe a capital, cruze as fazendas do Paraná e chegue em Londrina!",
    x: 625,
    y: 295,
    playable: true,
    levelData: FASE_2_CURITIBA,
  },
  {
    id: 3,
    nome: "Londrina",
    regiao: "Londrina → Cascavel",
    climaLabel: "⛈️ Tempestade de Raios",
    descricao: "Atravesse a zona rural sob raios e restabeleça a energia até Cascavel!",
    x: 525,
    y: 120,
    playable: true,
    levelData: FASE_3_LONDRINA,
  },
  {
    id: 4,
    nome: "Cascavel",
    regiao: "Cascavel → Foz do Iguaçu",
    climaLabel: "💨 Vento e Garoa",
    descricao: "Siga pela BR-277 rumo ao extremo oeste até as Cataratas do Iguaçu!",
    x: 345,
    y: 245,
    playable: true,
    levelData: FASE_4_CASCAVEL,
  },
  {
    id: 5,
    nome: "Foz do Iguaçu",
    regiao: "Cataratas • Final",
    climaLabel: "⚡ Tempestade Final",
    descricao: "Desafio final com as Cataratas do Iguaçu ao fundo! Restaure 100% do PR!",
    x: 245,
    y: 375,
    playable: true,
    levelData: FASE_5_FOZ,
  },
  {
    id: "maringa",
    nome: "Maringá ★",
    regiao: "FASE BÔNUS • Enduro Noturno",
    climaLabel: "🌙 Apagão à Noite",
    descricao: "Dirija a caminhonete em Maringá desviando de árvores, postes e semáforos!",
    x: 420,
    y: 158,
    playable: true,
    isBonus: true,
    sceneKey: "EnduroScene",
    levelData: null,
  },
];

class ProgressManager {
  constructor() {
    this.completedIds = new Set();
    this.currentNodeId = 1;
    this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.completedIds)) {
        this.completedIds = new Set(parsed.completedIds);
      }
      if (typeof parsed.currentNodeId === "number") {
        this.currentNodeId = parsed.currentNodeId;
      }
    } catch {
      // ignora erro de storage
    }
  }

  save() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          completedIds: Array.from(this.completedIds),
          currentNodeId: this.currentNodeId,
        })
      );
    } catch {
      // ignora erro de storage
    }
  }

  isCompleted(nodeId) {
    return this.completedIds.has(nodeId);
  }

  isUnlocked(nodeId) {
    if (nodeId === 1) return true;
    if (nodeId === "maringa") return this.completedIds.has(5);
    return this.completedIds.has(nodeId - 1);
  }

  markCompleted(nodeId) {
    this.completedIds.add(nodeId);
    if (typeof nodeId === "number") {
      const nextNode = WORLD_NODES.find((n) => n.id === nodeId + 1);
      if (nextNode) {
        this.currentNodeId = nextNode.id;
      }
    }
    this.save();
  }

  setCurrentNode(nodeId) {
    this.currentNodeId = nodeId;
    this.save();
  }

  reset() {
    this.completedIds.clear();
    this.currentNodeId = 1;
    this.save();
  }
}

export const Progress = new ProgressManager();
