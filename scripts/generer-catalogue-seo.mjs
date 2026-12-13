/**
 * Génère les pages publiques des départements, le sitemap et llms.txt
 * à partir de data/services-catalogue.json.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cataloguePath = path.join(root, "data", "services-catalogue.json");
const outDir = path.join(root, "services", "departements");
const sitemapPath = path.join(root, "sitemap.xml");
const llmsPath = path.join(root, "llms.txt");
const servicesPath = path.join(root, "services", "index.html");

const GENERIC_CONDITION =
  "Les conditions du mandat sont précisées après l’évaluation de la demande. La faisabilité, les droits d’accès et l’environnement disponible sont confirmés avant engagement.";

const SEO = {
  depannage: {
    title: "Dépannage numérique au Québec | Artisan FM",
    description:
      "Site cassé, page blanche, formulaire qui n’envoie plus ou menu bloqué ? Dépannage numérique pour PME au Québec, à distance."
  },
  modifications: {
    title: "Modifications de sites Web au Québec | Artisan FM",
    description:
      "Modifier un site existant au Québec : contenu, pages, formulaires, accessibilité, mobile et petits ajustements ciblés."
  },
  "modifications-code": {
    title: "Modifier un logiciel ou une app | Artisan FM",
    description:
      "Ajouter ou corriger une fonction dans un logiciel ou une application existants, lorsque le code et l’autorisation le permettent."
  },
  "sites-web": {
    title: "Création de sites Web pour PME | Artisan FM",
    description:
      "Création de sites Web sur mesure au Québec : vitrine, pages de services, référencement de départ et mise en ligne."
  },
  logiciels: {
    title: "Logiciels sur mesure pour PME | Artisan FM",
    description:
      "Logiciel sur mesure au Québec pour remplacer les ressaisies et suivre votre façon de travailler, sans outil générique forcé."
  },
  applications: {
    title: "Applications sur mesure au Québec | Artisan FM",
    description:
      "Application web, mobile ou de terrain sur mesure pour PME et professionnels du Québec, conçue pour un usage précis."
  },
  plateformes: {
    title: "Plateformes et portails numériques | Artisan FM",
    description:
      "Portail client, membres, réservation ou plateforme multi-rôles : conception et évolution pour un usage professionnel au Québec."
  },
  interconnexion: {
    title: "Intégration et synchronisation d’outils | Artisan FM",
    description:
      "Connecter vos logiciels, synchroniser les données et limiter la double saisie entre les outils déjà utilisés au Québec."
  },
  automatisation: {
    title: "Automatisation des processus PME | Artisan FM",
    description:
      "Automatiser relances, formulaires, rapports et tâches répétitives pour les PME et professionnels du Québec."
  },
  maintenance: {
    title: "Maintenance et mises à jour numériques | Artisan FM",
    description:
      "Entretien planifié de sites, logiciels, apps et plateformes, et gestion des mises à jour (OS, dépendances) au Québec."
  }
};

const INTROS = {
  depannage:
    "Quand un outil numérique déjà en service ne répond plus — site inaccessible, affichage cassé, formulaire muet ou accès bloqué — ce département vise la remise en service. Il se distingue des modifications planifiées et de la création d’un nouveau site.",
  modifications:
    "Ce département couvre les ajustements d’un site Web qui fonctionne déjà : contenu, navigation, formulaires, mobile ou accessibilité. Ce n’est pas une panne urgente, ni la création d’un site neuf.",
  "modifications-code":
    "Ici, on modifie un logiciel ou une application existants lorsque le code source et les autorisations le permettent. Ce n’est ni un logiciel neuf, ni une application conçue de zéro.",
  "sites-web":
    "Création d’une présence web adaptée à une activité professionnelle au Québec : structure, contenus, identité et mise en ligne. Pour faire évoluer une plateforme multi-rôles, voir plutôt le département des plateformes.",
  logiciels:
    "Conception de logiciels métier sur mesure — gestion, soumissions, outils internes — quand un tableur ou un produit du commerce ne suffit plus. Les applications mobiles et les portails multi-utilisateurs sont traités ailleurs.",
  applications:
    "Applications web, mobiles ou de terrain conçues pour un usage précis. On parle ici d’applications installables ou utilisables au quotidien, pas d’un site vitrine ni d’un portail multi-rôles complet.",
  plateformes:
    "Conception et évolution de plateformes numériques : portails clients ou membres, réservation, collaboration ou échanges multi-rôles. Distinct d’un site vitrine simple et d’une application mobile ponctuelle.",
  interconnexion:
    "Faire circuler l’information entre des outils déjà en place : synchronisation, API, échanges de fichiers ou liaisons métier. Distinct de l’automatisation d’une tâche qui se déclenche toute seule.",
  automatisation:
    "Automatiser des tâches et des suivis répétitifs — relances, classements, rapports, enchaînements — pour réduire la ressaisie. Distinct de la seule connexion technique entre deux logiciels.",
  maintenance:
    "Entretien préventif et planifié des produits numériques déjà en service, et gestion des mises à jour (systèmes, dépendances, composants). Distinct du dépannage d’une panne en cours et de la création ou modification fonctionnelle majeure."
};

const INDEX_SEO = {
  title: "Départements de services numériques | Artisan FM",
  description:
    "Parcourez les services Artisan FM par département : dépannage, sites Web, logiciels, applications, plateformes, interconnexion, automatisation et maintenance au Québec."
};

const INDEX_INTRO =
  "Parcourez les services d’Artisan FM par département. Chaque page regroupe les interventions d’une même intention — panne, modification, création, outil métier, échange de données, automatisation ou entretien planifié — avant une demande d’évaluation dans le catalogue interactif.";

/** Contextualisation d’affichage SEO seulement ; les noms JSON restent inchangés. */
const FAMILY_CONTEXT = {
  depannage: {
    Formulaires: "Formulaires — panne et réparation",
    Accessibilité: "Accessibilité — panne et réparation"
  },
  modifications: {
    Formulaires: "Formulaires — modification de site",
    Accessibilité: "Accessibilité — modification de site",
    Communication: "Communication — modification de site"
  },
  logiciels: {
    "Gestion documentaire": "Gestion documentaire — logiciels",
    "Intelligence artificielle": "Intelligence artificielle — logiciels"
  },
  applications: {
    "Intelligence artificielle": "Intelligence artificielle — applications"
  },
  plateformes: {
    "Gestion documentaire": "Gestion documentaire — plateformes",
    Communication: "Communication — plateformes",
    "Intelligence artificielle": "Intelligence artificielle — plateformes"
  },
  interconnexion: {
    "Intelligence artificielle": "Intelligence artificielle — interconnexion"
  },
  automatisation: {
    "Intelligence artificielle": "Intelligence artificielle — automatisation"
  }
};

const RELATED = {
  depannage: ["modifications", "sites-web"],
  modifications: ["depannage", "sites-web"],
  "modifications-code": ["logiciels", "applications"],
  "sites-web": ["modifications", "plateformes"],
  logiciels: ["applications", "plateformes"],
  applications: ["logiciels", "plateformes"],
  plateformes: ["applications", "interconnexion"],
  interconnexion: ["automatisation", "logiciels"],
  automatisation: ["interconnexion", "logiciels"],
  maintenance: ["depannage", "modifications"]
};

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function slug(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "section";
}

function today() {
  const d = new Date();
  const z = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}

function readIfExists(file) {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return "";
  }
}

function writeIfChanged(file, content) {
  const previous = readIfExists(file);
  if (previous === content) return false;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, "utf8");
  return true;
}

function isImportantPublicCondition(sentence) {
  return /faisabilit|code source|autorisation|admissible|dysfonctionnement|conformit|loi\s*25|validation humaine|aucune signature|accès|sauvegarde|hébergement|taxe|paiement|rabais|lancement|matériel|magasin|store|play|app store|tiers|propriété|données personnelles/i.test(
    sentence
  );
}

function isInternalConditionSentence(sentence) {
  if (isImportantPublicCondition(sentence)) return false;
  // Ne pas masquer les « Distincte de… » publiques (périmètre produit).
  // Masquer seulement les renvois internes de catalogue / historique.
  return /se référenc|référencent|reste au département|relève du département|identifiant|fusion (de|du|approuvée)|fusionné|ajouté au département|reste historique|sous-section|conservé dans|conservé distinct|distinct de l(a|e|')?\s*(département|code|identifiant)/i.test(
    sentence
  );
}

function publicText(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  const kept = text
    .split(/(?<=\.)\s+/)
    .map((part) => part.trim())
    .filter((part) => part && !isInternalConditionSentence(part));
  return kept.join(" ").trim() || text;
}

function normalizePublic(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "'")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function publicCondition(service) {
  let text = String(service.conditionsPubliques || "").trim();
  if (!text || text === GENERIC_CONDITION) return "";
  if (text.startsWith(GENERIC_CONDITION)) {
    text = text.slice(GENERIC_CONDITION.length).trim();
  }
  const titleKey = normalizePublic(service.title);
  const genericKey = normalizePublic(GENERIC_CONDITION);
  const descKeys = new Set(
    String(service.description || "")
      .split(/(?<=\.)\s+/)
      .map((part) => normalizePublic(part))
      .filter(Boolean)
  );
  const kept = text
    .split(/(?<=\.)\s+/)
    .map((part) => part.trim())
    .filter((part) => {
      if (!part || isInternalConditionSentence(part)) return false;
      const key = normalizePublic(part);
      if (!key || key === genericKey || key === titleKey) return false;
      if (descKeys.has(key)) return false;
      return true;
    });
  return kept.join(" ").trim();
}

function familyDisplayName(categoryId, familyName) {
  const map = FAMILY_CONTEXT[categoryId] || {};
  return map[familyName] || familyName;
}

function relatedLinks(categories, categoryId) {
  const byId = Object.fromEntries(categories.map((category) => [category.id, category]));
  const ids = RELATED[categoryId] || [];
  const links = ids
    .map((id) => byId[id])
    .filter(Boolean)
    .map((category) => `<a href="/services/departements/${esc(category.id)}/">${esc(category.label)}</a>`);
  if (!links.length) return "";
  return `        <p class="departement-page__related">Voir aussi : ${links.join(" · ")} · <a href="/services/departements/">Tous les départements</a></p>`;
}

function assetPrefix(depth) {
  return "../".repeat(depth);
}

function chrome(depth, title, description, canonical, body) {
  const prefix = assetPrefix(depth);
  return `<!DOCTYPE html>
<html lang="fr-CA">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="index, follow">
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}">
    <meta name="author" content="Francis Manseau">
    <link rel="canonical" href="${esc(canonical)}">
    <meta property="og:type" content="website">
    <meta property="og:locale" content="fr_CA">
    <meta property="og:site_name" content="Artisan FM">
    <meta property="og:url" content="${esc(canonical)}">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:image" content="https://artisanfm.ca/assets/brand/og-artisan-fm.png?v=og-frame-1">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="Artisan FM — L'Artisan numérique">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(title)}">
    <meta name="twitter:description" content="${esc(description)}">
    <meta name="twitter:image" content="https://artisanfm.ca/assets/brand/og-artisan-fm.png?v=og-frame-1">
    <link rel="icon" href="${prefix}assets/brand/favicon.png?v=logo-hex-1" type="image/png">
    <link rel="apple-touch-icon" href="${prefix}assets/brand/apple-touch-icon.png?v=logo-hex-1">
    <link rel="stylesheet" href="${prefix}css/theme-lumineux.css?v=contrast-7">
    <link rel="stylesheet" href="${prefix}css/afm-audio-nav.css?v=tap-1">
    <link rel="stylesheet" href="${prefix}css/services.css?v=catalogue-qual-1">
</head>
<body class="page-services theme-lumineux">
    <a class="skip-link" href="#contenu">Aller au contenu</a>
    <header class="site-header">
        <a class="brand" href="/">
            <picture>
                <source type="image/webp" srcset="${prefix}assets/brand/logo-artisan-fm-complet.webp?v=header-opaque-1">
                <img class="brand-logo" src="${prefix}assets/brand/logo-artisan-fm-complet.png?v=header-opaque-1" alt="Artisan FM — L'Artisan numérique" width="680" height="226" decoding="async">
            </picture>
        </a>
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Menu"><span class="nav-toggle__bars" aria-hidden="true"><span></span><span></span><span></span></span></button>
        <nav class="site-nav" id="site-nav" data-root="${prefix}" data-active="services" aria-label="Navigation principale">
            <a href="/">L'Atelier</a>
            <a href="/services/" aria-current="page">Services</a>
            <a href="/realisations/">Réalisations</a>
            <a href="/soumission/">Évaluation</a>
            <a href="/a-propos/">À propos</a>
            <a href="/contact/">Contact</a>
        </nav>
    </header>
    <main id="contenu" class="departement-page">
${body}
    </main>
    <footer class="site-footer">
        <p class="site-footer__copy">&copy; ArtisanFM 2026</p>
        <p class="site-footer__links"><a href="/politique-confidentialite/?from=services">Politique de confidentialité</a><a href="#afm-privacy-choices" data-afm-privacy-choices>Gérer mes choix de confidentialité</a></p>
    </footer>
    <script src="${prefix}js/afm-audio.js?v=music-stats-1"></script>
    <script src="${prefix}js/nav.js?v=promo-date-1"></script>
    <script src="${prefix}js/consent-analytics.js?v=analytics-local-2" defer></script>
</body>
</html>
`;
}

function departmentNav(categories, currentId) {
  const links = [
    `<a href="/services/departements/">Tous les départements</a>`,
    ...categories.map((category) => {
      const current = category.id === currentId ? ' aria-current="page"' : "";
      return `<a href="/services/departements/${esc(category.id)}/"${current}>${esc(category.label)}</a>`;
    })
  ];
  return `        <nav class="departement-nav" aria-label="Départements du catalogue">\n            ${links.join("\n            ")}\n        </nav>`;
}

function parseLastmods(xml) {
  const map = {};
  const re = /<loc>([^<]+)<\/loc>\s*(?:<lastmod>([^<]+)<\/lastmod>)?/g;
  let match;
  while ((match = re.exec(xml))) map[match[1]] = match[2] || "";
  return map;
}

function urlEntry(loc, lastmod, changefreq, priority) {
  return [
    "  <url>",
    `    <loc>${loc}</loc>`,
    lastmod ? `    <lastmod>${lastmod}</lastmod>` : "",
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    "  </url>"
  ]
    .filter(Boolean)
    .join("\n");
}

const data = JSON.parse(fs.readFileSync(cataloguePath, "utf8"));
const categories = (data.categories || []).filter((category) => category && category.id && category.code !== "99");
const families = data.sousFamilles || [];
const services = data.services || [];
const changedLocs = new Set();
const stamp = today();

const indexBody = [
  `        <p><a href="/services/">Retour au catalogue interactif</a> · <a href="/soumission/">Demander une évaluation</a></p>`,
  `        <h1>Départements du catalogue</h1>`,
  `        <p class="departement-page__lead">${esc(INDEX_INTRO)}</p>`,
  departmentNav(categories, ""),
  `        <div class="departement-cards">`,
  ...categories.map((category) => {
    const count = services.filter((service) => service.category === category.id).length;
    const cardText = (INTROS[category.id] || category.label).split(/(?<=\.)\s+/)[0];
    return `            <a class="departement-card" href="/services/departements/${esc(category.id)}/"><strong>${esc(category.label)}</strong><span>${esc(cardText)} ${count} services.</span></a>`;
  }),
  `        </div>`,
  `        <p><a href="/services/">Ouvrir le catalogue interactif</a> · <a href="/soumission/">Demander une évaluation</a></p>`
].join("\n");

const indexHtml = chrome(
  2,
  INDEX_SEO.title,
  INDEX_SEO.description,
  "https://artisanfm.ca/services/departements/",
  indexBody
);

if (writeIfChanged(path.join(outDir, "index.html"), indexHtml)) {
  changedLocs.add("https://artisanfm.ca/services/departements/");
}

const kept = new Set(["index.html"]);

for (const category of categories) {
  const seo = SEO[category.id] || {
    title: `${category.label} | Artisan FM`.slice(0, 60),
    description: `${category.label} au Québec, dans le catalogue de services d’Artisan FM.`.slice(0, 155)
  };
  const catServices = services
    .filter((service) => service.category === category.id)
    .sort((a, b) => (a.ordre || 0) - (b.ordre || 0) || String(a.title).localeCompare(String(b.title), "fr"));
  const catFamilies = families
    .filter((family) => family.category === category.id)
    .sort((a, b) => (a.ordre || 0) - (b.ordre || 0));
  const grouped = catFamilies.map((family) => ({
    family,
    items: catServices.filter((service) => service.sousFamille === family.nom)
  }));
  const leftover = catServices.filter(
    (service) => !catFamilies.some((family) => family.nom === service.sousFamille)
  );
  if (leftover.length) {
    grouped.push({ family: { id: "autres", nom: "Autres services" }, items: leftover });
  }

  const toc = grouped
    .filter((group) => group.items.length)
    .map((group) => {
      const anchor = slug(group.family.id || group.family.nom);
      const label = familyDisplayName(category.id, group.family.nom);
      return `<a href="#famille-${esc(anchor)}">${esc(label)}</a>`;
    })
    .join("\n            ");

  const sections = grouped
    .filter((group) => group.items.length)
    .map((group) => {
      const anchor = slug(group.family.id || group.family.nom);
      const heading = familyDisplayName(category.id, group.family.nom);
      const items = group.items
        .map((service) => {
          const note = publicCondition(service);
          return [
            `                <article class="departement-service" id="${esc(service.id)}">`,
            `                    <h3>${esc(publicText(service.title))}</h3>`,
            `                    <p>${esc(publicText(service.description || ""))}</p>`,
            note ? `                    <p class="departement-service__note">${esc(note)}</p>` : "",
            `                </article>`
          ]
            .filter(Boolean)
            .join("\n");
        })
        .join("\n");
      return [
        `        <section class="departement-block" id="famille-${esc(anchor)}">`,
        `            <h2>${esc(heading)}</h2>`,
        items,
        `        </section>`
      ].join("\n");
    })
    .join("\n");

  const body = [
    `        <p><a href="/services/">Catalogue interactif</a> · <a href="/services/?departement=${esc(category.id)}">Ouvrir ce département dans le catalogue</a> · <a href="/services/departements/">Tous les départements</a></p>`,
    `        <h1>${esc(category.label)}</h1>`,
    `        <p class="departement-page__lead">${esc(INTROS[category.id] || category.label)} Les services ci-dessous peuvent être ajoutés à une demande d’évaluation depuis le catalogue.</p>`,
    departmentNav(categories, category.id),
    `        <nav class="departement-toc" aria-label="Sous-familles">\n            ${toc}\n        </nav>`,
    `        <p class="departement-page__mandate-note">${esc(GENERIC_CONDITION)}</p>`,
    sections,
    relatedLinks(categories, category.id),
    `        <p><a href="/soumission/">Demander une évaluation</a> · <a href="/services/">Retour au catalogue</a></p>`
  ].join("\n");

  const html = chrome(
    3,
    seo.title,
    seo.description,
    `https://artisanfm.ca/services/departements/${category.id}/`,
    body
  );
  const file = path.join(outDir, category.id, "index.html");
  kept.add(category.id);
  if (writeIfChanged(file, html)) {
    changedLocs.add(`https://artisanfm.ca/services/departements/${category.id}/`);
  }
}

const obsolete = [];
if (fs.existsSync(outDir)) {
  const outAbs = path.resolve(outDir);
  for (const name of fs.readdirSync(outDir)) {
    if (kept.has(name)) continue;
    const target = path.resolve(outDir, name);
    if (target !== outAbs && !target.startsWith(outAbs + path.sep)) {
      console.warn(`Ignore chemin hors cible: ${target}`);
      continue;
    }
    obsolete.push(name);
  }
}
if (obsolete.length) {
  console.warn(
    `Dossiers ou fichiers obsolètes détectés sous services/departements (aucune suppression automatique) : ${obsolete.join(", ")}`
  );
}

const servicesHtml = readIfExists(servicesPath);
const updatedServices = servicesHtml.replace(
  /\s*<nav class="catalogue-departements-nav"[\s\S]*?<\/nav>\s*/,
  "\n\n            "
);
if (updatedServices && updatedServices !== servicesHtml) {
  fs.writeFileSync(servicesPath, updatedServices, "utf8");
  changedLocs.add("https://artisanfm.ca/services/");
}

const previousLastmods = parseLastmods(readIfExists(sitemapPath));

function lastmodFor(loc, fallback) {
  if (changedLocs.has(loc)) return stamp;
  if (previousLastmods[loc]) return previousLastmods[loc];
  return fallback || "";
}

const staticPages = [
  { loc: "https://artisanfm.ca/", changefreq: "weekly", priority: "1.0", fallback: "2026-12-11" },
  { loc: "https://artisanfm.ca/services/", changefreq: "monthly", priority: "0.9", fallback: "2026-12-11" },
  { loc: "https://artisanfm.ca/services/departements/", changefreq: "weekly", priority: "0.85", fallback: stamp },
  ...categories.map((category) => ({
    loc: `https://artisanfm.ca/services/departements/${category.id}/`,
    changefreq: "weekly",
    priority: "0.8",
    fallback: stamp
  })),
  { loc: "https://artisanfm.ca/realisations/", changefreq: "weekly", priority: "0.8", fallback: "2026-12-11" },
  { loc: "https://artisanfm.ca/soumission/", changefreq: "monthly", priority: "0.8", fallback: "2026-12-11" },
  { loc: "https://artisanfm.ca/a-propos/", changefreq: "monthly", priority: "0.75", fallback: "2026-12-08" },
  { loc: "https://artisanfm.ca/contact/", changefreq: "monthly", priority: "0.7", fallback: "2026-12-11" },
  { loc: "https://artisanfm.ca/politique-confidentialite/", changefreq: "yearly", priority: "0.4", fallback: "2026-12-09" }
];

const sitemap = [
  `<?xml version="1.0" encoding="UTF-8"?>`,
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
  ...staticPages.map((page) => urlEntry(page.loc, lastmodFor(page.loc, page.fallback), page.changefreq, page.priority)),
  `</urlset>`,
  ``
].join("\n");
writeIfChanged(sitemapPath, sitemap);

const llms = [
  "# Artisan FM",
  "> Artisan numérique indépendant pour les PME, travailleurs autonomes et professionnels du Québec.",
  "> Solutions numériques sur mesure, à distance : sites Web, applications, logiciels, interconnexion d'outils, maintenance et dépannage.",
  "",
  "Site officiel : https://artisanfm.ca/",
  "Courriel : contact@artisanfm.ca",
  "Fondateur : Francis Manseau",
  "Tarif : 95 $ CA / heure (tous services)",
  "",
  "## Pages principales",
  "",
  "- [L'Atelier (accueil)](https://artisanfm.ca/) : présentation d'Artisan FM et du noyau numérique.",
  "- [Services](https://artisanfm.ca/services/) : catalogue interactif des services numériques.",
  "- [Départements](https://artisanfm.ca/services/departements/) : catalogue public classé par département.",
  "- [Réalisations](https://artisanfm.ca/realisations/) : projets (sites, applications, logiciels).",
  "- [Évaluation](https://artisanfm.ca/soumission/) : tarification horaire et demande d'évaluation.",
  "- [À propos](https://artisanfm.ca/a-propos/) : parcours de Francis Manseau et philosophie.",
  "- [Contact](https://artisanfm.ca/contact/) : courriel et Signal pour échanger sur un projet.",
  "",
  "## Départements",
  "",
  ...categories.map((category) => {
    const count = services.filter((service) => service.category === category.id).length;
    return `- [${category.label}](https://artisanfm.ca/services/departements/${category.id}/) : ${count} services.`;
  }),
  "",
  "## Zone desservie",
  "",
  "Québec (Canada), principalement à distance.",
  "",
  "## Contact",
  "",
  "- Courriel : contact@artisanfm.ca",
  "- Signal : artisanfm.48 (lien disponible sur la page Contact)",
  "",
  "## Fichiers utiles",
  "",
  "- Sitemap : https://artisanfm.ca/sitemap.xml",
  "- robots.txt : https://artisanfm.ca/robots.txt",
  ""
].join("\n");
writeIfChanged(llmsPath, llms);

console.log(
  JSON.stringify({
    departments: categories.length,
    services: services.length,
    changed: [...changedLocs]
  })
);
