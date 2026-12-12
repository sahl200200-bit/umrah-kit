// فحص ما قبل النشر + تجهيز SEO بعد اختيار النطاق
// التشغيل من مجلد الموقع:  node tools/check.mjs
// يطبع كل خانة ناقصة، ويبحث عن روابط تجريبية، وإن كان SITE.url مملوءًا
// يكتب الروابط الكاملة (canonical / og) وملفي sitemap.xml وrobots.txt.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const ctx = {};
vm.runInNewContext(fs.readFileSync(path.join(root, "config.js"), "utf8") +
  "\n;Object.assign(this,{SITE,SHOP,COMPANY,PLAYLIST,TOPICS,VIDEOS,OFFICIAL,UPDATES,APPENDIX});", ctx);
const {SITE, SHOP, COMPANY, TOPICS, OFFICIAL, UPDATES, APPENDIX} = ctx;

const blockers = [], warnings = [];
const need = (cond, msg, list = blockers) => { if (!cond) list.push(msg); };

need(SITE.url, "رابط الموقع النهائي (SITE.url)");
need(SHOP.whatsapp, "رقم الواتساب");
need(SHOP.groupLink, "رابط جروب الواتساب");
for (const [k, n] of Object.entries({kit: "الحقيبة", book: "الكتاب", notebook: "المفكرة", pocket: "دليل الجيب"})) need(SHOP.prices[k], "سعر " + n);
need(SHOP.shipping, "طريقة الشحن");
need(SHOP.deliveryTime, "مدة التوصيل");
need(SHOP.payment, "طريقة الدفع");
need(SHOP.returnPolicy, "سياسة الاستبدال/الاسترجاع", warnings);
need(SHOP.earlyOffer, "العرض المبكر (اختياري)", warnings);
need(SHOP.authorPhoto, "صورة المؤلف (اختياري)", warnings);
need(COMPANY.logoMethod, "الشركات: طريقة إرسال الشعار");
for (const p of COMPANY.packages) for (const [k, n] of Object.entries({minQty: "الحد الأدنى", tiers: "الأسعار", leadTime: "مدة التنفيذ", customCost: "تكلفة التخصيص"})) need(p[k], `الشركات: ${n} (${p.name})`);
for (const t of TOPICS) need(t.videos.length || t.go, `فيديو أو رابط للموضوع: ${t.title} (/${t.slug})`, warnings);
need(APPENDIX.contact || SHOP.whatsapp, "وسيلة التواصل في الملحق");
const days = (Date.now() - new Date(OFFICIAL.checked)) / 864e5;
need(days < 120, `آخر تحقق من المصادر الرسمية كان ${OFFICIAL.checked} — أعد التحقق قبل الموسم`);
for (const u of UPDATES) need(u.source || u.t === "صدور الملحق الرقمي", `تحديث بلا مصدر: ${u.t}`, warnings);

// روابط تجريبية داخل الملفات
const walk = d => fs.readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? (e.name === "tools" ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]);
const files = walk(root).filter(f => /\.(html|js)$/.test(f));
for (const f of files) {
  const s = fs.readFileSync(f, "utf8");
  for (const bad of ["example.com", "VIDEO_ID", "lorem", "TODO"]) if (s.includes(bad) && !f.endsWith("config.js")) blockers.push(`«${bad}» في ${path.relative(root, f)}`);
}

// SEO بعد اختيار النطاق
if (SITE.url) {
  const base = SITE.url.replace(/\/+$/, "");
  const fix = (rel, pagePath) => {
    const f = path.join(root, rel); let s = fs.readFileSync(f, "utf8");
    s = s.replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${base}${pagePath}">`)
         .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${base}${pagePath}">`)
         .replace(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${base}/img/og-share.jpg">`)
         .replace(/"image":"[^"]*"/, `"image":"${base}/img/og-share.jpg"`);
    fs.writeFileSync(f, s);
  };
  fix("index.html", "/"); fix("mulhaq/index.html", "/mulhaq/");
  const today = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(path.join(root, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${base}/</loc><lastmod>${today}</lastmod></url>\n  <url><loc>${base}/mulhaq/</loc><lastmod>${today}</lastmod></url>\n</urlset>\n`);
  fs.writeFileSync(path.join(root, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
  console.log("✓ كُتبت روابط SEO الكاملة وsitemap.xml وrobots.txt لـ " + base);
}

console.log(blockers.length ? `\n✗ يمنع النشر (${blockers.length}):\n- ` + blockers.join("\n- ") : "\n✓ لا شيء يمنع النشر");
if (warnings.length) console.log(`\n! يُستحسن قبل الإطلاق (${warnings.length}):\n- ` + warnings.join("\n- "));
process.exitCode = blockers.length ? 1 : 0;
