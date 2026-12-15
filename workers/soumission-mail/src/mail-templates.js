/**
 * Modèles de courriel — formulaire d’évaluation Artisan FM.
 * Interne (lecture métier) + confirmation client.
 * Palette aubergine / champagne. Aucun JSON, Markdown ou identifiant technique.
 */

export const BUDGET_LABELS = {
  "moins-500": "Moins de 500 $",
  "500-1499": "500 $ à 1 499 $",
  "1500-2999": "1 500 $ à 2 999 $",
  "3000-4999": "3 000 $ à 4 999 $",
  "5000-9999": "5 000 $ à 9 999 $",
  "10000-19999": "10 000 $ à 19 999 $",
  "20000-49999": "20 000 $ à 49 999 $",
  "50000-99999": "50 000 $ à 99 999 $",
  "100000-plus": "100 000 $ et plus",
  inconnu: "Je ne sais pas encore",
};

/** Libellés publics du formulaire (select Délai). */
export const TIMELINE_LABELS = {
  "1-2-semaines": "1 à 2 semaines",
  "2-4-semaines": "2 à 4 semaines",
  "3-6-semaines": "3 à 6 semaines",
  "6-semaines-1-an": "De 6 semaines à 1 an",
  "1-an-plus": "1 an ou plus",
  "aucune-echeance": "Aucune échéance précise",
  "delai-flexible": "Délai flexible",
  "1-2-mois": "1 à 2 mois",
  "2-3-mois": "2 à 3 mois",
  "plus-3-mois": "Plus de 3 mois",
};

const BUDGET_NOTE =
  "Montant fourni par le client à titre indicatif. L’estimation sera établie après analyse.";

const COLORS = {
  page: "#f7f3eb",
  card: "#ffffff",
  shell: "#efe8ee",
  border: "#e7dbe2",
  ink: "#361d32",
  muted: "#5e4b5b",
  accent: "#5c2d54",
  link: "#5c2d54",
};

function escapeHtml(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function nl2br(str) {
  return escapeHtml(str).replace(/\r\n|\r|\n/g, "<br>");
}

function linkStyle() {
  return "color:" + COLORS.link + ";text-decoration:underline;";
}

function phoneDigits(phone) {
  return String(phone || "").replace(/\D/g, "");
}

function phoneTelHref(phone) {
  let digits = phoneDigits(phone);
  if (!digits) return "";
  if (digits.length === 10) digits = "1" + digits;
  if (digits.length === 11 && digits.charAt(0) === "1") return "tel:+" + digits;
  return digits ? "tel:+" + digits : "";
}

function signalHref(signalId) {
  const raw = String(signalId || "").trim().replace(/^@/, "");
  if (!raw || raw === "—") return "";
  return "https://signal.me/#u/" + encodeURIComponent(raw);
}

function emailLinkHtml(email) {
  const value = String(email || "").trim();
  if (!value) return "";
  return (
    '<a href="mailto:' +
    escapeHtml(value) +
    '" style="' +
    linkStyle() +
    '">' +
    escapeHtml(value) +
    "</a>"
  );
}

function phoneLinkHtml(phone, poste) {
  const label = String(phone || "").trim();
  const href = phoneTelHref(phone);
  if (!label && !poste) return "";
  const text =
    escapeHtml(label || "") +
    (poste ? (label ? " · poste " : "Poste ") + escapeHtml(poste) : "");
  if (!href) return text;
  return (
    '<a href="' +
    escapeHtml(href) +
    '" style="' +
    linkStyle() +
    '">' +
    text +
    "</a>"
  );
}

function signalLinkHtml(signalId) {
  const raw = String(signalId || "").trim();
  const href = signalHref(raw);
  if (!raw || raw === "—") return "";
  if (!href) return escapeHtml(raw);
  return (
    '<a href="' +
    escapeHtml(href) +
    '" style="' +
    linkStyle() +
    '">' +
    escapeHtml(raw) +
    "</a>"
  );
}

function firstName(fullName) {
  const raw = String(fullName || "").trim();
  if (!raw) return "";
  const part = raw.split(/\s+/)[0] || "";
  return part.replace(/[.,;:!?]+$/g, "");
}

export function internalSubject(data) {
  const who =
    String((data && data.clientName) || "").trim() ||
    String((data && data.clientCompany) || "").trim() ||
    "sans nom";
  return "Nouvelle demande d’évaluation — " + who.replace(/[\r\n]+/g, " ");
}

export function clientSubject() {
  return "Votre demande d’évaluation a bien été reçue | Artisan FM";
}

function timelineLabel(type) {
  if (!type) return "";
  return TIMELINE_LABELS[type] || String(type);
}

function budgetLabel(type) {
  if (!type) return "";
  return BUDGET_LABELS[type] || String(type);
}

function catalogueTitles(data) {
  const list = Array.isArray(data.catalogueServices) ? data.catalogueServices : [];
  return list
    .map((item) => String((item && item.title) || "").trim())
    .filter(Boolean);
}

function hasCatalogueOrigin(data) {
  if (catalogueTitles(data).length) return true;
  if (Array.isArray(data.serviceIds) && data.serviceIds.length) return true;
  if (Array.isArray(data.productCodes) && data.productCodes.length) return true;
  if (Array.isArray(data.technicalIds) && data.technicalIds.length) return true;
  return false;
}

/** Une date QC lisible, sans secondes. */
export function formatReceivedAtQuebec(isoOrDate) {
  let d =
    isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate || Date.now());
  if (Number.isNaN(d.getTime())) d = new Date();
  const parts = {};
  new Intl.DateTimeFormat("fr-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .formatToParts(d)
    .forEach((p) => {
      parts[p.type] = p.value;
    });
  const hour = parts.hour === "24" ? "0" : String(Number(parts.hour));
  return parts.day + " " + parts.month + " " + parts.year + " à " + hour + " h " + parts.minute;
}

function offerDisplayLabel(cond) {
  const full = String(
    (cond && (cond.serviceLabel || cond.publicTitle)) || ""
  ).trim();
  if (!full) return "Offre en cours";
  if (/^adaptation mobile/i.test(full)) return "Adaptation mobile de sites Web";
  return full;
}

/**
 * Ligne promotionnelle lisible (sans JSON, sans facteurs de facturation).
 * Ex. « Adaptation mobile de sites Web — 40 % de rabais (à valider) »
 */
function promoHumanLine(record) {
  if (!record || !record.promotionId) return "";
  const cond = record.conditions || {};
  const label = offerDisplayLabel(cond);
  const pct =
    record.discountPercent != null
      ? Number(record.discountPercent)
      : cond.discountPercent != null
        ? Number(cond.discountPercent)
        : null;
  const rates = [];
  if (cond.regularRate) rates.push("tarif régulier " + String(cond.regularRate));
  if (cond.promoRate) rates.push("tarif promo " + String(cond.promoRate));
  const statusRaw = String(record.stateLabel || "").trim();
  const status = statusRaw ? statusRaw.toLocaleLowerCase("fr-CA") : "";

  let line = label;
  if (pct != null && !Number.isNaN(pct)) {
    line += " — " + pct + " % de rabais";
  }
  if (status) {
    line += " (" + status + ")";
  }
  if (rates.length) {
    line += ". " + rates.join(" · ");
  }
  return line;
}

function shellOpen(title, preheader) {
  return (
    "<!DOCTYPE html>" +
    '<html lang="fr-CA"><head>' +
    '<meta http-equiv="Content-Type" content="text/html; charset=UTF-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    "<title>" +
    escapeHtml(title) +
    "</title>" +
    "<!--[if mso]><style>table,td{font-family:Arial,Helvetica,sans-serif !important;}</style><![endif]-->" +
    "</head>" +
    '<body style="margin:0;padding:0;background-color:' +
    COLORS.page +
    ';">' +
    '<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">' +
    escapeHtml(preheader || title) +
    "</div>" +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;background-color:' +
    COLORS.page +
    ';border-collapse:collapse;">' +
    '<tr><td align="center" style="padding:20px 10px;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;max-width:640px;background-color:' +
    COLORS.shell +
    ";border:1px solid " +
    COLORS.border +
    ';border-radius:16px;border-collapse:separate !important;overflow:hidden;">'
  );
}

function shellClose() {
  return "</table></td></tr></table></body></html>";
}

function headerBlock(eyebrow, heading, sub) {
  return (
    '<tr><td style="padding:22px 20px 12px 20px;background-color:' +
    COLORS.card +
    ";border-bottom:1px solid " +
    COLORS.border +
    ';">' +
    '<p style="margin:0 0 6px 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:' +
    COLORS.accent +
    ';">' +
    escapeHtml(eyebrow) +
    "</p>" +
    '<h1 style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:22px;line-height:1.3;font-weight:700;color:' +
    COLORS.ink +
    ';">' +
    escapeHtml(heading) +
    "</h1>" +
    (sub
      ? '<p style="margin:8px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:' +
        COLORS.muted +
        ';">' +
        escapeHtml(sub) +
        "</p>"
      : "") +
    "</td></tr>" +
    '<tr><td style="height:12px;line-height:12px;font-size:1px;">&nbsp;</td></tr>'
  );
}

function section(title, innerHtml) {
  if (!innerHtml) return "";
  return (
    '<tr><td style="padding:0 20px 14px 20px;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;background-color:' +
    COLORS.card +
    ";border:1px solid " +
    COLORS.border +
    ';border-radius:12px;border-collapse:separate !important;">' +
    '<tr><td style="padding:14px 16px 6px 16px;font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:' +
    COLORS.accent +
    ";border-bottom:1px solid " +
    COLORS.border +
    ';">' +
    escapeHtml(title) +
    "</td></tr>" +
    '<tr><td style="padding:12px 16px 14px 16px;">' +
    innerHtml +
    "</td></tr></table></td></tr>"
  );
}

/** Bloc libellé au-dessus de la valeur (lisible même en client étroit / styles limités). */
function fieldBlock(label, valueHtml, isLast) {
  return (
    '<tr><td style="padding:0 0 ' +
    (isLast ? "0" : "12px") +
    ' 0;">' +
    '<p style="margin:0 0 2px 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.4;font-weight:700;color:' +
    COLORS.muted +
    ';">' +
    escapeHtml(label) +
    "</p>" +
    '<p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:' +
    COLORS.ink +
    ';">' +
    valueHtml +
    "</p>" +
    "</td></tr>"
  );
}

function fieldsTable(rows) {
  const usable = rows.filter((r) => r && r.valueHtml);
  if (!usable.length) return "";
  let html =
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;">';
  usable.forEach((row, i) => {
    html += fieldBlock(row.label, row.valueHtml, i === usable.length - 1);
  });
  html += "</table>";
  return html;
}

function plainBlock(html) {
  return (
    '<p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:' +
    COLORS.ink +
    ';">' +
    html +
    "</p>"
  );
}

function mutedNote(text) {
  return (
    '<p style="margin:8px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.45;color:' +
    COLORS.muted +
    ';">' +
    escapeHtml(text) +
    "</p>"
  );
}

function buildCoordsHtml(data) {
  const name = String(data.clientName || "").trim();
  const company = String(data.clientCompany || "").trim();
  const email = String(data.clientEmail || "").trim();
  const phone = String(data.clientPhone || "").trim();
  const poste = String(data.clientPoste || "").trim();
  const signal = String(data.clientSignal || "").trim();

  const rows = [];
  if (name) rows.push({ label: "Nom", valueHtml: escapeHtml(name) });
  if (company) rows.push({ label: "Entreprise", valueHtml: escapeHtml(company) });
  if (email) rows.push({ label: "Courriel", valueHtml: emailLinkHtml(email) });
  if (phone || poste) {
    rows.push({
      label: "Téléphone",
      valueHtml: phoneLinkHtml(phone, poste) || escapeHtml(poste),
    });
  }
  if (signal) {
    rows.push({ label: "Signal", valueHtml: signalLinkHtml(signal) });
  }
  if (!rows.length) {
    return plainBlock("Aucune coordonnée fournie.");
  }
  return fieldsTable(rows);
}

function buildNeedHtml(data) {
  const need = String(data.needDescription || "").trim();
  return plainBlock(need ? nl2br(need) : "—");
}

function buildProjectHtml(data) {
  const items = (data.selections || [])
    .map((item) => {
      const cat = String((item && item.category) || "").trim();
      if (!cat) return "";
      const details =
        Array.isArray(item.details) && item.details.length
          ? " — " + escapeHtml(item.details.join(", "))
          : "";
      return (
        '<li style="margin:0 0 6px 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.45;color:' +
        COLORS.ink +
        ';">' +
        escapeHtml(cat) +
        details +
        "</li>"
      );
    })
    .filter(Boolean);

  const titles = catalogueTitles(data);
  const catalogueList = titles
    .map(
      (t) =>
        '<li style="margin:0 0 6px 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.45;color:' +
        COLORS.ink +
        ';">' +
        escapeHtml(t) +
        "</li>"
    )
    .join("");

  if (!items.length && !catalogueList) {
    return plainBlock("—");
  }

  let html = "";
  if (items.length) {
    html +=
      '<ul style="margin:0;padding-left:18px;">' + items.join("") + "</ul>";
  }
  if (catalogueList) {
    html +=
      '<p style="margin:' +
      (items.length ? "12px" : "0") +
      " 0 6px 0;font-family:Arial,Helvetica,sans-serif;font-size:13px;font-weight:700;color:" +
      COLORS.muted +
      ';">Services catalogue</p>' +
      '<ul style="margin:0;padding-left:18px;">' +
      catalogueList +
      "</ul>";
  }
  return html;
}

function buildExpectationsHtml(data) {
  const features = String(data.featuresDescription || "").trim();
  return plainBlock(features ? nl2br(features) : "—");
}

function buildTimelineHtml(data) {
  const label = timelineLabel(data.timelineType);
  return plainBlock(escapeHtml(label || "—"));
}

function buildBudgetHtml(data) {
  const label = budgetLabel(data.budgetType);
  if (!label) return plainBlock("—");
  return plainBlock(escapeHtml(label)) + mutedNote(BUDGET_NOTE);
}

function buildPromotionHtml(data) {
  const record = data.promotionRecord || null;
  const line = promoHumanLine(record);
  if (!line) {
    return plainBlock("Aucune promotion applicable à cette demande.");
  }
  let html = plainBlock(escapeHtml(line));
  const exclusive = String(
    (record && record.conditions && record.conditions.exclusiveText) || ""
  ).trim();
  if (exclusive) {
    html += mutedNote(exclusive);
  }
  return html;
}

function buildReceptionHtml(data) {
  const record = data.promotionRecord || null;
  const when = formatReceivedAtQuebec(
    record && record.receivedAt ? record.receivedAt : new Date()
  );
  const origin = hasCatalogueOrigin(data)
    ? "Catalogue Artisan FM"
    : "Formulaire d’évaluation";
  return fieldsTable([
    { label: "Date de réception", valueHtml: escapeHtml(when) },
    { label: "Origine", valueHtml: escapeHtml(origin) },
  ]);
}

function attachmentsSummary(list) {
  if (!Array.isArray(list) || !list.length) return "";
  let total = 0;
  const names = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i] || {};
    const size =
      typeof item.size === "number" && item.size >= 0 ? item.size : 0;
    total += size;
    names.push(
      String(item.filename || "image-" + (i + 1)).trim() || "image-" + (i + 1)
    );
  }
  const mo = (total / (1024 * 1024)).toLocaleString("fr-CA", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return (
    list.length +
    " image" +
    (list.length > 1 ? "s" : "") +
    " — " +
    mo +
    " Mo (fichiers joints au courriel).\n" +
    names.map((n) => "- " + n).join("\n")
  );
}

function buildAttachmentsHtml(data) {
  if (!Array.isArray(data.attachments) || !data.attachments.length) return "";
  return section("Images jointes", plainBlock(nl2br(attachmentsSummary(data.attachments))));
}

export function buildInternalHtml(data) {
  data = data || {};
  return (
    shellOpen("Nouvelle demande d’évaluation", internalSubject(data)) +
    headerBlock(
      "Artisan FM",
      "Nouvelle demande d’évaluation",
      "Formulaire d’évaluation"
    ) +
    section("Coordonnées du client", buildCoordsHtml(data)) +
    section("Besoins exprimés", buildNeedHtml(data)) +
    section("Projet et appareils concernés", buildProjectHtml(data)) +
    section("Attentes", buildExpectationsHtml(data)) +
    section("Délai souhaité", buildTimelineHtml(data)) +
    section("Budget indicatif", buildBudgetHtml(data)) +
    section("Promotion applicable", buildPromotionHtml(data)) +
    section("Date de réception", buildReceptionHtml(data)) +
    buildAttachmentsHtml(data) +
    shellClose()
  );
}

export function buildInternalText(data) {
  data = data || {};
  const lines = [];
  lines.push(internalSubject(data));
  lines.push("");

  lines.push("COORDONNÉES DU CLIENT");
  if (String(data.clientName || "").trim()) {
    lines.push("Nom : " + data.clientName.trim());
  }
  if (String(data.clientCompany || "").trim()) {
    lines.push("Entreprise : " + data.clientCompany.trim());
  }
  if (String(data.clientEmail || "").trim()) {
    lines.push("Courriel : " + data.clientEmail.trim());
  }
  if (String(data.clientPhone || "").trim() || String(data.clientPoste || "").trim()) {
    lines.push(
      "Téléphone : " +
        (data.clientPhone || "") +
        (data.clientPoste ? " · poste " + data.clientPoste : "")
    );
  }
  if (String(data.clientSignal || "").trim()) {
    lines.push("Signal : " + data.clientSignal.trim());
  }
  lines.push("");

  lines.push("BESOINS EXPRIMÉS");
  lines.push(String(data.needDescription || "").trim() || "—");
  lines.push("");

  lines.push("PROJET ET APPAREILS CONCERNÉS");
  const sels = data.selections || [];
  if (sels.length) {
    sels.forEach((item) => {
      const cat = String((item && item.category) || "").trim();
      if (!cat) return;
      if (item.details && item.details.length) {
        lines.push("- " + cat + " : " + item.details.join(", "));
      } else {
        lines.push("- " + cat);
      }
    });
  } else {
    lines.push("—");
  }
  const titles = catalogueTitles(data);
  if (titles.length) {
    lines.push("Services catalogue :");
    titles.forEach((t) => lines.push("- " + t));
  }
  lines.push("");

  lines.push("ATTENTES");
  lines.push(String(data.featuresDescription || "").trim() || "—");
  lines.push("");

  lines.push("DÉLAI SOUHAITÉ");
  lines.push(timelineLabel(data.timelineType) || "—");
  lines.push("");

  lines.push("BUDGET INDICATIF");
  const budget = budgetLabel(data.budgetType);
  lines.push(budget || "—");
  if (budget) lines.push(BUDGET_NOTE);
  lines.push("");

  lines.push("PROMOTION APPLICABLE");
  const offer = promoHumanLine(data.promotionRecord || null);
  lines.push(offer || "Aucune promotion applicable à cette demande.");
  const exclusive = String(
    (data.promotionRecord &&
      data.promotionRecord.conditions &&
      data.promotionRecord.conditions.exclusiveText) ||
      ""
  ).trim();
  if (offer && exclusive) lines.push(exclusive);
  lines.push("");

  lines.push("DATE DE RÉCEPTION");
  const record = data.promotionRecord || null;
  lines.push(
    formatReceivedAtQuebec(record && record.receivedAt ? record.receivedAt : new Date())
  );
  lines.push(
    "Origine : " +
      (hasCatalogueOrigin(data) ? "Catalogue Artisan FM" : "Formulaire d’évaluation")
  );

  const attach = attachmentsSummary(data.attachments);
  if (attach) {
    lines.push("");
    lines.push("IMAGES JOINTES");
    lines.push(attach);
  }
  lines.push("");
  return lines.join("\n");
}

export function buildClientConfirmHtml(data) {
  data = data || {};
  const prenom = firstName(data.clientName);
  const greeting = prenom ? "Bonjour " + prenom + "," : "Bonjour,";
  const body =
    '<p style="margin:0 0 10px 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:' +
    COLORS.ink +
    ';">' +
    escapeHtml(greeting) +
    "</p>" +
    '<p style="margin:0 0 10px 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:' +
    COLORS.ink +
    ';">Merci de faire confiance à Artisan FM. Votre demande d’évaluation a bien été reçue.</p>' +
    '<p style="margin:0 0 10px 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:' +
    COLORS.ink +
    ';">Vous avez fait le premier pas pour faire avancer votre projet. Nous allons examiner votre demande et vous revenir avec la suite ou, au besoin, quelques questions pour mieux comprendre votre projet.</p>' +
    '<p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:' +
    COLORS.ink +
    ';"><strong>Artisan FM</strong></p>';

  return (
    shellOpen(clientSubject(), clientSubject()) +
    headerBlock("Artisan FM", "Demande d’évaluation reçue", "") +
    '<tr><td style="padding:0 20px 20px 20px;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;background-color:' +
    COLORS.card +
    ";border:1px solid " +
    COLORS.border +
    ';border-radius:12px;border-collapse:separate !important;">' +
    '<tr><td style="padding:18px 16px 18px 16px;">' +
    body +
    "</td></tr></table></td></tr>" +
    shellClose()
  );
}

export function buildClientConfirmText(data) {
  data = data || {};
  const prenom = firstName(data.clientName);
  const lines = [];
  lines.push(prenom ? "Bonjour " + prenom + "," : "Bonjour,");
  lines.push("");
  lines.push(
    "Merci de faire confiance à Artisan FM. Votre demande d’évaluation a bien été reçue."
  );
  lines.push("");
  lines.push(
    "Vous avez fait le premier pas pour faire avancer votre projet. Nous allons examiner votre demande et vous revenir avec la suite ou, au besoin, quelques questions pour mieux comprendre votre projet."
  );
  lines.push("");
  lines.push("Artisan FM");
  lines.push("");
  return lines.join("\n");
}
