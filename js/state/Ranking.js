// Gerenciador de pontuação por fase e Ranking Top 10 (campanha principal: Fases 1 a 5)
const SCORES_KEY = "energia_em_acao_stage_scores_v1";
const RANKING_KEY = "energia_em_acao_ranking_top10_v1";

export function loadStageScores() {
  try {
    const raw = localStorage.getItem(SCORES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveStageScore(levelId, score) {
  if (typeof levelId !== "number" || levelId < 1 || levelId > 5) return;
  const scores = loadStageScores();
  scores[levelId] = Math.max(0, Math.round(score));
  try {
    localStorage.setItem(SCORES_KEY, JSON.stringify(scores));
  } catch {}
}

export function getTotalCampaignScore() {
  const scores = loadStageScores();
  let total = 0;
  for (let id = 1; id <= 5; id++) {
    total += scores[id] || 0;
  }
  return total;
}

export function resetStageScores() {
  try {
    localStorage.removeItem(SCORES_KEY);
  } catch {}
}

export function loadRanking() {
  try {
    const raw = localStorage.getItem(RANKING_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function addRankingEntry(score, characterName) {
  const list = loadRanking();
  const now = new Date();
  const dateStr = now.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  }) + " " + now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

  const entry = {
    id: now.getTime(),
    score: Math.max(0, Math.round(score)),
    character: characterName,
    date: dateStr,
  };

  list.push(entry);
  list.sort((a, b) => b.score - a.score);
  const top10 = list.slice(0, 10);

  try {
    localStorage.setItem(RANKING_KEY, JSON.stringify(top10));
  } catch {}

  return { entry, top10 };
}
