(() => {
  "use strict";
  // Set this to the public HTTPS URL of the Python service when hosting the UI separately.
  const API_BASE = window.HESVPN_API_BASE || "";
  const $ = (selector, root = document) => root.querySelector(selector);
  let plans = [], lastOrderId = null, payment = {};
  const toast = message => { const el = $("#toast"); el.textContent = message; el.classList.add("show"); clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove("show"), 3000); };
  const money = n => new Intl.NumberFormat("fa-IR").format(n) + " تومان";
  async function api(path, options = {}) {
    const response = await fetch(`${API_BASE}${path}`, { ...options, headers: { "Content-Type": "application/json", ...(options.headers || {}) } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.ok === false) throw new Error(data.error || "ارتباط با سرور برقرار نشد.");
    return data;
  }
  function renderPlans() {
    const grid = $("#plansGrid");
    grid.innerHTML = plans.map((p, i) => `<article class="plan-card ${i === 2 ? "featured" : ""}">
      ${i === 2 ? '<span class="ribbon">پیشنهاد ویژه</span>' : ""}<div class="plan-top"><span class="symbol">${["◈", "✧", "✦", "∞"][i] || "◈"}</span><span class="tag">${["STARTER", "POPULAR", "BEST VALUE", "UNLIMITED"][i] || "VIP"}</span></div>
      <h3>${p.volume}</h3><p>${["برای استفاده سبک و روزمره", "تعادل عالی برای مصرف روزانه", "برای استفاده سنگین‌تر و مداوم", "برای مصرف بدون دغدغه حجم"][i] || "سرویس اختصاصی HESVPN"}</p>
      <div class="price">${money(p.price)}</div><div class="meta"><span>اعتبار</span><b>${p.days} روز</b></div><button class="plan-btn" data-plan="${p.price}">انتخاب این پلن <span>←</span></button></article>`).join("");
    grid.querySelectorAll("[data-plan]").forEach(button => button.addEventListener("click", () => openCheckout(Number(button.dataset.plan))));
  }
  function openCheckout(price) {
    const plan = plans.find(p => p.price === price); if (!plan) return;
    const form = $("#checkoutForm"); form.reset(); form.elements.price.value = price;
    $("#checkoutTitle").textContent = plan.name; $("#checkoutPrice").textContent = money(price);
    $("#checkout").showModal();
  }
  async function submitForm(form, path, submitButton) {
    const buttonText = submitButton.textContent; submitButton.disabled = true; submitButton.textContent = "در حال ارسال…";
    try { return await api(path, { method: "POST", body: JSON.stringify(Object.fromEntries(new FormData(form).entries())) }); }
    finally { submitButton.disabled = false; submitButton.textContent = buttonText; }
  }
  $("#checkoutForm").addEventListener("submit", async event => {
    event.preventDefault(); const form = event.currentTarget;
    try {
      const data = await submitForm(form, "/api/orders", $("button[type=submit]", form));
      lastOrderId = data.order_id; $("#checkout").close();
      $("#resultText").textContent = `شماره سفارش شما ${new Intl.NumberFormat("fa-IR").format(lastOrderId)} است. این شماره را برای پیگیری نزد خود نگه دارید.`;
      $("#paymentInfo").innerHTML = payment.card_number ? `<b>اطلاعات کارت به کارت</b><strong>${payment.card_number}</strong><span>به نام: ${payment.card_holder || ""}</span><small>پس از واریز، تیم فروش از طریق شماره تماس ثبت‌شده با شما هماهنگ می‌کند.</small>` : `<small>اطلاعات پرداخت پس از هماهنگی با پشتیبانی ارائه می‌شود.</small>`;
      $("#result").showModal();
    } catch (error) { toast(error.message); }
  });
  $("#supportForm").addEventListener("submit", async event => {
    event.preventDefault(); const form = event.currentTarget;
    try { const data = await submitForm(form, "/api/tickets", $("button[type=submit]", form)); form.reset(); toast(`درخواست پشتیبانی با شماره ${data.ticket_id} ثبت شد.`); }
    catch (error) { toast(error.message); }
  });
  $("#copyOrder").addEventListener("click", async () => { if (!lastOrderId) return; try { await navigator.clipboard.writeText(String(lastOrderId)); toast("شماره سفارش کپی شد."); } catch { toast(`شماره سفارش: ${lastOrderId}`); } });
  $("#closeCheckout").addEventListener("click", () => $("#checkout").close());
  $("#doneResult").addEventListener("click", () => $("#result").close());
  document.querySelectorAll("[data-scroll]").forEach(button => button.addEventListener("click", () => { const target = button.dataset.scroll; document.getElementById(target)?.scrollIntoView({ behavior: "smooth" }); document.querySelectorAll(".bottom-nav button").forEach(b => b.classList.toggle("active", b === button)); }));
  api("/api/plans").then(data => { plans = data.plans || []; payment = data.payment || {}; renderPlans(); }).catch(error => { $("#plansGrid").innerHTML = `<p class="error">${error.message} برای مشاهده پلن‌ها، اتصال سرور فروشگاه را بررسی کنید.</p>`; });
})();
