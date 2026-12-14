// Classement en ligne MT2E RUSH — fonction Netlify (stockage : Netlify Blobs)
// GET  /api/scores?b=ranked|infini|rush|daily-AAAAMMJJ  -> top 50 du classement
// POST /api/scores  -> { board, pseudo, score, time }
import { getStore } from "@netlify/blobs";

const MAX = 3200;      // distance max (histoire / ranked / défi du jour) : 16 mondes de 200 m
const MAXI = 1e6;      // mode infini
const MAXR = 13900;    // boss rush : 1000 pts par boss (13 max) + bonus de temps (900 max)
const PXM = 40;        // pixels par mètre dans le jeu
const VMAX = 620;      // vitesse max possible (490 px/s en fin de partie x 1,25 avec la voiture)

const json = (o, s = 200) =>
  new Response(JSON.stringify(o), {
    status: s,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export default async (req, context) => {
  const store = getStore({ name: "mt2rush", consistency: "strong" });
  let b = {};
  if (req.method === "POST") { try { b = await req.json(); } catch { return json({ error: "json" }, 400); } }
  else if (req.method !== "GET") return json({ error: "méthode" }, 405);

  const name = String(req.method === "GET" ? new URL(req.url).searchParams.get("b") || "ranked" : b.board || "");
  if (!validBoard(name)) return json({ error: "classement" }, 400);
  const bkey = "board-" + name;
  let board = (await store.get(bkey, { type: "json" })) || [];
  if (req.method === "GET") return json(board.slice(0, 50));

  const pseudo = String(b.pseudo || "").trim().slice(0, 16);
  if (!/^[\p{L}\p{N}_\- ]{2,16}$/u.test(pseudo)) return json({ error: "pseudo" }, 400);

  const score = Number(b.score), time = Number(b.time);
  const inf = name === "infini", rush = name === "rush";
  if (!(score >= 0 && score <= (inf ? MAXI : rush ? MAXR : MAX)) || !(time > 0 && time < 86400)) return json({ error: "valeurs" }, 400);

  // Temps minimal plausible : distance à la vitesse max possible,
  // + gel du kraken (6 s) après 2400 m et cinématique de la fusée (7 s) après 3000 m
  // boss rush : chaque boss dure au moins ~16 s
  const minT = rush ? Math.floor(score / 1000) * 14 : (score * PXM) / VMAX
    + (!inf && !rush && score > 2400 ? 6 : 0)
    + (!inf && !rush && score > 3000 ? 7 : 0);
  if (time < minT * 0.95) return json({ error: "temps impossible" }, 400);

  // Anti-spam : 1 envoi / 15 s par adresse IP
  const key = "rl/" + String(context.ip || "0").replace(/[^\w.:]/g, "");
  const last = await store.get(key);
  if (last && Date.now() - Number(last) < 15000) return json({ error: "trop rapide" }, 429);
  await store.set(key, String(Date.now()));

  const entry = {
    pseudo,
    score: Math.round(score * 100) / 100,
    time: Math.round(time * 10) / 10,
    date: new Date().toISOString().slice(0, 10),
  };
  const i = board.findIndex((e) => e.pseudo.toLowerCase() === pseudo.toLowerCase());
  if (i >= 0) {
    const old = board[i];
    const better = entry.score > old.score || (entry.score === old.score && entry.time < old.time);
    if (!better) return json({ ok: true, rank: i + 1 });
    board.splice(i, 1);
  }
  board.push(entry);
  board.sort((a, b) => b.score - a.score || a.time - b.time);
  board = board.slice(0, 200);
  await store.setJSON(bkey, board);
  return json({ ok: true, rank: board.indexOf(entry) + 1 });
};

// ranked, infini, ou défi du jour d'hier / aujourd'hui / demain (décalages horaires)
function validBoard(n) {
  if (n === "ranked" || n === "infini" || n === "rush") return true;
  const m = /^daily-(\d{8})$/.exec(n);
  if (!m) return false;
  const d = new Date(m[1].slice(0, 4) + "-" + m[1].slice(4, 6) + "-" + m[1].slice(6) + "T12:00:00Z");
  return Math.abs(d - Date.now()) < 2 * 86400000;
}

export const config = { path: "/api/scores" };
