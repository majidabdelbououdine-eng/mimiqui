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
  function normTxt(s) {
    return String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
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
      "#tcg-toutes-slot{margin:0 0 14px}",
      "#tcg-toutes-slot .fx-sec h3{font:700 1.15rem 'Source Sans 3',Helvetica,Arial,sans-serif;margin:0 0 8px;color:#0b3d91}",
      ".fx-hero{display:grid;grid-template-columns:minmax(150px,240px) 1fr;gap:18px;align-items:start;background:#f4f7fc;border:1px solid #c9d7ee;border-radius:14px;padding:14px}",
      ".fx-hero h3,.fx-sec h3,.tcg-h3{font:700 1.15rem 'Source Sans 3',Helvetica,Arial,sans-serif;margin:0 0 6px;color:#0b3d91}",
      ".fx-img{display:block;width:100%;max-width:240px;aspect-ratio:63/88;object-fit:contain;background:#e9edf4;border-radius:10px;box-shadow:0 4px 14px rgba(0,0,0,.2)}",
      ".fx-img-vide{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;width:100%;max-width:240px;aspect-ratio:63/88;background:#e9edf4;border:1px dashed #9db3d6;border-radius:10px;font-size:.75rem;color:#445;padding:8px;box-sizing:border-box}",
      ".fx-img-vide img{width:70%;height:auto}",
      ".fx-img-btn{display:block;border:0;background:none;padding:0;cursor:zoom-in}",
      ".fx-img-legende{display:block;margin:6px 0 0;font-size:.72rem;line-height:1.35;color:#445;text-align:center;max-width:240px}",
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
      "#tcg-etoile-haut{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 12px}",
      "#tcg-etoile-haut:empty{display:none}",
      ".fx-etoile-badge{display:inline-block;background:#0b3d91;color:#fff;border-radius:8px;padding:6px 10px;font-size:.82rem;line-height:1.35;max-width:100%}",
      ".fx-etoile-badge strong{font-weight:800;margin-right:.35em}",
      ".fx-voir-cine{font-size:.85rem;font-weight:700;color:#0b3d91;text-decoration:underline;text-underline-offset:2px}",
      ".fx-voir-cine:hover,.fx-voir-cine:focus-visible{color:#072a66}",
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
      ".fx-credit{font-size:.75rem;color:#556;margin:8px 0 0}",
      ".fx-credit a{color:#0b3d91}",
      ".fx-filtre{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0 8px;font-size:.85rem}",
      ".fx-filtre select{font:600 .85rem 'Source Sans 3',Arial,sans-serif;padding:6px 10px;border:1px solid #0b3d91;border-radius:999px;background:#fff;color:#111;max-width:100%}",
      ".fx-cherche{display:flex;flex-direction:column;gap:4px;margin:0 0 10px}",
      ".fx-cherche label{font-weight:700;font-size:.85rem;color:#0b3d91}",
      ".fx-cherche input[type=search]{font:600 .95rem 'Source Sans 3',Arial,sans-serif;padding:10px 14px;border:1px solid #0b3d91;border-radius:10px;width:100%;box-sizing:border-box;color:#111;background:#fff}",
      ".fx-cherche input[type=search]:focus{outline:3px solid #f5b400;outline-offset:2px}",
      ".fx-tout{border:1px solid #0b3d91;background:#fff;color:#0b3d91;border-radius:999px;padding:6px 14px;font-weight:700;font-size:.85rem;cursor:pointer}",
      ".fx-tout:hover,.fx-tout:focus-visible{background:#0b3d91;color:#fff}",
      ".fx-sets{display:grid;gap:8px}",
      "details.fx-set-bloc{border:1px solid #c9d7ee;border-radius:12px;background:#fff}",
      "details.fx-set-bloc[hidden]{display:none}",
      "details.fx-set-bloc>summary{cursor:pointer;padding:12px 14px;font-weight:700;color:#0b3d91;display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;min-height:44px;box-sizing:border-box;list-style:none}",
      "details.fx-set-bloc>summary::-webkit-details-marker,details.fx-set-bloc>summary::marker{display:none;content:\"\"}",
      "details.fx-set-bloc>summary::before{content:\"▸\";display:inline-block;width:1.1em;color:#0b3d91;font-weight:700}",
      "details.fx-set-bloc[open]>summary::before{content:\"▾\"}",
      "details.fx-set-bloc>summary:focus-visible{outline:3px solid #f5b400;outline-offset:2px;border-radius:8px}",
      ".fx-set-meta{font-weight:800;color:#fff;background:#0b3d91;font-size:.85rem;line-height:1.2;padding:5px 10px;border-radius:999px;white-space:nowrap;flex:none;letter-spacing:.01em}",
      ".fx-set-n{font-weight:700;margin-left:auto;font-size:.82rem;color:#0b3d91;white-space:nowrap}",
      "details.fx-set-bloc .fx-toutes{padding:0 8px 8px}",
      ".fx-toutes{list-style:none;margin:0;padding:0;display:grid;gap:6px}",
      ".fx-toutes li[hidden]{display:none}",
      ".fx-toutes li{display:flex;flex-direction:column;gap:4px}",
      ".fx-carte-actions{display:flex;flex-wrap:wrap;gap:6px;align-self:flex-start;margin:0 0 2px 54px}",
      "a.fx-set-carte{display:inline-flex;align-items:center;justify-content:center;padding:4px 10px;border-radius:999px;background:#0b3d91;color:#fff!important;text-decoration:none;font-weight:800;font-size:.72rem;line-height:1.2;white-space:nowrap}",
      "a.fx-set-carte:hover,a.fx-set-carte:focus-visible{background:#072e6e;outline:2px solid #f5b400;outline-offset:2px}",
      "button.fx-row{display:grid;grid-template-columns:44px 1fr auto;gap:10px;align-items:center;width:100%;text-align:left;border:1px solid #e3e3e3;border-radius:10px;background:#fafafa;padding:5px 8px;cursor:pointer;font:inherit;color:#111;content-visibility:auto;contain-intrinsic-size:auto 66px}",
      "button.fx-row:hover,button.fx-row:focus-visible{border-color:#0b3d91;background:#f4f7fc}",
      ".fx-row img,.fx-row .fx-noimg{width:44px;height:61px;object-fit:contain;background:#eee;border-radius:4px;display:block}",
      ".fx-row .fx-noimg{display:flex;align-items:center;justify-content:center;font-size:.6rem;color:#667;text-align:center}",
      ".fx-row b{display:block;font-size:.9rem}",
      ".fx-row small{display:block;font-size:.76rem;color:#445;line-height:1.3}",
      ".fx-rar{font-size:.7rem;font-weight:700;background:#e8eef8;color:#0b3d91;border-radius:999px;padding:2px 8px;white-space:nowrap}",
      ".fx-row .fx-cote{display:block;font-size:.74rem;font-weight:700;color:#7a1c1c;text-align:right;margin-top:3px}",
      ".fx-fin{background:#0b3d91;color:#fff;margin-left:4px}",
      ".fx-etat{padding:10px;border-radius:8px;background:#f6f5f2;font-size:.88rem}",
      ".fx-etat button{margin-left:8px;border:1px solid #0b3d91;background:#fff;color:#0b3d91;border-radius:999px;padding:3px 12px;font-weight:700;cursor:pointer}",
      ".fx-modal{position:fixed;inset:0;z-index:10060;background:rgba(10,20,40,.78);display:flex;align-items:center;justify-content:center;padding:14px;overflow:auto}",
      ".fx-modal-in{position:relative;background:#fff;border-radius:16px;max-width:760px;width:100%;max-height:94vh;overflow:auto;padding:18px;display:grid;grid-template-columns:minmax(180px,340px) 1fr;gap:18px;box-shadow:0 12px 50px rgba(0,0,0,.5);font:16px/1.45 'Source Sans 3',Helvetica,Arial,sans-serif;color:#111}",
      ".fx-modal-x{position:absolute;z-index:5;top:8px;right:8px;width:38px;height:38px;border:0;border-radius:50%;background:#0b3d91;color:#fff;font-size:1.2rem;font-weight:700;cursor:pointer;line-height:1}",
      ".fx-modal-x:focus-visible,.fx-modal a:focus-visible{outline:3px solid #f5b400;outline-offset:2px}",
      ".fx-modal-img{width:100%;aspect-ratio:63/88;object-fit:contain;background:#e9edf4;border-radius:12px;display:block}",
      ".fx-modal-vide{display:flex;align-items:center;justify-content:center;aspect-ratio:63/88;background:#e9edf4;border:1px dashed #9db3d6;border-radius:12px;text-align:center;padding:10px;font-size:.85rem;color:#445}",
      ".fx-modal h3{margin:0 40px 8px 0;font-size:1.35rem;color:#0b3d91}",
      ".fx-modal dl{margin:0 0 10px;display:grid;grid-template-columns:auto 1fr;gap:3px 10px;font-size:.95rem}",
      ".fx-modal dt{font-weight:700}.fx-modal dd{margin:0}",
      ".fx-modal .fx-btn{margin-right:8px}",
      ".fx-modal a.fx-lien{color:#0b3d91;font-weight:600;font-size:.88rem}",
      "@media (max-width:640px){.fx-modal{align-items:flex-start;padding:8px}.fx-modal-in{grid-template-columns:1fr;padding:14px;max-height:none}.fx-modal-img,.fx-modal-vide{max-width:300px;margin:0 auto}}",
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
    var h = '<section class="fx-hero" aria-label="Première carte TCG"><div id="fx-img-box"><div class="fx-img-vide"><span>Chargement de l’image…</span></div></div><div>';
    h += "<h3>Première carte TCG</h3><ul class='fx-lignes'>";
    h += "<li><b>Série :</b> " + esc(serie) + (pr.numero ? " · n° " + esc(pr.numero) : "") + "</li>";
    h += "<li><b>Année :</b> " + esc(an) + " (" + esc(dateFR(pr.date)) + ")" + (libLang ? " · carte " + libLang : "") + "</li>";
    if (pr.nom_carte) h += "<li><b>Nom de la carte :</b> " + esc(pr.nom_carte) + "</li>";
    h += "</ul>";
    var VM = w.mimiquiVenteMax;
    if (VM && VM.rechercheEbay) {
      var nom = (langue === "fr" ? rec.nom_fr : (rec.nom_en || rec.nom_fr)) || "";
      var url = VM.rechercheEbay("Pokemon " + nom, pr.numero, serie, false, "fiche-premiere-carte");
      h += '<p><a class="fx-btn" href="' + esc(url) + '" target="_blank" rel="nofollow sponsored noopener">Voir les offres sur eBay</a></p>';
    }
    h += "</div></section>";
    return h;
  }
  function afficherCarteImg(cible, srcLo, srcHi, alt, legende) {
    var html = '<button type="button" class="fx-img-btn tcg-zoom-btn" data-zoom="' + esc(srcHi) + '" aria-label="Agrandir la carte"><img class="fx-img" alt="' + esc(alt) + '" src="' + esc(srcLo) + '" width="240" height="335"></button>';
    if (legende) html += '<p class="fx-img-legende">' + esc(legende) + "</p>";
    cible.innerHTML = html;
  }
  function plusAncienneAvecImage(n) {
    return Promise.all([chargerCartes(n), chargerSets()]).then(function (r) {
      var rows = r[0] || [], sets = r[1] || {}, best = null, bestDate = "9999-99-99", bestSid = "~~~";
      rows.forEach(function (row) {
        var img = row[5];
        if (!img) return;
        var sid = setDe(row[0], row[1]);
        var S = sets[sid];
        var date = (S && S[1]) ? S[1] : "9999-99-99";
        if (date < bestDate || (date === bestDate && sid < bestSid)) {
          bestDate = date; bestSid = sid;
          best = { img: img, setNom: S ? S[0] : sid, date: S ? S[1] : "" };
        }
      });
      return best;
    });
  }
  function remplirImage(rec, n, box) {
    var pr = rec.premiere;
    var cible = box.querySelector("#fx-img-box");
    if (!pr || !pr.date || !cible) return;
    function vide(msg) {
      cible.innerHTML = '<div class="fx-img-vide"><img alt="" src="' + ART + n + '.png" loading="lazy"><span>' + esc(msg) + "</span></div>";
    }
    function repli() {
      plusAncienneAvecImage(n).then(function (alt) {
        if (!d.body.contains(cible)) return;
        if (alt && alt.img) {
          var legende = "Image : plus ancienne carte disponible avec image — " + alt.setNom + (alt.date ? ", " + dateFR(alt.date) : "");
          afficherCarteImg(cible, alt.img + "/low.webp", alt.img + "/high.webp", rec.nom_fr || "", legende);
        } else {
          vide("Pas d’image de cette carte dans TCGdex : illustration du Pokémon à la place.");
        }
      }).catch(function () {
        if (d.body.contains(cible)) vide("Pas d’image de cette carte dans TCGdex : illustration du Pokémon à la place.");
      });
    }
    if (!pr.carte_id || !pr.langue) { repli(); return; }
    chargerCarte(pr).then(function (c) {
      if (!d.body.contains(cible)) return;
      if (c && c.image) {
        afficherCarteImg(cible, c.image + "/low.webp", c.image + "/high.webp", pr.nom_carte || rec.nom_fr || "", "");
      } else {
        repli();
      }
    });
  }


  /* ---------- Badge « Star du film » en tête de fiche ---------- */
  function filmsStarsDe(n) {
    var S = w.FILMS_STARS || {};
    return S[n] || S[String(n)] || [];
  }
  function aUnCinema(n) {
    var F = w.FILMS_CINEMA;
    return !!(F && F.p && (F.p[n] || F.p[String(n)]) && (F.p[n] || F.p[String(n)]).length);
  }
  function htmlEtoileHaut(n) {
    var films = filmsStarsDe(n);
    if (!films.length && !aUnCinema(n)) return "";
    var h = "";
    films.forEach(function (f) {
      h += '<span class="fx-etoile-badge"><strong>Star du film</strong> ' + esc(f[0]) + (f[1] ? " (" + f[1] + ")" : "") + "</span>";
    });
    if (aUnCinema(n)) h += '<a class="fx-voir-cine" href="#fx-cinema">Voir au cinéma</a>';
    return h;
  }
  function remplirEtoileHaut(n) {
    var box = d.getElementById("tcg-etoile-haut");
    var html = htmlEtoileHaut(n);
    if (box) {
      box.innerHTML = html;
    } else if (html) {
      var meta = d.querySelector("#tcg-fiche .tcg-meta");
      var slot = d.getElementById("tcg-toutes-slot");
      box = d.createElement("div");
      box.id = "tcg-etoile-haut";
      box.innerHTML = html;
      if (meta && meta.parentNode) meta.parentNode.insertBefore(box, slot || meta.nextSibling);
    }
    var fiche = d.getElementById("tcg-fiche");
    if (fiche && !fiche.dataset.voirCine) {
      fiche.dataset.voirCine = "1";
      fiche.addEventListener("click", function (e) {
        var a = e.target.closest ? e.target.closest("a.fx-voir-cine") : null;
        if (!a || !fiche.contains(a)) return;
        var cible = d.getElementById("fx-cinema");
        if (!cible) return;
        e.preventDefault();
        try { cible.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (err) { cible.scrollIntoView(); }
      });
    }
  }

  /* ---------- Film + Je l'ai ---------- */
  function htmlFilmEtCollection(n) {
    var C = w.mimiquiCollection;
    if (!C) return "";
    var h = '<div class="fx-sec" aria-label="Collection">';
    h += '<label class="fx-jai"><input type="checkbox" id="fx-jai"' + (C.possede(n) ? " checked" : "") + "> Je l’ai</label>";
    h += "</div>";
    return h;
  }

  /* ---------- Au cinéma ---------- */
  function htmlCinema(n) {
    var F = w.FILMS_CINEMA;
    if (!F || !F.p[n] || !F.p[n].length) return "";
    var h = '<div class="fx-sec" id="fx-cinema"><h3>Au cinéma</h3><ul class="fx-cine">';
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
        h += '<a class="fx-h" data-holo="' + esc(c[0] + "|" + c[1]) + '" href="' + c[0] + '.html#carte-' + encodeURIComponent(c[1]) + '"><img alt="' + esc(c[3]) + '" loading="lazy" decoding="async" src="' + esc(c[4]) + '"><b>' + esc(c[3]) + "</b>n° " + esc(c[2]) +
          (lg && lg.prix > 0 ? '<span class="fx-cote">Cote : ' + euro(lg.prix) + "</span>" : "") + "</a>";
      });
      h += "</div>";
    });
    h += "</div>";
    return h;
  }


  /* ---------- Pages de séries du site ---------- */
  var SET_SLUG = { base1: "set-de-base", base2: "jungle", base3: "fossile", base5: "team-rocket", neo1: "neo-genesis", neo2: "neo-discovery", neo3: "neo-revelation", neo4: "neo-destiny", ecard1: "expedition", ecard2: "aquapolis", ecard3: "skyridge", bw2: "pouvoirs-emergents" };
  var SET_PAGES = {"ecard2":"aquapolis.html","me04":"chaos-ascendant.html","sv07":"couronne-stellaire.html","sv04.5":"destinees-de-paldea.html","sv03.5":"ecarlate-violet-151.html","sv01":"ecarlate-violet.html","me03":"equilibre-parfait.html","sv08":"etincelles-deferlantes.html","sv02":"evolutions-paldea.html","sv08.5":"evolutions-prismatiques.html","ecard1":"expedition.html","sv06.5":"fable-nebuleuse.html","sv04":"faille-paradoxe.html","sv10.5w":"flamme-blanche.html","sv03":"flammes-obsidiennes.html","sv05":"forces-temporelles.html","base3":"fossile.html","sv10.5b":"foudre-noire.html","me02":"heros-fantasmagoriques.html","me02.5":"heros-transcendants.html","base2":"jungle.html","sv06":"mascarade-crepusculaire.html","neo4":"neo-destiny.html","neo2":"neo-discovery.html","neo1":"neo-genesis.html","neo3":"neo-revelation.html","bw2":"pouvoirs-emergents.html","me06":"regne-delta.html","sv10":"rivalites-destinees.html","base1":"set-de-base.html","ecard3":"skyridge.html","base5":"team-rocket.html","30th":"trentieme-anniversaire.html","sv09":"aventures-ensemble.html"};
  function pageDuSet(sid){var p=sid&&SET_PAGES[sid];return p||('index.html?set='+encodeURIComponent(sid||'')+'#accueil-extensions');}

  function requeteNom(nom){return String(nom||"").replace(/\s+/g," ").trim();}
  function lienArchive365(nom,numero,set){
    var p="q="+encodeURIComponent(requeteNom(nom));
    if(numero)p+="&numero="+encodeURIComponent(String(numero).trim());
    if(set)p+="&set="+encodeURIComponent(String(set).trim());
    return "archive-ventes.html?"+p;
  }
  /* Destination de « Ventes passées » : voir liens-ventes.js (un seul endroit à modifier). */
  function lienVentesPassees(nom,numero,set,dex){
    if(window.MIMIQUI_LIENS)return window.MIMIQUI_LIENS.ventesPassees(nom,numero,set,dex);
    return "registre-pokemon.html?q="+encodeURIComponent(requeteNom(nom));
  }

  var RAR_FR = {"ACE SPEC Rare":"HIGH-TECH rare","Amazing Rare":"Magnifique","Black White Rare":"Rare Noir Blanc","Classic Collection":"Collection Classique","Common":"Commune","Crown":"Couronne","Four Diamond":"Quatre Diamants","Full Art Trainer":"Dresseur Full Art","LEGEND":"LÉGENDE","Mega Hyper Rare":"Méga Hyper Rare","None":"Sans Rareté","One Diamond":"Un Diamant","One Shiny":"Un Chromatique","One Star":"Une Étoile","Radiant Rare":"Radieux Rare","Rare PRIME":"Rare Prime","Secret Rare":"Magnifique rare","Shiny Ultra Rare":"Chromatique ultra rare","Special illustration rare":"Illustration spéciale rare","Three Diamond":"Trois Diamants","Three Star":"Trois Étoiles","Two Diamond":"Deux Diamants","Two Shiny":"Deux Chromatiques","Two Star":"Deux Étoiles","Uncommon":"Peu Commune"};

  function coteSite(rec, slug, numero) {
    if (!slug || !rec) return null;
    var k = cle(numero);
    var l = (rec.cartes_prix || []).filter(function (x) { return x.slug === slug && cle(x.numero) === k; })[0];
    return l && l.prix > 0 ? l : null;
  }

  /* ---------- Fenêtre « carte » (lightbox) ---------- */
  var modalOuvert = null;
  function fermerModal() {
    if (!modalOuvert) return;
    var m = modalOuvert.el, retour = modalOuvert.retour;
    modalOuvert = null;
    if (m.parentNode) m.parentNode.removeChild(m);
    if (retour && retour.focus && d.body.contains(retour)) { try { retour.focus(); } catch (e) {} }
  }
  function clavierModal(e) {
    if (!modalOuvert) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fermerModal(); return; }
    if (e.key !== "Tab") return;
    var f = modalOuvert.el.querySelectorAll("button,a[href]");
    if (!f.length) return;
    var prem = f[0], der = f[f.length - 1];
    if (!modalOuvert.el.contains(d.activeElement)) { e.preventDefault(); prem.focus(); }
    else if (e.shiftKey && d.activeElement === prem) { e.preventDefault(); der.focus(); }
    else if (!e.shiftKey && d.activeElement === der) { e.preventDefault(); prem.focus(); }
  }
  var clavierBranche = false;
  /* info : { nom, numero, serie, date, rarete, img, imgHaute, cote, coteDate, lienSerie } */
  function ouvrirCarte(info, hote) {
    fermerModal();
    if (!clavierBranche) { clavierBranche = true; d.addEventListener("keydown", clavierModal, true); }
    var VM = w.mimiquiVenteMax;
    var ebay = VM && VM.rechercheEbay ? VM.rechercheEbay("Pokemon " + info.nom, info.numero, info.serie, false, "fiche-carte") : "";
    var m = d.createElement("div");
    m.className = "fx-modal";
    m.setAttribute("role", "dialog");
    m.setAttribute("aria-modal", "true");
    m.setAttribute("aria-labelledby", "fx-modal-titre");
    var h = '<div class="fx-modal-in"><button type="button" class="fx-modal-x" aria-label="Fermer">\u2715</button><div id="fx-modal-ph"></div><div><h3 id="fx-modal-titre">' + esc(info.nom) + "</h3><dl>";
    h += "<dt>Numéro</dt><dd>" + esc(info.numero) + "</dd>";
    if (info.serie) h += "<dt>Extension</dt><dd>" + esc(info.serie) + "</dd>";
    if (info.date) h += "<dt>Date</dt><dd>" + esc(info.date) + "</dd>";
    if (info.rarete) h += "<dt>Rareté</dt><dd>" + esc(info.rarete) + "</dd>";
    if (info.fin && finitions(info.fin).length) h += "<dt>Finition</dt><dd>" + badgesFin(info.fin) + "</dd>";
    if (info.cote) h += "<dt>Cote</dt><dd><b>" + euro(info.cote) + "</b> <small>(plus haute vente eBay brute archivée" + (info.coteDate ? ", " + esc(dateFR(info.coteDate)) : "") + ")</small></dd>";
    h += "</dl>";
    if (ebay) h += '<a class="fx-btn" href="' + esc(ebay) + '" target="_blank" rel="nofollow sponsored noopener">Voir sur eBay</a>';
    if (info.lienSerie) h += '<a class="fx-lien" href="' + esc(info.lienSerie) + '">Page de la série sur le site</a>';
    h += "</div></div>";
    m.innerHTML = h;
    var ph = m.querySelector("#fx-modal-ph");
    function vide() { ph.innerHTML = '<div class="fx-modal-vide">Pas d’image de cette carte.</div>'; }
    if (info.imgHaute || info.img) {
      var im = d.createElement("img");
      im.className = "fx-modal-img";
      im.alt = info.nom + " — " + info.numero;
      var essai = [info.imgHaute, info.img].filter(Boolean);
      var i = 0;
      im.onerror = function () { i++; if (i < essai.length) im.src = essai[i]; else vide(); };
      im.src = essai[0];
      ph.appendChild(im);
    } else vide();
    m.addEventListener("click", function (e) { if (e.target === m) fermerModal(); });
    m.querySelector(".fx-modal-x").addEventListener("click", fermerModal);
    (hote || d.body).appendChild(m);
    modalOuvert = { el: m, retour: d.activeElement };
    m.querySelector(".fx-modal-x").focus();
  }

  /* ---------- Toutes ses cartes (TCGdex, à l'ouverture de la fiche) ---------- */
  var promSets = null;
  function chargerSets() {
    if (w.TCGDEX_SETS) return Promise.resolve(w.TCGDEX_SETS);
    if (!promSets) promSets = new Promise(function (ok) {
      var s = d.createElement("script");
      s.src = "data-tcgdex-sets.js?v=20261206c";
      s.onload = function () { ok(w.TCGDEX_SETS || {}); };
      s.onerror = function () { ok({}); };
      d.head.appendChild(s);
    });
    return promSets;
  }
  function jsonGet(url, opts) {
    return fetch(url, opts).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  }
  var cacheTcg = {};
  function chargerCartes(n) {
    if (cacheTcg[n]) return cacheTcg[n];
    var cleS = "mq-tcgdex-v2-" + n;
    try {
      var st = w.sessionStorage.getItem(cleS);
      if (st) { var o = JSON.parse(st); if (Array.isArray(o)) return (cacheTcg[n] = Promise.resolve(o)); }
    } catch (e) {}
    var pFr = jsonGet(API + "/fr/cards?dexId=eq:" + n).catch(function () { return null; });
    var q = "{ cards(filters:{dexId:" + n + "}) { id localId name rarity image variants { normal reverse holo firstEdition } } }";
    var pEn = jsonGet(API + "/graphql", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: q }) })
      .then(function (j) { if (!j || !j.data || !j.data.cards) throw new Error("graphql"); return { liste: j.data.cards, rarete: true }; })
      .catch(function () { return jsonGet(API + "/en/cards?dexId=eq:" + n).then(function (l) { return { liste: l, rarete: false }; }).catch(function () { return null; }); });
    cacheTcg[n] = Promise.all([pFr, pEn]).then(function (r) {
      var fr = r[0], en = r[1];
      if (!fr && !en) throw new Error("tcgdex");
      var m = {}, ordre = [];
      function ent(id, local) { if (!m[id]) { m[id] = { id: id, l: String(local), nf: "", ne: "", r: "", i: "", v: 0 }; ordre.push(id); } return m[id]; }
      ((en && en.liste) || []).forEach(function (c) {
        var e = ent(c.id, c.localId); e.ne = c.name || ""; e.r = (c.rarity && c.rarity !== "None") ? c.rarity : ""; if (c.image) e.i = c.image;
        var v = c.variants;
        if (v) e.v = (v.normal ? 1 : 0) | (v.reverse ? 2 : 0) | (v.holo ? 4 : 0) | (v.firstEdition ? 8 : 0);
      });
      (fr || []).forEach(function (c) {
        var e = ent(c.id, c.localId); e.nf = c.name || ""; if (c.image) e.i = c.image;
      });
      var out = ordre.map(function (id) { var e = m[id]; return [e.id, e.l, e.nf, e.ne, e.r, e.i, e.v]; });
      try { w.sessionStorage.setItem(cleS, JSON.stringify(out)); } catch (e) {}
      return out;
    });
    cacheTcg[n].catch(function () { delete cacheTcg[n]; });
    return cacheTcg[n];
  }
  var FINITIONS = [[1, "Normale"], [2, "Reverse"], [4, "Holo classique"], [16, "Holo"]];
  function anneeSet(date) {
    var y = parseInt(String(date || "").slice(0, 4), 10);
    return isFinite(y) ? y : 0;
  }
  function masqueFinition(mask, date) {
    var m = (mask & 1) | (mask & 2);
    if (mask & 4) {
      var y = anneeSet(date);
      m |= (y >= 1999 && y <= 2010) ? 4 : 16;
    }
    return m;
  }
  function finitions(mask) {
    var o = [];
    FINITIONS.forEach(function (f) { if (mask & f[0]) o.push(f[1]); });
    return o;
  }
  function badgesFin(mask) {
    return finitions(mask).map(function (t) { return '<span class="fx-rar fx-fin">' + esc(t) + "</span>"; }).join("");
  }
  function setDe(id, local) {
    return id.slice(0, id.length - String(local).length - 1);
  }
  function natCmp(a, b) {
    var na = parseInt(a, 10), nb = parseInt(b, 10);
    if (isFinite(na) && isFinite(nb) && na !== nb) return na - nb;
    return String(a).localeCompare(String(b), "fr", { numeric: true });
  }
  function rendreToutes(box, n, rec, rows, sets) {
    var cartes = rows.map(function (r) {
      var sid = setDe(r[0], r[1]);
      var S = sets[sid];
      var rarEn = r[4];
      var date = S ? S[1] : "";
      return {
        id: r[0], local: r[1], sid: sid, mask: masqueFinition(r[6] || 0, date),
        nom: r[2] || r[3] || "?", nomEn: !r[2],
        nomFr: r[2] || "", nomAng: r[3] || "",
        rar: rarEn ? (RAR_FR[rarEn] || rarEn) : "",
        img: r[5], setNom: S ? S[0] : sid, date: date, total: S && S[2] ? S[2] : 0
      };
    });
    cartes.sort(function (a, b) {
      if (a.date !== b.date) { if (!a.date) return 1; if (!b.date) return -1; return a.date < b.date ? -1 : 1; }
      if (a.sid !== b.sid) return a.sid < b.sid ? -1 : 1;
      return natCmp(a.local, b.local);
    });
    var groupes = [], mapG = {};
    cartes.forEach(function (c, i) {
      c.i = i;
      var k = c.sid || "?";
      if (!mapG[k]) {
        mapG[k] = { sid: c.sid, setNom: c.setNom, date: c.date, total: c.total, cartes: [] };
        groupes.push(mapG[k]);
      }
      mapG[k].cartes.push(c);
    });
    var compte = {};
    cartes.forEach(function (c) { if (c.rar) compte[c.rar] = (compte[c.rar] || 0) + 1; });
    var raretes = Object.keys(compte).sort(function (a, b) { return compte[b] - compte[a] || a.localeCompare(b, "fr"); });
    var cf = {};
    cartes.forEach(function (c) { FINITIONS.forEach(function (f) { if (c.mask & f[0]) cf[f[0]] = (cf[f[0]] || 0) + 1; }); });
    var finDispo = FINITIONS.filter(function (f) { return cf[f[0]]; });
    var h = '<div class="fx-cherche"><label for="fx-q">Rechercher dans ses cartes</label><input type="search" id="fx-q" placeholder="Extension, année, n° ou nom de carte" autocomplete="off" spellcheck="false" enterkeyhint="search"></div>';
    h += '<div class="fx-filtre">';
    if (raretes.length) {
      h += '<label for="fx-rar">Rareté :</label><select id="fx-rar"><option value="">Toutes (' + cartes.length + ")</option>" +
        raretes.map(function (r) { return '<option value="' + esc(r) + '">' + esc(r) + " (" + compte[r] + ")</option>"; }).join("") + "</select>";
    }
    if (finDispo.length) {
      h += '<label for="fx-fin">Finition :</label><select id="fx-fin"><option value="">Toutes</option>' +
        finDispo.map(function (f) { return '<option value="' + f[0] + '">' + esc(f[1]) + " (" + cf[f[0]] + ")</option>"; }).join("") + "</select>";
    }
    h += '<span id="fx-rar-n" aria-live="polite">' + cartes.length + " carte" + (cartes.length > 1 ? "s" : "") + " · " + groupes.length + " extension" + (groupes.length > 1 ? "s" : "") + "</span>";
    if (groupes.length > 1) h += '<button type="button" class="fx-tout" id="fx-tout" aria-expanded="false">Tout déplier</button>';
    h += "</div>";
    if (!raretes.length) h += '<p class="fx-note">Raretés indisponibles pour le moment.</p>';
    h += '<div class="fx-sets">';
    groupes.forEach(function (g) {
      g.cartes.forEach(function (c) {
        var slug = SET_SLUG[c.sid];
        var lg = coteSite(rec, slug, c.local);
        c.slug = slug; c.cote = lg ? lg.prix : 0; c.coteDate = lg && lg.vente ? lg.vente.date : "";
        var num = c.local + (c.total ? "/" + c.total : "");
        c.num = num;
        c.hay = normTxt([c.nom, c.nomFr, c.nomAng, c.local, num, c.setNom, c.date, dateFR(c.date), (c.date || "").slice(0, 4)].join(" "));
      });
      var nSet = g.cartes.length;
      var dateLib = g.date ? dateFR(g.date) : "";
      h += '<details class="fx-set-bloc"><summary><span class="fx-set-nom">' + esc(g.setNom) + "</span>" +
        (dateLib ? '<span class="fx-set-meta">' + esc(dateLib) + "</span>" : "") +
        '<span class="fx-set-n">' + nSet + " carte" + (nSet > 1 ? "s" : "") + "</span></summary><ul class=\"fx-toutes\">";
      h += g.cartes.map(function (c) {
        var im = c.img ? '<img alt="" loading="lazy" decoding="async" width="44" height="61" src="' + esc(c.img) + '/low.webp">' : '<span class="fx-noimg">Pas d’image</span>';
        return '<li data-r="' + esc(c.rar) + '" data-f="' + c.mask + '"><button type="button" class="fx-row" data-i="' + c.i + '" aria-label="Voir la carte ' + esc(c.nom) + " " + esc(c.num) + '">' + im +
          "<span><b>" + esc(c.nom) + (c.nomEn ? ' <small>(nom anglais)</small>' : "") + "</b><small>n° " + esc(c.num) + "</small></span>" +
          "<span>" + (c.rar ? '<span class="fx-rar">' + esc(c.rar) + "</span>" : "") + badgesFin(c.mask) + (c.cote ? '<span class="fx-cote">' + euro(c.cote) + "</span>" : "") + "</span></button>" +
          '<div class="fx-carte-actions">' +
          '<a class="fx-set-carte" href="' + esc(pageDuSet(c.sid)) + '">Set de la carte</a>' +
          '<a class="fx-set-carte" href="' + esc(lienArchive365(c.nom, c.num, g.setNom)) + '">Ventes 365 jours</a>' +
          '<a class="fx-set-carte" href="' + esc(lienVentesPassees(c.nom, c.num, g.setNom, n)) + '">Ventes passées</a>' +
          "</div></li>";
      }).join("") + "</ul></details>";
    });
    h += "</div>";
    box.innerHTML = h;
    var sel = box.querySelector("#fx-rar"), selF = box.querySelector("#fx-fin");
    var inp = box.querySelector("#fx-q"), btnTout = box.querySelector("#fx-tout");
    var toutOuvert = false;
    function filtrer() {
      var q = normTxt(inp ? inp.value : ""), v = sel ? sel.value : "", f = selF ? +selF.value : 0, k = 0, nSets = 0;
      box.querySelectorAll("details.fx-set-bloc").forEach(function (bloc) {
        var vis = 0, tot = 0;
        bloc.querySelectorAll("ul.fx-toutes li").forEach(function (li) {
          tot++;
          var btn = li.querySelector("button.fx-row");
          var c = btn ? cartes[+btn.getAttribute("data-i")] : null;
          var ok = (!v || li.getAttribute("data-r") === v) && (!f || (+li.getAttribute("data-f") & f)) && (!q || (c && c.hay.indexOf(q) >= 0));
          li.hidden = !ok;
          if (ok) { vis++; k++; }
        });
        bloc.hidden = vis === 0;
        if (vis) nSets++;
        if (q) bloc.open = vis > 0;
        else if (!toutOuvert) bloc.open = false;
        else if (vis) bloc.open = true;
        var cn = bloc.querySelector(".fx-set-n");
        if (cn) {
          cn.textContent = (vis === tot ? vis : (vis + " / " + tot)) + " carte" + (tot > 1 || vis > 1 ? "s" : "");
        }
      });
      var cpt = box.querySelector("#fx-rar-n");
      if (cpt) {
        var msg = k + " carte" + (k > 1 ? "s" : "") + " · " + nSets + " extension" + (nSets > 1 ? "s" : "");
        cpt.textContent = msg;
      }
    }
    if (sel) sel.addEventListener("change", filtrer);
    if (selF) selF.addEventListener("change", filtrer);
    if (inp) {
      inp.addEventListener("input", filtrer);
      inp.addEventListener("search", filtrer);
    }
    if (btnTout) btnTout.addEventListener("click", function () {
      toutOuvert = !toutOuvert;
      btnTout.setAttribute("aria-expanded", toutOuvert ? "true" : "false");
      btnTout.textContent = toutOuvert ? "Tout replier" : "Tout déplier";
      box.querySelectorAll("details.fx-set-bloc").forEach(function (b) {
        if (!b.hidden) b.open = toutOuvert;
      });
    });
    box.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("button.fx-row") : null;
      if (!b || !box.contains(b)) return;
      var c = cartes[+b.getAttribute("data-i")];
      if (!c) return;
      ouvrirCarte({
        nom: c.nom, numero: c.num, serie: c.setNom, date: c.date ? dateFR(c.date) : "", rarete: c.rar, fin: c.mask,
        img: c.img ? c.img + "/low.webp" : "", imgHaute: c.img ? c.img + "/high.webp" : "",
        cote: c.cote, coteDate: c.coteDate, lienSerie: c.slug ? c.slug + ".html" : ""
      }, d.getElementById("tcg-fiche"));
    });
    return cartes.length;
  }
  function htmlToutes() {
    return '<div class="fx-sec" id="fx-toutes-sec"><h3>Toutes ses cartes</h3><p class="tcg-note">Classées par extension, de la plus ancienne à la plus récente. Ouvrez un set pour voir ses cartes. Liste TCGdex (cartes françaises et internationales), cotes issues des données du site uniquement.</p>' +
      '<div id="fx-toutes"><p class="fx-etat">Chargement de la liste des cartes…</p></div>' +
      '<p class="fx-credit">Données cartes : <a href="https://tcgdex.dev" target="_blank" rel="noopener">TCGdex</a></p></div>';
  }
  function remplirToutes(box, n, rec) {
    var cible = box.querySelector("#fx-toutes");
    if (!cible) return;
    function go() {
      cible.innerHTML = '<p class="fx-etat">Chargement de la liste des cartes…</p>';
      Promise.all([chargerCartes(n), chargerSets()]).then(function (r) {
        if (!d.body.contains(cible)) return;
        var k = rendreToutes(cible, n, rec, r[0], r[1]);
        if (!k) cible.innerHTML = '<p class="fx-etat">Aucune carte trouvée dans TCGdex pour ce Pokémon.</p>';
      }).catch(function () {
        if (!d.body.contains(cible)) return;
        cible.innerHTML = '<p class="fx-etat">Impossible de charger la liste des cartes pour le moment (TCGdex ne répond pas). <button type="button" id="fx-retry">Réessayer</button></p>';
        var b = cible.querySelector("#fx-retry"); if (b) b.addEventListener("click", go);
      });
    }
    go();
  }

  function ouvrirHolo(cleH, rec) {
    var H = w.HOLOS_CLASSIQUES;
    if (!H) return;
    var p = cleH.split("|"), slug = p[0], num = p[1];
    var S = H.sets.filter(function (x) { return x[0] === slug; })[0];
    var c = null;
    (H.p[rec.n] || []).forEach(function (x) { if (x[0] === slug && x[1] === num) c = x; });
    if (!c || !S) return;
    var lg = coteSite(rec, slug, c[2]);
    var meta = (w.SERIES_CARTES_META || {})[slug];
    var img = c[4];
    ouvrirCarte({
      nom: c[3], numero: c[2], serie: S[1], date: meta && meta.date ? dateFR(meta.date) : String(S[2]), rarete: "Holographique",
      img: img, imgHaute: /\/low\.webp$/.test(img) ? img.replace(/low\.webp$/, "high.webp") : "",
      cote: lg ? lg.prix : 0, coteDate: lg && lg.vente ? lg.vente.date : "", lienSerie: slug + ".html#carte-" + encodeURIComponent(num)
    }, d.getElementById("tcg-fiche"));
  }

  w.mimiquiFicheExtras = function (box, rec, n) {
    if (!box || !rec) return;
    css();
    remplirEtoileHaut(n);
    var slot = d.getElementById("tcg-toutes-slot");
    if (slot) {
      slot.innerHTML = htmlToutes();
      remplirToutes(slot, n, rec);
    }
    box.innerHTML = htmlHero(rec, n) + htmlFilmEtCollection(n) + htmlCinema(n) + htmlEvolutions(n) + htmlHolos(rec, n) + (slot ? "" : htmlToutes());
    remplirImage(rec, n, box);
    if (!slot) remplirToutes(box, n, rec);
    var cb = box.querySelector("#fx-jai");
    if (cb && w.mimiquiCollection) cb.addEventListener("change", function () { w.mimiquiCollection.definir(n, cb.checked); });
    box.addEventListener("click", function (e) {
      var ho = e.target.closest ? e.target.closest("a.fx-h") : null;
      if (ho && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        ouvrirHolo(ho.getAttribute("data-holo"), rec);
        return;
      }
      var a = e.target.closest ? e.target.closest("a.fx-chip") : null;
      if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (typeof w.mimiquiOuvrirFiche === "function") w.mimiquiOuvrirFiche(+a.dataset.n);
    });
  };
})(window, document);
