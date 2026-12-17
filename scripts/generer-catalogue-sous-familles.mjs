/**
 * Génère les pages sous-familles (gabarit pilote Navigation et menus)
 * et met à jour les 10 pages départements avec liens cliquables.
 * Source : data/services-catalogue.json
 *
 * Usage : node scripts/generer-catalogue-sous-familles.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cataloguePath = path.join(root, "data", "services-catalogue.json");
const seoMetaPath = path.join(root, "data", "seo-catalogue-meta.json");
const sitemapPath = path.join(root, "sitemap.xml");
const outDir = path.join(root, "services", "departements");

const CSS_V = "retour-footer-1";
const NAV_V = "cart-softnav-1";
const CART_V = "retour-footer-1";
const SUBFAM_JS_V = "search-mark-1";
const BRAND_V = "brand-share-1";

const GENERIC_CONDITION =
  "Les conditions du mandat sont précisées après l’évaluation de la demande. La faisabilité, les droits d’accès et l’environnement disponible sont confirmés avant engagement.";

/** Titres SEO + méta (audit 03/04) — hors textes visibles. */
const SEO_META = JSON.parse(fs.readFileSync(seoMetaPath, "utf8"));
const DEPT_SEO = SEO_META.departements || {};
const SUBFAM_SEO = SEO_META.sousFamilles || {};

const DEPT_LEAD = {
  depannage:
    "Quand un outil déjà en service ne répond plus — menu bloqué, formulaire muet, page inaccessible — choisissez la sous-famille qui décrit le mieux la panne.",
  modifications:
    "Pour faire évoluer un site qui fonctionne déjà — contenu, navigation, formulaires ou mobile — choisissez la sous-famille qui décrit le mieux la modification.",
  "modifications-code":
    "Pour modifier un logiciel ou une application existants lorsque le code et les autorisations le permettent, choisissez la sous-famille qui décrit le mieux le besoin.",
  "sites-web":
    "Pour créer une présence web adaptée à votre activité, choisissez la sous-famille qui décrit le mieux le type de site ou d’accompagnement.",
  logiciels:
    "Pour concevoir un logiciel métier sur mesure, choisissez la sous-famille qui décrit le mieux l’outil recherché.",
  applications:
    "Pour concevoir une application web, mobile ou de terrain, choisissez la sous-famille qui décrit le mieux l’usage prévu.",
  plateformes:
    "Pour concevoir ou faire évoluer une plateforme multi-rôles, choisissez la sous-famille qui décrit le mieux le portail ou le service recherché.",
  interconnexion:
    "Pour faire circuler l’information entre des outils déjà en place, choisissez la sous-famille qui décrit le mieux le type d’échange.",
  automatisation:
    "Pour automatiser des tâches et des suivis répétitifs, choisissez la sous-famille qui décrit le mieux le processus à simplifier.",
  maintenance:
    "Pour l’entretien planifié et les mises à jour de vos outils numériques, choisissez la sous-famille qui décrit le mieux le produit concerné."
};

/** Contextualisation d’affichage seulement ; les noms JSON restent inchangés. */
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

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function slug(value) {
  return (
    String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "section"
  );
}

/** URLs déjà validées / publiées localement (pilote). */
const SLUG_OVERRIDES = {
  "depannage::Navigation et menus": "navigation-menus"
};

function familySlug(categoryId, familyName) {
  const key = `${categoryId}::${familyName}`;
  return SLUG_OVERRIDES[key] || slug(familyName);
}

function familyDisplayName(categoryId, familyName) {
  const map = FAMILY_CONTEXT[categoryId] || {};
  return map[familyName] || familyName;
}

function familyNumber(family) {
  return String(family.id || "").split("-")[1] || "";
}

function displayReference(service, family) {
  const department = String(service.departementCode || family.departementCode || "");
  const fam = familyNumber(family);
  const serviceNumber = String(service.codeProduit || "").split("-").pop() || "";
  if (!department || !fam || !serviceNumber) return "";
  return `${department}-${fam}-${serviceNumber}`;
}

function isImportantPublicCondition(sentence) {
  return /faisabilit|code source|autorisation|admissible|dysfonctionnement|conformit|loi\s*25|validation humaine|aucune signature|accès|sauvegarde|hébergement|taxe|paiement|rabais|lancement|matériel|magasin|store|play|app store|tiers|propriété|données personnelles/i.test(
    sentence
  );
}

function isInternalConditionSentence(sentence) {
  if (isImportantPublicCondition(sentence)) return false;
  return /se référenc|référencent|reste au département|relève du département|identifiant|fusion (de|du|approuvée)|fusionné|ajouté au département|reste historique|sous-section|conservé dans|conservé distinct|distinct de l(a|e|')?\s*(département|code|identifiant)/i.test(
    sentence
  );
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

function writeIfChanged(file, content) {
  let previous = "";
  try {
    previous = fs.readFileSync(file, "utf8");
  } catch {
    /* new file */
  }
  if (previous === content) return false;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, "utf8");
  return true;
}

function todayIsoDate() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Conserve les URL existantes ; ajoute les sous-familles (pages, sans ancres). */
function syncSitemap(categoryIds, subfamHrefs) {
  const previous = fs.readFileSync(sitemapPath, "utf8");
  const existingBlocks = [...previous.matchAll(/<url>\s*[\s\S]*?<\/url>/g)].map((m) => m[0]);
  const byLoc = new Map();
  for (const block of existingBlocks) {
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1];
    if (!loc) continue;
    if (loc.includes("#")) {
      throw new Error(`Sitemap: ancre interdite ${loc}`);
    }
    byLoc.set(loc, block);
  }

  const lastmod = todayIsoDate();
  for (const href of subfamHrefs) {
    const loc = `https://artisanfm.ca${href}`;
    if (!byLoc.has(loc)) {
      byLoc.set(
        loc,
        [
          `  <url>`,
          `    <loc>${loc}</loc>`,
          `    <lastmod>${lastmod}</lastmod>`,
          `    <changefreq>weekly</changefreq>`,
          `    <priority>0.7</priority>`,
          `  </url>`
        ].join("\n")
      );
    }
  }

  const preferredOrder = [
    "https://artisanfm.ca/",
    "https://artisanfm.ca/services/departements/",
    ...categoryIds.map((id) => `https://artisanfm.ca/services/departements/${id}/`),
    ...subfamHrefs.map((h) => `https://artisanfm.ca${h}`),
    "https://artisanfm.ca/realisations/",
    "https://artisanfm.ca/evaluation/",
    "https://artisanfm.ca/a-propos/",
    "https://artisanfm.ca/contact/",
    "https://artisanfm.ca/politique-confidentialite/"
  ];

  const ordered = [];
  const seen = new Set();
  for (const loc of preferredOrder) {
    if (byLoc.has(loc) && !seen.has(loc)) {
      ordered.push(byLoc.get(loc));
      seen.add(loc);
    }
  }
  for (const [loc, block] of byLoc) {
    if (!seen.has(loc)) {
      ordered.push(block);
      seen.add(loc);
    }
  }

  if (ordered.length !== 170) {
    throw new Error(`Sitemap: attendu 170 URL uniques, obtenu ${ordered.length}`);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${ordered.join("\n")}\n</urlset>\n`;
  const changed = writeIfChanged(sitemapPath, xml);
  return { urlCount: ordered.length, changed };
}

function subfamLead(categoryLabel, familyLabel) {
  return `Services de ${categoryLabel} pour « ${familyLabel} ». Utilisez la recherche pour aller directement au service qui correspond.`;
}

function subfamMetaDescription(categoryLabel, familyLabel, services) {
  const titles = services
    .slice(0, 3)
    .map((s) => s.title)
    .join(", ");
  const base = `${familyLabel} — ${categoryLabel}. ${titles}`;
  return (base.length > 155 ? `${base.slice(0, 152)}…` : base) || `${familyLabel} | Artisan FM`;
}

function renderServiceArticle(service, family) {
  const ref = displayReference(service, family);
  const title = service.title || "";
  const desc = service.description || "";
  const note = publicCondition(service);
  const id = service.id;
  return [
    `                <article class="catalogue-subfam-service" id="${esc(id)}" data-service-code="${esc(ref)}" data-service-title="${esc(title)}" data-service-desc="${esc(desc)}">`,
    `                    <div class="catalogue-subfam-service__body">`,
    `                        <p class="catalogue-code catalogue-code--service">${esc(ref)}</p>`,
    `                        <h2 class="catalogue-subfam-service__title">${esc(title)}</h2>`,
    `                        <p class="catalogue-subfam-service__desc">${esc(desc)}</p>`,
    note ? `                        <p class="catalogue-subfam-service__note">${esc(note)}</p>` : "",
    `                    </div>`,
    `                    <button`,
    `                        type="button"`,
    `                        class="catalogue-row__add"`,
    `                        data-cart-toggle="${esc(id)}"`,
    `                        data-cart-title="${esc(title)}"`,
    `                        aria-pressed="false"`,
    `                        aria-label="Ajouter « ${esc(title)} » au panier">`,
    `                        <span aria-hidden="true">+</span>`,
    `                    </button>`,
    `                </article>`
  ]
    .filter(Boolean)
    .join("\n");
}

function renderSubfamPage(category, family, familyServices) {
  const familyLabel = familyDisplayName(category.id, family.nom);
  const famSlug = familySlug(category.id, family.nom);
  const deptHref = `/services/departements/${category.id}/`;
  const canonical = `https://artisanfm.ca/services/departements/${category.id}/${famSlug}/`;
  const seoKey = `${category.id}::${family.nom}`;
  const seo = SUBFAM_SEO[seoKey];
  if (!seo?.title?.trim() || !seo?.description?.trim()) {
    throw new Error(`SEO sous-famille manquant ou vide: ${seoKey}`);
  }
  const title = seo.title.trim();
  const description = seo.description.trim();
  const lead =
    category.id === "depannage" && family.nom === "Navigation et menus"
      ? "Pannes de menu ou de navigation sur un site déjà en ligne. Utilisez la recherche pour aller directement au service qui correspond."
      : subfamLead(category.label, familyLabel);
  const prefix = "../../../../";
  const articles = familyServices.map((s) => renderServiceArticle(s, family)).join("\n");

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
    <meta property="og:image" content="https://artisanfm.ca/assets/brand/og-artisan-fm-spirale.png?v=${BRAND_V}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:type" content="image/png">
    <meta property="og:image:alt" content="Artisan FM — L'artisan du numérique">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(title)}">
    <meta name="twitter:description" content="${esc(description)}">
    <meta name="twitter:image" content="https://artisanfm.ca/assets/brand/og-artisan-fm-spirale.png?v=${BRAND_V}">
    <link rel="icon" href="${prefix}assets/brand/favicon.ico?v=${BRAND_V}" sizes="any">
    <link rel="icon" href="${prefix}assets/brand/favicon.png?v=${BRAND_V}" type="image/png" sizes="32x32">
    <link rel="apple-touch-icon" href="${prefix}assets/brand/apple-touch-icon.png?v=${BRAND_V}">
    <link rel="stylesheet" href="${prefix}css/theme-lumineux.css?v=footer-clear-1">
    <link rel="stylesheet" href="${prefix}css/afm-audio-nav.css?v=tap-1">
    <link rel="stylesheet" href="${prefix}css/services.css?v=${CSS_V}">
</head>
<body class="page-services page-catalogue-hub page-catalogue-subfam theme-lumineux">
    <a class="skip-link" href="#contenu">Aller au contenu</a>
    <header class="site-header">
        <a class="brand" href="/">
            <img class="brand-mark" src="${prefix}assets/brand/logo-spirale.png?v=${BRAND_V}" alt="" width="80" height="80" decoding="async">
            <span class="brand-lockup">
                <span class="brand-wordmark" aria-label="Artisan FM"><span class="brand-wordmark__artisan">Artisan</span><span class="brand-wordmark__fm">FM</span></span>
                <span class="brand-tagline">L'artisan du numérique</span>
            </span>
        </a>
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Menu"><span class="nav-toggle__bars" aria-hidden="true"><span></span><span></span><span></span></span></button>
        <nav class="site-nav" id="site-nav" data-root="${prefix}" data-active="catalogue" aria-label="Navigation principale">
            <a href="/">L'Atelier</a>
            <a href="/services/departements/" aria-current="page">Catalogue</a>
            <a href="/evaluation/">Évaluation</a>
            <a href="/realisations/">Réalisations</a>
            <a href="/a-propos/">À propos</a>
            <a href="/contact/">Contact</a>
        </nav>
    </header>
    <main id="contenu" class="departement-page">
        <div id="services-catalogue" class="catalogue-subfam-host" data-catalogue-cart-host>
            <div class="catalogue-browse-head" data-catalogue-cart-chrome>
                <div class="catalogue-browse-head__main">
                    <p class="catalogue-back catalogue-back--in-head">
                        <a class="btn btn-primary catalogue-back__btn" href="${esc(deptHref)}">← Retour au département</a>
                    </p>
                    <h1 class="catalogue-page-title">
                        <span class="catalogue-code catalogue-code--subfam">${esc(family.id)}</span>
                        <span class="catalogue-page-title__text">${esc(familyLabel)}</span>
                    </h1>
                </div>
            </div>

            <p class="departement-page__lead">${esc(lead)}</p>

            <div class="catalogue-subfam-search" data-subfam-search>
                <label class="visually-hidden" for="subfamSearch">Rechercher un service</label>
                <input
                    id="subfamSearch"
                    class="catalogue-subfam-search__input"
                    type="search"
                    name="q"
                    placeholder="Rechercher un service…"
                    autocomplete="off"
                    enterkeyhint="search"
                >
                <ul class="catalogue-subfam-search__results" data-subfam-results hidden aria-live="polite"></ul>
            </div>

            <div class="catalogue-subfam-services" data-subfam-services>
${articles}
            </div>

            <p class="catalogue-back catalogue-back--footer">
                <a class="btn btn-primary catalogue-back__btn" href="${esc(deptHref)}">← Retour au département</a>
            </p>
        </div>
    </main>
    <footer class="site-footer">
        <p class="site-footer__copy">&copy; ArtisanFM 2026</p>
        <p class="site-footer__links"><a href="/politique-confidentialite/?from=catalogue">Politique de confidentialité</a><a href="#afm-privacy-choices" data-afm-privacy-choices>Gérer mes choix de confidentialité</a></p>
    </footer>
    <button type="button" class="site-back-top" id="site-back-top" aria-label="Remonter en haut" hidden>↑</button>
    <script src="${prefix}js/afm-audio.js?v=music-stats-1"></script>
    <script src="${prefix}js/nav.js?v=${NAV_V}"></script>
    <script src="${prefix}js/services-catalogue.js?v=${CART_V}" defer></script>
    <script src="${prefix}js/catalogue-subfam.js?v=${SUBFAM_JS_V}" defer></script>
    <script src="${prefix}js/consent-analytics.js?v=analytics-local-2" defer></script>
</body>
</html>
`;
}

function renderDeptPage(category, families, familyServicesByKey) {
  const seoRaw = DEPT_SEO[category.id];
  if (!seoRaw?.title?.trim() || !seoRaw?.description?.trim()) {
    throw new Error(`SEO département manquant ou vide: ${category.id}`);
  }
  const seo = { title: seoRaw.title.trim(), description: seoRaw.description.trim() };
  const lead = DEPT_LEAD[category.id] || `Choisissez la sous-famille qui décrit le mieux votre besoin dans « ${category.label} ».`;
  const prefix = "../../../";
  const canonical = `https://artisanfm.ca/services/departements/${category.id}/`;
  const rows = families
    .map((family) => {
      const label = familyDisplayName(category.id, family.nom);
      const famSlug = familySlug(category.id, family.nom);
      const href = `/services/departements/${category.id}/${famSlug}/`;
      const count = (familyServicesByKey.get(`${category.id}::${family.nom}`) || []).length;
      if (!count) return "";
      return [
        `            <a class="catalogue-dept-row" href="${esc(href)}">`,
        `                <span class="catalogue-dept-row__text">`,
        `                    <span class="catalogue-code catalogue-code--subfam">${esc(family.id)}</span>`,
        `                    <span class="catalogue-dept-row__label">${esc(label)}</span>`,
        `                </span>`,
        `                <span class="catalogue-dept-row__chevron" aria-hidden="true">›</span>`,
        `            </a>`
      ].join("\n");
    })
    .filter(Boolean)
    .join("\n");

  return `<!DOCTYPE html>
<html lang="fr-CA">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="index, follow">
    <title>${esc(seo.title)}</title>
    <meta name="description" content="${esc(seo.description)}">
    <meta name="author" content="Francis Manseau">
    <link rel="canonical" href="${esc(canonical)}">
    <meta property="og:type" content="website">
    <meta property="og:locale" content="fr_CA">
    <meta property="og:site_name" content="Artisan FM">
    <meta property="og:url" content="${esc(canonical)}">
    <meta property="og:title" content="${esc(seo.title)}">
    <meta property="og:description" content="${esc(seo.description)}">
    <meta property="og:image" content="https://artisanfm.ca/assets/brand/og-artisan-fm-spirale.png?v=${BRAND_V}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:type" content="image/png">
    <meta property="og:image:alt" content="Artisan FM — L'artisan du numérique">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(seo.title)}">
    <meta name="twitter:description" content="${esc(seo.description)}">
    <meta name="twitter:image" content="https://artisanfm.ca/assets/brand/og-artisan-fm-spirale.png?v=${BRAND_V}">
    <link rel="icon" href="${prefix}assets/brand/favicon.ico?v=${BRAND_V}" sizes="any">
    <link rel="icon" href="${prefix}assets/brand/favicon.png?v=${BRAND_V}" type="image/png" sizes="32x32">
    <link rel="apple-touch-icon" href="${prefix}assets/brand/apple-touch-icon.png?v=${BRAND_V}">
    <link rel="stylesheet" href="${prefix}css/theme-lumineux.css?v=footer-clear-1">
    <link rel="stylesheet" href="${prefix}css/afm-audio-nav.css?v=tap-1">
    <link rel="stylesheet" href="${prefix}css/services.css?v=${CSS_V}">
</head>
<body class="page-services page-catalogue-hub page-catalogue-dept theme-lumineux">
    <a class="skip-link" href="#contenu">Aller au contenu</a>
    <header class="site-header">
        <a class="brand" href="/">
            <img class="brand-mark" src="${prefix}assets/brand/logo-spirale.png?v=${BRAND_V}" alt="" width="80" height="80" decoding="async">
            <span class="brand-lockup">
                <span class="brand-wordmark" aria-label="Artisan FM"><span class="brand-wordmark__artisan">Artisan</span><span class="brand-wordmark__fm">FM</span></span>
                <span class="brand-tagline">L'artisan du numérique</span>
            </span>
        </a>
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Menu"><span class="nav-toggle__bars" aria-hidden="true"><span></span><span></span><span></span></span></button>
        <nav class="site-nav" id="site-nav" data-root="${prefix}" data-active="catalogue" aria-label="Navigation principale">
            <a href="/">L'Atelier</a>
            <a href="/services/departements/" aria-current="page">Catalogue</a>
            <a href="/evaluation/">Évaluation</a>
            <a href="/realisations/">Réalisations</a>
            <a href="/a-propos/">À propos</a>
            <a href="/contact/">Contact</a>
        </nav>
    </header>
    <main id="contenu" class="departement-page">
        <div id="services-catalogue" data-catalogue-cart-host>
        <div class="catalogue-browse-head" data-catalogue-cart-chrome>
            <div class="catalogue-browse-head__main">
                <p class="catalogue-back catalogue-back--in-head">
                    <a class="btn btn-primary catalogue-back__btn" href="/services/departements/">← Retour au catalogue</a>
                </p>
                <h1 class="catalogue-page-title">
                    <span class="catalogue-code catalogue-code--dept" aria-hidden="true">${esc(category.code)}</span>
                    <span class="catalogue-page-title__text">${esc(category.label)}</span>
                </h1>
            </div>
        </div>
        <p class="departement-page__lead">${esc(lead)}</p>
        <nav class="catalogue-dept-list" aria-label="Sous-familles — ${esc(category.label)}">
${rows}
        </nav>
        <p class="catalogue-back catalogue-back--footer">
            <a class="btn btn-primary catalogue-back__btn" href="/services/departements/">← Retour au catalogue</a>
        </p>
        </div>
    </main>
    <footer class="site-footer">
        <p class="site-footer__copy">&copy; ArtisanFM 2026</p>
        <p class="site-footer__links"><a href="/politique-confidentialite/?from=catalogue">Politique de confidentialité</a><a href="#afm-privacy-choices" data-afm-privacy-choices>Gérer mes choix de confidentialité</a></p>
    </footer>
    <script src="${prefix}js/afm-audio.js?v=music-stats-1"></script>
    <script src="${prefix}js/nav.js?v=${NAV_V}"></script>
    <script src="${prefix}js/services-catalogue.js?v=${CART_V}" defer></script>
    <script src="${prefix}js/consent-analytics.js?v=analytics-local-2" defer></script>
</body>
</html>
`;
}

const data = JSON.parse(fs.readFileSync(cataloguePath, "utf8"));
const categories = (data.categories || []).filter((c) => c && c.id && c.code !== "99");
const families = [...(data.sousFamilles || [])].sort(
  (a, b) => (a.ordre || 0) - (b.ordre || 0) || String(a.id).localeCompare(String(b.id))
);
const services = [...(data.services || [])].sort(
  (a, b) => (a.ordre || 0) - (b.ordre || 0) || String(a.codeProduit).localeCompare(String(b.codeProduit))
);

const familyServicesByKey = new Map();
for (const service of services) {
  const key = `${service.category}::${service.sousFamille}`;
  if (!familyServicesByKey.has(key)) familyServicesByKey.set(key, []);
  familyServicesByKey.get(key).push(service);
}

let pagesWritten = 0;
let pagesUnchanged = 0;
let deptsWritten = 0;
const missingFamilies = [];
const serviceIdsSeen = new Set();
const paths = [];

for (const category of categories) {
  const catFamilies = families.filter((f) => f.category === category.id);
  const deptHtml = renderDeptPage(category, catFamilies, familyServicesByKey);
  const deptFile = path.join(outDir, category.id, "index.html");
  if (writeIfChanged(deptFile, deptHtml)) deptsWritten += 1;

  for (const family of catFamilies) {
    const key = `${category.id}::${family.nom}`;
    const familyServices = familyServicesByKey.get(key) || [];
    if (!familyServices.length) {
      missingFamilies.push(family.id);
      continue;
    }
    for (const s of familyServices) {
      if (serviceIdsSeen.has(s.id)) {
        throw new Error(`Service en double: ${s.id}`);
      }
      serviceIdsSeen.add(s.id);
    }
    const famSlug = familySlug(category.id, family.nom);
    const pageHtml = renderSubfamPage(category, family, familyServices);
    const pageFile = path.join(outDir, category.id, famSlug, "index.html");
    const changed = writeIfChanged(pageFile, pageHtml);
    if (changed) pagesWritten += 1;
    else pagesUnchanged += 1;
    paths.push({
      category: category.id,
      familyId: family.id,
      slug: famSlug,
      services: familyServices.length,
      href: `/services/departements/${category.id}/${famSlug}/`
    });
  }
}

const orphanServices = services.filter((s) => !serviceIdsSeen.has(s.id));

const sitemap = syncSitemap(
  categories.map((c) => c.id),
  paths.map((p) => p.href)
);

console.log(
  JSON.stringify(
    {
      categories: categories.length,
      sousFamilles: paths.length,
      pagesWritten,
      pagesUnchanged,
      deptsWritten,
      servicesPlaced: serviceIdsSeen.size,
      servicesExpected: services.length,
      missingFamilies,
      orphanServices: orphanServices.map((s) => s.id),
      sitemapUrls: sitemap.urlCount,
      sitemapChanged: sitemap.changed,
      sample: paths.filter((p) => p.category === "depannage").slice(0, 3)
    },
    null,
    2
  )
);

if (serviceIdsSeen.size !== services.length || paths.length !== 153 || categories.length !== 10) {
  process.exitCode = 1;
}
if (paths.length !== families.length) {
  process.exitCode = 1;
}
