(() => {
  "use strict";
  const tg = window.Telegram && window.Telegram.WebApp;
  const BOT_USERNAME = "Hesamm_vpnbot";
  const ALLOWED_PRICES = new Set([50000, 100000, 250000, 350000]);

  if (tg) {
    try {
      tg.ready();
      tg.expand();
      tg.setHeaderColor("#080611");
      tg.setBackgroundColor("#080611");
      if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
    } catch (error) { console.debug("Telegram WebApp UI setup skipped", error); }
  }

  function toast(message) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove("show"), 2800);
  }

  function openBotAction(action) {
    const allowed = new Set(["account", "wallet", "support", "shop"]);
    let payload = "";
    if (typeof action === "string" && allowed.has(action)) {
      payload = action;
    } else if (action && action.action === "buy_plan") {
      const price = Number(action.price);
      if (!ALLOWED_PRICES.has(price)) return toast("پلن انتخاب‌شده معتبر نیست.");
      payload = `buy_${price}`;
    } else {
      return toast("درخواست معتبر نیست.");
    }
    const url = `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(payload)}`;
    try {
      if (tg && typeof tg.openTelegramLink === "function") tg.openTelegramLink(url);
      else window.location.href = url;
    } catch (error) {
      console.error("Telegram deep link failed", error);
      window.location.href = url;
    }
  }

  window.sendAction = openBotAction;
  window.choosePlan = price => openBotAction({ action: "buy_plan", price });
  window.scrollToPlans = () => document.getElementById("plans")?.scrollIntoView({ behavior: "smooth", block: "start" });
  window.goHome = () => window.scrollTo({ top: 0, behavior: "smooth" });

  // Make the selected tab reflect the last navigation action.
  document.querySelectorAll(".bottom-nav button").forEach(button => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".bottom-nav button").forEach(item => item.classList.remove("active"));
      button.classList.add("active");
    });
  });
})();
