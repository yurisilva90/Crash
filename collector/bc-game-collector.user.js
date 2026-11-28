// ==UserScript==
// @name         BC.Game Crash → Supabase
// @namespace    https://github.com/yurisilva90/Crash
// @version      1.0.0
// @description  Captura automaticamente ID, multiplicador e hash das rodadas públicas do BC.Game Crash.
// @match        https://bc.app/game/crash*
// @match        https://bc.game/game/crash*
// @run-at       document-idle
// @grant        none
// @updateURL    https://raw.githubusercontent.com/yurisilva90/Crash/main/collector/bc-game-collector.user.js
// @downloadURL  https://raw.githubusercontent.com/yurisilva90/Crash/main/collector/bc-game-collector.user.js
// ==/UserScript==

(() => {
  "use strict";
  if (window.__BC_CRASH_SUPABASE_COLLECTOR__) return;
  window.__BC_CRASH_SUPABASE_COLLECTOR__ = true;

  const ENDPOINT = "https://qtffcgtdiijmrxwmdveg.supabase.co/functions/v1/crash-ingest";
  const INTERVAL_MS = 5000;
  const HASH_RE = /^[a-f0-9]{64}$/i;
  let busy = false;
  let lastMessage = "";

  function parseRow(text) {
    const clean = String(text || "").replace(/\u00a0/g, " ").trim();
    const match = clean.match(/(?:^|\s)(\d{7,10})\s+(\d+(?:\.\d+)?)\s+([a-f0-9]{64})(?=\s|$)/i);
    if (!match || !HASH_RE.test(match[3])) return null;
    const round_id = Number(match[1]);
    const multiplier = Number(match[2]);
    if (!Number.isSafeInteger(round_id) || !Number.isFinite(multiplier) || multiplier < 1) return null;
    return { round_id, multiplier, game_hash: match[3].toLowerCase() };
  }

  function extractRows() {
    const found = new Map();
    const nodes = Array.from(document.querySelectorAll("div"));
    for (const node of nodes) {
      const text = node.innerText || node.textContent || "";
      if (!text || text.length > 320) continue;
      const row = parseRow(text);
      if (!row) continue;
      const childHasRow = Array.from(node.children).some((child) => parseRow(child.innerText || child.textContent || ""));
      if (!childHasRow) found.set(row.round_id, row);
    }

    // Alguns layouts da página marcam explicitamente as linhas do histórico.
    const marked = document.querySelectorAll(
      '[data-track*="bet_log_all_players"],[data-track-id*="bet_log_all_players"],[data-testid*="bet_log_all_players"],[id*="bet_log_all_players"],[class*="track-bet_log_all_players"]'
    );
    for (const node of marked) {
      const row = parseRow(node.innerText || node.textContent || "");
      if (row) found.set(row.round_id, row);
    }
    return Array.from(found.values()).sort((a, b) => a.round_id - b.round_id);
  }

  async function collect() {
    if (busy || document.visibilityState === "hidden") return;
    const rows = extractRows();
    if (!rows.length) {
      if (lastMessage !== "waiting") {
        console.info("[BC Crash Collector] Aguardando tabela de histórico/hash aparecer na página.");
        lastMessage = "waiting";
      }
      return;
    }

    busy = true;
    try {
      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows }),
        cache: "no-store",
        keepalive: true
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || `HTTP ${response.status}`);
      const message = `latest=${result.latest_round_id}; inserted=${result.inserted}`;
      if (message !== lastMessage) {
        console.info("[BC Crash Collector]", message, result);
        lastMessage = message;
      }
    } catch (error) {
      const message = String(error?.message || error);
      if (message !== lastMessage) {
        console.warn("[BC Crash Collector]", message);
        lastMessage = message;
      }
    } finally {
      busy = false;
    }
  }

  collect();
  window.setInterval(collect, INTERVAL_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") collect();
  });
  console.info("[BC Crash Collector] Ativo: leitura a cada 5 segundos.");
})();