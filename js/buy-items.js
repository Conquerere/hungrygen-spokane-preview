/**
 * Buy-an-item widgets for the New Building Fund.
 *
 * Add future items to HG_BUY_ITEMS (name, unit price, max, giving URL).
 * In the HTML, drop in a .buy-item root with data-item set to the item id.
 * See docs/buy-items.md.
 */
window.HG_BUY_ITEMS = window.HG_BUY_ITEMS || [
  {
    id: "seat",
    name: "Seat",
    plural: "seats",
    unitPrice: 200,
    max: 400,
    givingUrl: "https://hungrygenspokane.churchcenter.com/giving/to/generosity-sunday"
  }
];

(function () {
  "use strict";

  var ITEMS = window.HG_BUY_ITEMS || [];

  function getItem(id) {
    for (var i = 0; i < ITEMS.length; i += 1) {
      if (ITEMS[i].id === id) return ITEMS[i];
    }
    return null;
  }

  function money(n) {
    return "$" + Number(n).toLocaleString("en-US");
  }

  function clampQty(raw, min, max) {
    if (raw === "" || raw === null || typeof raw === "undefined") return min;
    var n = parseInt(String(raw), 10);
    if (!isFinite(n)) return min;
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  function givingUrl(base, amount) {
    try {
      var u = new URL(base, window.location.href);
      u.searchParams.set("default_amount", String(amount));
      return u.toString();
    } catch (err) {
      var sep = base.indexOf("?") === -1 ? "?" : "&";
      return base + sep + "default_amount=" + encodeURIComponent(String(amount));
    }
  }

  function totalText(item, qty) {
    var word = qty === 1 ? String(item.name).toLowerCase() : item.plural;
    return qty + " " + word + " = " + money(qty * item.unitPrice);
  }

  function initWidget(root, item) {
    var enhanced = root.querySelector(".buy-item__enhanced");
    var fallback = root.querySelector(".buy-item__fallback");
    var input = root.querySelector(".buy-item__input");
    var dec = root.querySelector("[data-buy-dec]");
    var inc = root.querySelector("[data-buy-inc]");
    var total = root.querySelector("[data-buy-total]");
    var cta = root.querySelector("[data-buy-cta]");
    if (!enhanced || !input || !total || !cta) return;

    var min = 1;
    var max = item.max;

    function setQty(raw) {
      var qty = clampQty(raw, min, max);
      if (input.value !== String(qty)) input.value = String(qty);
      total.textContent = totalText(item, qty);
      cta.setAttribute("href", givingUrl(item.givingUrl, qty * item.unitPrice));
      if (dec) dec.disabled = qty <= min;
      if (inc) inc.disabled = qty >= max;
    }

    if (dec) {
      dec.addEventListener("click", function () {
        setQty((parseInt(input.value, 10) || min) - 1);
      });
    }
    if (inc) {
      inc.addEventListener("click", function () {
        setQty((parseInt(input.value, 10) || min) + 1);
      });
    }
    input.addEventListener("input", function () {
      setQty(input.value);
    });
    input.addEventListener("change", function () {
      setQty(input.value);
    });
    input.addEventListener("blur", function () {
      setQty(input.value);
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setQty((parseInt(input.value, 10) || min) + 1);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setQty((parseInt(input.value, 10) || min) - 1);
      } else if (e.key === "Enter") {
        e.preventDefault();
        cta.click();
      }
    });

    setQty(input.value || min);
    if (fallback) fallback.hidden = true;
    enhanced.hidden = false;
    root.classList.add("is-ready");
  }

  function init() {
    var nodes = document.querySelectorAll(".buy-item[data-item]");
    for (var i = 0; i < nodes.length; i += 1) {
      var item = getItem(nodes[i].getAttribute("data-item"));
      if (item) initWidget(nodes[i], item);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
