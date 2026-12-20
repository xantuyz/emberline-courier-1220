// Campaign logbook: best score and medal per sortie kept between visits,
// a four-sortie campaign total, and the medal pace shown live on the HUD.
const KEY = "emberline-courier-logbook-v2";
export function loadLogbook() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* private mode: logbook simply does not persist */ }
  return { best: {}, medals: {}, flights: 0 };
}
export function recordFlight(book, sortie, score, medal) {
  book.flights++;
  if (!book.best[sortie] || score > book.best[sortie]) {
    book.best[sortie] = score;
    book.medals[sortie] = medal;
  }
  try { localStorage.setItem(KEY, JSON.stringify(book)); } catch { /* see above */ }
  return book;
}
export function campaignTotal(book) {
  return Object.values(book.best).reduce((s, v) => s + v, 0);
}
// Which medal the current score is pacing toward, for the HUD pace pill.
export function medalPace(score, sortieDef) {
  if (score >= sortieDef.gold) return { label: "GOLD PACE", color: "#ffd94d" };
  if (score >= sortieDef.silver) return { label: "SILVER PACE", color: "#e8ecf4" };
  return { label: "BRONZE PACE", color: "#e09a5f" };
}
export function logbookLines(book, sortieNames) {
  const lines = sortieNames.map((name, i) => {
    const n = i + 1;
    return [name, book.best[n] ? `${book.medals[n]} · ${book.best[n]}` : "not flown yet"];
  });
  lines.push(["Campaign total", `${campaignTotal(book)}`]);
  lines.push(["Flights logged", `${book.flights}`]);
  return lines;
}
