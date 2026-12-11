/**
 * Artisan FM — lecture de la politique sans quitter le formulaire (dialog + iframe).
 * Le formulaire et l’input file restent montés dans le document parent.
 */
(function () {
  "use strict";

  var DIALOG_ID = "afm-privacy-reader";
  var lastFocus = null;

  function ensureDialog() {
    var existing = document.getElementById(DIALOG_ID);
    if (existing) return existing;

    var dialog = document.createElement("dialog");
    dialog.id = DIALOG_ID;
    dialog.className = "afm-privacy-reader";
    dialog.setAttribute("aria-labelledby", "afm-privacy-reader-title");
    dialog.innerHTML =
      '<div class="afm-privacy-reader__chrome">' +
      '<p id="afm-privacy-reader-title" class="afm-privacy-reader__title">Politique de confidentialité</p>' +
      '<button type="button" class="afm-privacy-reader__close" data-afm-privacy-close>Fermer</button>' +
      "</div>" +
      '<iframe class="afm-privacy-reader__frame" title="Politique de confidentialité Artisan FM" src="about:blank" scrolling="yes"></iframe>';

    document.body.appendChild(dialog);

    dialog.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-afm-privacy-close]");
      if (btn) {
        closeReader();
      }
    });

    dialog.addEventListener("cancel", function (event) {
      event.preventDefault();
      closeReader();
    });

    return dialog;
  }

  function openReader(event) {
    if (event) event.preventDefault();
    var opener =
      event && event.target && event.target.closest
        ? event.target.closest("[data-afm-privacy-open]")
        : null;
    lastFocus = opener || document.activeElement;
    var dialog = ensureDialog();
    var frame = dialog.querySelector("iframe");
    if (frame) {
      frame.src =
        "/politique-confidentialite/?from=evaluation&vue=lecture&v=privacy-zoom-4";
    }
    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
    var closeBtn = dialog.querySelector("[data-afm-privacy-close]");
    if (closeBtn) {
      try {
        closeBtn.focus();
      } catch (e) {
        /* ignore */
      }
    }
    document.body.classList.add("afm-privacy-reader-open");
  }

  function closeReader() {
    var dialog = document.getElementById(DIALOG_ID);
    if (!dialog) return;
    if (typeof dialog.close === "function") {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
    }
    document.body.classList.remove("afm-privacy-reader-open");
    var frame = dialog.querySelector("iframe");
    if (frame) frame.src = "about:blank";
    var restore = lastFocus;
    if (restore && typeof restore.focus === "function") {
      var focusBack = function () {
        try {
          restore.focus();
        } catch (e) {
          /* ignore */
        }
      };
      focusBack();
      if (typeof window.requestAnimationFrame === "function") {
        window.requestAnimationFrame(focusBack);
      } else {
        window.setTimeout(focusBack, 0);
      }
    }
  }

  function onMessage(event) {
    if (event.origin !== window.location.origin) return;
    if (!event.data || event.data.type !== "afm-privacy-close") return;
    closeReader();
  }

  function bind() {
    document.addEventListener("click", function (event) {
      var link = event.target.closest("[data-afm-privacy-open]");
      if (!link) return;
      openReader(event);
    });
    window.addEventListener("message", onMessage);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bind);
  } else {
    bind();
  }
})();
