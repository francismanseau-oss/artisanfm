(function () {
    var container = document.querySelector(".service-accordion");
    if (!container) return;

    var triggers = Array.prototype.slice.call(container.querySelectorAll(".service-card__trigger"));

    function setExpanded(trigger, open) {
        var panelId = trigger.getAttribute("aria-controls");
        var panel = panelId ? document.getElementById(panelId) : null;
        var card = trigger.closest(".service-card");
        trigger.setAttribute("aria-expanded", open ? "true" : "false");
        if (panel) {
            if (open) {
                panel.removeAttribute("hidden");
            } else {
                panel.setAttribute("hidden", "until-found");
            }
        }
        if (card) card.classList.toggle("is-open", open);
    }

    function openOnly(targetTrigger) {
        triggers.forEach(function (t) {
            setExpanded(t, t === targetTrigger);
        });
    }

    triggers.forEach(function (trigger, idx) {
        var panelId = trigger.getAttribute("aria-controls");
        var panel = panelId ? document.getElementById(panelId) : null;

        if (panel) {
            panel.addEventListener("beforematch", function () {
                openOnly(trigger);
            });
        }

        trigger.addEventListener("click", function () {
            var isOpen = trigger.getAttribute("aria-expanded") === "true";
            if (isOpen) {
                setExpanded(trigger, false);
            } else {
                openOnly(trigger);
            }
        });

        trigger.addEventListener("keydown", function (e) {
            var next = null;
            if (e.key === "ArrowDown") {
                next = triggers[(idx + 1) % triggers.length];
            } else if (e.key === "ArrowUp") {
                next = triggers[(idx - 1 + triggers.length) % triggers.length];
            } else if (e.key === "Home") {
                next = triggers[0];
            } else if (e.key === "End") {
                next = triggers[triggers.length - 1];
            }
            if (next) {
                e.preventDefault();
                next.focus();
            }
        });
    });

    function openFromHash() {
        var hash = (window.location.hash || "").replace(/^#/, "");
        if (!hash) return;
        var card = document.getElementById(hash);
        if (!card || !card.classList.contains("service-card")) return;
        var trigger = card.querySelector(".service-card__trigger");
        if (trigger) openOnly(trigger);
    }

    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    if (window.AFM_CLEANUPS) {
        window.AFM_CLEANUPS.push(function () {
            window.removeEventListener("hashchange", openFromHash);
        });
    }
})();
