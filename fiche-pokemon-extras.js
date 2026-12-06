/* Fiche détaillée d'un Pokémon (fenêtre ouverte depuis « Les 1025 Pokémon ») — ajouts :
   1re carte TCG en grand (cote, prix d'achat ×0,80 / revente ×1,20, bouton eBay), badge film + « Je l'ai »,
   famille d'évolution, holos classiques 1999–2003. Uniquement des données existantes du site ;
   les prix ne sont affichés que s'ils le sont déjà dans la fiche (même source : rec.cote / rec.cartes_prix). */
(function (w, d) {
  "use strict";
  var API = "https://api.tcgdex.net/v2";
  var ART = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/";
  var cacheCarte = {};

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function euro(n) {
    if (w.mimiquiVenteMax && w.mimiquiVenteMax.euro) return w.mimiquiVenteMax.euro(n);
    return Number(n).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
  }
  function dateFR(iso) {
    if (w.mimiquiVenteMax && w.mimiquiVenteMax.dateFR) return w.mimiquiVenteMax.dateFR(iso);
    return iso || "";
  }
  function cle(x) { return String(x == null ? "" : x).split("/")[0].trim().toLowerCase().replace(/^0+(?=\d)/, ""); }
  function nomFr(n) {
    var N = w.mimiquiApparition && w.mimiquiApparition.NOMS;
    if (N && N[n - 1]) return N[n - 1];
    var a = d.querySelector('.g a.c[href="pokemon.html?n=' + n + '"]');
    return a && a.dataset.nom ? a.dataset.nom : "n° " + n;
  }

  function css() {
    if (d.getElementById("fx-css")) return;
    var s = d.createElement("style");
    s.id = "fx-css";
    s.textContent = [
      "#tcg-extras{margin:10px 0 14px;display:grid;gap:14px}",
      ".fx-hero{display:grid;grid-template-columns:minmax(150px,240px) 1fr;gap:18px;align-items:start;background:#f4f7fc;border:1px solid #c9d7ee;border-radius:14px;padding:14px}",
      ".fx-hero h3,.fx-sec h3,.tcg-h3{font:700 1.15rem 'Source Sans 3',Helvetica,Arial,sans-serif;margin:0 0 6px;color:#0b3d91}",
      ".fx-img{display:block;width:100%;max-width:240px;aspect-ratio:63/88;object-fit:contain;background:#e9edf4;border-radius:10px;box-shadow:0 4px 14px rgba(0,0,0,.2)}",
      ".fx-img-vide{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;width:100%;max-width:240px;aspect-ratio:63/88;background:#e9edf4;border:1px dashed #9db3d6;border-radius:10px;font-size:.75rem;color:#445;padding:8px;box-sizing:border-box}",
      ".fx-img-vide img{width:70%;height:auto}",
      ".fx-img-btn{display:block;border:0;background:none;padding:0;cursor:zoom-in}",
      ".fx-lignes{margin:0 0 8px;padding:0;list-style:none;font-size:.95rem;line-height:1.5}",
      ".fx-prix{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}",
      ".fx-prix div{background:#fff;border:1px solid #c9d7ee;border-radius:10px;padding:6px 12px;min-width:130px}",
      ".fx-prix small{display:block;font-size:.72rem;color:#556}",
      ".fx-prix b{font-size:1.15rem;color:#0b3d91}",
      ".fx-note{font-size:.78rem;color:#556;margin:4px 0 0}",
      ".fx-btn{display:inline-block;background:#0b3d91;color:#fff!important;text-decoration:none;border-radius:999px;padding:9px 18px;font-weight:700;font-size:.9rem;margin-top:6px}",
      ".fx-btn:hover,.fx-btn:focus-visible{background:#072e6e}",
      ".fx-jai{display:flex;align-items:center;gap:8px;margin:0;line-height:1;font-weight:700;color:#0b3d91;cursor:pointer}",
      ".fx-jai input{width:20px;height:20px;margin:0;accent-color:#0b3d91}",
      ".tcg-box .mq-film{margin:8px 0 0;padding:8px 10px;border-radius:8px;background:#0b3d91;color:#fff;font-size:.82rem;line-height:1.35;text-align:left}",
      ".tcg-box .mq-film strong,.tcg-box .mq-film em,.tcg-box .mq-film i{display:block;font-style:normal;color:#fff}",
      ".tcg-box .mq-film em{font-weight:600;margin-top:3px}",
      ".fx-sec h3{margin:0 0 8px}" +
      ".fx-sec{border:1px solid #e3e3e3;border-radius:14px;padding:12px 14px;background:#fff}",
      ".fx-cine{list-style:none;margin:0;padding:0;display:grid;gap:10px}",
      ".fx-cine li{border-left:4px solid #0b3d91;padding:2px 0 2px 10px;font-size:.9rem;line-height:1.4}",
      ".fx-cine li>b{display:block}",
      ".fx-cine span,.fx-cine small{display:block}",
      ".fx-orig{font-size:.76rem;color:#556}",
      ".fx-dates{color:#333}",
      ".fx-promo{font-weight:600;color:#7a1c1c}",
      ".fx-nt{font-size:.78rem;color:#556}",
      ".fx-evo{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px}",
      ".fx-stage{display:flex;flex-wrap:wrap;gap:6px}",
      ".fx-fl{color:#889;font-size:1.2rem}",
      "a.fx-chip{display:flex;align-items:center;gap:6px;text-decoration:none;color:#111;border:1px solid #c9d7ee;border-radius:999px;padding:3px 12px 3px 4px;background:#f4f7fc;font-weight:600;font-size:.85rem}",
      "a.fx-chip img{width:34px;height:34px;object-fit:contain}",
      "a.fx-chip.cur{background:#0b3d91;color:#fff;border-color:#0b3d91;pointer-events:none}",
      "a.fx-chip:hover{border-color:#0b3d91}",
      ".fx-set{margin:10px 0 4px;font-weight:700;font-size:.92rem}",
      ".fx-set a{color:#0b3d91}",
      ".fx-holos{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,140px));gap:10px}",
      "a.fx-h{display:block;text-decoration:none;color:#111;border:1px solid #e3e3e3;border-radius:10px;padding:6px;background:#fafafa;font-size:.75rem;line-height:1.3}",
      "a.fx-h:hover{border-color:#0b3d91}",
      "a.fx-h img{display:block;width:100%;aspect-ratio:63/88;object-fit:contain;background:#eee;border-radius:6px}",
      "a.fx-h b{display:block;margin-top:4px}",
      "a.fx-h .fx-cote{display:block;margin-top:3px;font-weight:700;color:#7a1c1c}",
      ".tcg-h3{margin:16px 0 4px}",
      ".tcg-note{margin:0 0 6px;font-size:.82rem;color:#556}",
      "@media (max-width:640px){.fx-hero{grid-template-columns:1fr;justify-items:center}.fx-hero>div+div{justify-self:stretch}.fx-holos{grid-template-columns:repeat(auto-fill,minmax(105px,1fr))}}"
    ].join("");
    d.head.appendChild(s);
  }

  /* ---------- 1re carte TCG ---------- */
  function slugDeCarte(pr) {
    var sid = String(pr.carte_id || "").split("-")[0];
    var meta = w.SERIES_CARTES_META || {};
    if (pr.langue === "ja") return "";
    for (var k in meta) { if ((meta[k].tcgdex || []).indexOf(sid) >= 0) return k; }
    return "";
  }
  function coteCarte(rec, pr) {
    /* cote propre à cette carte : seulement si une vente archivée existe pour exactement ce numéro de la même série (FR/EN) */
    var slug = slugDeCarte(pr);
    if (!slug) return null;
    var num = cle(pr.numero);
    var lignes = rec.cartes_prix || [];
    for (var i = 0; i < lignes.length; i++) {
      if (lignes[i].slug === slug && cle(lignes[i].numero) === num) return lignes[i];
    }
    return null;
  }
  function chargerCarte(pr) {
    var k = pr.langue + "/" + pr.carte_id;
    if (!cacheCarte[k]) {
      cacheCarte[k] = fetch(API + "/" + pr.langue + "/cards/" + encodeURIComponent(pr.carte_id))
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .catch(function () { return null; });
    }
    return cacheCarte[k];
  }
  function htmlHero(rec, n) {
    var pr = rec.premiere;
    if (!pr || !pr.date) return "";
    var langue = pr.langue || "";
    var libLang = { fr: "française", en: "anglaise", ja: "japonaise" }[langue] || "";
    var serie = (langue === "fr" && pr.serie_fr) || (langue === "en" && pr.serie_en) || (langue === "ja" && pr.serie_ja) || pr.serie_fr || pr.serie_en || pr.serie_ja || pr.serie || "";
    var an = String(pr.date).slice(0, 4);
    var lc = coteCarte(rec, pr);
    var base = null, libCote = "";
    if (lc && lc.prix > 0) { base = Number(lc.prix); libCote = "Cote de cette carte (plus haute vente eBay brute archivée" + (lc.vente && dateFR(lc.vente.date) ? ", " + dateFR(lc.vente.date) : "") + ")"; }
    else if (rec.cote != null) { base = Number(rec.cote); libCote = "Cote du Pokémon (moyenne pondérée des ventes archivées) — pas de vente archivée pour cette carte précise"; }
    var h = '<section class="fx-hero" aria-label="Première carte TCG"><div id="fx-img-box"><div class="fx-img-vide"><span>Chargement de l’image…</span></div></div><div>';
    h += "<h3>Première carte TCG</h3><ul class='fx-lignes'>";
    h += "<li><b>Série :</b> " + esc(serie) + (pr.numero ? " · n° " + esc(pr.numero) : "") + "</li>";
    h += "<li><b>Année :</b> " + esc(an) + " (" + esc(dateFR(pr.date)) + ")" + (libLang ? " · carte " + libLang : "") + "</li>";
    if (pr.nom_carte) h += "<li><b>Nom de la carte :</b> " + esc(pr.nom_carte) + "</li>";
    h += "</ul>";
    if (base != null && base > 0) {
      h += '<div class="fx-prix"><div><small>Cote</small><b>' + euro(base) + "</b></div>" +
        "<div><small>Prix d’achat (cote × 0,80)</small><b>" + euro(base * 0.8) + "</b></div>" +
        "<div><small>Prix de revente (cote × 1,20)</small><b>" + euro(base * 1.2) + "</b></div></div>";
      h += '<p class="fx-note">' + esc(libCote) + ". Estimations indicatives calculées à partir de la cote, ni une offre ni une garantie.</p>";
    } else {
      h += '<p class="fx-note">Cote non disponible pour ce Pokémon (aucune vente brute archivée) : pas de prix d’achat ni de revente.</p>';
    }
    var VM = w.mimiquiVenteMax;
    if (VM && VM.rechercheEbay) {
      var nom = (langue === "fr" ? rec.nom_fr : (rec.nom_en || rec.nom_fr)) || "";
      var url = VM.rechercheEbay("Pokemon " + nom, pr.numero, serie, false, "fiche-premiere-carte");
      h += '<p><a class="fx-btn" href="' + esc(url) + '" target="_blank" rel="nofollow sponsored noopener">Voir les offres sur eBay</a></p>';
    }
    h += "</div></section>";
    return h;
  }
  function remplirImage(rec, n, box) {
    var pr = rec.premiere;
    var cible = box.querySelector("#fx-img-box");
    if (!pr || !pr.date || !cible) return;
    function vide(msg) {
      cible.innerHTML = '<div class="fx-img-vide"><img alt="" src="' + ART + n + '.png" loading="lazy"><span>' + esc(msg) + "</span></div>";
    }
    if (!pr.carte_id || !pr.langue) { vide("Image de la carte indisponible"); return; }
    chargerCarte(pr).then(function (c) {
      if (!d.body.contains(cible)) return;
      if (c && c.image) {
        var hi = c.image + "/high.webp", lo = c.image + "/low.webp";
        cible.innerHTML = '<button type="button" class="fx-img-btn tcg-zoom-btn" data-zoom="' + esc(hi) + '" aria-label="Agrandir la carte"><img class="fx-img" alt="' + esc(pr.nom_carte || rec.nom_fr) + '" src="' + esc(lo) + '" width="240" height="335"></button>';
      } else {
        vide("Pas d’image de cette carte dans TCGdex : illustration du Pokémon à la place.");
      }
    });
  }

  /* ---------- Film + Je l'ai ---------- */
  function htmlFilmEtCollection(n) {
    var C = w.mimiquiCollection;
    if (!C) return "";
    var h = '<div class="fx-sec" aria-label="Collection">';
    h += '<label class="fx-jai"><input type="checkbox" id="fx-jai"' + (C.possede(n) ? " checked" : "") + "> Je l’ai</label>";
    h += C.badgeHtml(n);
    h += "</div>";
    return h;
  }

  /* ---------- Au cinéma ---------- */
  function htmlCinema(n) {
    var F = w.FILMS_CINEMA;
    if (!F || !F.p[n] || !F.p[n].length) return "";
    var h = '<div class="fx-sec"><h3>Au cinéma</h3><ul class="fx-cine">';
    F.p[n].forEach(function (e) {
      var f = F.films[e[0]];
      var roles = [];
      if (e[1]) roles.push("Vedette du film");
      (e[2] || []).forEach(function (t) { roles.push(t); });
      if (!roles.length) roles.push("Lié au film");
      h += "<li><b>" + esc(f[0]) + "</b>" + (f[1] ? '<small class="fx-orig">' + esc(f[1]) + "</small>" : "") +
        '<span class="fx-dates">Sortie au Japon : ' + esc(f[2]) + (f[3] ? " · en France : " + esc(f[3]) : "") + "</span>" +
        '<span class="fx-role">Rôle : ' + roles.map(esc).join(" · ") + "</span>" +
        (e[3] ? '<span class="fx-promo">Carte promo : ' + esc(e[3]) + "</span>" : "") +
        (e[4] && e[4].length ? '<span class="fx-nt">' + e[4].map(esc).join(" ") + "</span>" : "") + "</li>";
    });
    return h + "</ul></div>";
  }

  /* ---------- Évolutions ---------- */
  function htmlEvolutions(n) {
    var E = w.EVOLUTIONS_PKM;
    if (!E) return "";
    var fam = null;
    for (var i = 0; i < E.f.length; i++) { if (E.f[i].indexOf(n) >= 0) { fam = E.f[i]; break; } }
    if (!fam) return "";
    function prof(x) { var k = 0; while (E.p[x] && k < 10) { x = E.p[x]; k++; } return k; }
    var etages = {};
    fam.forEach(function (x) { var k = prof(x); (etages[k] = etages[k] || []).push(x); });
    var cles = Object.keys(etages).map(Number).sort(function (a, b) { return a - b; });
    var h = '<div class="fx-sec"><h3>Famille d’évolution</h3><div class="fx-evo">';
    cles.forEach(function (k, idx) {
      if (idx) h += '<span class="fx-fl" aria-hidden="true">→</span>';
      h += '<div class="fx-stage">' + etages[k].map(function (x) {
        return '<a class="fx-chip' + (x === n ? " cur" : "") + '" data-n="' + x + '" href="cartes-pokemon.html?n=' + x + '"' + (x === n ? ' aria-current="true"' : "") + '><img alt="" loading="lazy" src="' + ART + x + '.png"><span>' + esc(nomFr(x)) + "</span></a>";
      }).join("") + "</div>";
    });
    h += "</div></div>";
    return h;
  }

  /* ---------- Holos classiques 1999–2003 ---------- */
  function htmlHolos(rec, n) {
    var H = w.HOLOS_CLASSIQUES;
    if (!H || !H.p[n] || !H.p[n].length) return "";
    var parSerie = {};
    H.p[n].forEach(function (c) { (parSerie[c[0]] = parSerie[c[0]] || []).push(c); });
    var h = '<div class="fx-sec"><h3>Holos classiques 1999–2003</h3><p class="tcg-note">Cartes de rareté holographique (hors reverse et non-holo) des séries du site, d’après leurs pages. Cote affichée seulement quand une vente brute est archivée.</p>';
    H.sets.forEach(function (S) {
      var cs = parSerie[S[0]];
      if (!cs) return;
      h += '<p class="fx-set"><a href="' + S[0] + '.html">' + esc(S[1]) + "</a> · " + S[2] + "</p><div class='fx-holos'>";
      cs.forEach(function (c) {
        var lg = (rec.cartes_prix || []).filter(function (l) { return l.slug === c[0] && cle(l.numero) === cle(c[2]); })[0];
        h += '<a class="fx-h" href="' + c[0] + '.html#carte-' + encodeURIComponent(c[1]) + '"><img alt="' + esc(c[3]) + '" loading="lazy" decoding="async" src="' + esc(c[4]) + '"><b>' + esc(c[3]) + "</b>n° " + esc(c[2]) +
          (lg && lg.prix > 0 ? '<span class="fx-cote">Cote : ' + euro(lg.prix) + "</span>" : "") + "</a>";
      });
      h += "</div>";
    });
    h += "</div>";
    return h;
  }

  w.mimiquiFicheExtras = function (box, rec, n) {
    if (!box || !rec) return;
    css();
    box.innerHTML = htmlHero(rec, n) + htmlFilmEtCollection(n) + htmlCinema(n) + htmlEvolutions(n) + htmlHolos(rec, n);
    remplirImage(rec, n, box);
    var cb = box.querySelector("#fx-jai");
    if (cb && w.mimiquiCollection) cb.addEventListener("change", function () { w.mimiquiCollection.definir(n, cb.checked); });
    box.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest("a.fx-chip") : null;
      if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (typeof w.mimiquiOuvrirFiche === "function") w.mimiquiOuvrirFiche(+a.dataset.n);
    });
  };
})(window, document);
