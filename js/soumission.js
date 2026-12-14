(function () {
    var steps = ["stepNeeds", "stepProject", "stepExpectations", "stepContact"];
    var stepIndex = {
        stepNeeds: 1,
        stepProject: 2,
        stepExpectations: 3,
        stepContact: 4
    };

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
        "6-semaines-1-an": "6 semaines à 1 an",
        "1-an-plus": "1 an ou plus",
        "aucune-echeance": "Aucune échéance précise"
    };

    var formError = document.getElementById("formError");
    var submitting = false;
    var turnstileWidgetId = null;
    var currentStepId = "stepNeeds";
    var stepLabels = {
        stepNeeds: "Besoins",
        stepProject: "Projet",
        stepExpectations: "Attentes",
        stepContact: "Contact"
    };

    /* Pièces jointes images — aucune limite de nombre ; 25 Mo au total (binaire). */
    var ATTACH_MAX_BYTES = 25 * 1024 * 1024;
    /* Resend ~40 Mo par courriel ; base64 ≈ ×4/3 → marge sécurité sous le plafond provider. */
    var ATTACH_ENCODED_SAFE = 38 * 1024 * 1024;
    var ATTACH_TYPES = {
        "image/jpeg": true,
        "image/png": true,
        "image/webp": true
    };
    var ATTACH_EXT = {
        jpg: "image/jpeg",
        jpeg: "image/jpeg",
        png: "image/png",
        webp: "image/webp"
    };
    var attachments = [];
    var attachSeq = 0;
    var attachSessionId = (function () {
        try {
            if (window.crypto && typeof window.crypto.randomUUID === "function") {
                return window.crypto.randomUUID();
            }
        } catch (e) {
            /* fallback */
        }
        return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
            var r = (Math.random() * 16) | 0;
            var v = c === "x" ? r : (r & 0x3) | 0x8;
            return v.toString(16);
        });
    })();

    function getConfig() {
        return window.ARTISAN_SOUMISSION_CONFIG || {};
    }

    function isSendConfigured() {
        var cfg = getConfig();
        if (!cfg.enabled) return false;
        if (cfg.provider === "preview") return true;
        if (cfg.provider === "web3forms") {
            return !!cfg.web3formsAccessKey;
        }
        if (cfg.provider === "worker") {
            return !!(cfg.workerUrl && cfg.turnstileSiteKey);
        }
        return false;
    }

    function field(id) {
        return document.getElementById(id);
    }

    function value(id) {
        var checked = document.querySelector('input[name="' + id + '"]:checked');
        if (checked) return String(checked.value || "").trim();
        var el = field(id);
        if (!el) return "";
        if (el.tagName === "DIV" || el.tagName === "FIELDSET") return "";
        return String(el.value || "").trim();
    }

    function setError(id, message) {
        var el = field(id);
        var error = field(id + "Error");
        if (el) el.setAttribute("aria-invalid", message ? "true" : "false");
        if (error) error.textContent = message || "";
        var wrap = el && el.closest ? el.closest(".afm-select") : null;
        if (wrap) {
            if (message) wrap.classList.add("is-invalid");
            else wrap.classList.remove("is-invalid");
            var trigger = wrap.querySelector(".afm-select__trigger");
            if (trigger) trigger.setAttribute("aria-invalid", message ? "true" : "false");
        }
        return !message;
    }

    function focusAfmSelect(id) {
        var el = field(id);
        var wrap = el && el.closest ? el.closest(".afm-select") : null;
        var trigger = wrap && wrap.querySelector(".afm-select__trigger");
        if (trigger) {
            trigger.focus();
            return;
        }
        if (el && typeof el.focus === "function") el.focus();
    }

    function closeAfmSelects(exceptWrap) {
        document.querySelectorAll(".afm-select").forEach(function (wrap) {
            if (exceptWrap && wrap === exceptWrap) return;
            var trigger = wrap.querySelector(".afm-select__trigger");
            var list = wrap.querySelector(".afm-select__list");
            if (trigger) trigger.setAttribute("aria-expanded", "false");
            if (list) list.hidden = true;
        });
    }

    function syncAfmSelect(select) {
        if (!select) return;
        var wrap = select.closest(".afm-select");
        if (!wrap) return;
        var trigger = wrap.querySelector(".afm-select__trigger");
        var list = wrap.querySelector(".afm-select__list");
        if (!trigger || !list) return;
        var selected = select.options[select.selectedIndex];
        var label = selected ? String(selected.textContent || "").trim() : "";
        var empty = !select.value;
        trigger.textContent = label || "— Sélectionnez une option —";
        trigger.setAttribute("data-placeholder", empty ? "true" : "false");
        list.innerHTML = "";
        Array.prototype.forEach.call(select.options, function (option, index) {
            var item = document.createElement("li");
            item.setAttribute("role", "none");
            var choice = document.createElement("button");
            choice.type = "button";
            choice.className = "afm-select__option";
            choice.setAttribute("role", "option");
            choice.setAttribute("aria-selected", index === select.selectedIndex ? "true" : "false");
            choice.id = select.id + "-opt-" + index;
            choice.textContent = option.textContent;
            choice.addEventListener("click", function () {
                select.selectedIndex = index;
                select.dispatchEvent(new Event("change", { bubbles: true }));
                closeAfmSelects();
                trigger.focus();
            });
            item.appendChild(choice);
            list.appendChild(item);
        });
        var selectedOpt = list.querySelector('[aria-selected="true"]');
        if (selectedOpt) trigger.setAttribute("aria-activedescendant", selectedOpt.id);
        else trigger.removeAttribute("aria-activedescendant");
    }

    function initAfmSelect(select) {
        if (!select || select.dataset.afmSelectReady === "1") return;
        var wrap = select.closest(".afm-select");
        if (!wrap) return;
        select.dataset.afmSelectReady = "1";
        select.setAttribute("tabindex", "-1");
        select.setAttribute("aria-hidden", "true");

        var trigger = document.createElement("button");
        trigger.type = "button";
        trigger.className = "afm-select__trigger";
        trigger.id = select.id + "-trigger";
        trigger.setAttribute("aria-haspopup", "listbox");
        trigger.setAttribute("aria-expanded", "false");

        var list = document.createElement("ul");
        list.className = "afm-select__list";
        list.id = select.id + "-list";
        list.setAttribute("role", "listbox");
        list.hidden = true;

        trigger.setAttribute("aria-controls", list.id);
        if (select.id) {
            var labelEl = document.querySelector('label[for="' + select.id + '"]');
            if (labelEl) {
                if (!labelEl.id) labelEl.id = select.id + "-label";
                trigger.setAttribute("aria-labelledby", labelEl.id);
            }
        }

        wrap.appendChild(trigger);
        wrap.appendChild(list);

        trigger.addEventListener("click", function () {
            var open = trigger.getAttribute("aria-expanded") === "true";
            closeAfmSelects();
            if (!open) {
                trigger.setAttribute("aria-expanded", "true");
                list.hidden = false;
                var selected =
                    list.querySelector('[aria-selected="true"]') ||
                    list.querySelector(".afm-select__option");
                if (selected) selected.focus();
            }
        });

        trigger.addEventListener("keydown", function (event) {
            if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                trigger.click();
            }
        });

        list.addEventListener("keydown", function (event) {
            var options = Array.prototype.slice.call(
                list.querySelectorAll(".afm-select__option")
            );
            var index = options.indexOf(document.activeElement);
            if (event.key === "Escape") {
                event.preventDefault();
                closeAfmSelects();
                trigger.focus();
            } else if (event.key === "ArrowDown") {
                event.preventDefault();
                (options[Math.min(options.length - 1, index + 1)] || options[0]).focus();
            } else if (event.key === "ArrowUp") {
                event.preventDefault();
                (options[Math.max(0, index - 1)] || options[0]).focus();
            } else if (event.key === "Home") {
                event.preventDefault();
                if (options[0]) options[0].focus();
            } else if (event.key === "End") {
                event.preventDefault();
                if (options.length) options[options.length - 1].focus();
            } else if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                if (
                    document.activeElement &&
                    document.activeElement.classList.contains("afm-select__option")
                ) {
                    document.activeElement.click();
                }
            }
        });

        select.addEventListener("change", function () {
            syncAfmSelect(select);
            if (select.id === "budgetType") setError("budgetType", "");
        });

        syncAfmSelect(select);
    }

    function initAllAfmSelects() {
        document.querySelectorAll("select[data-afm-select]").forEach(initAfmSelect);
        if (!window._afmSelectDocBound) {
            window._afmSelectDocBound = true;
            document.addEventListener("click", function (event) {
                if (event.target.closest && event.target.closest(".afm-select")) return;
                closeAfmSelects();
            });
            document.addEventListener("keydown", function (event) {
                if (event.key === "Escape") closeAfmSelects();
            });
        }
    }

    function emailOk(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    }

    function phoneDigits(phone) {
        return String(phone || "").replace(/\D/g, "");
    }

    function formatPhoneDisplay(phone) {
        var digits = phoneDigits(phone);
        if (!digits) return "";
        if (digits.length === 11 && digits.charAt(0) === "1") {
            digits = digits.slice(1);
        }
        if (digits.length === 10) {
            return digits.slice(0, 3) + " " + digits.slice(3, 6) + "-" + digits.slice(6);
        }
        return String(phone || "").trim();
    }

    function phoneOk(phone) {
        var digits = phoneDigits(phone);
        if (!digits) return true;
        if (digits.length === 10) return true;
        return digits.length === 11 && digits.charAt(0) === "1";
    }

    function phoneComplete(phone) {
        var digits = phoneDigits(phone);
        if (digits.length === 10) return true;
        return digits.length === 11 && digits.charAt(0) === "1";
    }

    function posteOk(poste) {
        var digits = phoneDigits(poste);
        if (!digits) return true;
        return digits.length >= 1 && digits.length <= 8 && digits === String(poste || "").trim();
    }

    function markFieldState(fieldId, incomplete) {
        var wrap = field("field-" + fieldId);
        if (!wrap) return;
        wrap.classList.toggle("is-incomplete", !!incomplete);
        wrap.classList.toggle("is-complete", !incomplete && value(fieldId) !== "");
    }

    function refreshContactStars() {
        var name = value("clientName");
        var email = value("clientEmail");
        var phone = value("clientPhone");
        var poste = value("clientPoste");

        markFieldState("clientName", !name);
        markFieldState("clientEmail", !email || !emailOk(email));
        markFieldState(
            "clientPhone",
            phoneDigits(phone).length > 0 && !phoneComplete(phone)
        );
        markFieldState(
            "clientPoste",
            phoneDigits(poste).length > 0 && !posteOk(poste)
        );
    }

    function bindCounter(id, max) {
        var el = field(id);
        var counter = field(id + "Counter");
        if (!el || !counter) return;
        var update = function () {
            counter.textContent = el.value.length + " / " + max;
        };
        el.addEventListener("input", update);
        update();
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function formatMo(bytes) {
        var mo = bytes / (1024 * 1024);
        return (
            mo.toLocaleString("fr-CA", {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1
            }) + " Mo"
        );
    }

    function attachTotalBytes() {
        var total = 0;
        for (var i = 0; i < attachments.length; i++) {
            total += attachments[i].size;
        }
        return total;
    }

    /* Taille estimée après encodage base64 (≈ 4/3) pour le transport JSON → Resend. */
    function attachEncodedEstimate(bytes) {
        return Math.ceil((bytes || 0) * 4 / 3);
    }

    function sniffImageType(file) {
        var type = String(file.type || "").toLowerCase();
        if (ATTACH_TYPES[type]) return type;
        var name = String(file.name || "");
        var dot = name.lastIndexOf(".");
        if (dot < 0) return "";
        var ext = name.slice(dot + 1).toLowerCase();
        return ATTACH_EXT[ext] || "";
    }

    function setAttachError(message) {
        var err = field("attachError");
        if (err) err.textContent = message || "";
        return !message;
    }

    function updateUploadNotice() {
        var note = field("afmCollectUploadNote");
        if (!note) return;
        note.hidden = attachments.length === 0;
    }

    function updateAttachSummary() {
        var summary = field("attachSummary");
        var text = field("attachSummaryText");
        updateUploadNotice();
        if (!summary || !text) return;
        var n = attachments.length;
        var total = attachTotalBytes();
        if (n === 0) {
            text.textContent = "Aucune image jointe";
            summary.hidden = true;
            return;
        }
        text.textContent =
            n +
            (n > 1 ? " images" : " image") +
            " · " +
            formatMo(total);
        summary.hidden = currentStepId === "stepNeeds";
    }

    function renderAttachments() {
        var list = field("attachThumbs");
        var meta = field("attachSizeMeta");
        var total = attachTotalBytes();
        if (meta) {
            meta.textContent = formatMo(total) + " / 25 Mo";
            if (total > ATTACH_MAX_BYTES) {
                meta.classList.add("is-over");
            } else {
                meta.classList.remove("is-over");
            }
        }
        if (!list) return;
        list.innerHTML = "";
        attachments.forEach(function (item) {
            var li = document.createElement("li");
            li.className = "attach-thumb";
            li.setAttribute("data-attach-id", String(item.id));

            var img = document.createElement("img");
            img.src = item.url;
            img.alt = item.name || "Image jointe";
            img.loading = "lazy";
            li.appendChild(img);

            var info = document.createElement("div");
            info.className = "attach-thumb__info";

            var name = document.createElement("span");
            name.className = "attach-thumb__name";
            name.textContent = item.name || "image";
            name.title = item.name || "image";
            info.appendChild(name);

            var size = document.createElement("span");
            size.className = "attach-thumb__size";
            size.textContent = formatMo(item.size || 0);
            info.appendChild(size);

            li.appendChild(info);

            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "attach-thumb__remove";
            btn.setAttribute("aria-label", "Retirer " + (item.name || "l’image"));
            btn.textContent = "×";
            btn.addEventListener("click", function () {
                removeAttachment(item.id);
            });
            li.appendChild(btn);

            list.appendChild(li);
        });
        updateAttachSummary();
    }

    function removeAttachment(id) {
        var next = [];
        for (var i = 0; i < attachments.length; i++) {
            if (attachments[i].id === id) {
                try {
                    URL.revokeObjectURL(attachments[i].url);
                } catch (e) {
                    /* ignore */
                }
            } else {
                next.push(attachments[i]);
            }
        }
        attachments = next;
        setAttachError("");
        renderAttachments();
    }

    function clearAttachments() {
        for (var i = 0; i < attachments.length; i++) {
            try {
                URL.revokeObjectURL(attachments[i].url);
            } catch (e) {
                /* ignore */
            }
        }
        attachments = [];
        renderAttachments();
        setAttachError("");
    }

    function addAttachmentFiles(fileList) {
        if (!fileList || !fileList.length) return;
        var messages = [];
        var pending = [];
        var running = attachTotalBytes();

        for (var i = 0; i < fileList.length; i++) {
            var file = fileList[i];
            var type = sniffImageType(file);
            if (!type) {
                messages.push(
                    (file.name || "Fichier") + " : format non accepté (JPG, PNG ou WebP)."
                );
                continue;
            }
            if (running + file.size > ATTACH_MAX_BYTES) {
                messages.push(
                    "Impossible d’ajouter " +
                        (file.name || "cette image") +
                        " : le total dépasserait 25 Mo."
                );
                continue;
            }
            running += file.size;
            pending.push({
                id: ++attachSeq,
                file: file,
                name: file.name || "image-" + attachSeq,
                type: type,
                size: file.size,
                url: URL.createObjectURL(file)
            });
        }

        for (var j = 0; j < pending.length; j++) {
            attachments.push(pending[j]);
        }
        renderAttachments();
        setAttachError(messages.length ? messages.join(" ") : "");
    }

    function attachmentsOverLimit() {
        var total = attachTotalBytes();
        if (total > ATTACH_MAX_BYTES) return true;
        if (attachEncodedEstimate(total) > ATTACH_ENCODED_SAFE) return true;
        return false;
    }

    function attachmentsOverLimitMessage() {
        var total = attachTotalBytes();
        if (total > ATTACH_MAX_BYTES) {
            return (
                "Le poids total des images (" +
                formatMo(total) +
                ") dépasse la limite de 25 Mo. Retirez des images avant d’envoyer."
            );
        }
        if (attachEncodedEstimate(total) > ATTACH_ENCODED_SAFE) {
            return (
                "Le volume encodé des images dépasse la capacité d’envoi. Retirez des images pour rester sous 25 Mo au total."
            );
        }
        return "";
    }

    function updateProgress(activeId) {
        var current = stepIndex[activeId] || 1;
        var label = stepLabels[activeId] || "";
        var list = field("soumissionProgress");
        if (list) {
            list.setAttribute(
                "aria-label",
                "Progression du formulaire — étape " +
                    current +
                    " sur 4 : " +
                    label
            );
        }
        document.querySelectorAll(".soumission-progress__item").forEach(function (item) {
            var n = Number(item.getAttribute("data-step"));
            var isCurrent = n === current;
            var isDone = n < current;
            item.classList.toggle("is-current", isCurrent);
            item.classList.toggle("is-done", isDone);
            if (isCurrent) {
                item.setAttribute("aria-current", "step");
            } else {
                item.removeAttribute("aria-current");
            }
        });
    }

    function showStep(id) {
        currentStepId = id;
        steps.forEach(function (stepId) {
            var panel = field(stepId);
            if (!panel) return;
            var show = panel.id === id;
            panel.hidden = !show;
            panel.classList.remove("is-entering");
            if (show) {
                /* reflow then enter for soft transition */
                void panel.offsetWidth;
                panel.classList.add("is-entering");
            }
        });
        updateProgress(id);
        updateAttachSummary();
        if (id === "stepContact") buildReview();
        var panel = field(id);
        var progress = field("soumissionProgress");
        if (progress && typeof progress.scrollIntoView === "function") {
            try {
                progress.scrollIntoView({ block: "start", behavior: "smooth" });
            } catch (e) {
                progress.scrollIntoView(true);
            }
        }
        if (panel) {
            var heading = panel.querySelector("h1, h2");
            if (heading) {
                heading.setAttribute("tabindex", "-1");
                window.setTimeout(function () {
                    try {
                        heading.focus({ preventScroll: true });
                    } catch (e2) {
                        try {
                            heading.focus();
                        } catch (e3) {
                            /* ignore */
                        }
                    }
                }, 80);
            }
        }
    }

    function selectedCategories() {
        return Array.prototype.slice.call(
            document.querySelectorAll('input[name="categories"]:checked')
        );
    }

    function clearSubOptions(category) {
        document.querySelectorAll('input[name="sub-' + category + '"]').forEach(function (input) {
            input.checked = false;
        });
    }

    function syncCategorySubs() {
        document.querySelectorAll(".category-block").forEach(function (block) {
            var cat = block.getAttribute("data-category");
            var checkbox = block.querySelector('input[name="categories"]');
            var subs = field("subs-" + cat);
            if (!checkbox) return;
            if (subs) {
                if (checkbox.checked) {
                    subs.hidden = false;
                } else {
                    subs.hidden = true;
                    clearSubOptions(cat);
                }
            }
        });
        updateSelectionSummary();
    }

    function gatherSelections() {
        var items = [];
        selectedCategories().forEach(function (catInput) {
            var label = catInput.getAttribute("data-label") || catInput.value;
            var hasSubs = catInput.getAttribute("data-has-subs") === "true";
            if (!hasSubs) {
                items.push({ category: label, details: [] });
                return;
            }
            var subs = Array.prototype.slice
                .call(document.querySelectorAll('input[name="sub-' + catInput.value + '"]:checked'))
                .map(function (el) {
                    return el.getAttribute("data-label") || el.value;
                });
            items.push({ category: label, details: subs });
        });
        return items;
    }

    function updateSelectionSummary() {
        var box = field("selectionSummary");
        if (!box) return;
        var items = gatherSelections();
        if (!items.length) {
            box.hidden = true;
            box.innerHTML = "";
            return;
        }
        var html = "<strong>Sélection actuelle</strong><ul>";
        items.forEach(function (item) {
            if (item.details.length) {
                html +=
                    "<li>" +
                    escapeHtml(item.category) +
                    " — " +
                    escapeHtml(item.details.join(", ")) +
                    "</li>";
            } else {
                html += "<li>" + escapeHtml(item.category) + "</li>";
            }
        });
        html += "</ul>";
        box.innerHTML = html;
        box.hidden = false;
    }

    function validateCategories() {
        var cats = selectedCategories();
        if (!cats.length) {
            setError("categories", "Sélectionnez au moins un type de projet.");
            return false;
        }
        var maintenance = cats.some(function (input) {
            return input.value === "maintenance";
        });
        if (maintenance) {
            var maintSubs = document.querySelectorAll(
                'input[name="sub-maintenance"]:checked'
            );
            if (!maintSubs.length) {
                setError(
                    "categories",
                    "Pour la maintenance, cochez au moins une des deux options."
                );
                return false;
            }
        }
        setError("categories", "");
        return true;
    }

    function syncMaintenanceExterneNote() {
        var note = field("maintenance-externe-note");
        var externe = document.querySelector(
            'input[name="sub-maintenance"][value="externe"]'
        );
        if (!note) return;
        note.hidden = !(externe && externe.checked);
    }

    function buildReview() {
        var stack = field("reviewStack");
        if (!stack) return;

        var selections = gatherSelections();
        var budget = value("budgetType");
        var timeline = value("timelineType");

        var html = "";
        html += card("Vos besoins", "<p>" + escapeHtml(composedNeed()).replace(/\n/g, "<br>") + "</p>");

        if (selections.length) {
            html +=
                card(
                    "Votre projet",
                    "<ul>" +
                        selections
                            .map(function (item) {
                                if (item.details.length) {
                                    return (
                                        "<li>" +
                                        escapeHtml(item.category) +
                                        " — " +
                                        escapeHtml(item.details.join(", ")) +
                                        "</li>"
                                    );
                                }
                                return "<li>" + escapeHtml(item.category) + "</li>";
                            })
                            .join("") +
                        "</ul>"
                );
        }

        html += card(
            "Fonctionnalités souhaitées",
            "<p>" + escapeHtml(value("featuresDescription")) + "</p>"
        );

        if (budget || timeline) {
            html +=
                card(
                    "Délai et budget",
                    "<dl>" +
                        (timeline
                            ? row("Délai", TIMELINE_LABELS[timeline] || timeline)
                            : "") +
                        (budget ? row("Budget envisagé", BUDGET_LABELS[budget] || budget) : "") +
                        "</dl>"
                );
        }

        if (attachments.length) {
            var thumbs =
                '<ul class="review-attach-thumbs">' +
                attachments
                    .map(function (item) {
                        return (
                            "<li><img src=\"" +
                            escapeHtml(item.url) +
                            "\" alt=\"" +
                            escapeHtml(item.name || "Image") +
                            "\"></li>"
                        );
                    })
                    .join("") +
                "</ul>";
            html += card(
                "Images jointes",
                "<p>" +
                    attachments.length +
                    " image" +
                    (attachments.length > 1 ? "s" : "") +
                    " — " +
                    formatMo(attachTotalBytes()) +
                    " / 25 Mo</p>" +
                    thumbs
            );
        }

        stack.innerHTML = html;
    }

    function card(title, body) {
        return (
            '<article class="review-card"><h3>' +
            escapeHtml(title) +
            "</h3>" +
            body +
            "</article>"
        );
    }

    function row(label, val) {
        return (
            "<div><dt>" +
            escapeHtml(label) +
            "</dt><dd>" +
            escapeHtml(val) +
            "</dd></div>"
        );
    }

    /* Collecte structurée pour un futur envoi (conservée en mémoire page uniquement). */
    function collectPayload() {
        return {
            needDescription: composedNeed(),
            catalogueServices: catalogueItems.map(function (item) {
                return {
                    id: item.id,
                    title: item.title,
                    codeProduit: item.codeProduit || "",
                    identifiantTechnique: item.identifiantTechnique || item.id
                };
            }),
            serviceIds: catalogueItems
                .map(function (item) {
                    return String(item.id || "").trim();
                })
                .filter(Boolean),
            productCodes: catalogueItems
                .map(function (item) {
                    return String(item.codeProduit || "").trim();
                })
                .filter(Boolean),
            technicalIds: catalogueItems
                .map(function (item) {
                    return String(item.identifiantTechnique || item.id || "").trim();
                })
                .filter(Boolean),
            categorie: catalogueCategorie(),
            demandeOriginale: catalogueDemandeOriginale(),
            needPrecision: catalogueItems.length ? value("needPrecision") : "",
            selections: gatherSelections(),
            featuresDescription: value("featuresDescription"),
            timelineType: value("timelineType"),
            budgetType: value("budgetType"),
            clientName: value("clientName"),
            clientEmail: value("clientEmail"),
            clientCompany: value("clientCompany"),
            clientPhone: formatPhoneDisplay(value("clientPhone")),
            clientPoste: value("clientPoste"),
            clientSignal: value("clientSignal"),
            attachmentCount: attachments.length,
            attachmentTotalBytes: attachTotalBytes()
        };
    }

    function on(id, eventName, handler) {
        var el = field(id);
        if (!el) return;
        el.addEventListener(eventName, handler);
    }

    function clearErrorOnInput(id) {
        on(id, "input", function () {
            if (value(id)) setError(id, "");
        });
    }

    var LONG_TEXT_MAX = 50000;
    bindCounter("needDescription", LONG_TEXT_MAX);
    bindCounter("featuresDescription", LONG_TEXT_MAX);

    var catalogueItems = [];

    function uniqueCatalogueItems(items) {
        var seen = {};
        var out = [];
        (items || []).forEach(function (item) {
            if (!item) return;
            var id = String(item.id || "").trim();
            var title = String(item.title || "").trim();
            var key = id || title;
            if (!key || seen[key]) return;
            seen[key] = true;
            out.push({
                id: id,
                title: title || id,
                codeProduit: String(item.codeProduit || ""),
                identifiantTechnique: String(item.identifiantTechnique || id)
            });
        });
        return out;
    }

    function readCartItems() {
        try {
            var raw = localStorage.getItem("afm.catalogueCart");
            var parsed = raw ? JSON.parse(raw) : [];
            if (Array.isArray(parsed) && parsed.length) {
                return parsed
                    .filter(function (item) {
                        return item && (item.id || item.title);
                    })
                    .map(function (item) {
                        return {
                            id: String(item.id || ""),
                            title: String(item.title || item.id || ""),
                            codeProduit: String(item.codeProduit || ""),
                            identifiantTechnique: String(item.identifiantTechnique || item.id || "")
                        };
                    });
            }
        } catch (storageErr) {}
        return [];
    }

    function withoutOfferPlaceholder(items) {
        return (items || []).filter(function (item) {
            return item && item.id !== "offre-adaptation-mobile";
        });
    }

    function readCatalogueItems() {
        var params = new URLSearchParams(window.location.search);
        var fromOffer =
            params.get("from") === "offre" ||
            params.get("orientation") === "adaptation-mobile";
        if (fromOffer) {
            return uniqueCatalogueItems(withoutOfferPlaceholder(readCartItems()));
        }
        var fromCatalogue =
            params.get("from") === "catalogue" ||
            params.has("services") ||
            params.has("serviceNames") ||
            params.has("service") ||
            params.has("serviceName");
        if (!fromCatalogue) return [];
        var items = [];
        var idsParam = params.get("services") || "";
        var namesParam = params.get("serviceNames") || "";
        if (idsParam) {
            var ids = idsParam.split(",").map(function (s) {
                return s.trim();
            }).filter(Boolean);
            var names = namesParam ? namesParam.split("||") : [];
            var codes = (params.get("productCodes") || "").split(",");
            var technical = (params.get("technicalIds") || "").split(",");
            items = ids.map(function (id, i) {
                return {
                    id: id,
                    title: String(names[i] || "").trim() || id,
                    codeProduit: String(codes[i] || "").trim(),
                    identifiantTechnique: String(technical[i] || id).trim()
                };
            });
            items = withoutOfferPlaceholder(items);
        }
        if (!items.length) {
            items = readCartItems();
        }
        if (!items.length) {
            var name = params.get("serviceName") || "";
            var id = params.get("service") || "";
            if (name || id) {
                items = [{ id: id || "", title: name || id || "" }];
            }
        }
        return uniqueCatalogueItems(items);
    }

    function composedNeed() {
        if (!catalogueItems.length) return value("needDescription");
        var lines = [];
        lines.push(
            catalogueItems.length === 1
                ? "Intervention demandée via le catalogue :"
                : "Interventions demandées via le catalogue (" + catalogueItems.length + ") :"
        );
        var seen = {};
        catalogueItems.forEach(function (item) {
            var key = item.id || item.title;
            if (!key || seen[key]) return;
            seen[key] = true;
            var line = "- " + (item.title || item.id);
            if (item.id) line += " (réf. " + item.id + ")";
            if (item.codeProduit) line += " [code " + item.codeProduit + "]";
            if (item.identifiantTechnique) line += " [id " + item.identifiantTechnique + "]";
            lines.push(line);
        });
        var extra = value("needPrecision");
        if (extra) {
            lines.push("");
            lines.push(extra);
        }
        return lines.join("\n");
    }

    function catalogueCategorie() {
        try {
            var params = new URLSearchParams(window.location.search);
            if (params.get("from") === "autre" || params.get("categorie") === "autre") return "autre";
        } catch (e) {}
        return catalogueItems.length ? "catalogue" : "";
    }

    function catalogueDemandeOriginale() {
        try {
            if (catalogueCategorie() === "autre") {
                return String(sessionStorage.getItem("afm.demandeAutre") || value("needDescription") || "");
            }
        } catch (e) {}
        return "";
    }

    function applyAutreArrival() {
        var params = new URLSearchParams(window.location.search);
        if (params.get("from") !== "autre" && params.get("categorie") !== "autre") return;
        var area = field("needDescription");
        if (!area) return;
        var original = "";
        try { original = sessionStorage.getItem("afm.demandeAutre") || ""; } catch (e) {}
        if (original && !String(area.value || "").trim()) area.value = original;
    }

    function applyCatalogueArrival() {
        applyAutreArrival();
        catalogueItems = readCatalogueItems();
        var title = field("needsTitle");
        var catalogueBox = field("catalogueNeeds");
        var list = field("catalogueNeedsList");
        var refs = field("catalogueRefs");
        var direct = field("needDirectField");
        var area = field("needDescription");
        var lead = document.querySelector("#stepNeeds .soumission-lead");
        if (!catalogueItems.length) {
            if (catalogueBox) catalogueBox.hidden = true;
            if (direct) direct.hidden = false;
            if (area) area.required = true;
            if (title) title.textContent = "Parlez-moi de votre projet";
            return;
        }
        if (title) {
            title.textContent =
                catalogueItems.length === 1
                    ? "Vous avez sélectionné 1 intervention"
                    : "Vous avez sélectionné " + catalogueItems.length + " interventions";
        }
        if (lead) {
            lead.hidden = true;
        }
        if (list) {
            list.textContent = "";
            catalogueItems.forEach(function (item) {
                var li = document.createElement("li");
                li.textContent = item.title || item.id;
                if (item.id) li.setAttribute("data-ref", item.id);
                list.appendChild(li);
            });
        }
        if (refs) {
            refs.value = catalogueItems
                .map(function (item) {
                    return item.id;
                })
                .filter(Boolean)
                .join(",");
        }
        if (catalogueBox) catalogueBox.hidden = false;
        if (direct) direct.hidden = true;
        if (area) {
            area.required = false;
            if (!(new URLSearchParams(window.location.search).has("offre") && String(area.value || "").trim())) {
                area.value = "";
            }
        }
    }

    function applyOffreArrival() {
        var params = new URLSearchParams(window.location.search);
        var offre = params.get("offre");
        var fromOffer =
            params.get("from") === "offre" ||
            params.get("orientation") === "adaptation-mobile";
        if (!offre && !fromOffer) return;
        var note = offre || "Je souhaite une évaluation pour l’adaptation mobile de mon site.";
        var precision = field("needPrecision");
        if (precision && !String(precision.value || "").trim() && catalogueItems.length) {
            precision.value = note;
        }
        var description = field("needDescription");
        if (description && !catalogueItems.length && !String(description.value || "").trim()) {
            description.value = note;
        }
    }

    applyCatalogueArrival();
    applyOffreArrival();
    bindCounter("needPrecision", 5000);

    clearErrorOnInput("needDescription");
    clearErrorOnInput("featuresDescription");
    clearErrorOnInput("clientName");
    clearErrorOnInput("clientEmail");
    clearErrorOnInput("clientPhone");
    clearErrorOnInput("clientPoste");

    initAllAfmSelects();

    ["clientName", "clientEmail", "clientPhone", "clientPoste"].forEach(function (id) {
        on(id, "input", refreshContactStars);
        on(id, "blur", refreshContactStars);
    });

    on("clientPoste", "input", function () {
        var el = field("clientPoste");
        if (!el) return;
        var cleaned = phoneDigits(el.value).slice(0, 8);
        if (el.value !== cleaned) el.value = cleaned;
        refreshContactStars();
    });

    syncCategorySubs();
    updateProgress("stepNeeds");
    refreshContactStars();

    var categoryList = field("categoryList");
    if (categoryList) {
        categoryList.addEventListener("change", function (event) {
            var target = event.target;
            if (!target || target.name !== "categories") {
                if (target && String(target.name || "").indexOf("sub-") === 0) {
                    updateSelectionSummary();
                    if (target.name === "sub-maintenance") {
                        syncMaintenanceExterneNote();
                        if (
                            document.querySelectorAll(
                                'input[name="sub-maintenance"]:checked'
                            ).length
                        ) {
                            setError("categories", "");
                        }
                    }
                }
                return;
            }
            syncCategorySubs();
            syncMaintenanceExterneNote();
            if (selectedCategories().length) setError("categories", "");
        });
    }

    on("toStep2", "click", function () {
        if (catalogueItems.length) {
            setError("needDescription", "");
            showStep("stepProject");
            return;
        }
        var text = value("needDescription");
        if (!text) {
            setError("needDescription", "Décrivez votre projet, puis continuez vers Projet.");
            var area = field("needDescription");
            if (area) {
                area.focus();
                if (typeof area.scrollIntoView === "function") {
                    area.scrollIntoView({ block: "center" });
                }
            }
            return;
        }
        setError("needDescription", "");
        showStep("stepProject");
    });

    on("backToStep1", "click", function () {
        showStep("stepNeeds");
    });

    on("toStep3", "click", function () {
        if (!validateCategories()) return;
        showStep("stepExpectations");
    });

    on("backToStep2", "click", function () {
        showStep("stepProject");
    });

    on("toStep4", "click", function () {
        var ok = true;
        if (!value("featuresDescription")) {
            setError(
                "featuresDescription",
                "Décrivez les fonctionnalités ou résultats souhaités."
            );
            ok = false;
            var area = field("featuresDescription");
            if (area) area.focus();
        } else {
            setError("featuresDescription", "");
        }
        if (!value("budgetType")) {
            setError("budgetType", "Choisissez une fourchette de budget.");
            ok = false;
            if (value("featuresDescription")) {
                focusAfmSelect("budgetType");
            }
        } else {
            setError("budgetType", "");
        }
        if (!ok) return;
        var submitError = field("submitError");
        var submitSuccess = field("submitSuccess");
        if (submitError) submitError.textContent = "";
        if (submitSuccess) {
            submitSuccess.hidden = true;
            var successClear = field("submitSuccessText");
            if (successClear) successClear.textContent = "";
        }
        showStep("stepContact");
    });

    on("backToStep3", "click", function () {
        showStep("stepExpectations");
    });

    function getTurnstileToken() {
        var cfg = getConfig();
        if (!cfg.turnstileSiteKey || typeof window.turnstile === "undefined") {
            return "";
        }
        try {
            if (turnstileWidgetId !== null) {
                return window.turnstile.getResponse(turnstileWidgetId) || "";
            }
            return window.turnstile.getResponse() || "";
        } catch (e) {
            return "";
        }
    }

    function resetTurnstile() {
        try {
            if (typeof window.turnstile !== "undefined" && turnstileWidgetId !== null) {
                window.turnstile.reset(turnstileWidgetId);
            }
        } catch (e) {
            /* ignore */
        }
    }

    function loadTurnstile() {
        var cfg = getConfig();
        var hint = field("turnstileHint");
        var host = field("turnstileWidget");

        /* Preview / Web3Forms : pas de Turnstile */
        if (cfg.provider === "preview" || cfg.provider === "web3forms") {
            if (hint) {
                if (cfg.provider === "preview") {
                    hint.hidden = false;
                    hint.textContent =
                        "Mode aperçu : le courriel HTML s’ouvre dans un onglet. Aucun Outlook. Envoi réel = Web3Forms (clé à brancher).";
                } else {
                    hint.hidden = true;
                }
            }
            if (host) host.innerHTML = "";
            return;
        }

        if (!isSendConfigured() || cfg.provider !== "worker") {
            if (hint) {
                hint.hidden = false;
                hint.textContent =
                    "L’envoi Worker/Turnstile est en pause (Cloudflare). Voie actuelle : Web3Forms.";
            }
            return;
        }
        if (hint) hint.hidden = true;
        if (!host) return;

        host.setAttribute("data-sitekey", cfg.turnstileSiteKey);

        if (typeof window.turnstile !== "undefined") {
            try {
                turnstileWidgetId = window.turnstile.render(host, {
                    sitekey: cfg.turnstileSiteKey,
                    theme: "light"
                });
            } catch (e) {
                /* déjà rendu */
            }
            return;
        }

        var script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.onload = function () {
            try {
                turnstileWidgetId = window.turnstile.render(host, {
                    sitekey: cfg.turnstileSiteKey,
                    theme: "light"
                });
            } catch (e) {
                /* ignore */
            }
        };
        document.head.appendChild(script);
    }

    /* Upload binaire en flux vers R2 (Worker Free) — pas de base64 dans le JSON d’envoi. */
    function uploadOneAttachment(item, workerBase) {
        return fetch(workerBase + "/upload", {
            method: "POST",
            headers: {
                "Content-Type": item.type,
                "X-AFM-Filename": encodeURIComponent(item.name || "image"),
                "X-AFM-Size": String(item.size),
                "X-AFM-Session": attachSessionId
            },
            body: item.file
        }).then(function (res) {
            return res.json().then(function (json) {
                if (!res.ok || !json || json.ok !== true || !json.key) {
                    var msg =
                        (json && (json.error || json.message)) ||
                        "Échec du téléversement d’une image.";
                    throw new Error(msg);
                }
                return {
                    key: json.key,
                    filename: json.filename || item.name,
                    contentType: json.contentType || item.type,
                    size: typeof json.size === "number" ? json.size : item.size
                };
            });
        });
    }

    function uploadAllAttachments(workerBase) {
        var chain = Promise.resolve([]);
        attachments.forEach(function (item) {
            chain = chain.then(function (acc) {
                return uploadOneAttachment(item, workerBase).then(function (ref) {
                    acc.push(ref);
                    return acc;
                });
            });
        });
        return chain;
    }

    function sendViaWorker(data) {
        var cfg = getConfig();
        var base = cfg.workerUrl.replace(/\/$/, "");
        return uploadAllAttachments(base).then(function (files) {
            var payload = {
                needDescription: data.needDescription,
                serviceIds: data.serviceIds || [],
                productCodes: data.productCodes || [],
                technicalIds: data.technicalIds || [],
                categorie: data.categorie || "",
                demandeOriginale: data.demandeOriginale || "",
                catalogueServices: data.catalogueServices || [],
                selections: data.selections,
                featuresDescription: data.featuresDescription,
                timelineType: data.timelineType,
                budgetType: data.budgetType,
                clientName: data.clientName,
                clientEmail: data.clientEmail,
                clientCompany: data.clientCompany,
                clientPhone: data.clientPhone,
                clientPoste: data.clientPoste,
                clientSignal: data.clientSignal,
                attachments: files,
                attachSession: attachSessionId,
                turnstileToken: getTurnstileToken(),
                website: value("website")
            };

            return fetch(base + "/", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            }).then(function (res) {
                return res.json().then(function (json) {
                    return { status: res.status, json: json || {} };
                });
            });
        });
    }

    function sendViaWeb3Forms(data) {
        var cfg = getConfig();
        var mail = window.ArtisanSoumissionMail;
        var text = mail ? mail.buildText(data) : "";
        var phoneDigits = String(data.clientPhone || "").replace(/\D/g, "");
        if (phoneDigits.length === 10) phoneDigits = "1" + phoneDigits;
        var phoneIntl = "";
        if (phoneDigits.length === 11 && phoneDigits.charAt(0) === "1") {
            phoneIntl =
                "+1 " +
                phoneDigits.slice(1, 4) +
                "-" +
                phoneDigits.slice(4, 7) +
                "-" +
                phoneDigits.slice(7);
        }
        var signalRaw = String(data.clientSignal || "").trim();
        var signalUrl = signalRaw
            ? "https://signal.me/#u/" + encodeURIComponent(signalRaw.replace(/^@/, ""))
            : "";

        /* Web3Forms = texte seulement (pas de vrais <a href>).
           Champs séparés + valeurs « nues » pour que Gmail mobile les lie. */
        var payload = {
            access_key: cfg.web3formsAccessKey,
            subject: "Demande de projet — " + data.clientName,
            from_name: "Artisan FM",
            name: data.clientName,
            email: data.clientEmail,
            replyto: data.clientEmail,
            message: text,
            Telephone: phoneIntl || data.clientPhone || "—",
            botcheck: value("website")
        };
        if (signalUrl) {
            payload.Signal = signalUrl;
        }

        return fetch("https://api.web3forms.com/submit", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json"
            },
            body: JSON.stringify(payload)
        }).then(function (res) {
            return res.json().then(function (json) {
                return { status: res.status, json: json || {} };
            });
        });
    }

    function sendViaPreview(data) {
        var mail = window.ArtisanSoumissionMail;
        var html = mail ? mail.buildHtml(data) : "<p>Aperçu indisponible</p>";

        /* Aperçu HTML seulement — aucun mailto, aucun Outlook */
        try {
            var blob = new Blob([html], { type: "text/html;charset=utf-8" });
            var url = URL.createObjectURL(blob);
            var win = window.open(url, "_blank");
            if (!win) {
                return Promise.resolve({
                    status: 200,
                    json: {
                        ok: false,
                        error:
                            "Le navigateur a bloqué l’aperçu. Autorise les fenêtres pop-up, ou ouvre soumission/apercu-courriel.html"
                    }
                });
            }
            window.setTimeout(function () {
                try {
                    URL.revokeObjectURL(url);
                } catch (e) {
                    /* ignore */
                }
            }, 120000);
        } catch (e) {
            return Promise.resolve({
                status: 500,
                json: { ok: false, error: "Impossible d’ouvrir l’aperçu HTML." }
            });
        }

        return Promise.resolve({ status: 200, json: { ok: true, preview: true } });
    }

    function sendRequest(data) {
        var cfg = getConfig();
        if (cfg.provider === "preview") return sendViaPreview(data);
        if (cfg.provider === "web3forms") return sendViaWeb3Forms(data);
        return sendViaWorker(data);
    }

    function resultIsOk(result) {
        var j = result.json || {};
        if (j.ok === true || j.success === true) return true;
        if (String(j.message || "").toLowerCase().indexOf("success") !== -1) return true;
        return false;
    }

    function statsConsentAccepted() {
        try {
            return localStorage.getItem("afm_stats_consent") === "accepted";
        } catch (e) {
            return false;
        }
    }

    function analyticsTrialVisit() {
        try {
            if (window.AFM_ANALYTICS && typeof window.AFM_ANALYTICS.trialVisit === "function") {
                return window.AFM_ANALYTICS.trialVisit();
            }
            return sessionStorage.getItem("afm_essai") === "1";
        } catch (e) {
            return false;
        }
    }

    function localAnalyticsTrial() {
        return !!(window.AFM_ANALYTICS && typeof window.AFM_ANALYTICS.localTrial === "function" && window.AFM_ANALYTICS.localTrial());
    }

    /* Uniquement après un oui du Worker. Pas d’aperçu, pas de données du formulaire. */
    function leadDecision(cfg, result) {
        var body = (result && result.json) || {};
        if (!cfg || cfg.provider !== "worker" || body.preview === true) return { send: false, reason: "apercu" };
        if (!resultIsOk(result)) return { send: false, reason: "echec" };
        if (!statsConsentAccepted()) return { send: false, reason: "consentement" };
        if (analyticsTrialVisit()) return { send: false, reason: "essai" };
        return { send: true, reason: "ok" };
    }

    function trackConfirmedLead(cfg, result) {
        var decision = leadDecision(cfg, result);
        window.__AFM_LEAD_DECISIONS = window.__AFM_LEAD_DECISIONS || [];
        window.__AFM_LEAD_DECISIONS.push({
            send: decision.send,
            reason: decision.reason
        });
        if (!decision.send) return;
        if (localAnalyticsTrial()) {
            if (window.AFM_ANALYTICS && typeof window.AFM_ANALYTICS.track === "function") {
                window.AFM_ANALYTICS.track("generate_lead", {});
            }
            return;
        }
        if (typeof window.gtag !== "function") return;
        try {
            window.gtag("event", "generate_lead");
        } catch (e) {
            /* le formulaire reste indépendant d’Analytics */
        }
    }

    function localSimulationHost() {
        try {
            if (window.AFM_ANALYTICS && typeof window.AFM_ANALYTICS.localTrial === "function") {
                return window.AFM_ANALYTICS.localTrial();
            }
        } catch (e) {}
        return false;
    }

    window.AFM_SIMULATE_LEAD = function (scenario) {
        if (!localSimulationHost()) return null;
        var cfg = { provider: "worker" };
        var result = { status: 200, json: { ok: true } };
        if (scenario === "preview") result = { status: 200, json: { ok: true, preview: true } };
        if (scenario === "failure") result = { status: 500, json: { ok: false } };
        if (scenario === "preview-provider") cfg = { provider: "preview" };
        trackConfirmedLead(cfg, result);
        return (window.__AFM_LEAD_DECISIONS || []).slice();
    };

    on("submitBtn", "click", function () {
        if (submitting) return;

        var ok = true;
        ok = setError("clientName", value("clientName") ? "" : "Indiquez votre nom.") && ok;
        ok =
            setError(
                "clientEmail",
                emailOk(value("clientEmail")) ? "" : "Indiquez un courriel valide."
            ) && ok;
        ok =
            setError(
                "clientPhone",
                phoneOk(value("clientPhone"))
                    ? ""
                    : "Numéro incomplet : 10 chiffres, ou 11 avec l’indicatif 1."
            ) && ok;
        ok =
            setError(
                "clientPoste",
                posteOk(value("clientPoste"))
                    ? ""
                    : "Le poste doit contenir uniquement des chiffres (max. 8)."
            ) && ok;
        refreshContactStars();
        if (!ok) return;

        var btn = field("submitBtn");
        var err = field("submitError");
        var success = field("submitSuccess");
        var successText = field("submitSuccessText");
        if (err) err.textContent = "";
        if (success) {
            success.hidden = true;
            if (successText) successText.textContent = "";
        }
        if (formError) formError.textContent = "";

        if (attachmentsOverLimit()) {
            var overMsg = attachmentsOverLimitMessage();
            setAttachError(overMsg);
            if (err) err.textContent = overMsg;
            return;
        }

        if (!isSendConfigured()) {
            if (err) {
                err.textContent =
                    "L’envoi n’est pas configuré. Vos renseignements restent sur cette page.";
            }
            return;
        }

        var cfg = getConfig();
        if (cfg.provider === "worker" && !getTurnstileToken()) {
            if (err) {
                err.textContent = "Complétez la vérification anti-robot, puis réessayez.";
            }
            return;
        }

        var data = collectPayload();

        submitting = true;
        var leadTracked = false;
        if (btn) {
            btn.disabled = true;
            btn.textContent = attachments.length
                ? "Téléversement des images…"
                : "Envoi en cours…";
        }

        sendRequest(data)
            .then(function (result) {
                if (resultIsOk(result)) {
                    if (!leadTracked) {
                        leadTracked = true;
                        trackConfirmedLead(cfg, result);
                    }
                    if (success) {
                        success.hidden = false;
                        if (successText) {
                            if (cfg.provider === "preview") {
                                successText.textContent =
                                    "Aperçu HTML ouvert (pas d’envoi, pas d’Outlook). L’envoi réel demandera une clé Web3Forms.";
                            } else {
                                successText.innerHTML =
                                    '<strong class="submit-success__lead">Votre demande d’évaluation a bien été envoyée !</strong>' +
                                    '<span class="submit-success__body">Merci de votre confiance envers Artisan FM. Je prendrai le temps d’examiner votre projet avec attention et vous répondrai dans un délai maximal de deux jours ouvrables, généralement plus rapidement.</span>';
                            }
                        }
                    }
                    clearAttachments();
                    resetTurnstile();
                    return;
                }
                if (err) {
                    err.textContent =
                        (result.json && (result.json.error || result.json.message)) ||
                        "L’envoi a échoué. Vos renseignements sont conservés — réessayez.";
                }
                resetTurnstile();
            })
            .catch(function (e) {
                if (err) {
                    err.textContent =
                        (e && e.message) ||
                        "Impossible de joindre le serveur d’envoi. Vérifiez votre connexion, puis réessayez. Vos renseignements sont conservés.";
                }
                setAttachError((e && e.message) || "");
                resetTurnstile();
            })
            .then(function () {
                submitting = false;
                if (btn) {
                    btn.disabled = false;
                    btn.textContent = "Envoyer ma demande d’évaluation";
                }
            });
    });

    on("attachInput", "change", function (ev) {
        var input = ev.target;
        addAttachmentFiles(input && input.files);
        if (input) input.value = "";
    });

    (function bindAttachSummary() {
        var summary = field("attachSummary");
        if (!summary) return;
        summary.addEventListener("click", function () {
            showStep("stepNeeds");
            window.setTimeout(function () {
                var panel = field("attachPanel");
                if (panel && typeof panel.scrollIntoView === "function") {
                    panel.scrollIntoView({ block: "center", behavior: "smooth" });
                }
                var hit = document.querySelector(".attach-drop__hit");
                if (hit) {
                    try {
                        hit.focus();
                    } catch (e) {
                        /* ignore */
                    }
                }
            }, 120);
        });
    })();

    (function bindAttachDrop() {
        var drop = field("attachDrop");
        if (!drop) return;
        ["dragenter", "dragover"].forEach(function (type) {
            drop.addEventListener(type, function (ev) {
                ev.preventDefault();
                ev.stopPropagation();
                drop.classList.add("is-dragover");
            });
        });
        ["dragleave", "drop"].forEach(function (type) {
            drop.addEventListener(type, function (ev) {
                ev.preventDefault();
                ev.stopPropagation();
                drop.classList.remove("is-dragover");
            });
        });
        drop.addEventListener("drop", function (ev) {
            var dt = ev.dataTransfer;
            if (dt && dt.files && dt.files.length) {
                addAttachmentFiles(dt.files);
            }
        });
    })();

    (function initBillingDisclosure() {
        var details = field("conditions-facturation");
        if (!details || details.tagName !== "DETAILS") return;
        details.open = false;
    })();

    (function trackBillingDisclosureOpen() {
        var details = field("conditions-facturation");
        if (!details || details.tagName !== "DETAILS") return;
        var summary = details.querySelector("summary");
        var userToggle = false;

        function markUserToggle() {
            userToggle = true;
        }

        function pageUrlWithoutCatalogue() {
            try {
                return location.origin + location.pathname;
            } catch (e) {
                return "/soumission/";
            }
        }

        function referrerWithoutCatalogue() {
            try {
                if (!document.referrer) return "";
                var ref = new URL(document.referrer);
                return ref.origin + ref.pathname;
            } catch (e) {
                return "";
            }
        }

        function trackOpen() {
            if (!statsConsentAccepted()) return;
            if (window.__AFM_GA_DISABLED) return;
            if (window.AFM_ANALYTICS && typeof window.AFM_ANALYTICS.localTrial === "function" && window.AFM_ANALYTICS.localTrial()) return;
            if (typeof window.gtag !== "function") return;
            try {
                window.gtag("event", "conditions_facturation_ouvertes", {
                    page_location: pageUrlWithoutCatalogue(),
                    page_path: location.pathname,
                    page_referrer: referrerWithoutCatalogue()
                });
            } catch (e) {
                /* le formulaire reste indépendant d’Analytics */
            }
        }

        if (summary) {
            summary.addEventListener("click", markUserToggle);
            summary.addEventListener("keydown", function (event) {
                if (event.key === "Enter" || event.key === " " || event.key === "Spacebar") {
                    markUserToggle();
                }
            });
        }

        details.addEventListener("toggle", function () {
            var voluntary = userToggle;
            userToggle = false;
            if (!voluntary || !details.open) return;
            trackOpen();
        });
    })();

    renderAttachments();
    updateAttachSummary();

    if (window.AFM_CLEANUPS) {
        window.AFM_CLEANUPS.push(function () {
            clearAttachments();
        });
    }

    loadTurnstile();

    /* Exposé pour tests / futur branchement d’envoi */
    window.ArtisanSoumission = {
        collectPayload: collectPayload,
        composedNeed: composedNeed,
        catalogueItems: function () { return catalogueItems.slice(); },
        gatherSelections: gatherSelections,
        isSendConfigured: isSendConfigured
    };
})();
