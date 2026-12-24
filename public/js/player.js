// Speler en scores: praat met de API en vraagt bij het eerste bezoek een naam.
import { $, esc, overlay } from "./ui.js";

export async function api(path, body) {
  const r = await fetch(path, body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "De server antwoordt niet. Probeer het opnieuw.");
  return data;
}

export const currentName = async () => (await api("/api/player")).name;

export function askName(current = "") {
  return new Promise((done) => {
    overlay(`<h1>${current ? "Andere naam?" : "Wie zit er op de pot?"}</h1>
      <p>Kies de naam waarmee je in de topscores komt. Iedereen kan die zien, een bijnaam mag dus ook.</p>
      <form id="nameForm"><label for="name">Je naam</label>
        <input id="name" name="name" value="${esc(current)}" minlength="2" maxlength="20" required autocomplete="nickname" aria-describedby="nameError">
        <p id="nameError" class="error" role="alert"></p>
        <div class="row"><button class="big">Bewaren</button></div></form>`);
    $("#name").focus();
    $("#nameForm").onsubmit = async (e) => {
      e.preventDefault();
      const button = $("#nameForm button"); button.disabled = true; $("#nameError").textContent = "";
      try { done((await api("/api/player", { name: $("#name").value })).name); }
      catch (err) { $("#nameError").textContent = err.message; button.disabled = false; }
    };
  });
}
