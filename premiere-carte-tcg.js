/* Première carte TCG, archives eBay, cote, rang et indice — Le Coin de Mimiqui.
   Données : liste des 1025 (cette page), dates TCGdex, ventes des archives de séries.
   Aucun prix inventé. mes-prix.json = surcharge manuelle optionnelle. */
(function (w) {
  "use strict";
  var CAMPID = "5339225196";
  var V = "20261203j";
  var SENTINELLE = 8888888.88;
  var ARCHIVES = [
    { slug: "jungle", global: "JUNGLE_VENTES" },
    { slug: "fossile", global: "FOSSILE_VENTES" },
    { slug: "team-rocket", global: "TEAM_ROCKET_VENTES" },
    { slug: "neo-genesis", global: "NEO_GENESIS_VENTES" },
    { slug: "neo-discovery", global: "NEO_DISCOVERY_VENTES" },
    { slug: "neo-revelation", global: "NEO_REVELATION_VENTES" },
    { slug: "neo-destiny", global: "NEO_DESTINY_VENTES" },
    { slug: "expedition", global: "EXPEDITION_VENTES" },
    { slug: "aquapolis", global: "AQUAPOLIS_VENTES" },
    { slug: "skyridge", global: "SKYRIDGE_VENTES" },
    { slug: "pouvoirs-emergents", global: "POUVOIRS_EMERGENTS_VENTES" },
    { slug: "set-de-base", global: "SET_DE_BASE_VENTES", verrou: "set-de-base" }
  ];
  var POIDS_RARETE = [
    [/^secr[eè]te|secret|hyper rare|rainbow|illustration sp[eé]ciale/i, 6],
    [/^illustration rare|amazing rare|shiny/i, 5],
    [/^ultra|rare ultra|vmax|vstar|\bgx\b|\bex\b/i, 4.5],
    [/holographique|holo/i, 3],
    [/^rare$/i, 2],
    [/peu commune|^unco/i, 1.5],
    [/commune|common/i, 1]
  ];
  var API = "https://api.tcgdex.net/v2";
  var TCGDEX_VERS_SLUG = {
    base1: "set-de-base", base2: "jungle", base3: "fossile", base5: "team-rocket",
    jungle: "jungle", fossil: "fossile", fossile: "fossile",
    neo1: "neo-genesis", neo2: "neo-discovery", neo3: "neo-revelation", neo4: "neo-destiny",
    ecard1: "expedition", ecard2: "aquapolis", ecard3: "skyridge", bw2: "pouvoirs-emergents"
  };

  function $(id) { return document.getElementById(id); }
  function vm() { return w.mimiquiVenteMax || null; }
  function dateFR(iso) {
    if (vm() && vm().dateFR) return vm().dateFR(iso);
    if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(String(iso))) return "";
    var p = String(iso).slice(0, 10).split("-");
    return p[2] + "/" + p[1] + "/" + p[0];
  }
  function normNom(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[♀]/g, "f").replace(/[♂]/g, "m").replace(/['’.]/g, "").replace(/[^a-z0-9]+/g, "");
  }
  function memeEspece(nomCarte, nomEspece) {
    var a = normNom(nomCarte), b = normNom(nomEspece);
    if (!a || !b) return false;
    if (a === b) return true;
    if (a.indexOf(b) === 0 && a.length > b.length) {
      var next = a.charAt(b.length);
      if (/[0-9]/.test(next)) return false;
      return true;
    }
    return false;
  }
  function estGradee(v) {
    if (vm() && vm().estGradee) return vm().estGradee(v);
    if (!v) return true;
    if (v.gradee === true) return true;
    var t = [v.titre, v.etat, v.condition, v.grade].filter(Boolean).join(" ");
    return /\b(psa|cgc|bgs|beckett|pca|ccc|sgc|ace grading|ace\s*\d|graded|grad[ée]e?s?)\b/i.test(t);
  }
  function prixUtilisable(v) {
    if (vm() && vm().prixUtilisable) return vm().prixUtilisable(v);
    if (!v || v.prix_masque) return false;
    var p = Number(v.prix);
    if (!isFinite(p) || p <= 0) return false;
    if (Math.abs(p - SENTINELLE) < 1) return false;
    return true;
  }
  function ebayLien(url) {
    if (vm() && vm().ebayLien) return vm().ebayLien(url);
    if (!url || url.indexOf("http") !== 0) return "";
    if (/campid=\d+/.test(url)) return url.replace(/campid=\d+/, "campid=" + CAMPID);
    return url + (url.indexOf("?") >= 0 ? "&" : "?") + "campid=" + CAMPID + "&mkcid=1&mkevt=1&toolid=10001";
  }
  function poidsRarete(rarete) {
    var s = String(rarete || "").trim();
    if (!s) return { w: 2, lib: "rareté non indiquée (poids 2)" };
    for (var i = 0; i < POIDS_RARETE.length; i++) {
      if (POIDS_RARETE[i][0].test(s)) return { w: POIDS_RARETE[i][1], lib: s };
    }
    return { w: 2, lib: s + " (poids par défaut 2)" };
  }
  function poidsAnciennete(dateCarte, datePremiere) {
    if (!dateCarte || !datePremiere || dateCarte < "1996-10-20") return { w: 1, lib: "date de série non utilisable (poids 1)" };
    if (dateCarte === datePremiere) return { w: 3, lib: "première apparition (poids 3)" };
    var ans = (Date.parse(dateCarte) - Date.parse(datePremiere)) / (365.25 * 24 * 3600 * 1000);
    if (!isFinite(ans)) return { w: 1, lib: "date non utilisable (poids 1)" };
    if (ans < 0) ans = 0;
    if (ans <= 2) return { w: 2, lib: "dans les 2 ans suivant la 1re apparition (poids 2)" };
    var w = 1 + 1 / (1 + ans / 2);
    return { w: w, lib: "plus tardive (poids " + w.toFixed(2) + ")" };
  }
  function euro(n) {
    if (vm() && vm().euro) return vm().euro(n);
    if (!isFinite(n)) return "—";
    return n.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
  }
  function esc(s) {
    return String(s ?? "").replace(/[&<>"]/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c];
    });
  }
  function setIdOf(card) {
    var cid = String(card && card.id || "");
    var local = String(card && card.localId != null ? card.localId : "");
    if (!cid) return "";
    if (local && cid.slice(-(local.length + 1)) === "-" + local) return cid.slice(0, -(local.length + 1));
    if (cid.indexOf("-") >= 0) return cid.slice(0, cid.lastIndexOf("-"));
    return "";
  }
  function numNorm(num) {
    var s = String(num || "").trim();
    var m = s.match(/^(\d+)\s*\/\s*(\d+)$/);
    if (m) return String(parseInt(m[1], 10)) + "/" + m[2];
    if (/^\d+$/.test(s)) return String(parseInt(s, 10));
    return s.toLowerCase();
  }
  function avisIndice(ind) {
    if (ind == null) return { t: "non classé", d: "Aucune vente brute archivée pour ce Pokémon : pas de cote, donc pas de rang ni d’indice." };
    if (ind >= 9) return { t: "très recherché", d: "Indice 9 ou 10 : parmi les cotes les plus hautes (dernier ou avant-dernier décile)." };
    if (ind >= 6) return { t: "recherché", d: "Indice 6 à 8 : cote au-dessus de la médiane des Pokémon classés." };
    if (ind >= 3) return { t: "moyen", d: "Indice 3 à 5 : cote dans la partie intermédiaire du classement." };
    return { t: "peu recherché", d: "Indice 1 ou 2 : parmi les cotes les plus basses des Pokémon qui ont au moins une vente." };
  }

  var etat = {
    pret: false,
    parN: {},
    listes: [],
    archivesChargees: false
  };

  function metaDe(slug) {
    return (w.SERIES_CARTES_META || {})[slug] || null;
  }
  function rareteArchive(slug, carte) {
    var meta = metaDe(slug);
    if (!meta) return "";
    var numero = numNorm(carte.numero || carte.n);
    for (var i = 0; i < (meta.cartes || []).length; i++) {
      var c = meta.cartes[i];
      if (numNorm(c.numero) === numero || String(c.n) === String(carte.n) || numNorm(c.n) === numero)
        return c.rarete || "";
    }
    return "";
  }
  function dateSerieArchive(slug) {
    var meta = metaDe(slug);
    return (meta && meta.date) || "";
  }
  function premiereDe(n) {
    var data = w.POKEMON_PREMIERE_CARTE;
    if (!data || !data.pokemon) return null;
    return data.pokemon[n - 1] || null;
  }
  function maxVenteBrute(ventes) {
    if (vm() && vm().maxVenteBrute) return vm().maxVenteBrute(ventes);
    var best = null;
    (ventes || []).forEach(function (v) {
      if (estGradee(v) || !prixUtilisable(v)) return;
      if (!best || Number(v.prix) > Number(best.prix) ||
          (Number(v.prix) === Number(best.prix) && String(v.date || "") > String(best.date || ""))) {
        best = v;
      }
    });
    return best;
  }

  function collecterCartesPrix() {
    var out = [];
    ARCHIVES.forEach(function (a) {
      var pack = w[a.global];
      if (!pack || !pack.cartes) return;
      pack.cartes.forEach(function (c) {
        var vente = maxVenteBrute(c.ventes);
        var surcharge = null;
        out.push({
          slug: a.slug,
          nom: c.nom,
          numero: c.numero,
          n: c.n,
          rarete: rareteArchive(a.slug, c),
          date_serie: dateSerieArchive(a.slug),
          vente: vente,
          verrou: !!a.verrou
        });
      });
    });
    return out;
  }

  function appliquerSurcharges(cartes, mesPrix) {
    if (!mesPrix || typeof mesPrix !== "object") return;
    Object.keys(mesPrix).forEach(function (id) {
      if (id.charAt(0) === "_") return;
      var val = mesPrix[id];
      var prix = (val && typeof val === "object") ? Number(val.prix) : Number(val);
      if (!isFinite(prix) || prix <= 0) return;
      var deja = cartes.filter(function (c) { return c.tcgdex_id === id; });
      var rec = {
        surcharge: true,
        tcgdex_id: id,
        prix_manuel: prix,
        vente: {
          prix: prix,
          date: (val && val.date) || "",
          titre: "Surcharge manuelle (mes-prix.json)",
          lien: "",
          devise: "EUR"
        }
      };
      if (deja.length) {
        deja.forEach(function (c) {
          c.surcharge = true;
          c.vente = rec.vente;
        });
      } else {
        cartes.push(rec);
      }
    });
  }

  function attribuerEspeces(cartes, noms) {
    cartes.forEach(function (c) {
      if (c.n_pkm) return;
      if (!c.nom) return;
      for (var i = 0; i < noms.length; i++) {
        if (memeEspece(c.nom, noms[i])) { c.n_pkm = i + 1; break; }
      }
    });
  }

  function calculerTout() {
    var data = w.POKEMON_PREMIERE_CARTE;
    var noms = [];
    if (w.mimiquiApparition && w.mimiquiApparition.NOMS && w.mimiquiApparition.NOMS.length === 1025) {
      noms = w.mimiquiApparition.NOMS.slice();
    } else if (data && data.pokemon) {
      noms = data.pokemon.map(function (p) { return p.nom_fr; });
    } else {
      noms = Array.from(document.querySelectorAll(".g a.c")).map(function (c) {
        var s = c.querySelector("span");
        return s ? s.textContent.trim() : "";
      });
    }
    var mes = w.MES_PRIX || {};
    var cartes = collecterCartesPrix();
    appliquerSurcharges(cartes, mes);
    attribuerEspeces(cartes, noms);

    var parN = {};
    for (var n = 1; n <= 1025; n++) {
      var prem = premiereDe(n) || { n: n, nom_fr: noms[n - 1] || "", nom_en: "", premiere: null };
      parN[n] = {
        n: n,
        nom_fr: prem.nom_fr || noms[n - 1] || "",
        nom_en: prem.nom_en || "",
        generation: prem.generation || 0,
        premiere: prem.premiere || null,
        statut_premiere: prem.statut || (prem.premiere ? null : "non trouvé"),
        cartes_prix: [],
        cartes_sans: [],
        cote: null,
        rang: null,
        indice: null,
        avis: avisIndice(null),
        vente_poids: null,
        vente_max: null
      };
    }

    cartes.forEach(function (c) {
      var n = c.n_pkm;
      if (!n || !parN[n]) return;
      var datePrem = (parN[n].premiere && parN[n].premiere.date) || "";
      if (!c.vente) {
        parN[n].cartes_sans.push(c);
        return;
      }
      var pr = poidsRarete(c.rarete);
      var pa = poidsAnciennete(c.date_serie, datePrem);
      var poids = pr.w * pa.w;
      var prix = Number(c.vente.prix);
      var ligne = {
        slug: c.slug,
        nom: c.nom,
        numero: c.numero,
        tcgdex_id: c.tcgdex_id || "",
        rarete: c.rarete,
        date_serie: c.date_serie,
        w_rarete: pr.w,
        w_age: pa.w,
        lib_rarete: pr.lib,
        lib_age: pa.lib,
        poids: poids,
        prix: prix,
        contrib: prix * poids,
        vente: c.vente,
        surcharge: !!c.surcharge
      };
      parN[n].cartes_prix.push(ligne);
    });

    var classes = [];
    for (n = 1; n <= 1025; n++) {
      var rec = parN[n];
      var somP = 0, somW = 0, best = null, bestPrix = null;
      rec.cartes_prix.forEach(function (l) {
        somP += l.contrib;
        somW += l.poids;
        if (!best || l.poids > best.poids || (l.poids === best.poids && l.prix > best.prix)) best = l;
        var d = (l.vente && l.vente.date) || "";
        if (!bestPrix || l.prix > bestPrix.prix || (l.prix === bestPrix.prix && String(d) > String((bestPrix.vente && bestPrix.vente.date) || ""))) bestPrix = l;
      });
      rec.vente_max = bestPrix;
      if (somW > 0) {
        rec.cote = somP / somW;
        rec.vente_poids = best;
        classes.push(rec);
      }
    }
    classes.sort(function (a, b) {
      if (b.cote !== a.cote) return b.cote - a.cote;
      return a.n - b.n;
    });
    var N = classes.length;
    classes.forEach(function (rec, i) {
      rec.rang = i + 1;
      rec.total_classes = N;
      rec.indice = Math.min(10, Math.max(1, Math.floor(((N - rec.rang) / N) * 10) + 1));
      rec.avis = avisIndice(rec.indice);
    });

    var evs = Array.isArray(w.TENDANCES) ? w.TENDANCES : [];
    evs.forEach(function (ev) {
      var n = resoudrePokemonTendance(ev, noms, noms.map(function (_, i) { return (premiereDe(i + 1) || {}).nom_en || ""; }));
      if (!n || !parN[n] || parN[n].cote == null) return;
      var coef = coefficientTendance(ev);
      if (!coef) return;
      var item = {
        evenement: ev.evenement || "événement",
        date: ev.date,
        impact: coef.impact,
        k: coef.k,
        prox: coef.prox,
        J: coef.J,
        cote_prevue: parN[n].cote * (1 + coef.k)
      };
      parN[n].tendances = parN[n].tendances || [];
      parN[n].tendances.push(item);
    });
    for (n = 1; n <= 1025; n++) {
      var evl = parN[n].tendances || [];
      if (!evl.length || parN[n].cote == null) { parN[n].hausse = null; continue; }
      evl.sort(function (a, b) { return b.k - a.k; });
      parN[n].hausse = evl[0];
    }

    etat.parN = parN;
    etat.listes = classes;
    etat.pret = true;
    return parN;
  }

  function ligneHausse(rec) {
    if (!rec || !rec.hausse) return "";
    var h = rec.hausse;
    var pct = Math.round(h.k * 100);
    var s = "↑ estimation : +" + pct + " %";
    if (h.evenement) s += " · " + h.evenement;
    if (h.date) s += " (" + dateFR(h.date) + ")";
    return s;
  }
  function ligneCote(rec) {
    if (!rec || rec.cote == null) return "Cote : non disponible · non classé";
    var d = rec.vente_poids && rec.vente_poids.vente && dateFR(rec.vente_poids.vente.date);
    var s = "Cote : " + euro(rec.cote);
    if (d) s += " · " + d;
    if (rec.rang) s += " · Rang " + rec.rang + "/" + rec.total_classes + " · Indice " + rec.indice + "/10 · " + rec.avis.t;
    return s;
  }
  function lignePremiere(pr) {
    if (!pr || !pr.date) return "1re carte TCG : non trouvé";
    var s = "1re carte TCG : " + dateFR(pr.date);
    if (pr.serie) s += " · " + pr.serie;
    if (pr.numero) s += " · n° " + pr.numero;
    return s;
  }

  function annoterListe() {
    var page = (location.pathname.split("/").pop() || "").toLowerCase();
    if (page !== "cartes-pokemon.html") return;
    var cs = document.querySelectorAll(".g a.c");
    cs.forEach(function (c) {
      var n = +c.dataset.n || +(c.getAttribute("href") || "").split("n=")[1];
      if (!n) return;
      var rec = etat.parN[n];
      if (!rec) return;
      c.dataset.nomEn = rec.nom_en || "";
      c.dataset.cote = rec.cote != null ? String(rec.cote) : "";
      c.dataset.rang = rec.rang != null ? String(rec.rang) : "";
      c.dataset.indice = rec.indice != null ? String(rec.indice) : "";
      var en = c.querySelector(".tcg-en");
      if (!en && rec.nom_en) {
        en = document.createElement("small");
        en.className = "tcg-en";
        c.appendChild(en);
      }
      if (en) en.textContent = rec.nom_en ? rec.nom_en : "";
      var p1 = c.querySelector(".tcg-1re");
      if (!p1) { p1 = document.createElement("small"); p1.className = "tcg-1re"; c.appendChild(p1); }
      p1.textContent = lignePremiere(rec.premiere);
      var p2 = c.querySelector(".tcg-cote");
      if (!p2) { p2 = document.createElement("small"); p2.className = "tcg-cote"; c.appendChild(p2); }
      p2.textContent = ligneCote(rec);
      var p3 = c.querySelector(".tcg-hausse");
      var lh = ligneHausse(rec);
      if (lh) {
        if (!p3) { p3 = document.createElement("small"); p3.className = "tcg-hausse"; c.appendChild(p3); }
        p3.textContent = lh;
        p3.hidden = false;
      } else if (p3) { p3.textContent = ""; p3.hidden = true; }
    });
    if (typeof w.mimiquiMajPokedex === "function") w.mimiquiMajPokedex();
  }

  function filtreExtra(n) {
    var rec = etat.parN[n];
    var an = $("annee-tcg");
    if (an && an.value) {
      if (an.value === "none") {
        if (rec && rec.premiere && rec.premiere.date) return false;
      } else {
        var d = rec && rec.premiere && rec.premiere.date;
        if (!d || d.slice(0, 4) !== an.value) return false;
      }
    }
    var ir = $("indice-tcg");
    if (ir && ir.value) {
      if (ir.value === "non") { if (rec && rec.indice != null) return false; }
      else if (ir.value.indexOf("-") >= 0) {
        var ab = ir.value.split("-").map(Number);
        if (!rec || rec.indice == null || rec.indice < ab[0] || rec.indice > ab[1]) return false;
      } else if (!rec || rec.indice !== +ir.value) return false;
    }
    var rg = $("rang-tcg");
    if (rg && rg.value) {
      if (rg.value === "non") { if (rec && rec.rang != null) return false; }
      else if (rg.value === "classes") { if (!rec || rec.rang == null) return false; }
      else if (rg.value === "11-50") {
        if (!rec || rec.rang == null || rec.rang < 11 || rec.rang > 50) return false;
      } else if (rg.value === "51-100") {
        if (!rec || rec.rang == null || rec.rang < 51 || rec.rang > 100) return false;
      } else if (rg.value === "plus" || rg.value === "au-dela") {
        if (!rec || rec.rang == null || rec.rang <= 100) return false;
      } else if (rg.value.indexOf("top") === 0) {
        var top = +rg.value.slice(3);
        if (!rec || rec.rang == null || rec.rang > top) return false;
      }
    }
    return true;
  }
  function dateTcg(n) {
    var d = etat.parN[n] && etat.parN[n].premiere && etat.parN[n].premiere.date;
    return d || "9999-99-99";
  }
  function coteTcg(n) {
    var c = etat.parN[n] && etat.parN[n].cote;
    return c == null ? -1 : c;
  }
  function rangTcg(n) {
    var r = etat.parN[n] && etat.parN[n].rang;
    return r == null ? 1e9 : r;
  }
  function indiceTcg(n) {
    var i = etat.parN[n] && etat.parN[n].indice;
    return i == null ? -1 : i;
  }

  w.mimiquiAnneeTcg = function (n, an) { return filtreExtra(n); };
  w.mimiquiDateTcg = dateTcg;
  w.mimiquiCoteTcg = coteTcg;
  w.mimiquiRangTcg = rangTcg;
  w.mimiquiIndiceTcg = indiceTcg;
  w.mimiquiHausseTcg = function (n) {
    var h = etat.parN[n] && etat.parN[n].hausse;
    return h ? h.k : -1;
  };
  w.mimiquiFiltreTcg = filtreExtra;

  function remplirFiltres() {
    var an = $("annee-tcg");
    if (an && !an.dataset.ok) {
      var years = {};
      for (var n = 1; n <= 1025; n++) {
        var d = etat.parN[n] && etat.parN[n].premiere && etat.parN[n].premiere.date;
        if (d) years[d.slice(0, 4)] = 1;
      }
      Object.keys(years).sort().forEach(function (y) {
        an.appendChild(new Option(y, y));
      });
      an.appendChild(new Option("1re carte non trouvée", "none"));
      an.dataset.ok = "1";
    }
  }

  function css() {
    if ($("tcg-premiere-css")) return;
    var s = document.createElement("style");
    s.id = "tcg-premiere-css";
    s.textContent = [
      ".tcg-en{display:block;font-size:.72rem;color:var(--muted,#5a5a5a);font-weight:400}",
      ".tcg-1re,.tcg-cote{display:block;margin-top:4px;font-size:.65rem;font-weight:600;line-height:1.35;color:#0b3d91;background:#e8eef8;border-radius:6px;padding:4px 6px}",
      ".tcg-cote{color:#7a1c1c;background:#f8ecec}",
      ".tcg-hausse{display:block;margin-top:4px;font-size:.65rem;font-weight:700;line-height:1.35;color:#0b5a2a;background:#e7f6ec;border-radius:6px;padding:4px 6px}",
      ".intro-tcg{max-width:52rem;margin:0 auto 1rem;color:var(--muted,#5a5a5a);font-size:.95rem}",
      "#tcg-fiche{border:none;padding:0;max-width:min(980px,96vw);width:980px;background:transparent}",
      "#tcg-fiche::backdrop{background:rgba(17,17,17,.55)}",
      ".tcg-box{background:#fff;border-radius:16px;border:1px solid #e3e3e3;max-height:92vh;overflow:auto;padding:20px 22px 28px;font:16px/1.5 'Source Sans 3',Helvetica,Arial,sans-serif}",
      ".tcg-box h2{font-family:'Bodoni Moda',Georgia,serif;font-size:1.8rem;margin:0 0 .2rem}",
      ".tcg-fermer{float:right;border:0;background:#111;color:#fff;border-radius:999px;padding:6px 12px;cursor:pointer;font-weight:700}",
      ".tcg-meta{margin:.4rem 0 .55rem;color:#333}",
      "#tcg-toutes-slot{margin:0 0 14px}",
      "#tcg-etoile-haut:empty{display:none}",
      ".tcg-formule{background:#f6f5f2;border-radius:12px;padding:12px 14px;margin:10px 0 16px;font-size:.9rem}",
      ".tcg-onglets{display:flex;gap:8px;margin:12px 0}",
      ".tcg-onglets button{border:1px solid #111;background:#fff;border-radius:999px;padding:6px 14px;font-weight:700;cursor:pointer}",
      ".tcg-onglets button.on{background:#111;color:#fff}",
      ".tcg-grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,140px));justify-content:start;gap:10px}",
      ".tcg-k{border:1px solid #e3e3e3;border-radius:10px;padding:6px;background:#fafafa;font-size:.75rem;line-height:1.3;max-width:140px;min-width:0}",
      ".tcg-k button.tcg-zoom-btn{display:block;width:100%;margin:0;padding:0;border:0;background:transparent;cursor:zoom-in}",
      ".tcg-k img{width:100%;max-width:140px;height:auto;aspect-ratio:63/88;object-fit:contain;background:#eee;border-radius:6px;display:block}",
      ".tcg-k .id{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.68rem;background:#eee;padding:1px 4px;border-radius:4px;word-break:break-all}",
      ".tcg-k .prix{font-weight:700;color:#9b1c1c;margin-top:4px}",
      ".tcg-k .sans{font-weight:600;color:#5a5a5a;margin-top:4px}",
      ".tcg-k a{color:#0b3d91}",
      "a.c.tcg-ouvert{outline:2px solid #d0021b;outline-offset:2px}",
      ".visually-hidden{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}",
      "#accueil-programme{margin:1.35rem auto 0;padding:0 0 .2rem}",
      "#accueil-programme .ap-prog-in{background:#fff;border:1px solid rgba(17,17,17,.14);border-top:6px solid #d0021b;border-radius:14px;padding:22px 26px 20px}",
      "#accueil-programme h2{font-family:var(--titre-font,'Bodoni Moda',Georgia,serif);font-size:clamp(1.45rem,3.2vw,2.1rem);font-weight:500;line-height:1.15;margin:0 0 .45rem;color:#111}",
      "#accueil-programme .ap-prog-chapo{margin:0 0 1rem;max-width:52rem;color:#222;font-size:.95rem}",
      "#accueil-programme .ap-prog-chapo a{color:#d0021b;font-weight:700}",
      "#accueil-programme .ap-prog-outils{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:0 0 14px}",
      "#accueil-programme-q{flex:1;min-width:200px;max-width:28rem;padding:10px 12px;font-size:1rem;border:1px solid #ccc;border-radius:10px}",
      "#accueil-programme .ap-prog-lien{display:inline-block;background:#111;color:#fff;text-decoration:none;border-radius:999px;padding:8px 14px;font-weight:700;font-size:.9rem}",
      "#accueil-programme-liste{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px}",
      "#accueil-programme-liste .ap-prog-c{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;margin:0;padding:10px 8px;border:1px solid #e3e3e3;border-radius:12px;background:#fafafa;cursor:pointer;font:inherit;color:inherit}",
      "#accueil-programme-liste .ap-prog-c:hover,#accueil-programme-liste .ap-prog-c:focus{outline:2px solid #d0021b;outline-offset:2px}",
      "#accueil-programme-liste img{width:96px;height:96px;object-fit:contain}",
      "#accueil-programme-liste b{font-size:.75rem;color:#777;font-weight:700}",
      "#accueil-programme-liste .nom{font-size:.95rem;font-weight:700;line-height:1.25}",
      "#accueil-programme-liste .nom small{display:block;font-weight:400;color:#5a5a5a;font-size:.75rem}",
      "#accueil-programme-liste .cote{font-size:.72rem;font-weight:600;line-height:1.35;color:#7a1c1c;background:#f8ecec;border-radius:6px;padding:4px 6px}",
      "#accueil-programme-liste .ap-prog-film{display:block;margin-top:2px;padding:5px 6px;border-radius:6px;background:#0b3d91;color:#fff;font-size:.7rem;font-weight:700;line-height:1.3;text-align:left}",
      "@media (max-width:560px){#accueil-programme .ap-prog-in{padding:16px 14px}#accueil-programme-liste{grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px}#accueil-programme-liste img{width:80px;height:80px}}",
      "#tcg-zoom{display:none;position:fixed;inset:0;z-index:10050;background:rgba(17,17,17,.82);align-items:center;justify-content:center;padding:24px}",
      "#tcg-zoom.on{display:flex}",
      "#tcg-zoom img{max-width:min(92vw,520px);max-height:88vh;width:auto;height:auto;border-radius:10px;box-shadow:0 8px 40px rgba(0,0,0,.45)}",
      "#tcg-zoom .tcg-zoom-fermer{position:absolute;top:16px;right:16px;border:0;background:#fff;color:#111;border-radius:999px;padding:6px 12px;font-weight:700;cursor:pointer}",
      "@media (max-width:560px){.tcg-grille{grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px}.tcg-k{max-width:none}.tcg-k img{max-width:none}}",
      "#accueil-programme .ap-prog-outils{position:relative}",
      "#accueil-programme .ap-prog-cherche{position:relative;flex:1 1 220px;min-width:200px;max-width:32rem}",
      "#accueil-programme .ap-prog-cherche #accueil-programme-q{width:100%;max-width:none}",
      "#accueil-programme .ap-prog-filtres{display:flex;flex-wrap:wrap;gap:8px;align-items:center;width:100%}",
      "#accueil-programme .ap-prog-filtres select,#outils #annee-tcg,#outils #rang-tcg,#outils #indice-tcg{font:600 .85rem 'Source Sans 3',Arial,sans-serif;padding:7px 12px;border:1px solid #111;border-radius:999px;background:#fff;cursor:pointer;min-height:40px}",
      "#accueil-programme-compte{font-size:.85rem;color:#5a5a5a;margin-left:auto}",
      ".tcg-apercu{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:90;background:#fff;border:1px solid #111;border-radius:14px;box-shadow:0 12px 32px rgba(0,0,0,.18);max-height:min(70vh,440px);overflow:auto;padding:6px;text-align:left}",
      ".tcg-apercu[hidden]{display:none!important}",
      ".tcg-apercu .tcg-sugg{display:flex;align-items:center;gap:8px;width:100%;margin:0 0 4px;padding:6px 8px;border:0;border-radius:10px;background:transparent;box-sizing:border-box}",
      ".tcg-apercu .tcg-sugg:hover,.tcg-apercu .tcg-sugg[aria-selected='true']{background:#f6f5f2}",
      ".tcg-apercu .tcg-sugg-top{background:#fff8f0;border:1px solid #d0021b;margin-bottom:8px}",
      ".tcg-apercu .tcg-sugg-top:hover,.tcg-apercu .tcg-sugg-top[aria-selected='true']{background:#ffefe6}",
      ".tcg-apercu .tcg-sugg-main{display:flex;align-items:center;gap:10px;flex:1 1 auto;min-width:0;margin:0;padding:4px 2px;border:0;border-radius:8px;background:transparent;cursor:pointer;font:inherit;color:inherit;text-align:left;min-height:48px}",
      ".tcg-apercu .tcg-sugg img{width:40px;height:40px;object-fit:contain;flex:none;background:#f3f3f3;border-radius:8px}",
      ".tcg-apercu .tcg-sugg-txt{display:flex;flex-direction:column;gap:2px;min-width:0}",
      ".tcg-apercu .tcg-sugg-kicker{font:700 .68rem/1.2 'Source Sans 3',Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#d0021b}",
      ".tcg-apercu .tcg-sugg-txt b{font:700 1rem 'Source Sans 3',Arial,sans-serif}",
      ".tcg-apercu .tcg-sugg-txt span{font-size:.78rem;color:#5a5a5a;line-height:1.3}",
      ".tcg-apercu .tcg-sugg-vente{color:#7a1c1c!important;font-weight:600}",
      ".tcg-apercu .tcg-sugg-btn{flex:none;display:inline-flex;align-items:center;justify-content:center;min-height:36px;padding:6px 10px;border-radius:999px;background:#0b3d91!important;color:#fff!important;-webkit-text-fill-color:#fff!important;font:700 .72rem/1.2 'Source Sans 3',Arial,sans-serif;text-decoration:none;white-space:nowrap}",
      ".tcg-apercu .tcg-sugg-btn:hover,.tcg-apercu .tcg-sugg-btn:focus-visible{background:#072e6e!important}",
      "@media (max-width:640px){.tcg-apercu .tcg-sugg{flex-wrap:wrap;align-items:flex-start}.tcg-apercu .tcg-sugg-main{flex:1 1 100%}.tcg-apercu .tcg-sugg-btn{margin-left:50px}}",
      ".tcg-apercu .tcg-apercu-vide{padding:10px 12px;color:#5a5a5a;font-size:.9rem}",
      "#outils{position:relative}",
      "#outils .tcg-apercu{left:0;right:0}",
      "@media (max-width:640px){#accueil-programme .ap-prog-cherche{flex:1 1 100%;max-width:none}#accueil-programme .ap-prog-filtres select{flex:1 1 100%}}"
    ].join("");
    document.head.appendChild(s);
  }

  function construireOutils() {
    var page = (location.pathname.split("/").pop() || "").toLowerCase();
    if (page !== "cartes-pokemon.html") return;
    var h1 = document.querySelector("h1");
    if (h1 && !$("premiere-tcg")) {
      var p = document.createElement("p");
      p.id = "premiere-tcg";
      p.className = "intro-tcg";
      p.innerHTML = "Première apparition dans le JCC Pokémon d’après TCGdex (sorties japonaises comprises lorsqu’une date existe ; sinon sorties internationales/EN ; « non trouvé » si rien n’est daté — aucune date inventée). Cliquez un Pokémon pour voir toutes ses cartes FR, JA et EN, la vente eBay brute la plus élevée, et le détail de sa cote. La cote, le rang et l’indice se calculent uniquement à partir des ventes eBay archivées (hors cartes gradées), éventuellement surchargées par <code>data/mes-prix.json</code>.";
      h1.insertAdjacentElement("afterend", p);
    }
    var tri = $("tri");
    if (tri && !tri.querySelector('option[value="date-tcg"]')) {
      tri.appendChild(new Option("Trier par date de 1re carte TCG", "date-tcg"));
      tri.appendChild(new Option("Trier par cote", "cote-tcg"));
      tri.appendChild(new Option("Trier par rang", "rang-tcg"));
      tri.appendChild(new Option("Trier par indice", "indice-tcg"));
      tri.appendChild(new Option("Trier par hausse prévue", "hausse-tcg"));
    }
    var ligne = document.querySelector("#outils .ligne2") || $("outils");
    if (ligne && !$("annee-tcg")) {
      var an = document.createElement("select");
      an.id = "annee-tcg";
      an.setAttribute("aria-label", "Filtrer par année de première carte TCG");
      an.appendChild(new Option("Toutes les années (1re carte TCG)", ""));
      ligne.appendChild(an);
      var rg = document.createElement("select");
      rg.id = "rang-tcg";
      rg.setAttribute("aria-label", "Filtrer par rang");
      [["", "Tous les rangs"], ["top10", "Top 10"], ["top50", "Top 50"], ["top100", "Top 100"], ["classes", "Classés seulement"], ["non", "Non classés"]].forEach(function (o) {
        rg.appendChild(new Option(o[1], o[0]));
      });
      ligne.appendChild(rg);
      var ir = document.createElement("select");
      ir.id = "indice-tcg";
      ir.setAttribute("aria-label", "Filtrer par indice");
      [["", "Tous les indices"], ["9-10", "Indice 9-10 · très recherché"], ["6-8", "Indice 6-8 · recherché"], ["3-5", "Indice 3-5 · moyen"], ["1-2", "Indice 1-2 · peu recherché"], ["non", "Non classés"]].forEach(function (o) {
        ir.appendChild(new Option(o[1], o[0]));
      });
      ligne.appendChild(ir);
      ["annee-tcg", "rang-tcg", "indice-tcg"].forEach(function (id) {
        $(id).addEventListener("change", function () {
          if (typeof w.mimiquiMajPokedex === "function") w.mimiquiMajPokedex();
        });
      });
    }
  }

  /* ----- fiche + cartes TCGdex à la demande ----- */
  var cacheSets = {}, cacheListes = {};

  function fetchJson(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  }
  function chargerSet(lang, sid) {
    var k = lang + ":" + sid;
    if (cacheSets[k]) return cacheSets[k];
    cacheSets[k] = fetchJson(API + "/" + lang + "/sets/" + encodeURIComponent(sid)).catch(function () { return null; });
    return cacheSets[k];
  }
  function chargerCartesDex(lang, n) {
    var k = lang + ":" + n;
    if (cacheListes[k]) return cacheListes[k];
    cacheListes[k] = fetchJson(API + "/" + lang + "/cards?dexId=eq:" + n).catch(function () { return []; });
    return cacheListes[k];
  }

  function ventePourCarteTcg(rec, card, lang) {
    if (!rec) return null;
    var sid = setIdOf(card);
    var slug = TCGDEX_VERS_SLUG[sid];
    var local = String(card.localId != null ? card.localId : "");
    var id = card.id;
    var mes = w.MES_PRIX || {};
    if (id && mes[id] != null) {
      var val = mes[id];
      var prix = (val && typeof val === "object") ? Number(val.prix) : Number(val);
      if (isFinite(prix) && prix > 0) {
        return { prix: prix, date: (val && val.date) || "", titre: "Surcharge manuelle (mes-prix.json)", lien: "", surcharge: true };
      }
    }
    var liste = rec.cartes_prix.concat(rec.cartes_sans || []);
    for (var i = 0; i < rec.cartes_prix.length; i++) {
      var l = rec.cartes_prix[i];
      if (l.tcgdex_id && l.tcgdex_id === id) return l.vente;
      if (slug && l.slug === slug) {
        var ln = numNorm(l.numero), loc = numNorm(local), loc2 = numNorm(local + (l.numero && String(l.numero).indexOf("/") >= 0 ? String(l.numero).slice(String(l.numero).indexOf("/")) : ""));
        if (ln === loc || ln.indexOf(loc + "/") === 0 || (l.numero && numNorm(l.numero.split("/")[0]) === numNorm(local))) return l.vente;
      }
    }
    return null;
  }

  function fermerZoom() {
    var z = $("tcg-zoom");
    if (z) z.classList.remove("on");
  }
  function agrandirImage(src, alt) {
    if (!src) return;
    css();
    var z = $("tcg-zoom");
    if (!z) {
      z = document.createElement("div");
      z.id = "tcg-zoom";
      z.setAttribute("role", "dialog");
      z.setAttribute("aria-modal", "true");
      z.innerHTML = '<button type="button" class="tcg-zoom-fermer">Fermer</button><img alt="">';
      document.body.appendChild(z);
      z.addEventListener("click", function (e) {
        if (e.target === z || (e.target && e.target.classList && e.target.classList.contains("tcg-zoom-fermer"))) fermerZoom();
      });
      if (!w._tcgZoomEsc) {
        w._tcgZoomEsc = true;
        document.addEventListener("keydown", function (e) {
          if (e.key === "Escape" && $("tcg-zoom") && $("tcg-zoom").classList.contains("on")) {
            e.preventDefault();
            e.stopPropagation();
            fermerZoom();
          }
        }, true);
      }
    }
    var im = z.querySelector("img");
    im.alt = alt || "";
    im.src = src;
    z.classList.add("on");
  }
  function brancherZoom(box) {
    if (!box || box.dataset.zoomOk) return;
    box.dataset.zoomOk = "1";
    box.addEventListener("click", function (e) {
      var b = e.target.closest(".tcg-zoom-btn");
      if (!b || !box.contains(b)) return;
      e.preventDefault();
      e.stopPropagation();
      var img = b.querySelector("img");
      agrandirImage(b.getAttribute("data-zoom"), img ? img.alt : "");
    });
  }
  function rendreCartes(box, rec, lang, cards, sets) {
    if (!cards || !cards.length) {
      var lib = { fr: "française", ja: "japonaise", en: "anglaise" }[lang] || lang;
      box.className = "";
      box.innerHTML = "<p>Aucune carte " + lib + " n’est indiquée dans TCGdex pour ce Pokémon.</p>";
      return;
    }
    box.className = "tcg-grille";
    var ventesCartes = cards.map(function (k) { return { k: k, v: ventePourCarteTcg(rec, k, lang) }; });
    ventesCartes.sort(function (a, b) {
      var pa = a.v ? Number(a.v.prix) : -1, pb = b.v ? Number(b.v.prix) : -1;
      return pb - pa;
    });
    cards = ventesCartes.map(function (x) { return x.k; });
    box.innerHTML = cards.map(function (k) {
      var sid = setIdOf(k);
      var sett = sets[sid] || {};
      var date = sett.releaseDate && sett.releaseDate >= "1996-10-20" ? sett.releaseDate : "";
      var serie = sett.name || sid || "—";
      var tot = sett.cardCount && (sett.cardCount.official || sett.cardCount.total);
      var numero = k.localId + (tot ? "/" + tot : "");
      var vente = ventePourCarteTcg(rec, k, lang);
      var img;
      if (k.image) {
        var lo = esc(k.image) + "/low.webp";
        var hi = esc(k.image) + "/high.webp";
        img = '<button type="button" class="tcg-zoom-btn" data-zoom="' + hi + '" aria-label="Agrandir la carte"><img alt="" loading="lazy" decoding="async" src="' + lo + '" width="140" height="195"></button>';
      } else {
        img = '<div class="sans" style="aspect-ratio:63/88;display:flex;align-items:center;justify-content:center;background:#eee">Pas d’image</div>';
      }
      var prixHtml;
      if (vente) {
        var d = dateFR(vente.date);
        prixHtml = '<div class="prix">' + euro(vente.prix) + (d ? " · " + d : "") + (vente.surcharge ? " · surcharge" : "") + "</div>";
        if (vente.titre) prixHtml += "<div>" + esc(vente.titre) + "</div>";
      } else {
        prixHtml = '<div class="sans">aucune vente</div>';
      }
      if (w.mimiquiVenteMax && w.mimiquiVenteMax.htmlBoutonsEbay) {
        prixHtml += w.mimiquiVenteMax.htmlBoutonsEbay(
          { vente: vente || null, reserve: false },
          { nom: k.name, numero: numero },
          { label: serie, customid: "premiere-tcg" }
        );
      }
      return '<article class="tcg-k"><div>' + img + "</div><div><b>" + esc(k.name) + "</b></div><div>" + esc(serie) + " · n° " + esc(numero) + (date ? " · " + dateFR(date) : "") + "</div>" +
        '<div>Id : <span class="id">' + esc(k.id) + "</span></div>" + prixHtml + "</article>";
    }).join("");
    brancherZoom(box);
  }

  function ouvrirFiche(n) {
    var rec = etat.parN[n];
    if (!rec) return;
    css();
    var dlg = $("tcg-fiche");
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.id = "tcg-fiche";
      document.body.appendChild(dlg);
    }
    var pr = rec.premiere;
    var html = '<div class="tcg-box"><button type="button" class="tcg-fermer" id="tcg-fermer">Fermer</button>';
    html += "<h2>" + esc(rec.nom_fr) + (rec.nom_en ? " <small style='font-size:1rem;color:#5a5a5a'>· " + esc(rec.nom_en) + "</small>" : "") + "</h2>";
    html += '<p class="tcg-meta">n° ' + String(n).padStart(4, "0") + " · <a href='pokemon.html?n=" + n + "'>Fiche complète des cartes</a></p>";
    html += '<div id="tcg-etoile-haut"></div>';
    html += '<div id="tcg-toutes-slot"><div class="fx-sec" id="fx-toutes-sec"><h3>Toutes ses cartes</h3><p class="fx-etat">Chargement de la liste des cartes…</p></div></div>';
    html += "<p><b>" + esc(lignePremiere(pr)) + "</b>";
    if (pr && pr.source) html += "<br>Source de la date : " + esc(pr.source);
    if (pr && pr.carte_id) html += " · id " + esc(pr.carte_id);
    html += "</p>";
    html += '<div id="tcg-extras"></div>';
    html += '<div class="tcg-formule">';
    html += "<p><b>" + esc(ligneCote(rec)) + "</b></p>";
    html += "<p>Méthode (rien n’est inventé) :</p><ul>";
    html += "<li>Pour chaque carte, on retient <b>une seule vente eBay réalisée</b> : la plus élevée, d’après l’archive permanente des séries, <b>hors ventes gradées</b> (comme pour les stats brutes). Une carte sans vente reste à « aucune vente » et n’entre pas dans la cote.</li>";
    html += "<li>Un prix saisi dans <code>data/mes-prix.json</code> (clé = id TCGdex, valeur = euros) <b>remplace</b> cette vente s’il est présent.</li>";
    html += "<li>Cote = moyenne des prix pondérée par la rareté (commune 1, unco 1,5, rare 2, holo 3, ultra 4,5, secrète 6) et par l’ancienneté (poids 3 pour la première apparition, 2 dans les 2 ans, puis 1+1/(1+années/2)).</li>";
    html += "<li>Le <b>rang</b> classe uniquement les Pokémon qui ont au moins une vente retenue, de la cote la plus haute (rang 1) à la plus basse. Les autres sont <b>non classés</b>.</li>";
    html += "<li>L’<b>indice</b> de 1 à 10 est le décile (percentile) de cette cote parmi les Pokémon classés : 10 = décile supérieur, 1 = décile inférieur. Avis automatique : 9-10 très recherché, 6-8 recherché, 3-5 moyen, 1-2 peu recherché.</li>";
    html += "</ul>";
    if (rec.vente_poids && rec.vente_poids.vente) {
      var vp = rec.vente_poids.vente;
      html += "<p>Vente qui a le plus de poids dans la cote : " + euro(vp.prix) + (dateFR(vp.date) ? " · " + dateFR(vp.date) : "") + (vp.titre ? " — " + esc(vp.titre) : "") + " (poids " + rec.vente_poids.poids.toFixed(2) + ").</p>";
    }
    if (rec.avis) html += "<p>Avis : <b>" + esc(rec.avis.t) + "</b> — " + esc(rec.avis.d) + "</p>";
    if (rec.hausse) {
      var h = rec.hausse;
      html += "<p class='tcg-hausse' style='display:inline-block'>↑ estimation : +" + Math.round(h.k * 100) + " % · " + esc(h.evenement || "") + (h.date ? " (" + dateFR(h.date) + ")" : "") + " → " + euro(h.cote_prevue) + "</p>";
      html += "<p>Formule de l’estimation (saisie dans <code>data/tendances.json</code>, rien n’est inventé) :<br>";
      html += "<code>cote prévue = cote × (1 + k)</code> avec <code>k = (impact / 5) × proximité</code> et <code>proximité = 1 / (1 + |J| / 90)</code>, où J est le nombre de jours entre aujourd’hui et la date de l’événement (impact de 1 à 5). ";
      html += "Si plusieurs événements concernent le même Pokémon, on retient celui dont k est le plus élevé (ici k = " + h.k.toFixed(3) + ", proximité " + h.prox.toFixed(2) + ", impact " + h.impact + "). Ce n’est pas une prédiction de marché, seulement une estimation affichée à partir de vos saisies.</p>";
      if (rec.tendances && rec.tendances.length > 1) {
        html += "<p>Autres événements saisis : " + rec.tendances.slice(1).map(function (x) {
          return esc(x.evenement || "") + (x.date ? " (" + dateFR(x.date) + ")" : "") + " · +" + Math.round(x.k * 100) + " %";
        }).join(" ; ") + ".</p>";
      }
    }
    if (rec.cartes_prix.length) {
      html += "<p>Cartes prises en compte dans la cote :</p><ul>";
      rec.cartes_prix.sort(function (a, b) { return b.poids - a.poids; }).forEach(function (l) {
        html += "<li>" + esc(l.nom || "") + " " + esc(l.numero || "") + (l.slug ? " (" + l.slug + ")" : "") +
          " — " + euro(l.prix) + (l.vente && dateFR(l.vente.date) ? " · " + dateFR(l.vente.date) : "") +
          " · " + esc(l.lib_rarete) + " · " + esc(l.lib_age) + "</li>";
      });
      html += "</ul>";
    } else {
      html += "<p>Aucune vente brute archivée (ni surcharge) pour ce Pokémon.</p>";
    }
    html += "</div>";
    html += '<h3 class="tcg-h3">Cartes par langue (FR · JA · EN), triées par cote</h3><p class="tcg-note">Classées de la cote la plus haute à la plus basse (vente eBay brute archivée) ; les cartes sans vente archivée sont à la fin. Filtre par langue : FR, JA (japonais) ou EN.</p>';
    html += '<div class="tcg-onglets" role="tablist"><button type="button" data-lang="fr" class="on">FR</button><button type="button" data-lang="ja">JA</button><button type="button" data-lang="en">EN</button></div>';
    html += '<div id="tcg-cartes-box"><p>Chargement des cartes…</p></div>';
    html += "</div>";
    dlg.innerHTML = html;
    function fermer() { if (dlg.open && dlg.close) dlg.close(); dlg.removeAttribute("open"); }
    $("tcg-fermer").onclick = fermer;
    dlg.addEventListener("click", function (e) { if (e.target === dlg) fermer(); });
    if (typeof dlg.showModal === "function") { if (!dlg.open) dlg.showModal(); }
    else dlg.setAttribute("open", "");

    if (typeof w.mimiquiFicheExtras === "function") {
      try { w.mimiquiFicheExtras($("tcg-extras"), rec, n); } catch (e) { if (w.console) console.error(e); }
    }
    var box = $("tcg-cartes-box");
    function chargerLang(lang) {
      box.innerHTML = "<p>Chargement des cartes " + lang.toUpperCase() + "…</p>";
      chargerCartesDex(lang, n).then(function (cards) {
        if (!Array.isArray(cards)) cards = [];
        var ids = [];
        cards.forEach(function (c) { var s = setIdOf(c); if (s && ids.indexOf(s) < 0) ids.push(s); });
        return Promise.all(ids.map(function (s) { return chargerSet(lang, s).then(function (st) { return [s, st]; }); }))
          .then(function (pairs) {
            var sets = {};
            pairs.forEach(function (p) { if (p[1]) sets[p[0]] = p[1]; });
            rendreCartes(box, rec, lang, cards, sets);
          });
      }).catch(function () {
        box.innerHTML = "<p>Impossible de charger les cartes TCGdex pour le moment.</p>";
      });
    }
    dlg.querySelectorAll(".tcg-onglets button").forEach(function (b) {
      b.onclick = function () {
        dlg.querySelectorAll(".tcg-onglets button").forEach(function (x) { x.classList.toggle("on", x === b); });
        chargerLang(b.getAttribute("data-lang"));
      };
    });
    chargerLang("fr");
  }

  w.mimiquiOuvrirFiche = function (n) {
    document.querySelectorAll("a.c.tcg-ouvert").forEach(function (x) { x.classList.remove("tcg-ouvert"); });
    var c = document.querySelector('.g a.c[href="pokemon.html?n=' + n + '"]');
    if (c) c.classList.add("tcg-ouvert");
    ouvrirFiche(n);
  };

  function brancherClics() {
    var page = (location.pathname.split("/").pop() || "").toLowerCase();
    if (page !== "cartes-pokemon.html") return;
    var g = document.querySelector(".g");
    if (!g || g.dataset.tcgClick) return;
    g.dataset.tcgClick = "1";
    g.addEventListener("click", function (e) {
      if (e.defaultPrevented) return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest("a.c");
      if (!a || !g.contains(a)) return;
      e.preventDefault();
      document.querySelectorAll("a.c.tcg-ouvert").forEach(function (x) { x.classList.remove("tcg-ouvert"); });
      a.classList.add("tcg-ouvert");
      var n = +a.dataset.n || +(a.getAttribute("href") || "").split("n=")[1];
      if (n) ouvrirFiche(n);
    });
  }

  function appliquerQuery() {
    var qs;
    try { qs = new URLSearchParams(location.search); } catch (e) { return; }
    var n = parseInt(qs.get("n"), 10);
    var q = $("q");
    if (n >= 1 && n <= 1025) {
      if (q && !qs.get("q")) q.value = String(n);
      if (typeof w.mimiquiMajPokedex === "function") w.mimiquiMajPokedex();
      var c = document.querySelector('.g a.c[href="pokemon.html?n=' + n + '"]');
      if (c) {
        c.scrollIntoView({ block: "center" });
        c.classList.add("tcg-ouvert");
        ouvrirFiche(n);
      }
    }
  }

  function chargerScript(src) {
    return new Promise(function (ok) {
      var s = document.createElement("script");
      s.src = src;
      s.onload = function () { ok(true); };
      s.onerror = function () { ok(false); };
      document.head.appendChild(s);
    });
  }
  function chargerMesPrix() {
    return fetch("data/mes-prix.json?v=" + Date.now()).then(function (r) {
      return r.ok ? r.json() : null;
    }).then(function (obj) {
      if (obj && typeof obj === "object") w.MES_PRIX = obj;
      else w.MES_PRIX = w.MES_PRIX || {};
    }).catch(function () { w.MES_PRIX = w.MES_PRIX || {}; });
  }
  function chargerTendances() {
    return fetch("data/tendances.json?v=" + Date.now()).then(function (r) {
      return r.ok ? r.json() : null;
    }).then(function (obj) {
      if (Array.isArray(obj)) w.TENDANCES = obj;
      else w.TENDANCES = w.TENDANCES || [];
    }).catch(function () { w.TENDANCES = w.TENDANCES || []; });
  }
  function joursAbs(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(String(iso))) return null;
    var d = Date.parse(String(iso).slice(0, 10) + "T00:00:00");
    if (!isFinite(d)) return null;
    var now = new Date();
    var today = Date.parse(now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0") + "T00:00:00");
    return Math.round((d - today) / 86400000);
  }
  /* cote prévue = cote × (1 + k),  k = (impact/5) × proximité,  proximité = 1 / (1 + |J|/90) */
  function coefficientTendance(ev) {
    var impact = Number(ev && ev.impact);
    if (!isFinite(impact) || impact < 1 || impact > 5) return null;
    var J = joursAbs(ev.date);
    if (J == null) return null;
    var prox = 1 / (1 + Math.abs(J) / 90);
    return { k: (impact / 5) * prox, prox: prox, J: J, impact: impact };
  }
  function resoudrePokemonTendance(ev, nomsFr, nomsEn) {
    var p = ev && ev.pokemon;
    if (p == null || p === "") return 0;
    if (typeof p === "number" || /^\d{1,4}$/.test(String(p))) {
      var n = +p;
      return (n >= 1 && n <= 1025) ? n : 0;
    }
    var want = String(p);
    for (var i = 0; i < 1025; i++) {
      if (normNom(nomsFr[i] || "") === normNom(want) || normNom(nomsEn[i] || "") === normNom(want)) return i + 1;
    }
    return 0;
  }
  function chargerArchives() {
    var jobs = ARCHIVES.map(function (a) {
      if (w[a.global] && (w[a.global].cartes || Array.isArray(w[a.global]))) return Promise.resolve();
      return chargerScript("data-" + a.slug + "-ventes.js?v=" + V);
    });
    return Promise.all(jobs).then(function () {
      var verrou = ARCHIVES.filter(function (a) { return a.verrou; });
      if (!verrou.length || !w.MQV) return;
      return new Promise(function (ok) {
        w.MQV.attendre(verrou.map(function (a) { return a.verrou; }), function () {
          verrou.forEach(function (a) {
            if (w[a.global]) w.MQV.injecter(a.verrou, w[a.global]);
            if (w.MQV.remplir && w[a.global]) w.MQV.remplir(a.verrou, w[a.global]);
          });
          ok();
        });
        setTimeout(ok, 4000);
      });
    });
  }

  function hitsRecherche(q, max, avecFiltres, elargir) {
    q = String(q || "").trim();
    if (!q) return [];
    max = max || 12;
    var norm = normNom(q);
    var out = [];
    var estNum = /^\d{1,4}$/.test(q);
    var racine = (!estNum && norm.length >= 3) ? norm.slice(0, 2) : "";
    for (var n = 1; n <= 1025; n++) {
      if (avecFiltres && !filtreExtra(n)) continue;
      var rec = etat.parN[n] || premiereDe(n);
      if (!rec) continue;
      var fr = rec.nom_fr || "", en = rec.nom_en || "";
      var nfr = normNom(fr), nen = normNom(en);
      var score = 0;
      if (estNum) {
        var pad = String(n).padStart(4, "0");
        if (n === +q) score = 140;
        else if (pad.indexOf(q) === 0 || String(n).indexOf(String(+q)) === 0) score = 90;
      } else {
        if (nfr === norm || nen === norm) score = 130;
        else if (nfr.indexOf(norm) === 0 || nen.indexOf(norm) === 0) score = 120;
        else if (nfr.indexOf(norm) >= 0 || nen.indexOf(norm) >= 0) score = 100;
        else if (elargir && racine && (nfr.indexOf(racine) === 0 || nen.indexOf(racine) === 0)) score = 70;
      }
      if (!score) continue;
      var l = lignePremiere(rec.premiere);
      if (rec.cote != null) l += " · " + ligneCote(rec);
      out.push({
        type: "pokemon",
        nom: fr + (en ? " (" + en + ")" : ""),
        n: String(n).padStart(4, "0"),
        set: "1025 Pokémon",
        href: "cartes-pokemon.html?n=" + n,
        score: score,
        pkmn: fr,
        ligne_tcg: l
      });
    }
    out.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return Number(a.n) - Number(b.n);
    });
    return out.slice(0, max);
  }

  w.mimiquiPremiereCarte = {
    etat: etat,
    calculer: calculerTout,
    ouvrir: ouvrirFiche,
    ligne: function (n) {
      var rec = etat.parN[n];
      if (!rec) return "";
      return lignePremiere(rec.premiere) + " · " + ligneCote(rec);
    },
    hits: hitsRecherche,
    dateFR: dateFR
  };

  function estAccueil() {
    var page = (location.pathname.split("/").pop() || "").toLowerCase();
    return page === "" || page === "index.html" || page === "accueil.html";
  }
  function spriteOfficiel(n) {
    return "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/" + n + ".png";
  }
  function htmlCarteAccueil(rec) {
    var n = rec.n;
    var FS = w.FILMS_STARS || {};
    var ff = FS[n] || FS[String(n)];
    var film = "";
    if (ff && ff.length) {
      var ft = ff[0][0] + (ff[0][1] ? " (" + ff[0][1] + ")" : "");
      if (ff.length > 1) ft += " · +" + (ff.length - 1);
      film = '<span class="ap-prog-film">Star du film : ' + esc(ft) + "</span>";
    }
    return '<button type="button" class="ap-prog-c" data-n="' + n + '">' +
      '<img alt="" loading="lazy" decoding="async" width="96" height="96" src="' + spriteOfficiel(n) + '">' +
      "<b>n° " + String(n).padStart(4, "0") + "</b>" +
      '<span class="nom">' + esc(rec.nom_fr || "") + (rec.nom_en ? " <small>" + esc(rec.nom_en) + "</small>" : "") + "</span>" +
      film +
      '<span class="cote">' + esc(ligneCote(rec)) + "</span></button>";
  }
  function filtresAccueilActifs() {
    var an = $("annee-tcg"), rg = $("rang-tcg"), ir = $("indice-tcg");
    return !!(an && an.value) || !!(rg && rg.value) || !!(ir && ir.value);
  }
  function trierRecsAccueil(liste) {
    var tri = $("accueil-programme-tri");
    var m = tri && tri.value ? tri.value : "rang-tcg";
    liste.sort(function (a, b) {
      if (m === "nom") return String(a.nom_fr || "").localeCompare(String(b.nom_fr || ""), "fr");
      if (m === "num") return a.n - b.n;
      if (m === "cote-tcg") return coteTcg(b.n) - coteTcg(a.n);
      if (m === "date-tcg") return dateTcg(a.n).localeCompare(dateTcg(b.n));
      if (m === "indice-tcg") return indiceTcg(b.n) - indiceTcg(a.n);
      return rangTcg(a.n) - rangTcg(b.n);
    });
    return liste;
  }
  function rendreAccueilProgramme(filtre) {
    var box = $("accueil-programme-liste");
    if (!box) return;
    var q = String(filtre || "").trim();
    var liste = [];
    var actifs = filtresAccueilActifs();
    if (q) {
      hitsRecherche(q, 1025, true).forEach(function (h) {
        var rec = etat.parN[+h.n];
        if (rec) liste.push(rec);
      });
    } else {
      Object.keys(etat.parN).forEach(function (k) {
        var rec = etat.parN[k];
        if (!rec) return;
        if (!filtreExtra(rec.n)) return;
        if (!actifs && !rec.rang) return;
        liste.push(rec);
      });
    }
    trierRecsAccueil(liste);
    var total = liste.length;
    if (!q && !actifs) liste = liste.slice(0, 12);
    var cpt = $("accueil-programme-compte");
    if (cpt) cpt.textContent = total ? (total + " Pokémon") : "";
    if (!liste.length) {
      box.innerHTML = (q || actifs) ? "<p>Aucun Pokémon ne correspond à cette recherche.</p>" : "<p>Aucune vente archivée pour le moment.</p>";
      return;
    }
    box.innerHTML = liste.map(htmlCarteAccueil).join("");
  }
  function construireFiltresAccueil() {
    var form = document.querySelector("#accueil-programme .ap-prog-outils");
    var q = $("accueil-programme-q");
    if (!form || !q) return;
    if (!$("accueil-programme-cherche")) {
      var wrap = document.createElement("div");
      wrap.id = "accueil-programme-cherche";
      wrap.className = "ap-prog-cherche";
      q.parentNode.insertBefore(wrap, q);
      wrap.appendChild(q);
    }
    if ($("annee-tcg")) return;
    var row = document.createElement("div");
    row.className = "ap-prog-filtres";
    row.id = "accueil-programme-filtres";
    var an = document.createElement("select");
    an.id = "annee-tcg";
    an.setAttribute("aria-label", "Année de 1re carte");
    an.appendChild(new Option("Toutes les années", ""));
    var rg = document.createElement("select");
    rg.id = "rang-tcg";
    rg.setAttribute("aria-label", "Rang");
    [["", "Tous les rangs"], ["top10", "Top 10"], ["11-50", "11–50"], ["51-100", "51–100"], ["plus", "Au-delà"], ["non", "Non classés"]].forEach(function (o) {
      rg.appendChild(new Option(o[1], o[0]));
    });
    var ir = document.createElement("select");
    ir.id = "indice-tcg";
    ir.setAttribute("aria-label", "Indice");
    ir.appendChild(new Option("Tous les indices", ""));
    for (var i = 10; i >= 1; i--) ir.appendChild(new Option("Indice " + i, String(i)));
    var tri = document.createElement("select");
    tri.id = "accueil-programme-tri";
    tri.setAttribute("aria-label", "Trier");
    [["rang-tcg", "Trier par rang"], ["num", "Trier par numéro"], ["nom", "Trier par nom"], ["cote-tcg", "Trier par cote"], ["date-tcg", "Trier par date de 1re carte"], ["indice-tcg", "Trier par indice"]].forEach(function (o) {
      tri.appendChild(new Option(o[1], o[0]));
    });
    var cpt = document.createElement("span");
    cpt.id = "accueil-programme-compte";
    row.append(an, rg, ir, tri, cpt);
    form.appendChild(row);
    remplirFiltres();
    if (an.options.length && an.options[0].value === "" && an.options[0].text !== "Toutes les années") {
      an.options[0].text = "Toutes les années";
    }
    function maj() {
      var champ = $("accueil-programme-q");
      rendreAccueilProgramme(champ ? champ.value : "");
      if (champ && champ.value) {
        var ev = document.createEvent("Event");
        ev.initEvent("input", true, false);
        champ.dispatchEvent(ev);
      }
    }
    [an, rg, ir, tri].forEach(function (el) { el.addEventListener("change", maj); });
  }
  function labelSerie(slug) {
    if (!slug) return "";
    var meta = metaDe(slug);
    if (meta && (meta.nom_tcgdex || meta.nom || meta.serie)) return meta.nom_tcgdex || meta.nom || meta.serie;
    var labs = w.SERIES_LABELS || [];
    for (var i = 0; i < labs.length; i++) if (labs[i][0] === slug) return labs[i][1];
    return slug;
  }
  function recDeHit(h) {
    return etat.parN[+h.n] || premiereDe(+h.n) || {};
  }
  function plusGrosseVenteParmi(hits) {
    var best = null, bestPrix = -1;
    (hits || []).forEach(function (h) {
      var rec = recDeHit(h);
      var vm = rec && rec.vente_max;
      var p = vm && isFinite(vm.prix) ? Number(vm.prix) : -1;
      if (p > bestPrix) { bestPrix = p; best = h; }
    });
    return best || (hits && hits[0]) || null;
  }
  function htmlBtnVenteSugg(rec) {
    var api = w.mimiquiVenteMax;
    if (!api || !api.lienVenteRealisee) return "";
    var l = rec && rec.vente_max;
    var href = api.lienVenteRealisee(
      { vente: (l && l.vente) || null, reserve: false },
      { nom: (l && l.nom) || rec.nom_fr, numero: (l && l.numero) || "" },
      { label: labelSerie(l && l.slug), customid: (l && l.slug) || "apercu" }
    );
    if (!href) return "";
    return '<a class="btn-vente-realisee tcg-sugg-btn" href="' + esc(href) + '" target="_blank" rel="nofollow sponsored noopener">Vente réalisée</a>';
  }
  function ligneVenteMax(rec) {
    var l = rec && rec.vente_max;
    if (!l || !isFinite(l.prix)) return "aucune vente";
    var d = l.vente && l.vente.date ? dateFR(l.vente.date) : "";
    var bits = [euro(l.prix)];
    if (d) bits.push(d);
    if (l.nom) bits.push(l.nom);
    var serie = labelSerie(l.slug);
    if (serie) bits.push(serie);
    if (l.numero) bits.push("n° " + l.numero);
    return bits.join(" · ");
  }
  function htmlSuggestion(h, featured) {
    var n = +h.n;
    var rec = recDeHit(h);
    var cote = rec.cote != null ? "Cote : " + euro(rec.cote) : "";
    var meta = ["n° " + String(n).padStart(4, "0"), cote].filter(Boolean).join(" · ");
    var vente = ligneVenteMax(rec);
    var kicker = featured ? '<span class="tcg-sugg-kicker">Plus grosse vente</span>' : "";
    return '<div class="tcg-sugg' + (featured ? " tcg-sugg-top" : "") + '" role="option" id="tcg-sugg-' + (featured ? "top-" : "") + n + '" data-n="' + n + '">' +
      '<button type="button" class="tcg-sugg-main" data-n="' + n + '">' +
      '<img alt="" width="40" height="40" src="' + spriteOfficiel(n) + '">' +
      '<span class="tcg-sugg-txt">' + kicker + "<b>" + esc(rec.nom_fr || h.pkmn || "") + "</b>" +
      "<span>" + esc(meta) + "</span>" +
      '<span class="tcg-sugg-vente">' + esc(vente) + "</span></span></button>" +
      htmlBtnVenteSugg(rec) + "</div>";
  }
  function brancherApercu(input, opts) {
    if (!input || input.dataset.tcgApercu) return;
    input.dataset.tcgApercu = "1";
    opts = opts || {};
    var avecFiltres = !!opts.avecFiltres;
    input.setAttribute("autocomplete", "off");
    input.setAttribute("aria-autocomplete", "list");
    var liste = document.createElement("div");
    liste.className = "tcg-apercu";
    liste.id = (input.id || "tcg-q") + "-apercu";
    liste.setAttribute("role", "listbox");
    liste.hidden = true;
    input.setAttribute("aria-controls", liste.id);
    var host = input.closest(".ap-prog-cherche");
    if (!host) {
      host = document.createElement("div");
      host.className = "ap-prog-cherche tcg-apercu-host";
      host.style.position = "relative";
      host.style.width = "100%";
      input.parentNode.insertBefore(host, input);
      host.appendChild(input);
    }
    host.appendChild(liste);
    var actif = -1, tmr;
    function fermer() {
      liste.hidden = true;
      liste.innerHTML = "";
      actif = -1;
      input.removeAttribute("aria-activedescendant");
    }
    function items() { return liste.querySelectorAll(".tcg-sugg"); }
    function highlight(i) {
      var els = items();
      if (!els.length) { actif = -1; return; }
      if (i < 0) i = els.length - 1;
      if (i >= els.length) i = 0;
      actif = i;
      els.forEach(function (el, k) { el.setAttribute("aria-selected", k === i ? "true" : "false"); });
      input.setAttribute("aria-activedescendant", els[i].id);
      try { els[i].scrollIntoView({ block: "nearest" }); } catch (e) {}
    }
    function ouvrirChoix(el) {
      if (!el) return;
      var n = +el.getAttribute("data-n");
      fermer();
      if (n) ouvrirFiche(n);
    }
    function rendre() {
      var q = input.value;
      if (!String(q).trim()) { fermer(); return; }
      var res = hitsRecherche(q, 16, avecFiltres, true);
      var pool = hitsRecherche(q, 1025, avecFiltres, false);
      if (!pool.length) pool = res;
      if (!res.length) {
        liste.innerHTML = '<div class="tcg-apercu-vide">Aucun Pokémon ne correspond.</div>';
        liste.hidden = false;
        actif = -1;
        return;
      }
      var top = plusGrosseVenteParmi(pool);
      var html = top ? htmlSuggestion(top, true) : "";
      var seen = {};
      if (top) seen[String(+top.n)] = 1;
      var nAjout = 0;
      res.forEach(function (h) {
        if (nAjout >= 8) return;
        if (seen[String(+h.n)]) return;
        seen[String(+h.n)] = 1;
        html += htmlSuggestion(h, false);
        nAjout++;
      });
      liste.innerHTML = html;
      liste.hidden = false;
      actif = -1;
    }
    input.addEventListener("input", function () {
      clearTimeout(tmr);
      tmr = setTimeout(rendre, 60);
    });
    input.addEventListener("focus", function () { if (input.value) rendre(); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { fermer(); return; }
      var els = items();
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (liste.hidden) rendre();
        highlight(actif + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (liste.hidden) rendre();
        highlight(actif < 0 ? items().length - 1 : actif - 1);
      } else if (e.key === "Enter") {
        if (!liste.hidden && actif >= 0 && els[actif]) {
          e.preventDefault();
          ouvrirChoix(els[actif]);
        }
      }
    });
    liste.addEventListener("mousedown", function (e) {
      if (e.target.closest("a")) return;
      var b = e.target.closest(".tcg-sugg");
      if (!b) return;
      e.preventDefault();
      ouvrirChoix(b);
    });
    document.addEventListener("click", function (e) {
      if (!liste.contains(e.target) && e.target !== input) fermer();
    });
  }
  function brancherAccueil() {
    var sec = $("accueil-programme");
    if (!sec || sec.dataset.ok) return;
    sec.dataset.ok = "1";
    construireFiltresAccueil();
    var q = $("accueil-programme-q");
    var tmr;
    if (q) {
      brancherApercu(q, { avecFiltres: true });
      q.addEventListener("input", function () {
        clearTimeout(tmr);
        tmr = setTimeout(function () { rendreAccueilProgramme(q.value); }, 160);
      });
      if (q.form) q.form.addEventListener("submit", function (e) {
        e.preventDefault();
        rendreAccueilProgramme(q.value);
        var recs = hitsRecherche(q.value, 8, true);
        if (recs.length === 1) ouvrirFiche(+recs[0].n);
      });
    }
    var liste = $("accueil-programme-liste");
    if (liste) {
      liste.addEventListener("click", function (e) {
        var b = e.target.closest(".ap-prog-c");
        if (!b) return;
        var n = +b.getAttribute("data-n");
        if (n) ouvrirFiche(n);
      });
    }
    rendreAccueilProgramme(q && q.value ? q.value : "");
  }
  function pretAccueil() {
    css();
    calculerTout();
    brancherAccueil();
  }

  function pretUI() {
    css();
    construireOutils();
    calculerTout();
    remplirFiltres();
    annoterListe();
    brancherClics();
    appliquerQuery();
    var q = $("q");
    if (q) brancherApercu(q, { avecFiltres: true });
  }

  function demarrer() {
    var page = (location.pathname.split("/").pop() || "").toLowerCase();
    var jobs = [chargerMesPrix(), chargerTendances()];
    if (page === "cartes-pokemon.html" || estAccueil()) jobs.push(chargerArchives());
    Promise.all(jobs).then(function () {
      if (page === "cartes-pokemon.html") pretUI();
      else if (estAccueil()) pretAccueil();
      else calculerTout();
    }).catch(function (e) {
      console.error(e);
      if (page === "cartes-pokemon.html") pretUI();
      else if (estAccueil()) pretAccueil();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer);
  else demarrer();
})(window);
