/* Accueil : « Parcourir par extension ». Bloc principal toujours ouvert ; les groupes de séries restent fermés par défaut. Aucun prix. */
(function () {
  "use strict";
  var CAMP = "5339225196";
  var API = "https://api.tcgdex.net/v2";
  var CACHE_CARTES = "mq-ext-cards:v1:fr:";
  /* Correspondance exacte nom TCGdex ↔ page déjà présente sur le site (pas d’invention). */
  var PAGES = {"ecard2":"aquapolis.html","me04":"chaos-ascendant.html","sv07":"couronne-stellaire.html","sv04.5":"destinees-de-paldea.html","sv03.5":"ecarlate-violet-151.html","sv01":"ecarlate-violet.html","me03":"equilibre-parfait.html","sv08":"etincelles-deferlantes.html","sv02":"evolutions-paldea.html","sv08.5":"evolutions-prismatiques.html","ecard1":"expedition.html","sv06.5":"fable-nebuleuse.html","sv04":"faille-paradoxe.html","sv10.5w":"flamme-blanche.html","sv03":"flammes-obsidiennes.html","sv05":"forces-temporelles.html","base3":"fossile.html","sv10.5b":"foudre-noire.html","me02":"heros-fantasmagoriques.html","me02.5":"heros-transcendants.html","base2":"jungle.html","sv06":"mascarade-crepusculaire.html","neo4":"neo-destiny.html","neo2":"neo-discovery.html","neo1":"neo-genesis.html","neo3":"neo-revelation.html","bw2":"pouvoirs-emergents.html","me06":"regne-delta.html","sv10":"rivalites-destinees.html","base1":"set-de-base.html","ecard3":"skyridge.html","base5":"team-rocket.html","30th":"trentieme-anniversaire.html","sv09":"aventures-ensemble.html"};
  function pageDuSet(id){var p=id&&PAGES[id];return p||('index.html?set='+encodeURIComponent(id||'')+'#accueil-extensions');}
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
  var root = document.getElementById("accueil-extensions");
  var box = document.getElementById("accueil-extensions-box");
  var liste = document.getElementById("accueil-extensions-liste");
  var compte = document.getElementById("accueil-extensions-compte");
  var champ = document.getElementById("accueil-extensions-q");
  if (!root || !box || !liste) return;

  var etat = {
    charge: false,
    enCours: false,
    groupes: [],
    parId: {},
    q: "",
    cartes: null,
    cartesQ: "",
    cartesEnCours: false,
    cartesErr: false,
    cartesSeq: 0
  };
  var dialogSet, dialogCarte;

  function fold(s) {
    return String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }
  function loadScript(src) {
    return new Promise(function (ok, ko) {
      var s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = function () { ok(); };
      s.onerror = function () { ko(new Error("Impossible de charger " + src)); };
      document.head.appendChild(s);
    });
  }
  function fmtDate(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return "";
    var p = iso.split("-");
    return p[2] + "/" + p[1] + "/" + p[0];
  }
  function fmtPeriode(dates) {
    var years = dates.map(function (d) { return (d || "").slice(0, 4); }).filter(Boolean).sort();
    if (!years.length) return "";
    return years[0] === years[years.length - 1] ? years[0] : years[0] + "–" + years[years.length - 1];
  }
  function ebayUrl(nkw, custom) {
    return "https://www.ebay.fr/sch/i.html?_nkw=" + encodeURIComponent(nkw) +
      "&mkcid=1&mkrid=709-53476-19255-0&siteid=71&campid=" + CAMP +
      "&customid=" + encodeURIComponent(custom || "accueil-ext") +
      "&toolid=10001&mkevt=1";
  }
  function veutCartes(q) {
    q = (q || "").trim();
    return q.length >= 3 && !/^\d{4}$/.test(q);
  }
  function setIdDepuisCarte(c) {
    var id = String(c && c.id || "");
    var lid = String(c && c.localId || "");
    if (lid && id.length > lid.length + 1 && id.slice(-(lid.length + 1)) === "-" + lid) {
      return id.slice(0, -(lid.length + 1));
    }
    var i = id.lastIndexOf("-");
    return i > 0 ? id.slice(0, i) : id;
  }

  function construire() {
    var catalogues = window.TCGDEX_SETS || {};
    var meta = window.TCGDEX_SERIES || {};
    var seriesList = (meta.series || []).slice();
    var setMeta = meta.sets || {};
    var bySerie = {};
    etat.parId = {};
    Object.keys(catalogues).forEach(function (id) {
      var row = catalogues[id];
      if (!row) return;
      var info = setMeta[id] || {};
      var serieId = info.serie || "misc";
      if (!bySerie[serieId]) bySerie[serieId] = [];
      var set = {
        id: id,
        nom: row[0],
        date: row[1],
        nb: row[2],
        logo: info.logo || "",
        symbol: info.symbol || "",
        page: PAGES[id] || "",
        serieId: serieId
      };
      bySerie[serieId].push(set);
      etat.parId[id] = set;
    });
    var seriesNom = {};
    seriesList.forEach(function (s) { seriesNom[s.id] = s.name; });
    etat.groupes = Object.keys(bySerie).map(function (sid) {
      var sets = bySerie[sid].slice().sort(function (a, b) {
        return (a.date || "").localeCompare(b.date || "") || a.nom.localeCompare(b.nom, "fr");
      });
      var dates = sets.map(function (s) { return s.date; });
      return {
        id: sid,
        nom: seriesNom[sid] || sid,
        dates: fmtPeriode(dates),
        minDate: dates.slice().sort()[0] || "9999",
        sets: sets
      };
    }).sort(function (a, b) {
      var aFin = a.id === "misc" ? 1 : 0;
      var bFin = b.id === "misc" ? 1 : 0;
      if (aFin !== bFin) return aFin - bFin;
      return a.minDate.localeCompare(b.minDate) || a.nom.localeCompare(b.nom, "fr");
    });
  }

  function setVisible(set, q) {
    if (!q) return true;
    if (/^\d{4}$/.test(q)) return (set.date || "").slice(0, 4) === q;
    var f = fold(q);
    return fold(set.nom).indexOf(f) !== -1 ||
      fold(set.id).indexOf(f) !== -1 ||
      (set.date && set.date.indexOf(q) !== -1);
  }
  function groupeVisible(g, q) {
    if (!q) return { ok: true, sets: g.sets };
    var f = fold(q);
    var serieMatch = fold(g.nom).indexOf(f) !== -1 || fold(g.id) === f;
    if (serieMatch && !/^\d{4}$/.test(q)) return { ok: true, sets: g.sets, serie: true };
    var sets = g.sets.filter(function (s) { return setVisible(s, q); });
    return { ok: sets.length > 0, sets: sets };
  }

  function cacheCartesLire(q) {
    try {
      var raw = sessionStorage.getItem(CACHE_CARTES + fold(q.trim()));
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function cacheCartesEcrire(q, cards) {
    try { sessionStorage.setItem(CACHE_CARTES + fold(q.trim()), JSON.stringify(cards)); } catch (e) {}
  }

  function chercherCartes(q) {
    q = (q || "").trim();
    if (!veutCartes(q)) {
      etat.cartes = null;
      etat.cartesQ = "";
      etat.cartesErr = false;
      etat.cartesEnCours = false;
      return Promise.resolve(null);
    }
    if (etat.cartes && etat.cartesQ === q && !etat.cartesErr) return Promise.resolve(etat.cartes);
    var cached = cacheCartesLire(q);
    if (cached && Array.isArray(cached)) {
      etat.cartes = cached;
      etat.cartesQ = q;
      etat.cartesErr = false;
      etat.cartesEnCours = false;
      return Promise.resolve(cached);
    }
    var seq = ++etat.cartesSeq;
    etat.cartesEnCours = true;
    etat.cartesErr = false;
    return fetch(API + "/fr/cards?name=" + encodeURIComponent(q), { headers: { Accept: "application/json" } })
      .then(function (r) {
        if (!r.ok) throw new Error("cards");
        return r.json();
      })
      .then(function (list) {
        if (seq !== etat.cartesSeq) return etat.cartes;
        var cards = (Array.isArray(list) ? list : []).map(function (c) {
          return {
            id: c.id,
            name: c.name || "",
            localId: c.localId || "",
            image: c.image || "",
            setId: setIdDepuisCarte(c)
          };
        });
        cacheCartesEcrire(q, cards);
        etat.cartes = cards;
        etat.cartesQ = q;
        etat.cartesEnCours = false;
        etat.cartesErr = false;
        return cards;
      })
      .catch(function () {
        if (seq !== etat.cartesSeq) return etat.cartes;
        etat.cartesEnCours = false;
        etat.cartesErr = true;
        return null;
      });
  }

  function htmlGroupe(g, sets, open, renduUn) {
    var html = '<details class="mq-ext-groupe"' + (open ? " open" : "") + ' data-serie="' + escapeAttr(g.id) + '">';
    html += '<summary><span class="mq-ext-g-nom">' + escapeHtml(g.nom) + '</span>';
    if (g.dates) html += '<span class="mq-ext-g-dates">' + escapeHtml(g.dates) + '</span>';
    html += '<span class="mq-ext-g-droite"><span class="mq-ext-g-nb">' + sets.nbLib + '</span>';
    html += '<span class="mq-ext-hint" aria-hidden="true"></span></span></summary>';
    html += '<ul class="mq-ext-sets">';
    sets.liste.forEach(function (s) { html += "<li>" + renduUn(s) + "</li>"; });
    html += "</ul></details>";
    return html;
  }

  function htmlGroupesParNom(q) {
    var total = 0, visibles = 0, html = "";
    etat.groupes.forEach(function (g) {
      total += g.sets.length;
      var vis = groupeVisible(g, q);
      if (!vis.ok) return;
      visibles += vis.sets.length;
      html += htmlGroupe(g, {
        liste: vis.sets,
        nbLib: q ? vis.sets.length + " / " + g.sets.length : String(g.sets.length)
      }, !!q, function (s) { return renduSet(s, null); });
    });
    return { html: html, total: total, visibles: visibles };
  }

  function cartesDuSet(setId) {
    var q = (etat.q || "").trim();
    if (!etat.cartes || etat.cartesQ !== q) return [];
    return etat.cartes.filter(function (c) { return c.setId === setId; });
  }

  function htmlGroupesParCarte(q) {
    if (!etat.cartes || etat.cartesQ !== q || !etat.cartes.length) {
      return { html: "", sets: 0, cartes: 0 };
    }
    var parSet = {};
    etat.cartes.forEach(function (c) {
      if (!c.setId) return;
      if (!parSet[c.setId]) parSet[c.setId] = [];
      parSet[c.setId].push(c);
    });
    var ids = Object.keys(parSet);
    var used = {};
    var html = "";
    var label = q;
    etat.groupes.forEach(function (g) {
      var liste = g.sets.filter(function (s) { return parSet[s.id]; });
      if (!liste.length) return;
      liste = liste.slice().sort(function (a, b) {
        return (a.date || "9999").localeCompare(b.date || "9999");
      });
      liste.forEach(function (s) { used[s.id] = true; });
      var nCartes = liste.reduce(function (n, s) { return n + parSet[s.id].length; }, 0);
      html += htmlGroupe(g, {
        liste: liste,
        nbLib: liste.length + " ext. · " + nCartes + " carte" + (nCartes > 1 ? "s" : "")
      }, true, function (s) { return renduSet(s, { n: parSet[s.id].length, label: label }); });
    });
    var orphelins = ids.filter(function (id) { return !used[id]; }).sort(function (a, b) {
      var da = (etat.parId[a] && etat.parId[a].date) || "9999";
      var db = (etat.parId[b] && etat.parId[b].date) || "9999";
      return da.localeCompare(db) || a.localeCompare(b);
    }).map(function (id) {
      return etat.parId[id] || {
        id: id,
        nom: id,
        date: "",
        logo: "",
        symbol: "",
        page: PAGES[id] || "",
        serieId: ""
      };
    });
    if (orphelins.length) {
      var nCartes = orphelins.reduce(function (n, s) { return n + parSet[s.id].length; }, 0);
      html += htmlGroupe({ id: "hors-catalogue", nom: "Autres listes TCGdex", dates: "" }, {
        liste: orphelins,
        nbLib: orphelins.length + " ext. · " + nCartes + " carte" + (nCartes > 1 ? "s" : "")
      }, true, function (s) { return renduSet(s, { n: parSet[s.id].length, label: label }); });
    }
    return { html: html, sets: ids.length, cartes: etat.cartes.length };
  }

  function rendre() {
    var q = (etat.q || "").trim();
    var parNom = htmlGroupesParNom(q);
    var html = "";
    var visCartes = 0, nSetsCartes = 0;

    if (!q) {
      html = parNom.html;
    } else {
      if (parNom.html) {
        html += '<h3 class="mq-ext-bloc-titre">Par nom, année ou série</h3>' + parNom.html;
      }
      if (veutCartes(q)) {
        html += '<h3 class="mq-ext-bloc-titre">Par nom de carte</h3>';
        var pret = etat.cartes && etat.cartesQ === q && !etat.cartesEnCours;
        if (etat.cartesEnCours && etat.cartesQ !== q) {
          html += '<p class="mq-ext-wait">Recherche des cartes « ' + escapeHtml(q) + ' »…</p>';
        } else if (etat.cartesErr && etat.cartesQ === q) {
          html += '<p class="mq-ext-err">Impossible de chercher par nom de carte pour le moment.</p>';
        } else if (pret) {
          var parCarte = htmlGroupesParCarte(q);
          nSetsCartes = parCarte.sets;
          visCartes = parCarte.cartes;
          html += parCarte.html || '<p class="mq-ext-wait">Aucune carte « ' + escapeHtml(q) + " » n’a été trouvée.</p>";
        } else {
          html += '<p class="mq-ext-wait">Recherche des cartes « ' + escapeHtml(q) + ' »…</p>';
        }
      }
      if (!html) {
        html = '<p class="mq-ext-wait">Aucune extension ne correspond à cette recherche.</p>';
      }
    }

    liste.innerHTML = html;
    if (compte) {
      compte.hidden = false;
      if (!q) {
        compte.textContent = parNom.total + " extensions, groupées par série TCGdex";
      } else {
        var bits = [];
        if (parNom.visibles) {
          bits.push(parNom.visibles + " extension" + (parNom.visibles > 1 ? "s" : "") + " par nom, année ou série");
        }
        if (veutCartes(q) && etat.cartes && etat.cartesQ === q && !etat.cartesErr) {
          bits.push(nSetsCartes + " extension" + (nSetsCartes > 1 ? "s" : "") + " · " + visCartes + " carte" + (visCartes > 1 ? "s" : "") + " « " + q + " »");
        }
        compte.textContent = bits.length ? bits.join("  ·  ") : "Aucun résultat pour « " + q + " »";
      }
    }
  }

  function renduSet(s, hit) {
    var img = s.logo
      ? '<img class="mq-ext-logo" src="' + escapeAttr(s.logo) + '" alt="" width="52" height="36" loading="lazy">'
      : (s.symbol
        ? '<img class="mq-ext-sym" src="' + escapeAttr(s.symbol) + '" alt="" width="36" height="36" loading="lazy">'
        : "");
    var date = fmtDate(s.date);
    var badge = hit && hit.n
      ? '<span class="mq-ext-set-hit">' + hit.n + " carte" + (hit.n > 1 ? "s" : "") + " " + escapeHtml(hit.label || "") + "</span>"
      : "";
    var txt = '<span class="mq-ext-set-txt"><span class="mq-ext-set-ligne"><span class="mq-ext-set-nom">' + escapeHtml(s.nom) + "</span>" +
      (date ? '<span class="mq-ext-set-date">' + escapeHtml(date) + "</span>" : "") +
      "</span>" + badge + "</span>";
    if (s.page && !hit) {
      return '<a class="mq-ext-set" href="' + escapeAttr(s.page) + '">' + img + txt +
        '<span class="mq-ext-set-go">Voir la page</span></a>';
    }
    return '<button type="button" class="mq-ext-set" data-set="' + escapeAttr(s.id) + '">' + img + txt +
      '<span class="mq-ext-set-go">Voir les cartes</span></button>';
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function escapeAttr(s) { return escapeHtml(s); }

  function assurerDialogs() {
    if (dialogSet) return;
    dialogSet = document.createElement("dialog");
    dialogSet.className = "mq-ext-dialog";
    dialogSet.id = "accueil-extensions-dialog";
    dialogSet.innerHTML = '<div class="mq-ext-dialog-in"><button type="button" class="mq-ext-fermer" aria-label="Fermer">Fermer</button><h3></h3><p class="mq-ext-dialog-meta"></p><div class="mq-ext-cartes"></div></div>';
    document.body.appendChild(dialogSet);
    dialogCarte = document.createElement("dialog");
    dialogCarte.className = "mq-ext-dialog";
    dialogCarte.id = "accueil-extensions-carte";
    dialogCarte.innerHTML = '<div class="mq-ext-dialog-in mq-ext-fiche"><button type="button" class="mq-ext-fermer" aria-label="Fermer">Fermer</button><img alt=""><h3></h3><p></p><a class="mq-ext-ebay" target="_blank" rel="sponsored noopener">Rechercher les affaires</a></div>';
    document.body.appendChild(dialogCarte);
    dialogSet.addEventListener("click", function (e) {
      if (e.target === dialogSet) dialogSet.close();
      if (e.target.closest(".mq-ext-fermer")) dialogSet.close();
      var btn = e.target.closest(".mq-ext-carte");
      if (btn) ouvrirCarte(btn.getAttribute("data-json"));
    });
    dialogCarte.addEventListener("click", function (e) {
      if (e.target === dialogCarte || e.target.closest(".mq-ext-fermer")) dialogCarte.close();
    });
  }

  function ouvrirSet(id) {
    var catalogues = window.TCGDEX_SETS || {};
    var row = catalogues[id];
    var nom = row ? row[0] : ((etat.parId[id] && etat.parId[id].nom) || id);
    var dateIso = row ? row[1] : "";
    var matches = cartesDuSet(id);
    var matchIds = {};
    matches.forEach(function (c) { if (c.id) matchIds[c.id] = true; });
    assurerDialogs();
    var h3 = dialogSet.querySelector("h3");
    var meta = dialogSet.querySelector(".mq-ext-dialog-meta");
    var grille = dialogSet.querySelector(".mq-ext-cartes");
    h3.textContent = nom;
    meta.textContent = "Chargement des cartes…";
    grille.innerHTML = "";
    if (!dialogSet.open) dialogSet.showModal();
    fetchSet(id).then(function (data) {
      if (data && data.name) h3.textContent = data.name;
      var cards = ((data && data.cards) || []).slice();
      if (!cards.length && matches.length) {
        cards = matches.map(function (c) {
          return { id: c.id, name: c.name, localId: c.localId, image: c.image };
        });
      }
      cards.sort(function (a, b) {
        var am = matchIds[a.id] ? 0 : 1;
        var bm = matchIds[b.id] ? 0 : 1;
        if (am !== bm) return am - bm;
        return String(a.localId || "").localeCompare(String(b.localId || ""), "fr", { numeric: true });
      });
      var date = fmtDate(dateIso || (data && data.releaseDate) || "");
      var parts = [];
      if (date) parts.push(date);
      parts.push(cards.length + " carte" + (cards.length > 1 ? "s" : "") + " (liste TCGdex, sans prix)");
      if (matches.length) {
        parts.push(matches.length + " carte" + (matches.length > 1 ? "s" : "") + " « " + (etat.q || "").trim() + " » affichée" + (matches.length > 1 ? "s" : "") + " en premier");
      }
      var page = PAGES[id];
      meta.innerHTML = escapeHtml(parts.join(" · ")) +
        (page ? ' · <a href="' + escapeAttr(page) + '">Voir la page de l’extension</a>' : "");
      if (!cards.length) {
        grille.innerHTML = "<p>Aucune carte n’a été renvoyée pour cette extension.</p>";
        return;
      }
      grille.innerHTML = cards.map(function (c) {
        var img = c.image ? c.image + "/low.webp" : "";
        var payload = JSON.stringify({
          id: c.id,
          name: c.name,
          localId: c.localId,
          image: c.image || "",
          set: (data && data.name) || nom,
          setId: id
        });
        var hit = !!matchIds[c.id];
        return '<div class="mq-ext-carte-bloc"><button type="button" class="mq-ext-carte' + (hit ? " mq-ext-carte-match" : "") + '" data-json="' + escapeAttr(payload) + '">' +
          (img ? '<img src="' + escapeAttr(img) + '" alt="" loading="lazy" width="96" height="134">' : "") +
          (hit ? '<span class="mq-ext-carte-match-tag">Correspondance</span>' : "") +
          "<b>" + escapeHtml(c.name || "") + "</b>" +
          "<small>n° " + escapeHtml(String(c.localId || "")) + "</small></button>" +
          '<div class="mq-ext-carte-actions"><a class="mq-ext-set-carte" href="' + escapeAttr(pageDuSet(id)) + '">Set de la carte</a>' +
          '<a class="mq-ext-set-carte" href="' + escapeAttr(lienArchive365(c.name, c.localId, (data && data.name) || nom)) + '">Ventes 365 jours</a>' +
          '<a class="mq-ext-set-carte" href="' + escapeAttr(lienVentesPassees(c.name, c.localId, (data && data.name) || nom)) + '">Ventes passées</a></div></div>';
      }).join("");
    }).catch(function () {
      if (matches.length) {
        meta.textContent = "Liste partielle à partir de la recherche de cartes (sans prix).";
        grille.innerHTML = matches.map(function (c) {
          var img = c.image ? c.image + "/low.webp" : "";
          var payload = JSON.stringify({
            id: c.id, name: c.name, localId: c.localId, image: c.image || "", set: nom, setId: id
          });
          return '<div class="mq-ext-carte-bloc"><button type="button" class="mq-ext-carte mq-ext-carte-match" data-json="' + escapeAttr(payload) + '">' +
            (img ? '<img src="' + escapeAttr(img) + '" alt="" loading="lazy" width="96" height="134">' : "") +
            '<span class="mq-ext-carte-match-tag">Correspondance</span>' +
            "<b>" + escapeHtml(c.name || "") + "</b>" +
            "<small>n° " + escapeHtml(String(c.localId || "")) + "</small></button>" +
            '<div class="mq-ext-carte-actions"><a class="mq-ext-set-carte" href="' + escapeAttr(pageDuSet(id)) + '">Set de la carte</a>' +
            '<a class="mq-ext-set-carte" href="' + escapeAttr(lienArchive365(c.name, c.localId, nom)) + '">Ventes 365 jours</a>' +
            '<a class="mq-ext-set-carte" href="' + escapeAttr(lienVentesPassees(c.name, c.localId, nom)) + '">Ventes passées</a></div></div>';
        }).join("");
        return;
      }
      meta.textContent = "Impossible de charger les cartes de cette extension pour le moment.";
    });
  }

  function fetchSet(id) {
    return fetch(API + "/fr/sets/" + encodeURIComponent(id), { headers: { Accept: "application/json" } })
      .then(function (r) {
        if (r.ok) return r.json();
        return fetch(API + "/en/sets/" + encodeURIComponent(id), { headers: { Accept: "application/json" } })
          .then(function (r2) {
            if (!r2.ok) throw new Error("set");
            return r2.json();
          });
      });
  }

  function ouvrirCarte(raw) {
    var c;
    try { c = JSON.parse(raw); } catch (e) { return; }
    assurerDialogs();
    var img = dialogCarte.querySelector("img");
    var h3 = dialogCarte.querySelector("h3");
    var p = dialogCarte.querySelector("p");
    var a = dialogCarte.querySelector(".mq-ext-ebay");
    h3.textContent = c.name || "";
    p.textContent = (c.set ? c.set + " · " : "") + (c.localId ? "n° " + c.localId : "");
    if (c.image) {
      img.src = c.image + "/high.webp";
      img.alt = c.name || "";
      img.hidden = false;
    } else {
      img.removeAttribute("src");
      img.hidden = true;
    }
    var nkw = "carte Pokémon " + (c.name || "") + " " + (c.set || "") + (c.localId ? " " + c.localId : "");
    a.href = ebayUrl(nkw, "accueil-ext");
    if (!dialogCarte.open) dialogCarte.showModal();
  }

  function charger() {
    if (etat.charge || etat.enCours) return;
    etat.enCours = true;
    liste.innerHTML = '<p class="mq-ext-wait">Chargement des extensions…</p>';
    var jobs = [];
    if (!window.TCGDEX_SETS) jobs.push(loadScript("data-tcgdex-sets.js"));
    if (!window.TCGDEX_SERIES) jobs.push(loadScript("data-tcgdex-series.js"));
    Promise.all(jobs).then(function () {
      if (!window.TCGDEX_SETS || !window.TCGDEX_SERIES) throw new Error("données manquantes");
      construire();
      etat.charge = true;
      etat.enCours = false;
      rendre();
      if (veutCartes(etat.q)) {
        chercherCartes(etat.q).then(function () { rendre(); });
      }
    }).catch(function () {
      etat.enCours = false;
      liste.innerHTML = '<p class="mq-ext-err">Impossible de charger la liste des extensions pour le moment. Réessayez en rouvrant ce bloc.</p>';
    });
  }

  var sum = box.querySelector(":scope > summary");
  if (sum) {
    sum.addEventListener("click", function (e) {
      e.preventDefault();
    });
  }
  box.addEventListener("toggle", function () {
    if (!box.open) {
      box.open = true;
      return;
    }
    charger();
  });
  if (champ) {
    var tmrSet, tmrCartes;
    champ.addEventListener("input", function () {
      etat.q = champ.value || "";
      clearTimeout(tmrSet);
      clearTimeout(tmrCartes);
      tmrSet = setTimeout(rendre, 120);
      tmrCartes = setTimeout(function () {
        chercherCartes(etat.q).then(function () { rendre(); });
      }, 350);
    });
  }
  liste.addEventListener("click", function (e) {
    var btn = e.target.closest("button.mq-ext-set[data-set]");
    if (!btn) return;
    ouvrirSet(btn.getAttribute("data-set"));
  });
  function setDepuisUrl() {
    var id = "";
    try { id = (new URLSearchParams(location.search).get("set") || "").trim(); } catch (e) { return; }
    if (!id) return;
    box.open = true;
    charger();
    var n = 0;
    (function wait() {
      if (etat.charge) { ouvrirSet(id); return; }
      if (++n > 80) return;
      setTimeout(wait, 100);
    })();
  }
  box.open = true;
  if (box.open) charger();
  setDepuisUrl();
})();
