// Personagem selecionado pelo jogador (Lúcio ou Lúcia), salvo no navegador
const KEY = "energia_em_acao_personagem";

export const CHARACTERS = {
  lucio: { nome: "Lúcio", base: "eletricista", climb: "lucio_escada", prefix: "lucio-" },
  lucia: { nome: "Lúcia", base: "lucia", climb: "lucia_escada", prefix: "lucia-" },
};

export function getCharacter() {
  try {
    const v = localStorage.getItem(KEY);
    return CHARACTERS[v] ? v : "lucio";
  } catch {
    return "lucio";
  }
}

export function setCharacter(id) {
  try {
    localStorage.setItem(KEY, id);
  } catch {}
}

export function getCharacterData() {
  return CHARACTERS[getCharacter()];
}

// Carrega os spritesheets dos dois personagens (use no preload das cenas)
export function preloadCharacters(scene) {
  const sheets = [
    ["eletricista", "assets/sprites/eletricista.png"],
    ["lucio_escada", "assets/sprites/lucio_escada.png"],
    ["lucia", "assets/sprites/lucia.png"],
    ["lucia_escada", "assets/sprites/lucia_escada.png"],
  ];
  sheets.forEach(([k, p]) => {
    if (!scene.textures.exists(k)) {
      scene.load.spritesheet(k, p, { frameWidth: 128, frameHeight: 128 });
    }
  });
}
