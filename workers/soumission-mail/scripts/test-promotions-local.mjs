import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {
  evaluateFormReception,
  evaluateOtherChannel,
  evaluatePromotion,
  resolvePromotion,
  torontoParts,
} from "../src/promotion-engine.js";
import { PROMOTIONS } from "../src/promotions-config.js";

function torontoDate(isoLocalGuessUtc) {
  return new Date(isoLocalGuessUtc);
}

const launchNoon = new Date("2026-12-10T17:00:00.000Z");
const beforeLaunch = new Date("2026-12-10T04:59:59.000Z");
const launchStart = new Date("2026-12-10T05:00:00.000Z");
const marchEnd = new Date("2027-04-01T03:59:59.000Z");
const aprilStart = new Date("2027-04-01T04:00:00.000Z");
const leapDay = new Date("2028-02-29T17:00:00.000Z");
const nextJanuary = new Date("2028-01-01T05:00:00.000Z");
const dstMorning = new Date("2027-03-14T04:30:00.000Z");
const yearEnd = new Date("2027-01-01T04:30:00.000Z");

assert.equal(torontoParts(launchStart).dateTime, "2026-12-10T00:00:00");
assert.equal(resolvePromotion(beforeLaunch), null);
assert.equal(resolvePromotion(launchStart).id, "lancement-adaptation-mobile-2026");
assert.equal(resolvePromotion(launchNoon).id, "lancement-adaptation-mobile-2026");
assert.equal(resolvePromotion(marchEnd).id, "lancement-adaptation-mobile-2026");
assert.equal(resolvePromotion(aprilStart), null);
assert.equal(resolvePromotion(nextJanuary).id, "adaptation-mobile-t1");
assert.equal(resolvePromotion(leapDay).id, "adaptation-mobile-t1");
assert.equal(resolvePromotion(dstMorning).id, "lancement-adaptation-mobile-2026");
assert.equal(resolvePromotion(yearEnd).id, "lancement-adaptation-mobile-2026");
assert.equal(resolvePromotion(new Date("2027-06-15T16:00:00.000Z")), null);
assert.equal(resolvePromotion(new Date("2027-08-15T16:00:00.000Z")), null);
assert.equal(resolvePromotion(new Date("2027-11-15T16:00:00.000Z")), null);

const disabled = PROMOTIONS.map((promotion) =>
  promotion.id === "lancement-adaptation-mobile-2026"
    ? { ...promotion, enabled: false }
    : { ...promotion }
);
assert.equal(resolvePromotion(new Date("2027-02-10T17:00:00.000Z"), disabled).id, "adaptation-mobile-t1");
assert.equal(resolvePromotion(launchNoon, disabled), null);

const eligible = evaluateFormReception(
  {
    serviceIds: ["mod-responsive-global", "dep-menu-mobile"],
    discountPercent: 90,
    regularRate: "1 $/h",
    promoRate: "1 $/h",
    receivedAt: "1999-01-01T00:00:00.000Z",
    promotionId: "faux",
  },
  launchNoon
);
assert.equal(eligible.state, "admissible");
assert.equal(eligible.discountConfirmed, true);
assert.equal(eligible.discountPercent, 40);
assert.equal(eligible.billingFactor, 0.6);
assert.equal(eligible.promotionId, "lancement-adaptation-mobile-2026");
assert.equal(eligible.receivedAt, launchNoon.toISOString());
assert.equal(eligible.conditions.discountPercent, 40);
assert.deepEqual(eligible.conditions.eligibleServiceIds, [
  "mod-responsive-global",
  "mod-responsive-page",
  "mod-overflow",
  "dep-menu-mobile",
]);

const mixed = evaluateFormReception(
  { serviceIds: ["mod-overflow", "web-mobile-first"] },
  launchNoon
);
assert.equal(mixed.state, "a_valider");
assert.equal(mixed.potentialEligibility, true);
assert.equal(mixed.discountConfirmed, false);
assert.equal(mixed.billingFactor, null);
assert.equal(mixed.receivedAt, launchNoon.toISOString());

const unknown = evaluateFormReception(
  { serviceIds: ["service-inconnu"] },
  launchNoon
);
assert.equal(unknown.state, "a_valider");
assert.equal(unknown.discountConfirmed, false);
assert.deepEqual(unknown.unknownServiceIds, ["service-inconnu"]);

const freeText = evaluateFormReception({ serviceIds: [], needDescription: "Adaptation mobile" }, launchNoon);
assert.equal(freeText.state, "a_valider");
assert.equal(freeText.potentialEligibility, true);
assert.equal(freeText.discountConfirmed, false);

const creation = evaluateFormReception({ serviceIds: ["web-mobile-first"] }, launchNoon);
assert.equal(creation.state, "non_admissible");
assert.equal(creation.billingFactor, 1);
assert.equal(creation.discountConfirmed, false);

const later = evaluateFormReception(
  { serviceIds: ["mod-responsive-page"] },
  new Date("2027-03-28T16:00:00.000Z")
);
assert.equal(later.state, "admissible");
assert.equal(later.promotionId, "lancement-adaptation-mobile-2026");
const afterExpiry = resolvePromotion(new Date("2027-04-15T16:00:00.000Z"));
assert.equal(afterExpiry, null);
assert.equal(later.discountPercent, 40);
assert.equal(later.conditions.validityText, "Offre valide jusqu’au 31 mars inclusivement.");

const snapshot = later.conditions;
later.conditions.discountPercent = 40;
const mutated = PROMOTIONS.map((promotion) => ({
  ...promotion,
  discountPercent: promotion.discountPercent == null ? null : 10,
  eligibleServiceIds: [],
}));
assert.equal(snapshot.discountPercent, 40);
assert.equal(evaluateFormReception({ serviceIds: ["mod-responsive-page"] }, launchNoon, mutated).discountPercent, 10);
assert.equal(snapshot.discountPercent, 40);
assert.deepEqual(snapshot.eligibleServiceIds, [
  "mod-responsive-global",
  "mod-responsive-page",
  "mod-overflow",
  "dep-menu-mobile",
]);

const other = evaluateOtherChannel({
  receivedAt: "2027-03-28T16:00:00.000Z",
  serviceIds: ["mod-responsive-global"],
  channel: "courriel",
});
assert.equal(other.state, "admissible");
assert.equal(other.channel, "courriel");
assert.equal(other.receivedAt, new Date("2027-03-28T16:00:00.000Z").toISOString());

const otherLate = evaluateOtherChannel({
  receivedAt: "2027-04-02T16:00:00.000Z",
  serviceIds: ["mod-responsive-global"],
  channel: "courriel",
});
assert.equal(otherLate.state, "non_admissible");
assert.equal(otherLate.promotionId, null);

const browserSource = fs.readFileSync(
  new URL("../../../js/promotions-config.js", import.meta.url),
  "utf8"
);
const context = { window: {}, Intl, Date };
vm.createContext(context);
vm.runInContext(browserSource, context);
const browser = context.window.AFM_PROMOTIONS;
assert.equal(browser.resolve(launchNoon).id, "lancement-adaptation-mobile-2026");
assert.equal(browser.publicOffer(launchNoon).validityText, "Offre valide jusqu’au 31 mars inclusivement.");
assert.equal(browser.publicOffer(launchNoon).validityText.includes("2027"), false);
assert.equal(browser.resolve(aprilStart), null);
assert.equal(browser.resolve(nextJanuary).id, "adaptation-mobile-t1");
assert.equal(browser.publicOffer(launchNoon).regularRate, "95 $/h");
assert.equal(browser.publicOffer(launchNoon).discount, "40 %");
assert.equal(browser.publicOffer(launchNoon).promoRate, "57 $/h");

console.log("promotions locales : ok");
