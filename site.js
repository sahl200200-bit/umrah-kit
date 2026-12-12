/* أدوات مشتركة — لا تحتاج تعديلًا. البيانات كلها في config.js */
const U = (() => {
  const q = new URLSearchParams(location.search);
  const owner = location.protocol === "file:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || q.has("owner");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const safe = u => /^https?:\/\//i.test(u || "") ? esc(u) : "#";
  const AR = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  const fmt = d => { if (!d) return ""; const [y,m,dd] = d.split("-").map(Number); return new Date(y, m-1, dd||1).toLocaleDateString("ar-EG", {year:"numeric", month:"long", day: dd ? "numeric" : undefined}); };

  // مصدر الزيارة: ?src=gift أو ?utm_source=tiktok … يُحفظ ويُضاف لرسالة الواتساب
  const SRC_NAMES = {gift:"هدية العمرة في صفحة", quiz:"مسابقة رمضان", qr:"كود الكتاب", book:"كود الكتاب", tiktok:"تيك توك", facebook:"فيسبوك", fb:"فيسبوك", youtube:"يوتيوب", yt:"يوتيوب", instagram:"إنستجرام", ig:"إنستجرام", whatsapp:"واتساب", telegram:"تيليجرام", company:"عرض الشركات", mulhaq:"الملحق الرقمي"};
  let src = q.get("src") || q.get("utm_source") || "";
  try { if (src) sessionStorage.setItem("src", src); else src = sessionStorage.getItem("src") || ""; } catch (e) {}
  const srcLabel = src ? (SRC_NAMES[src.toLowerCase()] || src) : "";

  const wa = () => (typeof SHOP !== "undefined" && SHOP.whatsapp) ? SHOP.whatsapp.replace(/\D/g, "") : "";
  const waLink = msg => wa() ? "https://wa.me/" + wa() + "?text=" + encodeURIComponent(msg + (srcLabel ? "\n(عرفتكم من: " + srcLabel + ")" : "")) : "";

  // شريط التذكير لصاحب الموقع فقط
  function ownerBanner(missing) {
    if (!owner || !missing.length) return;
    const d = document.createElement("div");
    d.setAttribute("role", "status");
    d.style.cssText = "position:sticky;top:0;z-index:99;background:#fff3cd;color:#5c4400;border-bottom:2px solid #e0b84d;padding:10px 18px;font:15px/1.6 'IBM Plex Sans Arabic',sans-serif;text-align:center";
    d.textContent = "تذكير لصاحب الموقع فقط (لا يراه الزوار): ينقص في config.js ← " + [...new Set(missing)].join("، ");
    document.body.prepend(d);
  }

  // إحصاءات اختيارية (GoatCounter) إن وُضع الكود في SITE.analytics
  if (typeof SITE !== "undefined" && /^[a-z0-9-]+$/i.test(SITE.analytics || "") && !owner) {
    const s = document.createElement("script");
    s.async = true; s.src = "https://gc.zgo.at/count.js";
    s.dataset.goatcounter = "https://" + SITE.analytics + ".goatcounter.com/count";
    document.head.appendChild(s);
  }
  return {owner, esc, safe, AR, fmt, src, srcLabel, wa, waLink, ownerBanner};
})();
