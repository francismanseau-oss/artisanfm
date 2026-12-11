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

const GENERIC_CONDITION = "Les conditions du mandat sont précisées après l’évaluation de la demande.";

const SEO = {
  depannage: {
    title: "Dépannage numérique au Québec | Artisan FM",
    description: "Dépannage numérique pour PME au Québec : boutons, affichage, accès et outils qui ne répondent plus."
  },
  modifications: {
    title: "Modifications de sites Web | Artisan FM",
    description: "Modifications de sites Web au Québec : contenu, formulaires, accessibilité et ajustements ciblés."
  },
  "modifications-code": {
    title: "Modifications de logiciels | Artisan FM",
    description: "Modifications de logiciels et d’applications au Québec, lorsque le code et l’autorisation le permettent."
  },
  "sites-web": {
    title: "Création de sites Web au Québec | Artisan FM",
    description: "Création de sites Web sur mesure pour PME, travailleurs autonomes et professionnels au Québec."
  },
  logiciels: {
    title: "Logiciels sur mesure au Québec | Artisan FM",
    description: "Développement de logiciels sur mesure pour les besoins d’une PME ou d’un professionnel au Québec."
  },
  applications: {
    title: "Applications sur mesure au Québec | Artisan FM",
    description: "Développement d’applications sur mesure pour un usage professionnel au Québec."
  },
  plateformes: {
    title: "Plateformes numériques au Québec | Artisan FM",
    description: "Conception et évolution de plateformes numériques adaptées à un usage professionnel au Québec."
  },
  interconnexion: {
    title: "Interconnexion d’outils numériques | Artisan FM",
    description: "Interconnexion d’outils numériques pour faire circuler l’information entre les services déjà utilisés."
  },
  automatisation: {
    title: "Automatisation des processus | Artisan FM",
    description: "Automatisation des processus répétitifs pour les PME et professionnels au Québec."
  }
};

const INTROS = {
  depannage: "Ce département regroupe les interventions qui remettent en service un outil numérique déjà utilisé.",
  modifications: "Ce département regroupe les ajustements apportés à un site Web existant.",
  "modifications-code": "Ce département regroupe les modifications de logiciels et d’applications, sous réserve du code disponible et des autorisations requises.",
  "sites-web": "Ce département regroupe la création de sites Web adaptés à une activité professionnelle.",
  logiciels: "Ce département regroupe le développement de logiciels conçus pour un besoin précis.",
  applications: "Ce département regroupe le développement d’applications conçues pour un usage professionnel.",
  plateformes: "Ce département regroupe la conception et l’évolution de plateformes numériques.",
  interconnexion: "Ce département regroupe les liens entre outils numériques déjà en place.",
  automatisation: "Ce département regroupe l’automatisation de tâches et de suivis répétitifs."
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

function isInternalConditionSentence(sentence) {
  return /se référenc|référencent|reste au département|relève du département|identifiant|fusion (de|du|approuvée)|fusionné|ajouté au département|reste historique|distinct de|sous-section|conservé dans/i.test(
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

function publicCondition(service) {
  let text = String(service.conditionsPubliques || "").trim();
  if (!text || text === GENERIC_CONDITION) return "";
  if (text.startsWith(GENERIC_CONDITION)) {
    text = text.slice(GENERIC_CONDITION.length).trim();
  }
  const kept = text
    .split(/(?<=\.)\s+/)
    .map((part) => part.trim())
    .filter((part) => part && !isInternalConditionSentence(part));
  return kept.join(" ").trim();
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
    <link rel="stylesheet" href="${prefix}css/theme-lumineux.css?v=header-opaque-1">
    <link rel="stylesheet" href="${prefix}css/afm-audio-nav.css?v=tap-1">
    <link rel="stylesheet" href="${prefix}css/services.css?v=catalogue-mobile-2">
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

function servicesNav(categories) {
  const links = [
    `                <a href="/services/departements/">Parcourir les départements</a>`,
    ...categories.map(
      (category) =>
        `                <a href="/services/departements/${esc(category.id)}/">${esc(category.label)}</a>`
    )
  ];
  return `<nav class="catalogue-departements-nav" aria-label="Départements du catalogue">\n${links.join("\n")}\n            </nav>`;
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
  `        <p><a href="/services/">Retour au catalogue</a></p>`,
  `        <h1>Départements du catalogue</h1>`,
  `        <p class="departement-page__lead">Parcourez les services d’Artisan FM par département. Le catalogue interactif permet aussi la recherche, les filtres et la préparation d’une demande d’évaluation.</p>`,
  departmentNav(categories, ""),
  `        <div class="departement-cards">`,
  ...categories.map((category) => {
    const count = services.filter((service) => service.category === category.id).length;
    const intro = INTROS[category.id] || category.label;
    return `            <a class="departement-card" href="/services/departements/${esc(category.id)}/"><strong>${esc(category.label)}</strong><span>${esc(intro)} ${count} services.</span></a>`;
  }),
  `        </div>`,
  `        <p><a href="/soumission/">Demander une évaluation</a></p>`
].join("\n");

const indexHtml = chrome(
  2,
  "Départements de services | Artisan FM",
  "Départements du catalogue Artisan FM : dépannage, sites Web, logiciels, applications, plateformes, interconnexion et automatisation.",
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
    .map((group) => `<a href="#famille-${esc(slug(group.family.id || group.family.nom))}">${esc(group.family.nom)}</a>`)
    .join("\n            ");

  const sections = grouped
    .filter((group) => group.items.length)
    .map((group) => {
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
        `        <section class="departement-block" id="famille-${esc(slug(group.family.id || group.family.nom))}">`,
        `            <h2>${esc(group.family.nom)}</h2>`,
        items,
        `        </section>`
      ].join("\n");
    })
    .join("\n");

  const body = [
    `        <p><a href="/services/">Catalogue interactif</a> · <a href="/services/?departement=${esc(category.id)}">Ouvrir ce département dans le catalogue</a></p>`,
    `        <h1>${esc(category.label)}</h1>`,
    `        <p class="departement-page__lead">${esc(INTROS[category.id] || category.label)} Les services ci-dessous peuvent être ajoutés à une demande d’évaluation depuis le catalogue.</p>`,
    departmentNav(categories, category.id),
    `        <nav class="departement-toc" aria-label="Sous-familles">\n            ${toc}\n        </nav>`,
    sections,
    `        <p><a href="/soumission/">Demander une évaluation</a></p>`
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

if (fs.existsSync(outDir)) {
  for (const name of fs.readdirSync(outDir)) {
    if (kept.has(name)) continue;
    const target = path.join(outDir, name);
    fs.rmSync(target, { recursive: true, force: true });
  }
}

const servicesHtml = readIfExists(servicesPath);
const nextNav = servicesNav(categories);
const updatedServices = servicesHtml.replace(
  /<nav class="catalogue-departements-nav"[\s\S]*?<\/nav>/,
  nextNav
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
