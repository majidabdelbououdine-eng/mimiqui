/* Accueil : boîte « Pokémon à la une » — vedettes de film les mieux classées.
   Données : FILMS_STARS (data-films-stars.js) + classement déjà calculé (mimiquiPremiereCarte.etat).
   Rien n’est inventé : pas de film, rang, indice ou cote qui n’existe pas déjà sur le site.
   La cote reprend le même libellé public que les cartes du bandeau programme. */
(function (w, d) {
  "use strict";
  var NB = 3;
  var ART = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/";

  function pageAccueil() {
    var page = (location.pathname.split("/").pop() || "").toLowerCase();
    return page === "" || page === "index.html" || page === "accueil.html";
  }
  if (!pageAccueil()) return;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function euro(n) {
    if (w.mimiquiVenteMax && w.mimiquiVenteMax.euro) return w.mimiquiVenteMax.euro(n);
    return Number(n).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
  }
  function dateFR(iso) {
    if (w.mimiquiPremiereCarte && w.mimiquiPremiereCarte.dateFR) return w.mimiquiPremiereCarte.dateFR(iso);
    if (w.mimiquiVenteMax && w.mimiquiVenteMax.dateFR) return w.mimiquiVenteMax.dateFR(iso);
    return iso || "";
  }
  /* Cote déjà affichée publiquement sur les cartes du bandeau : prix et date seulement ici,
     le rang / l’indice / l’avis étant déjà dans la ligne tendance au-dessus. */
  function ligneCotePublique(rec) {
    if (!rec || rec.cote == null) return "Cote : non disponible";
    var d = rec.vente_poids && rec.vente_poids.vente && dateFR(rec.vente_poids.vente.date);
    return "Cote : " + euro(rec.cote) + (d ? " · " + d : "");
  }

  function css() {
    if (d.getElementById("ap-une-css")) return;
    var s = d.createElement("style");
    s.id = "ap-une-css";
    s.textContent = [
      "#accueil-a-la-une{margin:0 0 1.15rem;padding:14px 16px;border-radius:14px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.35);color:#fff;box-sizing:border-box}",
      "#accueil-a-la-une h3{margin:0 0 .35rem;font:800 1.15rem 'Source Sans 3',Helvetica,Arial,sans-serif;color:#fff;letter-spacing:.01em}",
      "#accueil-a-la-une .ap-une-legende{margin:0 0 12px;font-size:.82rem;line-height:1.4;color:rgba(255,255,255,.92);max-width:52rem}",
      "#accueil-a-la-une .ap-une-liste{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:0;padding:0;list-style:none}",
      "#accueil-a-la-une .ap-une-c{display:flex;flex-direction:column;gap:6px;margin:0;padding:12px;border-radius:12px;background:#fff;color:#111;box-shadow:0 4px 14px rgba(0,0,0,.12)}",
      "#accueil-a-la-une .ap-une-c img{width:96px;height:96px;object-fit:contain;align-self:center}",
      "#accueil-a-la-une .ap-une-num{font-size:.75rem;font-weight:700;color:#3d4d66}",
      "#accueil-a-la-une .ap-une-nom{font-size:1.05rem;font-weight:800;color:#0b3d91;line-height:1.25}",
      "#accueil-a-la-une .ap-une-nom small{display:block;font-weight:600;color:#3d4d66;font-size:.8rem}",
      "#accueil-a-la-une .ap-une-film{display:block;margin:0;padding:6px 8px;border-radius:8px;background:#0b3d91;color:#fff;font-size:.78rem;line-height:1.35}",
      "#accueil-a-la-une .ap-une-film strong{display:block;font-size:.72rem;font-weight:800;letter-spacing:.02em;text-transform:uppercase}",
      "#accueil-a-la-une .ap-une-film span{display:block}",
      "#accueil-a-la-une .ap-une-tend{margin:0;font-size:.78rem;line-height:1.4;color:#222}",
      "#accueil-a-la-une .ap-une-tend b{color:#0b3d91}",
      "#accueil-a-la-une .ap-une-cote{margin:0;font-size:.72rem;font-weight:600;line-height:1.35;color:#7a1c1c;background:#f8ecec;border-radius:6px;padding:4px 6px}",
      "#accueil-a-la-une .ap-une-btn{display:inline-flex;align-items:center;justify-content:center;margin-top:4px;align-self:flex-start;background:#0b3d91;color:#fff;border:0;border-radius:999px;padding:8px 14px;font:800 .9rem 'Source Sans 3',Helvetica,Arial,sans-serif;cursor:pointer;text-decoration:none}",
      "#accueil-a-la-une .ap-une-btn:hover,#accueil-a-la-une .ap-une-btn:focus-visible{background:#072a66;outline:2px solid #fff;outline-offset:2px}",
      "@media (max-width:800px){#accueil-a-la-une .ap-une-liste{grid-template-columns:repeat(2,minmax(0,1fr))}}",
      "@media (max-width:560px){#accueil-a-la-une{padding:12px}#accueil-a-la-une .ap-une-liste{grid-template-columns:1fr}#accueil-a-la-une .ap-une-c img{width:80px;height:80px}}"
    ].join("");
    d.head.appendChild(s);
  }

  function slot() {
    var box = d.getElementById("accueil-a-la-une");
    if (box) return box;
    var host = d.querySelector("#accueil-programme .ap-prog-in") || d.getElementById("accueil-programme");
    if (!host) return null;
    box = d.createElement("div");
    box.id = "accueil-a-la-une";
    var form = host.querySelector(".ap-prog-outils");
    if (form && form.parentNode === host) host.insertBefore(box, form);
    else {
      var liste = d.getElementById("accueil-programme-liste");
      if (liste && liste.parentNode === host) host.insertBefore(box, liste);
      else host.insertBefore(box, host.firstChild);
    }
    return box;
  }

  function filmsDe(n) {
    var S = w.FILMS_STARS || {};
    return S[n] || S[String(n)] || [];
  }

  /* Vedettes de film (FILMS_STARS) ayant un rang, tri : rang croissant, puis indice décroissant, puis n° . */
  function choisir() {
    var api = w.mimiquiPremiereCarte;
    var etat = api && api.etat;
    if (!etat || !etat.pret || !etat.parN) return [];
    var S = w.FILMS_STARS || {};
    var out = [];
    Object.keys(S).forEach(function (k) {
      var n = +k;
      var rec = etat.parN[n];
      if (!rec || rec.rang == null) return;
      if (!S[k] || !S[k].length) return;
      out.push(rec);
    });
    out.sort(function (a, b) {
      if (a.rang !== b.rang) return a.rang - b.rang;
      var ia = a.indice == null ? -1 : a.indice;
      var ib = b.indice == null ? -1 : b.indice;
      if (ib !== ia) return ib - ia;
      return a.n - b.n;
    });
    return out.slice(0, NB);
  }

  function htmlCarte(rec) {
    var n = rec.n;
    var films = filmsDe(n);
    var filmHtml = films.map(function (f) {
      return "<span>" + esc(f[0]) + (f[1] ? " (" + esc(f[1]) + ")" : "") + "</span>";
    }).join("");
    var tend = "";
    if (rec.rang) {
      tend = "<b>Rang " + rec.rang + "/" + rec.total_classes + "</b> · Indice " + rec.indice + "/10";
      if (rec.avis && rec.avis.t) tend += " · " + esc(rec.avis.t);
    }
    return '<li class="ap-une-c" data-n="' + n + '">' +
      '<img alt="" width="96" height="96" loading="lazy" decoding="async" src="' + ART + n + '.png">' +
      '<span class="ap-une-num">n° ' + String(n).padStart(4, "0") + "</span>" +
      '<span class="ap-une-nom">' + esc(rec.nom_fr || "") + (rec.nom_en && rec.nom_en !== rec.nom_fr ? " <small>" + esc(rec.nom_en) + "</small>" : "") + "</span>" +
      (filmHtml ? '<p class="ap-une-film"><strong>Star du film</strong>' + filmHtml + "</p>" : "") +
      (tend ? '<p class="ap-une-tend">' + tend + "</p>" : "") +
      '<p class="ap-une-cote">' + esc(ligneCotePublique(rec)) + "</p>" +
      '<button type="button" class="ap-une-btn" data-n="' + n + '">Voir la fiche</button>' +
      "</li>";
  }

  function rendre() {
    css();
    var box = slot();
    if (!box) return false;
    var liste = choisir();
    if (!liste.length) {
      box.hidden = true;
      box.innerHTML = "";
      return true;
    }
    box.hidden = false;
    box.setAttribute("role", "region");
    box.setAttribute("aria-labelledby", "accueil-a-la-une-titre");
    box.innerHTML =
      '<h3 id="accueil-a-la-une-titre">Pokémon à la une</h3>' +
      '<p class="ap-une-legende">Sélection automatique, sans invention : les Pokémon <b>vedettes de film</b> (données du site) qui ont le <b>meilleur classement</b> (rang le plus proche de 1, puis indice le plus élevé) d’après les ventes eBay brutes archivées. Ici les ' + liste.length + " mieux classés.</p>" +
      '<ul class="ap-une-liste">' + liste.map(htmlCarte).join("") + "</ul>";
    if (!box.dataset.branche) {
      box.dataset.branche = "1";
      box.addEventListener("click", function (e) {
        var btn = e.target.closest ? e.target.closest(".ap-une-btn") : null;
        if (!btn || !box.contains(btn)) return;
        var n = +btn.getAttribute("data-n");
        if (n && w.mimiquiPremiereCarte && typeof w.mimiquiPremiereCarte.ouvrir === "function") {
          w.mimiquiPremiereCarte.ouvrir(n);
        }
      });
    }
    return true;
  }

  function attendre() {
    var n = 0;
    function tick() {
      n++;
      var ok = w.mimiquiPremiereCarte && w.mimiquiPremiereCarte.etat && w.mimiquiPremiereCarte.etat.pret;
      if (ok) { rendre(); return; }
      if (n < 200) setTimeout(tick, 100);
    }
    tick();
  }

  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", attendre);
  else attendre();
})(window, document);
