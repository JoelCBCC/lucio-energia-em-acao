// Dificuldade global: Fácil, Médio e Difícil (salva no navegador)
const KEY = "energia_em_acao_dificuldade";

export const DIFFICULTIES = {
  facil: {
    nome: "Fácil",
    cor: 0x52ff9a,
    birdDelay: 5400, // intervalo entre pássaros (ms)
    birdDouble: 0, // chance de pássaro duplo
    lightningDelay: 6800, // intervalo entre raios (ms)
    wind: 0.35, // intensidade do vento do El Niño sobre a física
  },
  medio: {
    nome: "Médio",
    cor: 0xffd84d,
    birdDelay: 3400,
    birdDouble: 0,
    lightningDelay: 4200,
    wind: 0.65,
  },
  dificil: {
    nome: "Difícil",
    cor: 0xff6b6b,
    birdDelay: 2200,
    birdDouble: 0.4,
    lightningDelay: 2700,
    wind: 1.0,
  },
};

export function getDifficulty() {
  try {
    const v = localStorage.getItem(KEY);
    return DIFFICULTIES[v] ? v : "medio";
  } catch {
    return "medio";
  }
}

export function setDifficulty(id) {
  try {
    localStorage.setItem(KEY, id);
  } catch {}
}

export function getDifficultyData() {
  return DIFFICULTIES[getDifficulty()];
}
