(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.AFM_CATALOGUE_SEARCH = api;
})(typeof self !== "undefined" ? self : this, function () {
  var STOP = {
    le: 1, la: 1, les: 1, un: 1, une: 1, des: 1, du: 1, de: 1, d: 1, l: 1,
    et: 1, ou: 1, a: 1, au: 1, aux: 1, en: 1, dans: 1, sur: 1, pour: 1, par: 1,
    avec: 1, sans: 1, mon: 1, ma: 1, mes: 1, son: 1, sa: 1, ses: 1, ce: 1, cet: 1,
    cette: 1, ces: 1, je: 1, tu: 1, il: 1, nous: 1, vous: 1, qui: 1, que: 1,
    quoi: 1, dont: 1, est: 1, sont: 1, pas: 1, plus: 1, ne: 1, se: 1, me: 1,
    peux: 1, peut: 1, peuvent: 1, faire: 1, fait: 1, tout: 1, tous: 1, toute: 1,
    certaines: 1, certains: 1, seules: 1, seul: 1, fassent: 1, create: 1,
    the: 1, an: 1, of: 1, to: 1, for: 1, my: 1, and: 1, or: 1, is: 1, on: 1,
    in: 1, it: 1, this: 1, that: 1, please: 1, besoin: 1, veux: 1, voudrais: 1,
    cherche: 1, recherche: 1, aide: 1, probleme: 1
  };

  var GENERIC = {
    site: 1, sites: 1, website: 1, logiciel: 1, logiciels: 1, software: 1,
    application: 1, applications: 1, appli: 1, app: 1, plateforme: 1, platform: 1,
    service: 1, services: 1, outil: 1, outils: 1, page: 1, pages: 1, donnees: 1,
    data: 1, fichier: 1, fichiers: 1, file: 1, files: 1, creation: 1, ajout: 1,
    modification: 1, gestion: 1, suivi: 1, automatiser: 1, automatisation: 1,
    automation: 1,     programme: 1, portail: 1, panne: 1, reparation: 1, web: 1,
    internet: 1, custom: 1, new: 1, change: 1, update: 1
  };

  var WEAK = {
    client: 1, clients: 1, gens: 1, visiteur: 1, visiteurs: 1, personne: 1,
    personnes: 1, chose: 1, choses: 1, truc: 1, besoin: 1
  };

  var ACTION = {
    creer: 1, ajouter: 1, changer: 1, corriger: 1, modifier: 1, reparer: 1, detecter: 1, checker: 1,
    adapter: 1, connecter: 1, relier: 1, automatiser: 1, vendre: 1, prendre: 1,
    entrer: 1, joindre: 1, renommer: 1, discuter: 1, remplacer: 1, afficher: 1,
    envoyer: 1, ouvrir: 1, fermer: 1, chercher: 1, trouver: 1
  };

  var EXPAND = {
    cellulaire: ["mobile", "telephone", "smartphone"],
    telephone: ["mobile", "cellulaire", "smartphone"],
    mobile: ["cellulaire", "telephone", "smartphone"],
    iphone: ["mobile", "ios", "telephone"],
    android: ["mobile", "telephone"],
    tablette: ["mobile", "tablet"],
    brise: ["casse", "defectueux", "broken"],
    casse: ["brise", "defectueux", "broken"],
    broken: ["casse", "brise", "defectueux"],
    bug: ["bogue", "erreur", "dysfonctionnement"],
    bogue: ["bug", "erreur", "dysfonctionnement"],
    courriel: ["email", "mail"],
    email: ["courriel", "mail"],
    login: ["connexion", "authentification"],
    connexion: ["login", "authentification"],
    panier: ["cart", "commande"],
    cart: ["panier"],
    hamburger: ["menu", "mobile"],
    website: ["site"],
    software: ["logiciel"],
    search: ["recherche"],
    recherche: ["search"],
    croche: ["affichage", "disposition", "mobile"],
    scrap: ["defectueux", "brise", "reparation"],
    plante: ["inaccessible", "panne", "erreur"],
    popup: ["fenetre", "contextuelle"],
    administration: ["admin", "administration"],
    admin: ["administration"],
    entrer: ["acces", "connexion"],
    renommer: ["renommage"],
    renaming: ["renommage", "renommer"],
    file: ["fichier"],
    files: ["fichier", "fichiers"],
    joindre: ["contact", "formulaire", "message"],
    discuter: ["forum", "discussion", "echange"],
    corriger: ["correction", "dysfonctionnement"],
    bogue: ["bug", "erreur", "dysfonctionnement", "correction"],
    bug: ["bogue", "erreur", "dysfonctionnement", "correction"],
    pwa: ["installable", "application"],
    fenetre: ["popup", "contextuelle"],
    creer: ["creation"],
    creation: ["creer"],
    create: ["creation", "creer", "vitrine"],
    fassent: ["automatisation", "automatique"],
    deborde: ["debordement", "horizontal", "ecran"],
    deborder: ["debordement", "horizontal"],
    magane: ["affichage", "defectueux", "mobile"],
    checker: ["diagnostic", "verification", "erreur"],
    showcase: ["vitrine", "site"],
    website: ["site"],
    taches: ["tache", "automatisation"],
    seules: ["automatique", "automatisation"],
    detecter: ["detection", "trouver"],
    double: ["doublon", "double"],
    crud: ["enregistrement", "donnees"]
  };

  var OUT_OF_SCOPE = {
    imprimante: 1,
    dentiste: 1,
    tarte: 1,
    pommes: 1,
    plomberie: 1,
    piano: 1
  };

  var TYPO = {
    fonctione: "fonctionne",
    fonctionnne: "fonctionne",
    boutton: "bouton",
    formulare: "formulaire",
    cellullaire: "cellulaire",
    aplicacion: "application",
    logciel: "logiciel",
    sitte: "site",
    processu: "processus",
    adaptasion: "adaptation",
    interconection: "interconnexion"
  };

  function fold(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/['’]/g, " ")
      .replace(/[^a-z0-9+\s-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function tokens(value) {
    var folded = fold(value);
    if (!folded) return [];
    return folded.split(" ").filter(Boolean);
  }

  function singular(token) {
    if (!token || token.length < 4) return token;
    if (/^\d{2}-\d{3}$/.test(token) || token.indexOf("-") !== -1) return token;
    if (token.slice(-3) === "aux") return token.slice(0, -3) + "al";
    if (token.slice(-1) === "s" && token.slice(-2) !== "ss") return token.slice(0, -1);
    if (token.slice(-1) === "x") return token.slice(0, -1);
    return token;
  }

  function variants(token) {
    var base = TYPO[token] || token;
    var out = [base, singular(base)];
    if (base.length >= 4 && base.slice(-1) !== "s" && base.indexOf("-") === -1 && !/^\d/.test(base)) {
      out.push(base + "s");
    }
    var extra = EXPAND[base] || EXPAND[singular(base)] || [];
    for (var i = 0; i < extra.length; i++) out.push(extra[i]);
    var seen = {};
    return out.filter(function (item) {
      if (!item || seen[item]) return false;
      seen[item] = true;
      return true;
    });
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    if (Math.abs(a.length - b.length) > 2) return 99;
    var prev = [];
    var i;
    var j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      var cur = [i];
      for (j = 1; j <= b.length; j++) {
        var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        cur[j] = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      }
      prev = cur;
    }
    return prev[b.length];
  }

  function fuzzyWord(hayWords, needle) {
    if (!needle || needle.length < 4) return false;
    var maxDist = needle.length >= 7 ? 2 : 1;
    for (var i = 0; i < hayWords.length; i++) {
      var word = hayWords[i];
      if (!word || word.length < 3) continue;
      if (levenshtein(word, needle) <= maxDist) return true;
    }
    return false;
  }

  function hasTerm(hay, needle) {
    if (!hay || !needle) return false;
    if (hay === needle) return true;
    if ((" " + hay + " ").indexOf(" " + needle + " ") !== -1) return true;
    if (needle.length < 5) return false;
    var words = hay.split(" ");
    for (var i = 0; i < words.length; i++) {
      var word = words[i];
      if (word.indexOf(needle) === 0 && word.length - needle.length <= 3) return true;
    }
    return false;
  }

  function fieldText(list) {
    return fold((list || []).join(" "));
  }

  var preparedCatalogue = null;
  var wordIndex = null;
  var indexedCatalogue = null;

  function addWord(map, word, serviceIndex) {
    if (!word || word.length < 2) return;
    if (!map[word]) map[word] = [];
    var list = map[word];
    if (list[list.length - 1] !== serviceIndex) list.push(serviceIndex);
  }

  function indexWords(catalogue) {
    if (indexedCatalogue === catalogue && wordIndex) return wordIndex;
    prepareAll(catalogue);
    var map = Object.create(null);
    (catalogue.services || []).forEach(function (service, serviceIndex) {
      var blob = [
        service._code, service._id, service._tech, service._hist, service._aliases,
        service._title, service._desc, service._pop, service._techWords,
        service._synFr, service._synEn, service._expr, service._compat, service._refs
      ].join(" ");
      blob.split(" ").forEach(function (word) {
        addWord(map, word, serviceIndex);
        addWord(map, singular(word), serviceIndex);
      });
      addWord(map, service._code, serviceIndex);
      addWord(map, service._id, serviceIndex);
    });
    wordIndex = map;
    indexedCatalogue = catalogue;
    return map;
  }

  function candidateIndexes(catalogue, queryTokens) {
    var map = indexWords(catalogue);
    var seen = {};
    var found = [];
    var matched = false;
    queryTokens.forEach(function (token) {
      variants(token).forEach(function (form) {
        var list = map[form] || map[singular(form)] || [];
        if (list.length) matched = true;
        list.forEach(function (serviceIndex) {
          if (seen[serviceIndex]) return;
          seen[serviceIndex] = true;
          found.push(serviceIndex);
        });
      });
    });
    if (!matched) return null;
    return found;
  }

  function prepareAll(catalogue) {
    if (preparedCatalogue === catalogue) return;
    (catalogue.services || []).forEach(prepare);
    preparedCatalogue = catalogue;
  }

  function prepare(service) {
    if (service._searchReady) return service;
    service._code = fold(service.codeProduit);
    service._id = fold(service.id);
    service._tech = fold(service.identifiantTechnique);
    service._hist = fold(service.identifiantHistorique);
    service._aliases = fold((service.aliasHistoriques || []).join(" "));
    service._title = fold(service.title);
    service._desc = fold(service.description);
    service._conditions = fold(service.conditionsPubliques);
    service._pop = fieldText(service.motsClesPopulaires);
    service._techWords = fieldText(service.motsClesTechniques);
    service._synFr = fieldText(service.synonymesFrancais);
    service._synEn = fieldText(service.synonymesAnglais);
    service._expr = fieldText(service.expressionsRecherche);
    service._compat = fieldText(service.compatibilites);
    service._refs = fold([service.referencesCroisees, (service.codesProduitsReferences || []).join(" "), service.sousFamille, service.departement].join(" "));
    service._titleWords = service._title.split(" ");
    service._descWords = service._desc.split(" ");
    service._searchReady = true;
    return service;
  }

  function tokenScore(service, token) {
    var forms = variants(token);
    var best = 0;
    var generic = !!GENERIC[token] || !!GENERIC[singular(token)] || !!WEAK[token] || !!WEAK[singular(token)];
    for (var i = 0; i < forms.length; i++) {
      var form = forms[i];
      if (service._code === form || service._code === token) best = Math.max(best, 100);
      if (service._id === form || service._tech === form || service._id === token) best = Math.max(best, 90);
      if (service._hist === form || hasTerm(service._aliases, form)) best = Math.max(best, 85);
      if (service._title === form) best = Math.max(best, 80);
      if (hasTerm(service._title, form)) best = Math.max(best, generic ? 18 : 72);
      if (hasTerm(service._expr, form)) best = Math.max(best, generic ? 14 : 70);
      if (hasTerm(service._synFr, form) || hasTerm(service._synEn, form)) best = Math.max(best, generic ? 12 : 55);
      if (hasTerm(service._techWords, form)) best = Math.max(best, generic ? 12 : 50);
      if (hasTerm(service._pop, form)) best = Math.max(best, generic ? 10 : 35);
      if (hasTerm(service._desc, form) || hasTerm(service._conditions, form)) best = Math.max(best, generic ? 8 : 28);
      if (hasTerm(service._compat, form) || hasTerm(service._refs, form)) best = Math.max(best, generic ? 6 : 22);
      if (best < 28 && !generic && form.length >= 5 && fuzzyWord(service._titleWords, form)) {
        best = Math.max(best, 26);
      }
      if (!generic && hasTerm(service._title, form)) best += 24;
      if (form === "application" && service._title.indexOf("creation d une application") === 0) best += 40;
      if (form === "application" && service._title.indexOf("creation d une application") !== 0 && service._title.indexOf("application de") === 0) best -= 20;
      if (form === "entreprise" && service.departementCode === "04" && service._title.indexOf("site") !== -1) best += 18;
      if (form === "vitrine" && hasTerm(service._title, "vitrine")) best += 30;
      if (token === "crud" || form === "crud") {
        if (service._title.indexOf("enregistrement") !== -1 && service._title.indexOf("donnee") !== -1) best += 90;
        if (service._title.indexOf("base de donnees") !== -1) best += 55;
        if (service._title.indexOf("sans base de donnees") !== -1) best -= 40;
        if (service._title.indexOf("lecture d une base") !== -1 || service._title.indexOf("ecriture controlee") !== -1) best += 20;
        if (service._title.indexOf("enregistrement audio") !== -1 || service._title.indexOf("enregistrement vocal") !== -1) best -= 70;
      }
    }
    return best;
  }

  function resolveAlias(catalogue, query) {
    var folded = fold(query).replace(/\s+/g, "-");
    var raw = String(query || "").trim();
    var map = catalogue.correspondances || {};
    return map[raw] || map[folded] || map[fold(query)] || null;
  }

  function specificFloor(unique, top) {
    var specific = unique.filter(function (token) {
      return !GENERIC[token] && !GENERIC[singular(token)];
    });
    if (!specific.length) return Math.max(12, Math.round(top * 0.45));
    return Math.max(28, Math.round(top * 0.38));
  }

  function search(catalogue, query, options) {
    options = options || {};
    var services = catalogue.services || [];
    var q = String(query || "").trim();
    var category = options.category || "";
    var family = options.sousFamille || "";
    var pool = services.filter(function (service) {
      if (category && service.category !== category) return false;
      if (family && service.sousFamille !== family) return false;
      return true;
    });

    if (!q) {
      return pool.map(function (service) {
        return { service: service, score: 0 };
      });
    }

    var alias = resolveAlias(catalogue, q);
    if (alias && alias.type === "multiple") {
      var wanted = {};
      (alias.ids || []).forEach(function (id) { wanted[id] = true; });
      return pool.filter(function (service) { return wanted[service.id]; }).map(function (service, index) {
        return { service: service, score: 85 - index, multiple: true };
      });
    }
    if (alias && alias.type === "service") {
      var exact = pool.filter(function (service) {
        return service.id === alias.id || service.codeProduit === alias.codeProduit;
      });
      if (exact.length) {
        return exact.map(function (service) { return { service: service, score: 90 }; });
      }
    }

    var queryTokens = tokens(q).filter(function (token) { return !STOP[token]; });
    if (!queryTokens.length) queryTokens = tokens(q);
    var unique = [];
    var seen = {};
    queryTokens.forEach(function (token) {
      if (seen[token]) return;
      seen[token] = true;
      unique.push(token);
    });

    var specific = unique.filter(function (token) {
      return !GENERIC[token] && !GENERIC[singular(token)] && !WEAK[token] && !WEAK[singular(token)];
    });
    var foldedQuery = fold(q);
    var codeQuery = /^\d{2}-\d{3}$/.test(foldedQuery) || unique.length === 1 && /^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(foldedQuery);
    var scored = [];
    prepareAll(catalogue);
    var candidates = candidateIndexes(catalogue, unique);
    var candidateSet = null;
    if (candidates) {
      candidateSet = {};
      candidates.forEach(function (serviceIndex) { candidateSet[serviceIndex] = true; });
    }

    if (!codeQuery) {
      var outside = unique.some(function (token) {
        return !!OUT_OF_SCOPE[token] || !!OUT_OF_SCOPE[singular(token)];
      });
      if (outside) return [];
      var unknown = specific.filter(function (token) {
        var base = TYPO[token] || token;
        if (base.length < 5 || ACTION[base] || ACTION[token]) return false;
        for (var i = 0; i < pool.length; i++) {
          if (tokenScore(pool[i], token) >= 26) return false;
        }
        return true;
      });
      if (unknown.length) return [];
    }

    pool.forEach(function (service) {
      if (candidateSet && !candidateSet[service.ordre]) return;
      var score = 0;
      var matchedSpecific = 0;
      var matchedAny = 0;
      if (service._code === foldedQuery || service._id === foldedQuery || service._tech === foldedQuery) score += 120;
      if (service._title === foldedQuery) score += 90;
      if (service._expr.indexOf(foldedQuery) !== -1 && foldedQuery.length > 8) score += 40;

      unique.forEach(function (token) {
        var value = tokenScore(service, token);
        if (value > 0) matchedAny += 1;
        if (value >= 26 && !GENERIC[token] && !GENERIC[singular(token)]) matchedSpecific += 1;
        score += value;
      });

      if (specific.length) {
        var coverage = matchedSpecific / specific.length;
        if (coverage < 0.34 && score < 90) return;
        score += Math.round(coverage * 20);
        if (score < 28) return;
      } else {
        if (!matchedAny || score < 12) return;
        if (hasTerm(service._title, unique[0]) || hasTerm(service._title, singular(unique[0]))) score += 8;
      }

      if (foldedQuery.indexOf("automatisation") !== -1 && service.departementCode === "09") {
        score += 30;
      }

      if (foldedQuery.indexOf("hamburger") !== -1 && service.id === "dep-menu-mobile") {
        score += 140;
      } else if (foldedQuery.indexOf("hamburger") !== -1 && (service._title.indexOf("menu mobile") !== -1 || service._expr.indexOf("hamburger") !== -1)) {
        score += 40;
      }

      scored.push({ service: service, score: score });
    });

    scored.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.service.ordre - b.service.ordre;
    });

    if (!scored.length) return [];
    var top = scored[0].score;
    var floor = specificFloor(unique, top);
    return scored.filter(function (item) {
      return item.score >= floor || item.score >= 90;
    });
  }

  return {
    fold: fold,
    search: search,
    resolveAlias: resolveAlias
  };
});
