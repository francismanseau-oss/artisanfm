import { CATALOGUE_SERVICE_IDS } from "./catalogue-ids.js";
import { PROMOTIONS, PROMOTION_TIME_ZONE } from "./promotions-config.js";

const STATE_LABELS = {
  a_valider: "À valider",
  admissible: "Admissible",
  non_admissible: "Non admissible",
};

export function torontoParts(date) {
  const parts = {};
  new Intl.DateTimeFormat("en-CA", {
    timeZone: PROMOTION_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  })
    .formatToParts(date)
    .forEach((part) => {
      parts[part.type] = part.value;
    });
  const hour = parts.hour === "24" ? "00" : parts.hour;
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour,
    minute: parts.minute,
    second: parts.second,
    date: parts.year + "-" + parts.month + "-" + parts.day,
    dateTime:
      parts.year +
      "-" +
      parts.month +
      "-" +
      parts.day +
      "T" +
      hour +
      ":" +
      parts.minute +
      ":" +
      parts.second,
    monthDayTime:
      parts.month + "-" + parts.day + "T" + hour + ":" + parts.minute + ":" + parts.second,
  };
}

function inPromotionWindow(promotion, parts) {
  if (promotion.start && promotion.endInclusive) {
    return parts.dateTime >= promotion.start && parts.dateTime <= promotion.endInclusive;
  }
  if (promotion.monthDayStart && promotion.monthDayEnd) {
    return (
      parts.monthDayTime >= promotion.monthDayStart &&
      parts.monthDayTime <= promotion.monthDayEnd
    );
  }
  return false;
}

export function resolvePromotion(receivedAt, promotions = PROMOTIONS) {
  const parts = torontoParts(receivedAt);
  const active = promotions
    .filter((promotion) => {
      return (
        promotion &&
        promotion.enabled === true &&
        promotion.conditionsValidated === true &&
        inPromotionWindow(promotion, parts)
      );
    })
    .sort((a, b) => Number(b.priority || 0) - Number(a.priority || 0));
  return active[0] || null;
}

function normalizeServiceIds(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const ids = [];
  raw.forEach((value) => {
    const id = String(value == null ? "" : value).trim();
    if (!id || seen.has(id)) return;
    seen.add(id);
    ids.push(id);
  });
  return ids;
}

function snapshotConditions(promotion) {
  if (!promotion) return null;
  return {
    promotionId: promotion.id,
    mode: promotion.mode,
    publicTitle: promotion.publicTitle,
    serviceLabel: promotion.serviceLabel,
    discountPercent: promotion.discountPercent,
    regularRate: promotion.regularRate,
    promoRate: promotion.promoRate,
    billing: {
      admissibleFactor: promotion.billing ? promotion.billing.admissibleFactor : 0.6,
      regularFactor: promotion.billing ? promotion.billing.regularFactor : 1,
      splitHours: false,
    },
    eligibleServiceIds: (promotion.eligibleServiceIds || []).slice(),
    exclusiveText: promotion.exclusiveText || "",
    validityText: promotion.validityText || "",
    retentionText: promotion.retentionText || "",
    start: promotion.start || promotion.monthDayStart || "",
    endInclusive: promotion.endInclusive || promotion.monthDayEnd || "",
  };
}

const PRODUCT_TO_ELIGIBLE = {
  "02-001": "mod-responsive-global",
  "02-002": "mod-responsive-page",
  "02-003": "mod-overflow",
  "01-026": "dep-menu-mobile",
};

function canonicalServiceId(id) {
  return PRODUCT_TO_ELIGIBLE[id] || id;
}

function readStructuredIds(input) {
  const collected = [];
  if (Array.isArray(input.serviceIds) && input.serviceIds.length) {
    collected.push(...input.serviceIds);
  }
  if (Array.isArray(input.technicalIds) && input.technicalIds.length) {
    collected.push(...input.technicalIds);
  }
  if (Array.isArray(input.productCodes) && input.productCodes.length) {
    collected.push(...input.productCodes);
  }
  if (Array.isArray(input.catalogueServices) && input.catalogueServices.length) {
    input.catalogueServices.forEach((item) => {
      if (item && typeof item === "object") {
        if (item.id) collected.push(item.id);
        if (item.identifiantTechnique) collected.push(item.identifiantTechnique);
        if (item.codeProduit) collected.push(item.codeProduit);
      } else if (item) {
        collected.push(item);
      }
    });
  }
  return normalizeServiceIds(collected.map(canonicalServiceId));
}

export function evaluatePromotion(input = {}, promotions = PROMOTIONS) {
  const receivedAt = input.receivedAt instanceof Date ? input.receivedAt : new Date(input.receivedAt);
  const safeDate = Number.isNaN(receivedAt.getTime()) ? new Date() : receivedAt;
  const parts = torontoParts(safeDate);
  const promotion = resolvePromotion(safeDate, promotions);
  const requestedIds = readStructuredIds(input);
  const knownIds = requestedIds.filter((id) => CATALOGUE_SERVICE_IDS.has(id));
  const unknownIds = requestedIds.filter((id) => !CATALOGUE_SERVICE_IDS.has(id));
  const eligible = new Set(promotion ? promotion.eligibleServiceIds || [] : []);
  const eligibleIds = knownIds.filter((id) => eligible.has(id));
  const otherIds = knownIds.filter((id) => !eligible.has(id));

  let state = "non_admissible";
  let discountConfirmed = false;
  let billingFactor = 1;
  let potentialEligibility = false;

  if (promotion) {
    const uncertain = unknownIds.length > 0 || knownIds.length === 0;
    const mixed = eligibleIds.length > 0 && otherIds.length > 0;
    if (uncertain || mixed) {
      state = "a_valider";
      potentialEligibility = true;
      discountConfirmed = false;
      billingFactor = null;
    } else if (eligibleIds.length > 0 && otherIds.length === 0) {
      state = "admissible";
      potentialEligibility = true;
      discountConfirmed = true;
      billingFactor = promotion.billing ? promotion.billing.admissibleFactor : 0.6;
    } else {
      state = "non_admissible";
      potentialEligibility = false;
      discountConfirmed = false;
      billingFactor = promotion.billing ? promotion.billing.regularFactor : 1;
    }
  }

  return {
    receivedAt: safeDate.toISOString(),
    receivedAtToronto: parts.dateTime,
    timeZone: PROMOTION_TIME_ZONE,
    channel: input.channel || "formulaire",
    serviceIds: knownIds,
    unknownServiceIds: unknownIds,
    promotionId: promotion ? promotion.id : null,
    discountPercent: promotion ? promotion.discountPercent : null,
    state,
    stateLabel: STATE_LABELS[state],
    potentialEligibility,
    discountConfirmed,
    billingFactor,
    conditions: snapshotConditions(promotion),
  };
}

export function evaluateFormReception(body = {}, receivedAt = new Date(), promotions = PROMOTIONS) {
  return evaluatePromotion(
    {
      receivedAt,
      serviceIds: body.serviceIds,
      technicalIds: body.technicalIds,
      productCodes: body.productCodes,
      catalogueServices: body.catalogueServices,
      channel: "formulaire",
    },
    promotions
  );
}

export function evaluateOtherChannel(input = {}, promotions = PROMOTIONS) {
  return evaluatePromotion(
    {
      receivedAt: input.receivedAt,
      serviceIds: input.serviceIds,
      technicalIds: input.technicalIds,
      productCodes: input.productCodes,
      catalogueServices: input.catalogueServices,
      channel: input.channel || "autre",
    },
    promotions
  );
}

export function formatCatalogueRecord(body = {}) {
  const codes = Array.isArray(body.productCodes) ? body.productCodes.map((item) => String(item || "").trim()).filter(Boolean) : [];
  const technical = Array.isArray(body.technicalIds) ? body.technicalIds.map((item) => String(item || "").trim()).filter(Boolean) : [];
  const categorie = String(body.categorie || "").trim();
  const original = body.demandeOriginale == null ? "" : String(body.demandeOriginale);
  if (!codes.length && !technical.length && categorie !== "autre" && !original) return "";
  return [
    "— Catalogue —",
    "Codes produits catalogue : " + (codes.length ? codes.join(", ") : "aucun"),
    "Identifiants techniques catalogue : " + (technical.length ? technical.join(", ") : "aucun"),
    "Catégorie catalogue : " + (categorie || "catalogue"),
    "Demande originale catalogue :",
    original,
    "— Fin catalogue —",
  ].join("\n");
}

/**
 * Ancien bloc technique (UTC, identifiants, JSON conditions) — retiré des courriels.
 * Les données restent dans `promotionRecord` pour le traitement ; l’affichage
 * humanisé est dans mail-templates.js (Réception et promotion).
 */
export function formatPromotionRecord(_record) {
  return "";
}
