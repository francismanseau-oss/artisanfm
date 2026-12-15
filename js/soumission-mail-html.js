/**
 * Modèles de courriel Artisan FM (aperçu local / Web3Forms texte).
 * Aligné sur workers/soumission-mail/src/mail-templates.js
 */
(function (global) {
    var BUDGET_LABELS = {
        "moins-500": "Moins de 500 $",
        "500-1499": "500 $ à 1 499 $",
        "1500-2999": "1 500 $ à 2 999 $",
        "3000-4999": "3 000 $ à 4 999 $",
        "5000-9999": "5 000 $ à 9 999 $",
        "10000-19999": "10 000 $ à 19 999 $",
        "20000-49999": "20 000 $ à 49 999 $",
        "50000-99999": "50 000 $ à 99 999 $",
        "100000-plus": "100 000 $ et plus",
        inconnu: "Je ne sais pas encore"
    };

    var TIMELINE_LABELS = {
        "1-2-semaines": "1 à 2 semaines",
        "2-4-semaines": "2 à 4 semaines",
        "3-6-semaines": "3 à 6 semaines",
        "6-semaines-1-an": "De 6 semaines à 1 an",
        "1-an-plus": "1 an ou plus",
        "aucune-echeance": "Aucune échéance précise",
        "delai-flexible": "Délai flexible",
        "1-2-mois": "1 à 2 mois",
        "2-3-mois": "2 à 3 mois",
        "plus-3-mois": "Plus de 3 mois"
    };

    var BUDGET_NOTE =
        "Montant fourni par le client à titre indicatif. L’estimation sera établie après analyse.";

    var COLORS = {
        page: "#f7f3eb",
        card: "#ffffff",
        shell: "#efe8ee",
        border: "#e7dbe2",
        ink: "#361d32",
        muted: "#5e4b5b",
        accent: "#5c2d54",
        link: "#5c2d54"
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

    function firstName(fullName) {
        var raw = String(fullName || "").trim();
        if (!raw) return "";
        return (raw.split(/\s+/)[0] || "").replace(/[.,;:!?]+$/g, "");
    }

    function phoneDigits(phone) {
        return String(phone || "").replace(/\D/g, "");
    }

    function phoneTelHref(phone) {
        var digits = phoneDigits(phone);
        if (!digits) return "";
        if (digits.length === 10) digits = "1" + digits;
        if (digits.length === 11 && digits.charAt(0) === "1") {
            return "tel:+" + digits;
        }
        return digits ? "tel:+" + digits : "";
    }

    function phoneIntlDisplay(phone) {
        var digits = phoneDigits(phone);
        if (!digits) return "";
        if (digits.length === 11 && digits.charAt(0) === "1") {
            digits = digits.slice(1);
        }
        if (digits.length === 10) {
            return (
                "+1 " +
                digits.slice(0, 3) +
                "-" +
                digits.slice(3, 6) +
                "-" +
                digits.slice(6)
            );
        }
        return String(phone || "").trim();
    }

    function signalHref(signalId) {
        var raw = String(signalId || "").trim().replace(/^@/, "");
        if (!raw || raw === "—") return "";
        return "https://signal.me/#u/" + encodeURIComponent(raw);
    }

    function emailLinkHtml(email) {
        var value = String(email || "").trim();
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
        var label = String(phone || "").trim();
        var href = phoneTelHref(phone);
        if (!label && !poste) return "";
        var text =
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
        var raw = String(signalId || "").trim();
        var href = signalHref(raw);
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

    function internalSubject(data) {
        var who =
            String((data && data.clientName) || "").trim() ||
            String((data && data.clientCompany) || "").trim() ||
            "sans nom";
        return "Nouvelle demande d’évaluation — " + who.replace(/[\r\n]+/g, " ");
    }

    function clientSubject() {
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
        var list = Array.isArray(data.catalogueServices)
            ? data.catalogueServices
            : [];
        return list
            .map(function (item) {
                return String((item && item.title) || "").trim();
            })
            .filter(Boolean);
    }

    function hasCatalogueOrigin(data) {
        if (catalogueTitles(data).length) return true;
        if (Array.isArray(data.serviceIds) && data.serviceIds.length) return true;
        if (Array.isArray(data.productCodes) && data.productCodes.length) {
            return true;
        }
        if (Array.isArray(data.technicalIds) && data.technicalIds.length) {
            return true;
        }
        return false;
    }

    function formatReceivedAtQuebec(isoOrDate) {
        var d =
            isoOrDate instanceof Date
                ? isoOrDate
                : new Date(isoOrDate || Date.now());
        if (isNaN(d.getTime())) d = new Date();
        var parts = {};
        new Intl.DateTimeFormat("fr-CA", {
            timeZone: "America/Toronto",
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
            hourCycle: "h23"
        })
            .formatToParts(d)
            .forEach(function (p) {
                parts[p.type] = p.value;
            });
        var hour = parts.hour === "24" ? "0" : String(Number(parts.hour));
        return (
            parts.day +
            " " +
            parts.month +
            " " +
            parts.year +
            " à " +
            hour +
            " h " +
            parts.minute
        );
    }

    var PROMO_PENDING_LINE =
        "Adaptation mobile de sites Web — 40 % de rabais (sous réserve de validation).";
    var PROMO_FREETEXT_HINT =
        "Mention possible d’adaptation mobile dans le texte libre — à vérifier à l’interne (aucun rabais confirmé).";
    var PROMO_MIXED_NOTE =
        "Le rabais concerne exclusivement les travaux d’adaptation mobile admissibles, et non l’ensemble du projet.";

    function promoMailContent(record) {
        if (!record) return null;
        var mode = String(record.mailPromoMode || "").trim();
        if (mode === "eligible_pending") {
            var mixed =
                Array.isArray(record.nonEligibleMatchedIds) &&
                record.nonEligibleMatchedIds.length > 0;
            return {
                line: PROMO_PENDING_LINE,
                note: mixed ? PROMO_MIXED_NOTE : ""
            };
        }
        if (mode === "freetext_hint") {
            return { line: PROMO_FREETEXT_HINT, note: "" };
        }
        return null;
    }

    function shellOpen(title, preheader) {
        return (
            "<!DOCTYPE html>" +
            '<html lang="fr-CA"><head>' +
            '<meta http-equiv="Content-Type" content="text/html; charset=UTF-8">' +
            '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
            "<title>" +
            escapeHtml(title) +
            "</title></head>" +
            '<body style="margin:0;padding:0;background-color:' +
            COLORS.page +
            ';">' +
            '<div style="display:none;max-height:0;overflow:hidden;">' +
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
        var usable = rows.filter(function (r) {
            return r && r.valueHtml;
        });
        if (!usable.length) return "";
        var html =
            '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;">';
        usable.forEach(function (row, i) {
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
        var name = String(data.clientName || "").trim();
        var company = String(data.clientCompany || "").trim();
        var email = String(data.clientEmail || "").trim();
        var phone = String(data.clientPhone || "").trim();
        var poste = String(data.clientPoste || "").trim();
        var signal = String(data.clientSignal || "").trim();
        var rows = [];
        if (name) rows.push({ label: "Nom", valueHtml: escapeHtml(name) });
        if (company) {
            rows.push({ label: "Entreprise", valueHtml: escapeHtml(company) });
        }
        if (email) {
            rows.push({ label: "Courriel", valueHtml: emailLinkHtml(email) });
        }
        if (phone || poste) {
            rows.push({
                label: "Téléphone",
                valueHtml: phoneLinkHtml(phone, poste) || escapeHtml(poste)
            });
        }
        if (signal) {
            rows.push({ label: "Signal", valueHtml: signalLinkHtml(signal) });
        }
        if (!rows.length) return plainBlock("Aucune coordonnée fournie.");
        return fieldsTable(rows);
    }

    function buildNeedHtml(data) {
        var need = String(data.needDescription || "").trim();
        return plainBlock(need ? nl2br(need) : "—");
    }

    function buildProjectHtml(data) {
        var items = (data.selections || [])
            .map(function (item) {
                var cat = String((item && item.category) || "").trim();
                if (!cat) return "";
                var details =
                    item.details && item.details.length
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
        var titles = catalogueTitles(data);
        var catalogueList = titles
            .map(function (t) {
                return (
                    '<li style="margin:0 0 6px 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.45;color:' +
                    COLORS.ink +
                    ';">' +
                    escapeHtml(t) +
                    "</li>"
                );
            })
            .join("");
        if (!items.length && !catalogueList) return plainBlock("—");
        var html = "";
        if (items.length) {
            html +=
                '<ul style="margin:0;padding-left:18px;">' +
                items.join("") +
                "</ul>";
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
        var features = String(data.featuresDescription || "").trim();
        return plainBlock(features ? nl2br(features) : "—");
    }

    function buildTimelineHtml(data) {
        return plainBlock(escapeHtml(timelineLabel(data.timelineType) || "—"));
    }

    function buildBudgetHtml(data) {
        var label = budgetLabel(data.budgetType);
        if (!label) return plainBlock("—");
        return plainBlock(escapeHtml(label)) + mutedNote(BUDGET_NOTE);
    }

    function buildPromotionHtml(data) {
        var content = promoMailContent(data.promotionRecord || null);
        if (!content) return "";
        var html = plainBlock(escapeHtml(content.line));
        if (content.note) html += mutedNote(content.note);
        return html;
    }

    function buildReceptionHtml(data) {
        var record = data.promotionRecord || null;
        var when = formatReceivedAtQuebec(
            record && record.receivedAt ? record.receivedAt : new Date()
        );
        var origin = hasCatalogueOrigin(data)
            ? "Catalogue Artisan FM"
            : "Formulaire d’évaluation";
        return fieldsTable([
            { label: "Date de réception", valueHtml: escapeHtml(when) },
            { label: "Origine", valueHtml: escapeHtml(origin) }
        ]);
    }

    function buildHtml(data) {
        data = data || {};
        var attachHtml = "";
        if (data.attachmentCount) {
            attachHtml = section(
                "Images jointes",
                plainBlock(
                    escapeHtml(
                        String(data.attachmentCount) +
                            " image" +
                            (data.attachmentCount > 1 ? "s" : "") +
                            (data.attachmentTotalBytes
                                ? " — " +
                                  (
                                      data.attachmentTotalBytes /
                                      (1024 * 1024)
                                  ).toLocaleString("fr-CA", {
                                      minimumFractionDigits: 1,
                                      maximumFractionDigits: 1
                                  }) +
                                  " Mo"
                                : "")
                    )
                )
            );
        } else if (Array.isArray(data.attachments) && data.attachments.length) {
            var names = data.attachments
                .map(function (item, i) {
                    return (
                        "- " +
                        String(
                            (item && item.filename) || "image-" + (i + 1)
                        ).trim()
                    );
                })
                .join("\n");
            attachHtml = section(
                "Images jointes",
                plainBlock(nl2br(data.attachments.length + " image(s).\n" + names))
            );
        }

        return (
            shellOpen("Nouvelle demande d’évaluation", internalSubject(data)) +
            headerBlock(
                "Artisan FM",
                "Nouvelle demande d’évaluation",
                "Formulaire d’évaluation"
            ) +
            buildRequestDetailHtml(data, attachHtml) +
            shellClose()
        );
    }

    function buildRequestDetailHtml(data, attachHtml) {
        return (
            section("Coordonnées du client", buildCoordsHtml(data)) +
            section("Besoins exprimés", buildNeedHtml(data)) +
            section("Projet et appareils concernés", buildProjectHtml(data)) +
            section("Attentes", buildExpectationsHtml(data)) +
            section("Délai souhaité", buildTimelineHtml(data)) +
            section("Budget indicatif", buildBudgetHtml(data)) +
            section("Promotion applicable", buildPromotionHtml(data)) +
            section("Date de réception", buildReceptionHtml(data)) +
            (attachHtml || "")
        );
    }

    function buildRequestDetailText(data) {
        data = data || {};
        var lines = [];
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
        var phoneIntl = phoneIntlDisplay(data.clientPhone);
        if (phoneIntl || data.clientPoste) {
            lines.push(
                "Téléphone : " +
                    (phoneIntl || "") +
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
        (data.selections || []).forEach(function (item) {
            if (item.details && item.details.length) {
                lines.push("- " + item.category + " : " + item.details.join(", "));
            } else if (item.category) {
                lines.push("- " + item.category);
            }
        });
        if (!(data.selections || []).length) lines.push("—");
        var titles = catalogueTitles(data);
        if (titles.length) {
            lines.push("Services catalogue :");
            titles.forEach(function (t) {
                lines.push("- " + t);
            });
        }
        lines.push("");
        lines.push("ATTENTES");
        lines.push(String(data.featuresDescription || "").trim() || "—");
        lines.push("");
        lines.push("DÉLAI SOUHAITÉ");
        lines.push(timelineLabel(data.timelineType) || "—");
        lines.push("");
        lines.push("BUDGET INDICATIF");
        var budget = budgetLabel(data.budgetType);
        lines.push(budget || "—");
        if (budget) lines.push(BUDGET_NOTE);
        lines.push("");
        var promoContent = promoMailContent(data.promotionRecord);
        if (promoContent) {
            lines.push("PROMOTION APPLICABLE");
            lines.push(promoContent.line);
            if (promoContent.note) lines.push(promoContent.note);
            lines.push("");
        }
        lines.push("DATE DE RÉCEPTION");
        lines.push(
            formatReceivedAtQuebec(
                data.promotionRecord && data.promotionRecord.receivedAt
            )
        );
        lines.push(
            "Origine : " +
                (hasCatalogueOrigin(data)
                    ? "Catalogue Artisan FM"
                    : "Formulaire d’évaluation")
        );
        lines.push("");
        return lines.join("\n");
    }

    function buildText(data) {
        data = data || {};
        return internalSubject(data) + "\n\n" + buildRequestDetailText(data);
    }

    function buildClientConfirmHtml(data) {
        data = data || {};
        var prenom = firstName(data.clientName);
        var greeting = prenom ? "Bonjour " + prenom + "," : "Bonjour,";
        var body =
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
        var attachHtml = "";
        if (Array.isArray(data.attachments) && data.attachments.length) {
            var names = data.attachments
                .map(function (item, i) {
                    return (
                        "- " +
                        String(
                            (item && item.filename) || "image-" + (i + 1)
                        ).trim()
                    );
                })
                .join("\n");
            attachHtml = section(
                "Images jointes",
                plainBlock(nl2br(data.attachments.length + " image(s).\n" + names))
            );
        }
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
            buildRequestDetailHtml(data, attachHtml) +
            shellClose()
        );
    }

    function buildClientConfirmText(data) {
        data = data || {};
        var prenom = firstName(data.clientName);
        var lines = [];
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
        lines.push(buildRequestDetailText(data));
        return lines.join("\n");
    }

    global.ArtisanSoumissionMail = {
        buildHtml: buildHtml,
        buildText: buildText,
        buildClientConfirmHtml: buildClientConfirmHtml,
        buildClientConfirmText: buildClientConfirmText,
        internalSubject: internalSubject,
        clientSubject: clientSubject,
        BUDGET_LABELS: BUDGET_LABELS,
        TIMELINE_LABELS: TIMELINE_LABELS
    };
})(window);
