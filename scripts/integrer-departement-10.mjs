/**
 * Intègre le département 10 (Maintenance) depuis la proposition Néo.
 * N’altère pas les fiches 01–09 existantes.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cataloguePath = path.join(root, "data", "services-catalogue.json");
const propositionPath = path.join(
  root,
  "..",
  "docs-locaux",
  "Departement_10_Maintenance_Validation_Neo_2026-12-12.json"
);

const STOP = new Set([
  "de",
  "des",
  "du",
  "la",
  "le",
  "les",
  "un",
  "une",
  "et",
  "ou",
  "à",
  "au",
  "aux",
  "en",
  "d",
  "l",
  "pour",
  "par",
  "sur",
  "avec",
  "sans",
  "dans",
  "que",
  "qui",
  "ce",
  "ces",
  "son",
  "sa",
  "ses",
  "un",
  "d’",
  "l’"
]);

function tokens(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9àâäéèêëïîôùûüç'\-\s]/gi, " ")
    .split(/[\s'\-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 2 && !STOP.has(t));
}

function unique(list) {
  const out = [];
  const seen = new Set();
  for (const item of list) {
    const key = String(item || "").trim();
    if (!key || seen.has(key.toLowerCase())) continue;
    seen.add(key.toLowerCase());
    out.push(item);
  }
  return out;
}

function compatFor(sousFamille) {
  if (sousFamille.includes("sites Web")) return ["sites Web"];
  if (sousFamille.includes("logiciels")) return ["logiciels"];
  if (sousFamille.includes("applications")) return ["applications"];
  if (sousFamille.includes("plateformes")) return ["plateformes numériques"];
  if (sousFamille.includes("interconnexions")) return ["interconnexion", "logiciels", "applications"];
  if (sousFamille.includes("automatisations")) return ["automatisation", "logiciels"];
  return [
    "systèmes d’exploitation",
    "logiciels",
    "applications",
    "dépendances logicielles"
  ];
}

function buildKeywords(title, sousFamille, code, id) {
  const words = tokens(title);
  const popular = unique([
    ...words.slice(0, 6).map((w) => w.charAt(0).toUpperCase() + w.slice(1)),
    "maintenance",
    "mise à jour",
    "entretien",
    title
  ]);
  const tech = unique([
    ...words.slice(0, 8),
    "maintenance",
    "préventif",
    "planifié",
    sousFamille,
    code,
    id
  ]);
  const fr = unique([title, ...words.slice(0, 5), sousFamille, "entretien numérique"]);
  const en = unique([
    "maintenance",
    "software update",
    "preventive maintenance",
    ...words.slice(0, 3)
  ]);
  const expr = unique([
    title,
    words.slice(0, 4).join(" "),
    `Aide pour ${title}`,
    `Je cherche une solution pour ${title}`,
    "maintenance planifiée",
    "mise à jour logicielle"
  ]);
  return { popular, tech, fr, en, expr };
}

const catalogue = JSON.parse(fs.readFileSync(cataloguePath, "utf8"));
const proposition = JSON.parse(fs.readFileSync(propositionPath, "utf8"));

if (catalogue.categories.some((c) => c.id === "maintenance" || c.code === "10")) {
  console.error("Département 10 déjà présent — abandon.");
  process.exit(1);
}

const beforeCount = catalogue.services.length;
if (beforeCount !== 1386) {
  console.error(`Attendu 1386 services avant intégration, trouvé ${beforeCount}`);
  process.exit(1);
}

const existingIds = new Set(catalogue.services.map((s) => s.id));
const existingCodes = new Set(catalogue.services.map((s) => s.codeProduit));

catalogue.categories.push({
  id: "maintenance",
  code: "10",
  label: "Maintenance et mises à jour",
  aliases: ["maintenance"]
});

const maxFamilyOrdre = Math.max(...catalogue.sousFamilles.map((f) => f.ordre || 0), -1);
proposition.meta.sousFamilles.forEach((sf, index) => {
  catalogue.sousFamilles.push({
    id: sf.id,
    nom: sf.nom,
    departementCode: "10",
    category: "maintenance",
    ordre: maxFamilyOrdre + 1 + index
  });
});

let ordre = Math.max(...catalogue.services.map((s) => s.ordre || 0), -1) + 1;

for (const raw of proposition.services) {
  if (existingIds.has(raw.id) || existingCodes.has(raw.codeProduit)) {
    console.error(`Collision id/code: ${raw.id} / ${raw.codeProduit}`);
    process.exit(1);
  }
  const kw = buildKeywords(raw.titre, raw.sousFamille, raw.codeProduit, raw.id);
  const service = {
    id: raw.id,
    codeProduit: raw.codeProduit,
    identifiantTechnique: raw.id,
    identifiantTechniqueSource: raw.id,
    identifiantHistorique: raw.id,
    aliasHistoriques: [],
    category: "maintenance",
    departement: "Maintenance et mises à jour",
    departementCode: "10",
    sousFamille: raw.sousFamille,
    title: raw.titre,
    description: raw.description,
    conditionsPubliques: raw.restrictions || "",
    motsClesPopulaires: kw.popular,
    motsClesTechniques: kw.tech,
    synonymesFrancais: kw.fr,
    synonymesAnglais: kw.en,
    expressionsRecherche: kw.expr,
    compatibilites: compatFor(raw.sousFamille),
    referencesCroisees: "",
    codesProduitsReferences: [],
    confirm: false,
    ordre: ordre++,
    promotionEligible: false
  };
  catalogue.services.push(service);
  catalogue.correspondances[raw.id] = {
    type: "service",
    id: raw.id,
    codeProduit: raw.codeProduit
  };
  catalogue.correspondances[raw.codeProduit] = {
    type: "service",
    id: raw.id,
    codeProduit: raw.codeProduit
  };
}

catalogue.total = catalogue.services.length;
catalogue.version = "integration-1444-dept10";

if (catalogue.total !== 1444) {
  console.error(`Total attendu 1444, obtenu ${catalogue.total}`);
  process.exit(1);
}

const unchanged = catalogue.services.filter((s) => s.departementCode !== "10");
if (unchanged.length !== 1386) {
  console.error(`Fiches 01–09 altérées: ${unchanged.length}`);
  process.exit(1);
}

fs.writeFileSync(cataloguePath, JSON.stringify(catalogue, null, 2) + "\n", "utf8");

console.log(
  JSON.stringify({
    avant: beforeCount,
    apres: catalogue.total,
    dept10: catalogue.services.filter((s) => s.departementCode === "10").length,
    categories: catalogue.categories.length,
    sousFamilles: catalogue.sousFamilles.filter((f) => f.departementCode === "10").length
  })
);
