/**
 * Génère des aperçus HTML locaux (aucun envoi).
 * Sortie : C:/Projets/docs-locaux/apercus-courriels-evaluation/
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { evaluateFormReception } from "../src/promotion-engine.js";
import {
  buildInternalHtml,
  buildInternalText,
  buildClientConfirmHtml,
  buildClientConfirmText,
  internalSubject,
  clientSubject,
} from "../src/mail-templates.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDirs = [
  path.resolve(__dirname, "../../../../docs-locaux/apercus-courriels-evaluation"),
  path.resolve(__dirname, "../../../docs-locaux/apercus-courriels-evaluation"),
];
outDirs.forEach((dir) => fs.mkdirSync(dir, { recursive: true }));
const outDir = outDirs[0];

/* 14 déc. 2026 21 h 03 (Québec, EST) = 15 déc. 02:03 UTC */
const receivedAt = new Date("2026-12-15T02:03:00.000Z");

const fixtures = {
  "01-directe": {
    label: "Demande directe 21 h 03 — offre Adaptation mobile à valider",
    data: {
      needDescription:
        "Je voudrais un outil simple pour suivre mes commandes clients.",
      featuresDescription:
        "Tableau de bord\nNotifications par courriel\nExport Excel",
      selections: [
        { category: "Serveur et infrastructure", details: [] },
        { category: "Développement de logiciels sur mesure", details: ["Windows (PC)"] },
      ],
      timelineType: "3-6-semaines",
      budgetType: "3000-4999",
      clientName: "Sophie Tremblay",
      clientEmail: "sophie.tremblay@exemple.ca",
      clientCompany: "",
      clientPhone: "514 555-0199",
      clientPoste: "",
      clientSignal: "",
      serviceIds: [],
      productCodes: [],
      technicalIds: [],
      catalogueServices: [],
      attachments: [],
    },
  },
  "02-catalogue-multi": {
    label: "Catalogue — plusieurs interventions + offre à valider",
    data: {
      needDescription: "Adapter mon site actuel pour le mobile.",
      featuresDescription: "Priorité menu et formulaires.",
      selections: [
        { category: "Modifications de sites Web", details: [] },
      ],
      timelineType: "2-4-semaines",
      budgetType: "1500-2999",
      clientName: "Francis Manseau",
      clientEmail: "francismanseau@videotron.ca",
      clientCompany: "Weidler Studio",
      clientPhone: "450 401-0717",
      clientPoste: "12",
      clientSignal: "artisanfm.48",
      serviceIds: ["mod-responsive-global", "dep-menu-mobile", "mod-dns-cname"],
      productCodes: ["02-001-001", "01-003-002"],
      technicalIds: ["mod-responsive-global", "dep-menu-mobile", "mod-dns-cname"],
      catalogueServices: [
        {
          id: "mod-responsive-global",
          title: "Adaptation mobile globale du site",
          codeProduit: "02-001-001",
        },
        {
          id: "dep-menu-mobile",
          title: "Menu mobile qui ne s’ouvre plus",
          codeProduit: "01-003-002",
        },
        {
          id: "mod-dns-cname",
          title: "Configuration d’un enregistrement CNAME",
          codeProduit: "02-014-003",
        },
      ],
      attachments: [],
    },
  },
  "03-champs-vides": {
    label: "Champs facultatifs vides + Bonjour,",
    data: {
      needDescription: "Besoin urgent de dépannage.",
      featuresDescription: "",
      selections: [{ category: "Dépannage numérique", details: [] }],
      timelineType: "aucune-echeance",
      budgetType: "inconnu",
      clientName: "",
      clientEmail: "client@exemple.ca",
      clientCompany: "Atelier Nord",
      clientPhone: "",
      clientPoste: "",
      clientSignal: "",
      serviceIds: [],
      catalogueServices: [],
      attachments: [],
    },
  },
  "04-avec-images": {
    label: "Avec images jointes",
    data: {
      needDescription: "Voir les captures jointes.",
      featuresDescription: "Corriger l’affichage sur iPhone.",
      selections: [{ category: "Création de sites Web", details: [] }],
      timelineType: "1-2-semaines",
      budgetType: "5000-9999",
      clientName: "Alex Rivard",
      clientEmail: "alex@exemple.ca",
      clientCompany: "Rivard Inc.",
      clientPhone: "418 555-0101",
      clientPoste: "",
      clientSignal: "",
      serviceIds: [],
      catalogueServices: [],
      attachments: [
        { filename: "accueil-mobile.png", size: 4200, contentType: "image/png" },
        { filename: "formulaire.jpg", size: 3900, contentType: "image/jpeg" },
      ],
    },
  },
};

const indexRows = [];

for (const [id, fixture] of Object.entries(fixtures)) {
  const data = { ...fixture.data };
  data.promotionRecord = evaluateFormReception(data, receivedAt);

  const internalHtml = buildInternalHtml(data);
  const clientHtml = buildClientConfirmHtml(data);
  const internalText = buildInternalText(data);
  const clientText = buildClientConfirmText(data);

  for (const dir of outDirs) {
    fs.writeFileSync(path.join(dir, id + "-interne.html"), internalHtml, "utf8");
    fs.writeFileSync(path.join(dir, id + "-client.html"), clientHtml, "utf8");
    fs.writeFileSync(path.join(dir, id + "-interne.txt"), internalText, "utf8");
    fs.writeFileSync(path.join(dir, id + "-client.txt"), clientText, "utf8");
  }

  const forbidden = [
    { re: /\|\s*---\s*\|/, label: "séparateur Markdown | --- |" },
    { re: /&#x20;/, label: "entité &#x20;" },
    { re: /billingFactor|admissibleFactor|conditionsValidated/, label: "données techniques" },
    { re: /"promotionId"\s*:/, label: "JSON promotion" },
    { re: /3-6-semaines/, label: "clé technique délai non traduite" },
  ];
  for (const sample of [internalHtml, internalText, clientHtml, clientText]) {
    for (const rule of forbidden) {
      if (rule.re.test(sample)) {
        throw new Error("QA échouée (" + id + ") : " + rule.label);
      }
    }
  }
  if (!/3 à 6 semaines/.test(internalHtml + internalText) && id === "01-directe") {
    throw new Error("QA échouée (01-directe) : libellé « 3 à 6 semaines » manquant");
  }

  indexRows.push(
    `<tr><td style="padding:8px;border:1px solid #e7dbe2;">${id}</td>` +
      `<td style="padding:8px;border:1px solid #e7dbe2;">${fixture.label}</td>` +
      `<td style="padding:8px;border:1px solid #e7dbe2;"><code>${escape(
        internalSubject(data)
      )}</code></td>` +
      `<td style="padding:8px;border:1px solid #e7dbe2;"><a href="./${id}-interne.html">interne</a> · <a href="./${id}-client.html">client</a></td></tr>`
  );

  console.log(id, {
    internalSubject: internalSubject(data),
    clientSubject: clientSubject(),
    promo: data.promotionRecord && data.promotionRecord.promotionId,
    state: data.promotionRecord && data.promotionRecord.stateLabel,
  });
}

function escape(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const indexHtml = `<!DOCTYPE html>
<html lang="fr-CA">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Aperçus courriels — Évaluation Artisan FM</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 1.5rem; background: #f7f3eb; color: #361d32; }
    h1 { font-size: 1.35rem; }
    table { border-collapse: collapse; width: 100%; background: #fff; }
    a { color: #753b6b; }
    .note { color: #5e4b5b; max-width: 52rem; }
  </style>
</head>
<body>
  <h1>Aperçus courriels — formulaire d’évaluation</h1>
  <p class="note">Aucun envoi réel. Objets : interne = « Nouvelle demande d’évaluation — … » · client = « ${escape(
    clientSubject()
  )} ». Reply-To inchangé (interne → client ; confirmation → contact@).</p>
  <table>
    <thead>
      <tr>
        <th style="padding:8px;border:1px solid #e7dbe2;text-align:left;">Scénario</th>
        <th style="padding:8px;border:1px solid #e7dbe2;text-align:left;">Description</th>
        <th style="padding:8px;border:1px solid #e7dbe2;text-align:left;">Objet interne</th>
        <th style="padding:8px;border:1px solid #e7dbe2;text-align:left;">Fichiers</th>
      </tr>
    </thead>
    <tbody>
      ${indexRows.join("\n")}
    </tbody>
  </table>
</body>
</html>`;

for (const dir of outDirs) {
  fs.writeFileSync(path.join(dir, "index.html"), indexHtml, "utf8");
}
console.log("écrit dans", outDirs.join(" | "));
