import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(fs.readFileSync(path.join(root, "data", "services-catalogue.json"), "utf8"));
const outDir = path.join(root, "services", "departements");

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

const SLUG_OVERRIDES = {
  "depannage::Navigation et menus": "navigation-menus"
};

function familySlug(categoryId, familyName) {
  return SLUG_OVERRIDES[`${categoryId}::${familyName}`] || slug(familyName);
}

function familyNumber(family) {
  return String(family.id || "").split("-")[1] || "";
}

function displayReference(service, family) {
  const department = String(service.departementCode || family.departementCode || "");
  const fam = familyNumber(family);
  const serviceNumber = String(service.codeProduit || "").split("-").pop() || "";
  return `${department}-${fam}-${serviceNumber}`;
}

const categories = (data.categories || []).filter((c) => c && c.code !== "99");
const families = data.sousFamilles || [];
const services = data.services || [];

let missingPages = 0;
let missingLinks = 0;
let missingSvc = 0;
let badCodes = 0;
let missingMarkers = 0;
const allRefs = new Set();
const allIds = new Set();
const issues = [];

for (const cat of categories) {
  const deptFile = path.join(outDir, cat.id, "index.html");
  if (!fs.existsSync(deptFile)) {
    issues.push(`dept missing: ${cat.id}`);
    continue;
  }
  const deptHtml = fs.readFileSync(deptFile, "utf8");
  const catFams = families.filter((f) => f.category === cat.id);

  for (const family of catFams) {
    const famSlug = familySlug(cat.id, family.nom);
    const href = `/services/departements/${cat.id}/${famSlug}/`;
    const pageFile = path.join(outDir, cat.id, famSlug, "index.html");
    if (!fs.existsSync(pageFile)) {
      missingPages += 1;
      issues.push(`page missing: ${href}`);
      continue;
    }
    if (!deptHtml.includes(`href="${href}"`)) {
      missingLinks += 1;
      issues.push(`link missing in dept: ${href}`);
    }
    const html = fs.readFileSync(pageFile, "utf8");
    for (const marker of [
      "data-catalogue-cart-chrome",
      "data-subfam-search",
      "catalogue-subfam-services",
      "site-back-top",
      "Retour au département",
      "page-catalogue-subfam"
    ]) {
      if (!html.includes(marker)) {
        missingMarkers += 1;
        issues.push(`marker ${marker}: ${href}`);
      }
    }
    const famServices = services.filter((s) => s.category === cat.id && s.sousFamille === family.nom);
    for (const svc of famServices) {
      const ref = displayReference(svc, family);
      allRefs.add(ref);
      allIds.add(svc.id);
      if (!html.includes(`id="${svc.id}"`)) {
        missingSvc += 1;
        if (issues.length < 40) issues.push(`service id missing ${svc.id} @ ${href}`);
      }
      if (!html.includes(ref)) {
        badCodes += 1;
        if (issues.length < 40) issues.push(`code missing ${ref} @ ${href}`);
      }
      if (!/^\d{2}-\d{3}-\d{3}$/.test(ref)) {
        badCodes += 1;
        issues.push(`bad format ${ref}`);
      }
    }
  }
}

const report = {
  categories: categories.length,
  sousFamilles: families.length,
  missingPages,
  missingLinks,
  missingSvc,
  badCodes,
  missingMarkers,
  uniqueRefs: allRefs.size,
  uniqueIds: allIds.size,
  expectedServices: services.length,
  ok:
    missingPages === 0 &&
    missingLinks === 0 &&
    missingSvc === 0 &&
    badCodes === 0 &&
    missingMarkers === 0 &&
    allIds.size === services.length &&
    allRefs.size === services.length,
  issues: issues.slice(0, 30)
};

console.log(JSON.stringify(report, null, 2));
if (!report.ok) process.exitCode = 1;
