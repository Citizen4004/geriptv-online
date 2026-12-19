(function () {
  "use strict";

  // Unified Standard/Premium + 1–5 Device switcher updating the 4 plan cards in place
  document.querySelectorAll("[data-pricing-root]").forEach(function (root) {
    var planBtns = root.querySelectorAll("[data-plan-tab]");
    var deviceBtns = root.querySelectorAll("[data-device-tab]");
    var panels = root.querySelectorAll("[data-plan-panel]");
    var brand = root.getAttribute("data-brand") || "GERIPTV";
    var waDigits = root.getAttribute("data-wa-digits") || "12097559199";
    var isEn = root.getAttribute("data-lang") === "en";

    var state = {
      plan: "standard",
      devices: 1,
    };

    function formatMoney(val) {
      return "$" + Number(val).toFixed(2);
    }

    function buildWaOrder(durationEn, planName, devices) {
      var devLabel = devices === 1 ? "1 Device" : devices + " Devices";
      var msg =
        "Hello " +
        brand +
        " 👋\nI would like to subscribe to your " +
        durationEn +
        " " +
        planName +
        " plan (" +
        devLabel +
        ").";
      return "https://wa.me/" + waDigits + "?text=" + encodeURIComponent(msg);
    }

    function render() {
      planBtns.forEach(function (btn) {
        var active = btn.getAttribute("data-plan-tab") === state.plan;
        btn.setAttribute("aria-selected", String(active));
        btn.setAttribute("tabindex", active ? "0" : "-1");
      });

      deviceBtns.forEach(function (btn) {
        var active = Number(btn.getAttribute("data-device-tab")) === state.devices;
        btn.setAttribute("aria-pressed", String(active));
        btn.classList.toggle("is-active", active);
      });

      var devTextDe = state.devices === 1 ? "1 Gerät" : state.devices + " Geräte";
      var devTextEn = state.devices === 1 ? "1 Device" : state.devices + " Devices";
      var devText = isEn ? devTextEn : devTextDe;

      panels.forEach(function (panel) {
        var planId = panel.getAttribute("data-plan-panel");
        var isActive = planId === state.plan;
        panel.hidden = !isActive;

        panel.querySelectorAll("[data-price-card]").forEach(function (card) {
          var prices = JSON.parse(card.getAttribute("data-prices") || "[]");
          var months = Number(card.getAttribute("data-months") || 1);
          var durationEn = card.getAttribute("data-duration-en") || "1 Month";
          var planName = card.getAttribute("data-plan-name") || "Standard";
          var price = prices[state.devices - 1];
          if (typeof price !== "number") return;

          var amountEl = card.querySelector("[data-price-amount]");
          if (amountEl) amountEl.textContent = formatMoney(price);

          var subEl = card.querySelector("[data-price-sub]");
          if (subEl) {
            if (months > 1) {
              var perMo = formatMoney(price / months);
              subEl.textContent = isEn
                ? perMo + "/mo equivalent · " + devText
                : "Umgerechnet " + perMo + "/mo · " + devText;
            } else {
              subEl.textContent = isEn
                ? devText + " · Entry plan"
                : devText + " · Einstiegstarif";
            }
          }

          var waBtn = card.querySelector("[data-wa-order]");
          if (waBtn) {
            waBtn.href = buildWaOrder(durationEn, planName, state.devices);
          }
        });
      });
    }

    planBtns.forEach(function (btn, idx) {
      btn.addEventListener("click", function () {
        state.plan = btn.getAttribute("data-plan-tab");
        render();
      });
      btn.addEventListener("keydown", function (ev) {
        if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") {
          ev.preventDefault();
          var nextIdx = (idx + 1) % planBtns.length;
          planBtns[nextIdx].focus();
          state.plan = planBtns[nextIdx].getAttribute("data-plan-tab");
          render();
        }
      });
    });

    deviceBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.devices = Number(btn.getAttribute("data-device-tab"));
        render();
      });
    });

    render();
  });

  // Blog live search (client-side enhancement; all posts remain statically linked)
  var searchInput = document.querySelector("[data-blog-search]");
  var blogCards = Array.prototype.slice.call(document.querySelectorAll("[data-blog-card]"));
  var countEl = document.querySelector("[data-blog-count]");
  if (searchInput && blogCards.length) {
    searchInput.addEventListener("input", function () {
      var q = searchInput.value.trim().toLowerCase();
      var visible = 0;
      blogCards.forEach(function (card) {
        var hay = (card.getAttribute("data-search") || "").toLowerCase();
        var show = !q || hay.indexOf(q) !== -1;
        card.hidden = !show;
        if (show) visible++;
      });
      if (countEl) {
        countEl.textContent = visible + " Beiträge angezeigt";
      }
    });
  }
})();
