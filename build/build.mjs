import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.cwd());
const DATA_DIR = path.join(ROOT, "_data");
const site = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "site.json"), "utf8"));
const categories = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "categories.json"), "utf8"));
const pages = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "pages.json"), "utf8"));
const pagesEn = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "pages-en.json"), "utf8"));
const refData = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "ref-sections.json"), "utf8"));
const refDataEn = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "ref-sections-en.json"), "utf8"));

const navEn = [
  { label: "Home", href: "/en/" },
  { label: "Live TV", href: "/en/live-tv/" },
  { label: "Movies", href: "/en/movies/" },
  { label: "Series", href: "/en/series/" },
  { label: "Sports", href: "/en/sports/" },
  { label: "Plans", href: "/en/pakete/" },
  { label: "Devices", href: "/en/geraete/" },
  { label: "Services", href: "/en/services/" },
  { label: "Blog", href: "/en/blog/" },
  { label: "FAQ", href: "/en/faq/" },
  { label: "About", href: "/en/ueber-uns/" },
  { label: "Contact", href: "/en/kontakt/" },
];

const postsDir = path.join(DATA_DIR, "posts");
const allPostFiles = fs.existsSync(postsDir)
  ? fs.readdirSync(postsDir).filter((f) => f.endsWith(".json")).sort()
  : [];

const posts = [];
for (const file of allPostFiles) {
  const arr = JSON.parse(fs.readFileSync(path.join(postsDir, file), "utf8"));
  for (const p of arr) posts.push(p);
}

const catMap = new Map(categories.map((c) => [c.slug, c]));

const esc = (s = "") =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const fmtUsd = (n) => "$" + Number(n).toFixed(2);
const waLink = (message) =>
  `https://wa.me/${site.whatsappDigits}?text=${encodeURIComponent(message)}`;

const WA_TRIAL = waLink(site.whatsappMessages.trial);
const WA_GENERAL = waLink(site.whatsappMessages.general);
const waOrder = (durationEn, planName, devices) => {
  const devLabel = devices === 1 ? "1 Device" : `${devices} Devices`;
  const msg = `Hello ${site.brand} 👋\nI would like to subscribe to your ${durationEn} ${planName} plan (${devLabel}).`;
  return waLink(msg);
};

function stripTags(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function wordCount(html) {
  const txt = stripTags(html);
  return txt ? txt.split(/\s+/).length : 0;
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function addResponsiveSrcset(html) {
  const map = {
    "/assets/ref/images/geriptv-slider-new-1.webp": [960, 3840, "100vw"],
    "/assets/ref/images/geriptv-slider-new-2.webp": [960, 3840, "100vw"],
    "/assets/ref/images/geriptv-slider-new-3.webp": [960, 3840, "100vw"],
    "/assets/ref/images/geriptv-slider-new-4.webp": [960, 3840, "100vw"],
    "/assets/ref/images/geriptv-slider-new-5.webp": [960, 3840, "100vw"],
    "/assets/ref/images/geriptv-slider-new-6.webp": [960, 3840, "100vw"],
    "/assets/ref/images/geriptv-slider-new-7.webp": [960, 3840, "100vw"],
    "/assets/ref/images/geriptv-slider-new-8.webp": [960, 3840, "100vw"],
    "/assets/ref/images/geriptv-device-experience.webp": [960, 2560, "(max-width: 768px) 100vw, 55vw"],
    "/assets/ref/images/geriptv-devices-photo.webp": [960, 2560, "(max-width: 768px) 100vw, 55vw"],
    "/assets/ref/images/geriptv-germany-block.webp": [960, 2560, "(max-width: 768px) 100vw, 55vw"],
    "/assets/ref/images/category-cinema.webp": [800, 2400, "(max-width: 768px) 100vw, 33vw"],
    "/assets/ref/images/category-germany.webp": [800, 2400, "(max-width: 768px) 100vw, 33vw"],
    "/assets/ref/images/category-sport.webp": [800, 2400, "(max-width: 768px) 100vw, 33vw"],
  };
  return html.replace(/<img\b([^>]*?)src="(\/assets\/ref\/images\/[^"]+\.webp)"([^>]*)>/gi, (full, pre, src, post) => {
    if (!map[src] || /srcset=/i.test(full)) return full;
    const [mw, dw, sizes] = map[src];
    const mob = src.replace(/\.webp$/, "-mob.webp");
    return `<img${pre}src="${src}" srcset="${mob} ${mw}w, ${src} ${dw}w" sizes="${sizes}"${post}>`;
  });
}

function withTrailingSlash(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return rawUrl;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed === "/") return "/";
  if (/^(#|mailto:|tel:|data:|javascript:|whatsapp:|\?)/i.test(trimmed)) return trimmed;

  const domainPrefix = site.domain.replace(/\/+$/, "");
  let origin = "";
  let rest = trimmed;
  if (/^https?:\/\//i.test(trimmed)) {
    if (trimmed === domainPrefix) return `${domainPrefix}/`;
    if (
      trimmed.startsWith(`${domainPrefix}/`) ||
      trimmed.startsWith(`${domainPrefix}?`) ||
      trimmed.startsWith(`${domainPrefix}#`)
    ) {
      origin = domainPrefix;
      rest = trimmed.slice(domainPrefix.length) || "/";
    } else {
      return trimmed;
    }
  } else if (trimmed.startsWith("//")) {
    return trimmed;
  }

  const match = rest.match(/^([^?#]*)(.*)$/);
  let pathname = match ? match[1] : rest;
  const suffix = match ? match[2] : "";

  if (!pathname) return `${origin}/${suffix}`;
  if (!pathname.startsWith("/")) pathname = `/${pathname}`;
  pathname = pathname.replace(/\/{2,}/g, "/");

  if (pathname === "/") return `${origin}/${suffix}`;
  if (/\.[a-z0-9]+$/i.test(pathname)) return `${origin}${pathname}${suffix}`;
  if (!pathname.endsWith("/")) pathname = `${pathname}/`;
  return `${origin}${pathname}${suffix}`;
}

function normalizeInternalHrefs(html) {
  return html.replace(/\bhref="([^"]+)"/gi, (full, href) => {
    if (/^(https?:\/\/|\/\/|#|mailto:|tel:|data:|javascript:|whatsapp:|\?)/i.test(href)) {
      if (href.startsWith(site.domain)) {
        return `href="${withTrailingSlash(href)}"`;
      }
      return full;
    }
    return `href="${withTrailingSlash(href)}"`;
  });
}

function writeHtml(relPath, content) {
  const full = path.join(ROOT, relPath);
  ensureDir(path.dirname(full));
  fs.writeFileSync(full, normalizeInternalHrefs(addResponsiveSrcset(content)), "utf8");
}

function canonicalUrl(urlPath) {
  const normalized = withTrailingSlash(urlPath);
  if (/^https?:\/\//i.test(normalized)) return normalized;
  return `${site.domain.replace(/\/+$/, "")}${normalized}`;
}

function buildOrgSchema() {
  return {
    "@type": "Organization",
    "@id": `${site.domain}/#organization`,
    name: site.brand,
    url: `${site.domain}/`,
    logo: {
      "@type": "ImageObject",
      url: `${site.domain}/assets/ref/images/ger-iptv-logo-v2.webp`,
    },
    email: site.email,
    telephone: site.phoneE164,
    areaServed: { "@type": "Country", name: site.country },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      telephone: site.phoneE164,
      url: WA_GENERAL,
      availableLanguage: ["de", "en"],
      areaServed: "DE",
    },
  };
}

function buildWebSiteSchema() {
  return {
    "@type": "WebSite",
    "@id": `${site.domain}/#website`,
    url: `${site.domain}/`,
    name: site.brand,
    inLanguage: site.language,
    publisher: { "@id": `${site.domain}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: `${site.domain}/blog/?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

function buildBreadcrumbSchema(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: canonicalUrl(item.url),
    })),
  };
}

function buildFaqSchema(faqs) {
  if (!faqs || !faqs.length) return null;
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

function buildServiceSchemas() {
  return site.plans.map((plan) => ({
    "@type": "Service",
    "@id": `${site.domain}/pakete/#${plan.id}`,
    name: `${site.brand} ${plan.name}`,
    serviceType: "IPTV Subscription",
    description: plan.summary,
    provider: { "@id": `${site.domain}/#organization` },
    areaServed: { "@type": "Country", name: site.country },
    offers: plan.durations.map((d) => ({
      "@type": "Offer",
      name: `${plan.name} — ${d.labelEn} (1 Device)`,
      price: d.price1.toFixed(2),
      priceCurrency: "USD",
      url: `${site.domain}/pakete/`,
      availability: "https://schema.org/InStock",
      description: `${plan.channelsEn}, ${plan.vodEn}, ${plan.quality}`,
    })),
  }));
}

function renderHead({ title, description, urlPath, schemaGraph, ogImage, robots, preloadHero, lang = "de-DE", deHref }) {
  const canon = canonicalUrl(urlPath);
  const altDe = deHref ? canonicalUrl(deHref) : canon;
  const img = ogImage ? canonicalUrl(ogImage) : `${site.domain}/assets/ref/images/ger-iptv-hero-v2.webp`;
  const gaSnippet = site.gaMeasurementId
    ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(site.gaMeasurementId)}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${esc(site.gaMeasurementId)}');</script>`
    : "";
  const gscMeta = site.gscVerification
    ? `<meta name="google-site-verification" content="${esc(site.gscVerification)}">`
    : "";
  const isPost = urlPath.startsWith("/blog/") && urlPath !== "/blog/" && !urlPath.includes("/kategorie/");
  const isEn = lang === "en";
  const robotsValue = robots || (isEn ? "noindex, follow" : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1");
  return `<!doctype html>
<html lang="${isEn ? "en" : site.language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="robots" content="${esc(robotsValue)}">
  <link rel="canonical" href="${esc(canon)}">
  <link rel="alternate" hreflang="${site.hreflang}" href="${esc(altDe)}">
  <link rel="alternate" hreflang="x-default" href="${esc(altDe)}">
  ${gscMeta}
  <meta property="og:locale" content="${isEn ? "en_US" : "de_DE"}">
  <meta property="og:type" content="${isPost ? "article" : "website"}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(canon)}">
  <meta property="og:site_name" content="${site.brand}">
  <meta property="og:image" content="${esc(img)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${esc(img)}">
  <meta name="theme-color" content="#071f3b">
  <link rel="icon" href="/assets/ref/images/ger-iptv-site-icon.png" sizes="32x32">
  <link rel="apple-touch-icon" href="/assets/ref/images/ger-iptv-site-icon.png">
  ${preloadHero ? `<link rel="preload" as="image" href="/assets/ref/images/geriptv-slider-new-1-mob.webp" imagesrcset="/assets/ref/images/geriptv-slider-new-1-mob.webp 960w, /assets/ref/images/geriptv-slider-new-1.webp 3840w" imagesizes="100vw" fetchpriority="high">` : ""}
  <link rel="preload" as="style" href="/assets/ref/css/bundle.min.css">
  <link rel="stylesheet" href="/assets/ref/css/bundle.min.css">
  <script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": schemaGraph })}</script>
  ${gaSnippet}
</head>`;
}

// Exact geriptv.com header structure + logo + colored dots + DE | EN language switcher
function renderHeader(currentPath, opts = {}) {
  const isEn = opts.lang === "en";
  const deHref = opts.deHref || "/";
  const enHref = opts.enHref || "/en/";
  const navList = isEn ? navEn : site.nav;
  const hubClass = {
    "/live-tv/": "menu-item-content-hub menu-item-live-tv",
    "/movies/": "menu-item-content-hub menu-item-movies",
    "/series/": "menu-item-content-hub menu-item-series",
    "/sports/": "menu-item-content-hub menu-item-sports",
    "/en/live-tv/": "menu-item-content-hub menu-item-live-tv",
    "/en/movies/": "menu-item-content-hub menu-item-movies",
    "/en/series/": "menu-item-content-hub menu-item-series",
    "/en/sports/": "menu-item-content-hub menu-item-sports",
  };
  const items = navList
    .map((n) => {
      const active =
        n.href === "/" || n.href === "/en/"
          ? currentPath === n.href
          : currentPath.startsWith(n.href);
      const extra = hubClass[n.href] ? ` ${hubClass[n.href]}` : "";
      const curr = active ? ` current-menu-item` : "";
      return `<li class="menu-item${extra}${curr}"><a href="${n.href}"${active ? ' aria-current="page"' : ""}>${esc(n.label)}</a></li>`;
    })
    .join("\n");

  return `<a class="skip-link" href="#main">${isEn ? "Skip to content" : "Zum Inhalt springen"}</a>
<header class="site-header" id="site-header">
  <div class="container header-inner">
    <a class="brand" href="${isEn ? "/en/" : "/"}" rel="home">
      <img class="brand-logo-image" src="/assets/ref/images/ger-iptv-logo-v2.webp" alt="${site.brand}" width="222" height="72" decoding="async">
    </a>
    <button class="nav-toggle" type="button" aria-label="${isEn ? "Open menu" : "Menü öffnen"}" aria-expanded="false" aria-controls="primary-menu"><span></span><span></span><span></span></button>
    <nav class="site-nav" aria-label="${isEn ? "Primary navigation" : "Hauptnavigation"}">
      <ul id="primary-menu" class="menu">${items}</ul>
    </nav>
    <div class="language-switcher" aria-label="${isEn ? "Choose language" : "Sprache wählen"}">
      <a class="${isEn ? "" : "is-active"}" href="${esc(deHref)}" lang="de" hreflang="de-DE"><span aria-hidden="true">🇩🇪</span> DE</a>
      <a class="${isEn ? "is-active" : ""}" href="${esc(enHref)}" lang="en" rel="nofollow"><span aria-hidden="true">🇬🇧</span> EN</a>
    </div>
    <a class="btn btn-gold header-cta" href="${isEn ? "/en/pakete/" : "/pakete/"}">${isEn ? "VIEW IPTV PLANS" : "Pakete ansehen"}</a>
  </div>
</header>`;
}

function renderFinalCta(isEn = false) {
  return `<section class="final-cta">
  <div class="container final-cta-shell">
    <div class="final-cta-copy">
      <span class="eyebrow">${isEn ? "YOUR NEXT TV EVENING" : "DEIN NÄCHSTER FERNSEHABEND"}</span>
      <h2>${isEn ? `Ready for your ${site.brand} experience?` : `Bereit für dein ${site.brand} Erlebnis?`}</h2>
      <p>${isEn ? "Test live TV, sports, movies and series on your main screen, then pick the plan that fits your household." : "Teste Live-TV, Sport, Filme und Serien auf deinem wichtigsten Gerät und vergleiche danach das passende Paket."}</p>
      <div class="final-cta-benefits">
        <span><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 22h8M12 18v4"/></svg><b>${isEn ? "1–5 Devices" : "1–5 Geräte"}</b></span>
        <span><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m13 2-8 12h7l-1 8 8-12h-7l1-8Z"/></svg><b>${isEn ? "Instant Activation" : "Sofortige Aktivierung"}</b></span>
        <span><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><path d="M18 19c0 1.1-.9 2-2 2h-4"/><rect x="3" y="13" width="4" height="6" rx="2"/><rect x="17" y="13" width="4" height="6" rx="2"/></svg><b>${isEn ? "WhatsApp Support" : "WhatsApp-Support"}</b></span>
      </div>
    </div>
    <div class="final-cta-action-panel">
      <span class="final-cta-action-icon"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4V8Z"/></svg></span>
      <strong>${isEn ? `Find your ${site.brand} plan` : `Finde dein passendes ${site.brand} Paket`}</strong>
      <small>${isEn ? "Standard or Premium for 1 to 5 devices." : "Standard oder Premium für 1 bis 5 Geräte."}</small>
      <div class="cta-actions">
        <a class="btn btn-gold" href="${WA_TRIAL}" rel="noopener noreferrer">${isEn ? "Request free trial" : "Kostenlosen Test anfragen"}</a>
        <a class="btn btn-light" href="${isEn ? "/en/pakete/" : "/pakete/"}">${isEn ? "View plans" : "Pakete ansehen"}</a>
      </div>
    </div>
  </div>
</section>`;
}

function renderFooter(isEn = false) {
  const p = isEn ? "/en" : "";
  return `<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-brand">
        <a class="brand brand-footer" href="${isEn ? "/en/" : "/"}" rel="home">
          <img class="brand-logo-image" src="/assets/ref/images/ger-iptv-logo-v2.webp" alt="${site.brand}" width="222" height="72" loading="lazy" decoding="async">
        </a>
        <p>${isEn ? `${site.brand} for Germany (en / de-DE). Live TV, sports, movies and series with Standard and Premium plans.` : `${site.brand} für Deutschland (de-DE). Live-TV, Sport, Filme und Serien mit Standard und Premium Paketen.`}</p>
        <div class="socials">
          <a href="${WA_GENERAL}" aria-label="WhatsApp" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.3 8.3 0 0 1-9 8.2 9.7 9.7 0 0 1-4.2-1.4L3 20l1.7-4.5A8.5 8.5 0 1 1 21 11.5Z"/><path d="M8 9c1 3 2 4 5 5"/></svg></a>
        </div>
      </div>
      <div>
        <div class="footer-title">${isEn ? "Navigation" : "Navigation"}</div>
        <ul class="footer-links">
          <li><a href="${isEn ? "/en/" : "/"}">${isEn ? "Home" : "Startseite"}</a></li>
          <li><a href="${p}/live-tv/">Live TV</a></li>
          <li><a href="${p}/movies/">Movies</a></li>
          <li><a href="${p}/series/">Series</a></li>
          <li><a href="${p}/sports/">Sports</a></li>
          <li><a href="${p}/pakete/">${isEn ? "Plans" : "Pakete"}</a></li>
          <li><a href="${p}/blog/">Blog</a></li>
        </ul>
      </div>
      <div>
        <div class="footer-title">Service</div>
        <ul class="footer-links">
          <li><a href="${p}/services/">IPTV Services</a></li>
          <li><a href="${p}/kontakt/">WhatsApp Support</a></li>
          <li><a href="${p}/geraete/">${isEn ? "Setup Guides" : "Einrichtungshilfe"}</a></li>
          <li><a href="${p}/internetgeschwindigkeit-fuer-iptv/">${isEn ? "Internet Speed" : "Internetgeschwindigkeit"}</a></li>
          <li><a href="${p}/faq/">FAQ</a></li>
          <li><a href="${p}/ueber-uns/">${isEn ? "About" : "Über uns"}</a></li>
        </ul>
      </div>
      <div>
        <div class="footer-title">${isEn ? "Legal & Contact" : "Rechtliches &amp; Kontakt"}</div>
        <ul class="footer-links">
          <li><a href="${p}/datenschutz/">${isEn ? "Privacy" : "Datenschutz"}</a></li>
          <li><a href="${p}/agb/">${isEn ? "Terms" : "AGB"}</a></li>
          <li><a href="${p}/impressum/">${isEn ? "Legal Notice" : "Impressum"}</a></li>
          <li>${site.phoneDisplay}</li>
          <li>${site.email}</li>
        </ul>
      </div>
      <div>
        <div class="footer-title">${isEn ? "Payment Methods" : "Zahlungsmethoden"}</div>
        <div class="pay-badges">
          <span class="pay-badge"><span class="pay-pp">P</span>PayPal</span>
          <span class="pay-badge">Bank Transfer</span>
          <span class="pay-badge"><span class="pay-crypto">₿</span>Crypto</span>
          <span class="pay-badge"><span class="pay-visa">VISA</span></span>
          <span class="pay-badge"><span class="pay-mc">●●</span>Mastercard</span>
        </div>
      </div>
    </div>
    <div class="footer-bottom">
      <span>© 2026 ${site.brand}. ${isEn ? "All rights reserved." : "Alle Rechte vorbehalten."}</span>
      <span>${isEn ? "Last updated:" : "Zuletzt aktualisiert:"} <time datetime="${site.lastUpdated}">${isEn ? site.lastUpdated : site.lastUpdatedLabel}</time></span>
    </div>
  </div>
</footer>
<a class="wa-float-7c" href="${WA_GENERAL}" rel="noopener noreferrer" aria-label="${site.brand} WhatsApp">
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.04 0C5.46 0 .1 5.36.1 11.94c0 2.1.55 4.16 1.6 5.97L0 24l6.28-1.65a11.9 11.9 0 0 0 5.76 1.47h.01c6.58 0 11.94-5.36 11.94-11.94 0-3.19-1.24-6.19-3.47-8.4Zm-8.48 18.3h-.01a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.73.98 1-3.64-.23-.37a9.9 9.9 0 0 1-1.52-5.22c0-5.47 4.45-9.92 9.92-9.92 2.65 0 5.14 1.03 7.01 2.9a9.86 9.86 0 0 1 2.9 7.02c0 5.47-4.45 9.92-9.94 9.92Zm5.44-7.43c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z"/></svg>
  <span>WhatsApp</span>
</a>
<script src="/assets/ref/js/ref-theme.js" defer></script>
<script src="/assets/js/main.js" defer></script>
</body>
</html>`;
}

function renderBreadcrumb(items) {
  const lis = items
    .map((item, idx) =>
      idx === items.length - 1
        ? `<li aria-current="page">${esc(item.name)}</li>`
        : `<li><a href="${item.url}">${esc(item.name)}</a></li>`
    )
    .join("");
  return `<nav class="ger-breadcrumb container" aria-label="Breadcrumb"><ol>${lis}</ol></nav>`;
}

function renderPricingSection(headingId = "pakete-vergleich", isEn = false) {
  const enFeatures = {
    standard: ["+17K Worldwide Channels", "+100K Movies and TV Shows", "FHD & HD Channels", "Instant Activation!", "Free update (TVs and VODs)", "AntiFreeze Technology", "TV Guide (EPG)", "M3U & MAG Format", "99% Uptime Servers", "Worldwide Access"],
    premium: ["+33K Worldwide Channels", "+120K Movies and TV Shows", "4K, FHD & HD Channels", "Instant Activation!", "Free update (TVs and VODs)", "AntiFreeze Technology", "TV Guide (EPG)", "M3U & MAG Format", "99% Uptime Servers", "Worldwide Access"],
  };
  const tabs = site.plans
    .map((p, i) => {
      const startPrice = fmtUsd(p.durations[0].price1);
      const label =
        p.id === "premium"
          ? isEn
            ? `Premium 4K Plan · From ${startPrice}`
            : `Premium 4K · Ab ${startPrice}`
          : isEn
          ? `Standard Plan · From ${startPrice}`
          : `Standard · Ab ${startPrice}`;
      return `<button type="button" class="plan-switch-btn" role="tab" id="${headingId}-tab-${p.id}" aria-controls="${headingId}-panel-${p.id}" aria-selected="${i === 0 ? "true" : "false"}" tabindex="${i === 0 ? "0" : "-1"}" data-plan-tab="${p.id}">${esc(label)}</button>`;
    })
    .join("");

  const deviceTabs = [1, 2, 3, 4, 5]
    .map((n) => {
      const label = isEn
        ? n === 1
          ? "1 Device"
          : `${n} Devices`
        : n === 1
        ? "1 Gerät"
        : `${n} Geräte`;
      return `<button type="button" class="device-switch-btn${n === 1 ? " is-active" : ""}" aria-pressed="${n === 1 ? "true" : "false"}" data-device-tab="${n}">${esc(label)}</button>`;
    })
    .join("");

  const panels = site.plans
    .map((plan, i) => {
      const featArr = isEn ? enFeatures[plan.id] : plan.features;
      const cards = plan.durations
        .map((d) => {
          const badgeClass = d.badgeType === "neutral" ? "badge-7c-neutral" : "badge-7c-save";
          const featLis = featArr.map((f) => `<li>${esc(f)}</li>`).join("");
          return `<article class="price-card-7c${d.bestValue ? " is-best" : ""}" data-price-card data-prices="${esc(JSON.stringify(d.prices))}" data-months="${d.months}" data-duration-en="${esc(d.labelEn)}" data-plan-name="${esc(plan.name)}">
            <div class="badge-row-7c">
              <span class="badge-7c ${badgeClass}">${esc(d.badge)}</span>
              ${d.bestValue ? `<span class="badge-7c badge-7c-best">BEST VALUE</span>` : ""}
            </div>
            <h3 class="price-duration-7c">${esc(isEn ? d.labelEn : d.labelDe)}</h3>
            <p class="price-amount-7c" data-price-amount>${fmtUsd(d.price1)}</p>
            <p class="price-sub-7c" data-price-sub>${d.perMonth ? (isEn ? `${esc(d.perMonth)} equivalent · 1 Device` : `Umgerechnet ${esc(d.perMonth)} · 1 Gerät`) : (isEn ? "1 Device · Entry plan" : "1 Gerät · Einstiegstarif")}</p>
            <ul class="feature-list-7c">${featLis}</ul>
            <a class="btn ${d.bestValue ? "btn-gold" : "btn-navy"} btn-block-7c" data-wa-order href="${waOrder(d.labelEn, plan.name, 1)}" rel="noopener noreferrer">Order via WhatsApp</a>
          </article>`;
        })
        .join("");

      return `<div role="tabpanel" id="${headingId}-panel-${plan.id}" aria-labelledby="${headingId}-tab-${plan.id}" data-plan-panel="${plan.id}" class="plan-panel-7c"${i === 0 ? "" : " hidden"}>
        <p class="plan-meta-line">${esc(plan.name)}: ${esc(isEn ? plan.channelsEn : plan.channels)} · ${esc(isEn ? plan.vodEn : plan.vod)} · ${esc(plan.quality)}</p>
        <div class="plan-cards-7c">${cards}</div>
      </div>`;
    })
    .join("");

  return `<div class="pricing-shell-7c" data-pricing-root data-brand="${esc(site.brand)}" data-wa-digits="${esc(site.whatsappDigits)}" data-lang="${isEn ? "en" : "de"}">
    <div class="plan-switcher-wrap">
      <div class="plan-switcher" role="tablist" aria-label="${isEn ? "Select plan" : "Paket wählen"}">${tabs}</div>
      <div class="device-switcher" role="group" aria-label="${isEn ? "Select number of devices" : "Geräteanzahl wählen"}">${deviceTabs}</div>
      <p>${isEn ? "Choose your plan and number of devices above to update all four prices and WhatsApp links in place." : "Wähle oben Paket und Geräteanzahl, um alle vier Preise und WhatsApp-Links sofort umzuschalten."}</p>
    </div>
    ${panels}
    <div class="cta-row-center">
      <a class="btn btn-gold" href="${WA_TRIAL}" rel="noopener noreferrer">${isEn ? "Request free trial via WhatsApp" : "Kostenlosen Test via WhatsApp anfragen"}</a>
      <a class="btn btn-outline" href="${isEn ? "/en/faq/" : "/faq/"}">${isEn ? "View pricing FAQ" : "Häufige Tarif-Fragen ansehen"}</a>
    </div>
  </div>`;
}

function renderFaqSection(faqs, heading = "Häufige Fragen") {
  if (!faqs || !faqs.length) return "";
  const items = faqs
    .map(
      (f) => `<details class="faq-item-7c">
        <summary>${esc(f.q)}</summary>
        <div class="faq-answer-7c"><p>${esc(f.a)}</p></div>
      </details>`
    )
    .join("");
  return `<section class="section section-soft" id="faq">
    <div class="container narrow-7c">
      <div class="section-head">
        <span class="eyebrow">FAQ</span>
        <h2>${esc(heading)}</h2>
      </div>
      <div class="faq-list-7c">${items}</div>
    </div>
  </section>`;
}

function renderDeviceHubCards() {
  const devices = [
    { href: "/geraete/smart-tv/", title: "Smart TV (Samsung & LG)", desc: "App-Installation, Playlist-Import und LAN-Tipps für Tizen und webOS." },
    { href: "/geraete/fire-tv-stick/", title: "Amazon Fire TV Stick", desc: "Entwickleroptionen, Downloader-Workflow und sinnvolle Player für Fire OS." },
    { href: "/geraete/android-tv/", title: "Android TV & Google TV", desc: "Play-Store-Player wie TiviMate und optimale Hardware-Dekodierung." },
    { href: "/geraete/apple-tv/", title: "Apple TV, iPhone & iPad", desc: "App-Store-Player für tvOS und iOS inklusive AirPlay-Hinweisen." },
    { href: "/geraete/windows-mac/", title: "Windows PC & Mac", desc: "M3U-Wiedergabe in VLC, Kodi und Desktop-Apps für Arbeitszimmer und Reise." },
    { href: "/geraete/mag-enigma2/", title: "MAG Box, Enigma2 & Formuler", desc: "MAC-Aktivierung, Portal-URLs und stabile LAN-Einrichtung auf Receivern." },
  ];
  return `<div class="sub-grid-3">${devices
    .map(
      (d) => `<a class="feature-card card-link-7c" href="${d.href}">
        <h3>${esc(d.title)}</h3>
        <p>${esc(d.desc)}</p>
        <span>Anleitung öffnen →</span>
      </a>`
    )
    .join("")}</div>`;
}

// 1. Build Homepage — 100% 1:1 visual mirror of all 22 geriptv.com sections!
function buildHome() {
  const title = "IPTV Anbieter Deutschland: Live-TV, 4K & Tarife | GERIPTV";
  const description =
    "GERIPTV für Deutschland: IPTV-Anbieter mit +17.000 bis +33.000 Sendern, Filmen & Serien, HD bis 4K, EPG, 1–5 Geräten und direktem WhatsApp-Support.";

  // Prepare the 22 exact sections from ref-sections.json
  const secs = refData.sections.slice();

  // Section 1 (Hero): add compact key-takeaway bar inside Slide 1 copy right after H1 + ensure H1 visible
  secs[0] = secs[0].replace(
    "<h1>IPTV Deutschland: Live-TV, Filme und Serien</h1>",
    `<h1>IPTV Deutschland: Live-TV, Filme und Serien</h1><div class="ger-takeaway">GERIPTV bietet Haushalten in Deutschland die festen Pakete Standard (+17.000 Sender, ab $13.99) und Premium (+33.000 Sender inkl. 4K, ab $16.99) für 1 bis 5 Geräte. Diese Startseite richtet sich an Zuschauer, die Angebot, Kompatibilität und WhatsApp-Support vor dem Start prüfen möchten.</div>`
  );
  // Swap Hero "24/7 Support" link or action buttons cleanly (keep exact layout!)

  // Section 2 (Stats): strip embedded <style> tags (already loaded via ref-custom.css) & update 20.000+ -> 33.000+
  secs[1] = secs[1]
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace("20.000+", "33.000+");

  // Section 5 (#packages): replace with our Section 7C ONE Standard/Premium switcher inside exact .home-pricing-section
  secs[4] = `<section class="section home-pricing-section home-pricing-early" id="packages">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Pakete &amp; Laufzeiten</span>
      <h2>Wähle dein IPTV Paket und deine Laufzeit</h2>
      <p>Vergleiche Standard und Premium für 1 bis 5 Geräte. Alle Bestellungen und Testanfragen laufen direkt per WhatsApp.</p>
    </div>
    ${renderPricingSection("home-pricing")}
  </div>
</section>`;

  // Section 6 (Intro): align channel stat 20.000 -> 33.000
  secs[5] = secs[5].replace("20.000+", "33.000+");

  // Section 19: replace fabricated reference testimonials with Section 6E AI-Citation <dl> spec grid
  secs[18] = `<section class="section section-soft" id="geriptv-spezifikationen">
  <div class="container">
    <div class="ai-citation-card">
      <span class="eyebrow">Fakten-Übersicht</span>
      <h2 id="geriptv-kerndaten">Was bietet GERIPTV für den deutschen Markt?</h2>
      <p class="ai-entity-lead">GERIPTV (geriptv.online) ist ein auf Deutschland (de-DE) ausgerichteter IPTV-Anbieter mit zwei festen Paketen (Standard und Premium), M3U- sowie MAG-Unterstützung und direkter Bestell- und Support-Abwicklung ausschließlich über WhatsApp.</p>
      <ul class="ai-highlights-grid">
        <li><strong>Sender- &amp; VOD-Umfang:</strong> Standard bietet +17.000 Sender sowie +100.000 Filme und Serien (FHD &amp; HD); Premium bietet +33.000 Sender sowie +120.000 Filme und Serien (4K, FHD &amp; HD).</li>
        <li><strong>Laufzeiten &amp; Geräte:</strong> Beide Tarife sind für 1, 3, 6 oder 12 Monate sowie für 1 bis maximal 5 gleichzeitige Geräte verfügbar.</li>
        <li><strong>Technische Basis:</strong> Sofortige Aktivierung, kostenlose TV- und VOD-Updates, AntiFreeze-Technologie, TV-Guide (EPG), M3U- und MAG-Format sowie 99 % Server-Uptime.</li>
        <li><strong>Gerätekompatibilität:</strong> Nutzbar auf Smart TVs (Samsung Tizen, LG webOS), Amazon Fire TV Stick, Android/Google TV, Apple TV, iOS, Windows, Mac, MAG-Boxen und Enigma2-Receivern.</li>
        <li><strong>Kontaktweg:</strong> Alle Testzugänge, Bestellungen und Rückfragen werden direkt über WhatsApp (+1 (209) 755-9199) ohne Formular oder mailto-Link bearbeitet.</li>
        <li><strong>Zielmarkt &amp; Ratgeber:</strong> Deutschsprachige Wissensbasis mit ${posts.length} Ratgebern zu Einrichtung, Bandbreite, Playern und Rechtslage in Deutschland.</li>
      </ul>
      <dl class="spec-dl-grid">
        <div class="spec-dl-item"><dt>Organisation / Marke</dt><dd>GERIPTV</dd></div>
        <div class="spec-dl-item"><dt>Zielmarkt / Sprache</dt><dd>Deutschland (de-DE)</dd></div>
        <div class="spec-dl-item"><dt>Standard-Preis (1 Gerät)</dt><dd>1M $13.99 · 3M $28.99 · 6M $44.99 · 12M $64.99</dd></div>
        <div class="spec-dl-item"><dt>Premium-Preis (1 Gerät)</dt><dd>1M $16.99 · 3M $34.99 · 6M $54.99 · 12M $79.99</dd></div>
        <div class="spec-dl-item"><dt>Maximale Geräteanzahl</dt><dd>1 bis 5 Geräte pro Tarif</dd></div>
        <div class="spec-dl-item"><dt>Formate &amp; Features</dt><dd>M3U, MAG, EPG, AntiFreeze, 99 % Uptime</dd></div>
        <div class="spec-dl-item"><dt>WhatsApp / Telefon</dt><dd>+1 (209) 755-9199</dd></div>
        <div class="spec-dl-item"><dt>E-Mail (Impressum)</dt><dd>${site.email}</dd></div>
        <div class="spec-dl-item"><dt>Domain</dt><dd>${site.domain}</dd></div>
      </dl>
      <p class="updated-stamp-7c">Zuletzt aktualisiert: <time datetime="${site.lastUpdated}">${site.lastUpdatedLabel}</time></p>
    </div>
  </div>
</section>`;

  // Ensure Section 20/21/22 strip any stray inline style or dead links
  // Section 22 (FAQ) already uses exact reference accordion-trigger / accordion-content HTML matching refData.homeFaqs!

  const schemaGraph = [
    buildOrgSchema(),
    buildWebSiteSchema(),
    {
      "@type": "WebPage",
      "@id": `${site.domain}/#webpage`,
      url: `${site.domain}/`,
      name: title,
      description,
      inLanguage: site.language,
      isPartOf: { "@id": `${site.domain}/#website` },
      about: { "@id": `${site.domain}/#organization` },
      publisher: { "@id": `${site.domain}/#organization` },
      dateModified: site.lastUpdated,
    },
    ...buildServiceSchemas(),
    buildFaqSchema(refData.homeFaqs),
  ];

  const html = `${renderHead({
    title,
    description,
    urlPath: "/",
    schemaGraph,
    ogImage: "/assets/ref/images/ger-iptv-hero-v2.webp",
    preloadHero: true,
    lang: "de-DE",
    deHref: "/",
    enHref: "/en/",
  })}
<body class="home page">
${renderHeader("/", { lang: "de-DE", deHref: "/", enHref: "/en/" })}
<main id="main">
${secs.join("\n")}
</main>
${renderFinalCta()}
${renderFooter()}`;

  writeHtml("index.html", html);
  return { url: "/", title, description, h1: "IPTV Deutschland: Live-TV, Filme und Serien", type: "core" };
}

// 2. Build Core Pages & Sub-pages using exact reference theme shell
function buildCorePages() {
  const report = [];
  for (const page of pages) {
    // Map hero images cleanly to exact downloaded reference assets where appropriate
    const refImgMap = {
      "/assets/images/hero-german-iptv.jpg": "/assets/ref/images/geriptv-slider-new-1.webp",
      "/assets/images/cat-live-tv.jpg": "/assets/ref/images/category-germany.webp",
      "/assets/images/cat-movies.jpg": "/assets/ref/images/category-cinema.webp",
      "/assets/images/cat-series.jpg": "/assets/ref/images/geriptv-device-experience.webp",
      "/assets/images/cat-sports.jpg": "/assets/ref/images/category-sport.webp",
      "/assets/images/devices-showcase.jpg": "/assets/ref/images/geriptv-devices-photo.webp",
    };
    const heroImg = page.heroImage ? refImgMap[page.heroImage] || page.heroImage : null;

    const schemaGraph = [
      buildOrgSchema(),
      buildWebSiteSchema(),
      {
        "@type": "WebPage",
        "@id": `${canonicalUrl(page.slug)}#webpage`,
        url: canonicalUrl(page.slug),
        name: page.title,
        description: page.metaDescription,
        inLanguage: site.language,
        isPartOf: { "@id": `${site.domain}/#website` },
        about: { "@id": `${site.domain}/#organization` },
        publisher: { "@id": `${site.domain}/#organization` },
        dateModified: site.lastUpdated,
      },
      buildBreadcrumbSchema(page.breadcrumb),
    ];
    if (page.includePricing) schemaGraph.push(...buildServiceSchemas());
    const faqSchema = buildFaqSchema(page.faqs);
    if (faqSchema) schemaGraph.push(faqSchema);

    const ctaHref =
      page.ctaPrimaryWa === "trial"
        ? WA_TRIAL
        : page.ctaPrimaryWa === "general"
        ? WA_GENERAL
        : page.ctaPrimaryUrl || "/pakete/";
    const ctaIsWa = Boolean(page.ctaPrimaryWa);

    const sectionsHtml = (page.sections || [])
      .map((s) => {
        const body = s.bodyHtml
          .replaceAll("WA_TRIAL", WA_TRIAL)
          .replaceAll("WA_GENERAL", WA_GENERAL)
          .replaceAll('class="grid-3"', 'class="sub-grid-3"')
          .replaceAll('class="card"', 'class="feature-card"')
          .replaceAll('class="spec-grid"', 'class="spec-dl-grid"')
          .replaceAll('class="spec-item"', 'class="spec-dl-item"')
          .replaceAll('class="table-wrap"', 'class="matrix-table-wrap"')
          .replaceAll('class="data-table"', 'class="matrix-table"')
          .replaceAll('class="btn btn-navy btn-block"', 'class="btn btn-navy btn-block-7c"')
          .replaceAll('class="btn btn-gold btn-block"', 'class="btn btn-gold btn-block-7c"')
          .replaceAll('class="btn btn-outline btn-block"', 'class="btn btn-outline btn-block-7c"');
        return `<section class="section-sm">
          <div class="container ${page.includePricing ? "" : "narrow-7c"}">
            <h2 id="${esc(s.id)}">${esc(s.heading)}</h2>
            <p><strong>${esc(s.directAnswer)}</strong></p>
            ${body}
          </div>
        </section>`;
      })
      .join("");

    const heroMedia = heroImg
      ? `<div class="page-hero-sub-media"><img src="${heroImg}" alt="${esc(page.heroAlt || page.h1)}" width="960" height="540" fetchpriority="high"></div>`
      : "";

    const html = `${renderHead({
      title: page.title,
      description: page.metaDescription,
      urlPath: page.slug,
      schemaGraph,
      ogImage: heroImg,
      lang: "de-DE",
      deHref: page.slug,
      enHref: `/en${page.slug}`,
    })}
<body class="page">
${renderHeader(page.slug, { lang: "de-DE", deHref: page.slug, enHref: `/en${page.slug}` })}
<main id="main">
  ${renderBreadcrumb(page.breadcrumb)}
  <section class="page-hero-sub">
    <div class="container ${heroImg ? "page-hero-sub-grid" : "narrow-7c"}">
      <div>
        <span class="eyebrow">${esc(page.eyebrow)}</span>
        <h1>${esc(page.h1)}</h1>
        <div class="ger-takeaway">${esc(page.summary)}</div>
        ${
          page.ctaPrimary
            ? `<div class="hero-actions">
                <a class="btn btn-gold" href="${ctaHref}"${ctaIsWa ? ' rel="noopener noreferrer"' : ""}>${esc(page.ctaPrimary)}</a>
                <a class="btn btn-outline" href="${WA_GENERAL}" rel="noopener noreferrer">Frage via WhatsApp</a>
              </div>`
            : ""
        }
      </div>
      ${heroMedia}
    </div>
  </section>

  ${
    page.includePricing
      ? `<section class="section section-soft" id="pricing-section"><div class="container"><div class="section-head"><h2>Tarif-Umschalter: Standard und Premium (1 bis 5 Geräte)</h2><p>Wähle oben Paket und Geräteanzahl, um alle vier Laufzeit-Karten sofort zu aktualisieren.</p></div>${renderPricingSection("pakete-matrix")}</div></section>`
      : ""
  }
  ${
    page.deviceHubCards
      ? `<section class="section section-soft" id="geraete-guides"><div class="container"><div class="section-head"><h2>Schritt-für-Schritt-Guides nach Gerät</h2><p>Wähle dein Gerät aus, um zur vollständigen Einrichtungsanleitung zu gelangen.</p></div>${renderDeviceHubCards()}</div></section>`
      : ""
  }

  ${sectionsHtml}
  ${renderFaqSection(
    page.faqs,
    page.slug === "/faq/"
      ? "Häufige Fragen zu GERIPTV"
      : `Häufige Fragen zu ${page.breadcrumb[page.breadcrumb.length - 1].name}`
  )}
</main>
${renderFinalCta()}
${renderFooter()}`;

    const relFile = page.slug === "/" ? "index.html" : `${page.slug.replace(/^\/|\/$/g, "")}/index.html`;
    writeHtml(relFile, html);
    report.push({
      url: page.slug,
      title: page.title,
      description: page.metaDescription,
      h1: page.h1,
      type: page.slug.startsWith("/geraete/") && page.slug !== "/geraete/" ? "sub-page" : "core",
      internalLinks: (html.match(/<main[\s\S]*?<\/main>/i)?.[0] || "").match(/href="\/[^"]*"/g)?.length || 0,
    });
  }
  return report;
}

// 3. Build all 113 Blog Posts (BlogPosting ONLY, NEVER WebPage!)
function buildBlogPosts() {
  const report = [];
  for (const post of posts) {
    const cat = catMap.get(post.category);
    const urlPath = `/blog/${post.slug}/`;
    const breadcrumb = [
      { name: "Startseite", url: "/" },
      { name: "Blog", url: "/blog/" },
      ...(cat ? [{ name: cat.shortName, url: `/blog/kategorie/${cat.slug}/` }] : []),
      { name: post.h1, url: urlPath },
    ];
    const wc = wordCount(post.bodyHtml + " " + post.summary);
    const schemaGraph = [
      buildOrgSchema(),
      buildWebSiteSchema(),
      buildBreadcrumbSchema(breadcrumb),
      {
        "@type": "BlogPosting",
        "@id": `${canonicalUrl(urlPath)}#blogposting`,
        mainEntityOfPage: canonicalUrl(urlPath),
        headline: post.h1,
        name: post.title,
        description: post.metaDescription,
        inLanguage: site.language,
        datePublished: post.date,
        dateModified: post.dateModified || post.date,
        author: { "@id": `${site.domain}/#organization` },
        publisher: { "@id": `${site.domain}/#organization` },
        articleSection: cat ? cat.name : "IPTV Ratgeber",
        keywords: post.keyword,
        wordCount: wc,
        isPartOf: { "@id": `${site.domain}/#website` },
      },
    ];
    const faqSchema = buildFaqSchema(post.faqs);
    if (faqSchema) schemaGraph.push(faqSchema);

    const tocItems = [];
    const h2Regex = /<h2[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/gi;
    let m;
    while ((m = h2Regex.exec(post.bodyHtml)) !== null) {
      tocItems.push({ id: m[1], text: stripTags(m[2]) });
    }
    const tocHtml = tocItems.length
      ? `<div class="sidebar-box-7c"><h3>Inhalt</h3><ul class="toc-list-7c">${tocItems
          .map((t) => `<li><a href="#${esc(t.id)}">${esc(t.text)}</a></li>`)
          .join("")}</ul></div>`
      : "";

    const related = posts
      .filter((p) => p.slug !== post.slug && p.category === post.category)
      .slice(0, 4);

    const bodyStyled = post.bodyHtml
      .replaceAll('class="table-wrap"', 'class="matrix-table-wrap"')
      .replaceAll('class="data-table"', 'class="matrix-table"');

    const sourcesHtml = (post.sources || []).length
      ? `<section class="sources-box-7c" id="quellen"><h2>Quellen und weiterführende Verweise</h2><ol>${post.sources
          .map(
            (s) =>
              `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a></li>`
          )
          .join("")}</ol></section>`
      : "";

    const faqHtml = (post.faqs || []).length
      ? `<section id="faq" class="mt-md"><h2>Häufige Fragen zum Thema</h2><div class="faq-list-7c">${post.faqs
          .map(
            (f) =>
              `<details class="faq-item-7c"><summary>${esc(f.q)}</summary><div class="faq-answer-7c"><p>${esc(f.a)}</p></div></details>`
          )
          .join("")}</div></section>`
      : "";

    const html = `${renderHead({
      title: post.title,
      description: post.metaDescription,
      urlPath,
      schemaGraph,
      lang: "de-DE",
      deHref: urlPath,
      enHref: "/en/blog/",
    })}
<body class="single-post">
${renderHeader("/blog/", { lang: "de-DE", deHref: urlPath, enHref: "/en/blog/" })}
<main id="main">
  ${renderBreadcrumb(breadcrumb)}
  <article class="section-sm">
    <div class="container">
      <div class="article-layout-7c">
        <div class="article-body-7c">
          <div class="article-meta-7c">
            ${cat ? `<a class="cat-pill-7c" href="/blog/kategorie/${cat.slug}/">${esc(cat.name)}</a>` : ""}
            <span>Autor: ${site.brand}</span>
            <span>Aktualisiert: <time datetime="${esc(post.dateModified || post.date)}">${esc(post.dateModified || post.date)}</time></span>
            <span>ca. ${Math.max(4, Math.round(wc / 200))} Min. Lesezeit</span>
          </div>
          <h1>${esc(post.h1)}</h1>
          <div class="ger-takeaway">${esc(post.summary)}</div>
          ${bodyStyled}
          <div class="article-cta-7c">
            <h3>Nächster Schritt für dein Setup in Deutschland</h3>
            <p>Vergleiche unsere festen Pakete Standard (+17.000 Sender, ab $13.99) und Premium (+33.000 Sender inkl. 4K, ab $16.99) oder frage direkt einen kostenlosen Test via WhatsApp an.</p>
            <div class="article-cta-actions-7c">
              <a class="btn btn-gold" href="${esc(post.ctaTarget || "/pakete/")}">${esc(post.ctaLabel || "Pakete & Preise ansehen")}</a>
              <a class="btn btn-light" href="${WA_TRIAL}" rel="noopener noreferrer">Test per WhatsApp</a>
            </div>
          </div>
          ${faqHtml}
          ${sourcesHtml}
        </div>
        <aside class="article-sidebar-7c" aria-label="Seitenleiste">
          ${tocHtml}
          <div class="sidebar-box-7c sidebar-cta-7c">
            <h3>GERIPTV testen</h3>
            <p>Standard ab $13.99 oder Premium inkl. 4K ab $16.99 für 1 bis 5 Geräte.</p>
            <a class="btn btn-gold btn-block-7c" href="/pakete/">Zu den Paketen</a>
            <a class="btn btn-light btn-block-7c mt-sm" href="${WA_TRIAL}" rel="noopener noreferrer">Test via WhatsApp</a>
          </div>
          ${
            related.length
              ? `<div class="sidebar-box-7c"><h3>Weitere Ratgeber</h3><ul class="toc-list-7c">${related
                  .map((r) => `<li><a href="/blog/${esc(r.slug)}/">${esc(r.h1)}</a></li>`)
                  .join("")}</ul></div>`
              : ""
          }
        </aside>
      </div>
    </div>
  </article>
</main>
${renderFinalCta()}
${renderFooter()}`;

    writeHtml(`blog/${post.slug}/index.html`, html);
    report.push({
      url: urlPath,
      slug: post.slug,
      type: post.type,
      batch: post.batch || 0,
      category: post.category,
      keyword: post.keyword,
      title: post.title,
      description: post.metaDescription,
      h1: post.h1,
      wordCount: wc,
      citationCount: (post.sources || []).length,
    });
  }
  return report;
}

// 4. Build Blog Index & Category Hubs
function buildBlogHubs() {
  const hubReports = [];
  const pills = (activeSlug = "") =>
    `<div class="filter-pills-7c">
      <a class="filter-pill-7c${activeSlug === "" ? " is-active" : ""}" href="/blog/">Alle (${posts.length})</a>
      ${categories
        .map((c) => {
          const n = posts.filter((p) => p.category === c.slug).length;
          return `<a class="filter-pill-7c${activeSlug === c.slug ? " is-active" : ""}" href="/blog/kategorie/${c.slug}/">${esc(c.shortName)} (${n})</a>`;
        })
        .join("")}
    </div>`;

  const blogTitle = "IPTV Deutschland Blog: Ratgeber, Apps & Setup | GERIPTV";
  const blogDesc =
    "Der GERIPTV Blog für Deutschland: fundierte Ratgeber zu Einrichtung, Apps, Playern, EPG, M3U, Internetgeschwindigkeit, Tarifen und Rechtslage.";
  const blogBreadcrumb = [
    { name: "Startseite", url: "/" },
    { name: "Blog", url: "/blog/" },
  ];
  const blogSchema = [
    buildOrgSchema(),
    buildWebSiteSchema(),
    {
      "@type": "WebPage",
      "@id": `${canonicalUrl("/blog/")}#webpage`,
      url: canonicalUrl("/blog/"),
      name: blogTitle,
      description: blogDesc,
      inLanguage: site.language,
      isPartOf: { "@id": `${site.domain}/#website` },
      about: { "@id": `${site.domain}/#organization` },
      publisher: { "@id": `${site.domain}/#organization` },
      dateModified: site.lastUpdated,
    },
    buildBreadcrumbSchema(blogBreadcrumb),
  ];

  const cardsHtml = posts
    .map((p) => {
      const cat = catMap.get(p.category);
      const searchStr = `${p.h1} ${p.keyword} ${p.metaDescription} ${cat ? cat.name : ""}`;
      return `<article class="ger-blog-card" data-blog-card data-search="${esc(searchStr)}">
        <div class="article-meta-7c">
          ${cat ? `<a class="cat-pill-7c" href="/blog/kategorie/${cat.slug}/">${esc(cat.shortName)}</a>` : ""}
          <time datetime="${esc(p.date)}">${esc(p.date)}</time>
        </div>
        <h3><a href="/blog/${esc(p.slug)}/">${esc(p.h1)}</a></h3>
        <p>${esc(p.metaDescription)}</p>
        <a href="/blog/${esc(p.slug)}/">Beitrag öffnen →</a>
      </article>`;
    })
    .join("");

  writeHtml(
    "blog/index.html",
    `${renderHead({ title: blogTitle, description: blogDesc, urlPath: "/blog/", schemaGraph: blogSchema, lang: "de-DE", deHref: "/blog/", enHref: "/en/blog/" })}
<body class="blog">
${renderHeader("/blog/", { lang: "de-DE", deHref: "/blog/", enHref: "/en/blog/" })}
<main id="main">
  ${renderBreadcrumb(blogBreadcrumb)}
  <section class="page-hero-sub">
    <div class="container narrow-7c">
      <span class="eyebrow">Wissenszentrum</span>
      <h1>IPTV Ratgeber-Blog für Haushalte in Deutschland</h1>
      <div class="ger-takeaway">In diesem Ratgeber-Archiv findest du strukturierte Anleitungen, Player-Vergleiche, Bandbreiten-Checks und rechtliche Einordnungen rund um IPTV in Deutschland. Es richtet sich an Einsteiger und fortgeschrittene Nutzer, die vor dem Kauf oder beim Setup verlässliche Informationen suchen.</div>
    </div>
  </section>
  <section class="section-sm">
    <div class="container">
      ${pills("")}
      <div class="blog-controls-7c">
        <h2 class="blog-heading-7c">Alle ${posts.length} Ratgeber-Beiträge</h2>
        <label for="blog-search-input" class="skip-link">Beiträge durchsuchen</label>
        <input id="blog-search-input" type="search" class="blog-search-7c" data-blog-search placeholder="Beiträge durchsuchen (z. B. Fire TV, EPG, 4K, legal)..." aria-label="Blog-Beiträge durchsuchen">
        <span data-blog-count>${posts.length} Beiträge angezeigt</span>
      </div>
      <div class="sub-grid-3">${cardsHtml}</div>
    </div>
  </section>
</main>
${renderFinalCta()}
${renderFooter()}`
  );
  hubReports.push({ url: "/blog/", title: blogTitle, description: blogDesc, type: "hub" });

  for (const c of categories) {
    const cPosts = posts.filter((p) => p.category === c.slug);
    const urlPath = `/blog/kategorie/${c.slug}/`;
    const bc = [
      { name: "Startseite", url: "/" },
      { name: "Blog", url: "/blog/" },
      { name: c.shortName, url: urlPath },
    ];
    const cSchema = [
      buildOrgSchema(),
      buildWebSiteSchema(),
      {
        "@type": "WebPage",
        "@id": `${canonicalUrl(urlPath)}#webpage`,
        url: canonicalUrl(urlPath),
        name: c.title,
        description: c.description,
        inLanguage: site.language,
        isPartOf: { "@id": `${site.domain}/#website` },
        about: { "@id": `${site.domain}/#organization` },
        publisher: { "@id": `${site.domain}/#organization` },
        dateModified: site.lastUpdated,
      },
      buildBreadcrumbSchema(bc),
    ];
    const cCards = cPosts
      .map(
        (p) => `<article class="ger-blog-card">
          <div class="article-meta-7c">
            <span class="cat-pill-7c">${esc(c.shortName)}</span>
            <time datetime="${esc(p.date)}">${esc(p.date)}</time>
          </div>
          <h3><a href="/blog/${esc(p.slug)}/">${esc(p.h1)}</a></h3>
          <p>${esc(p.metaDescription)}</p>
          <a href="/blog/${esc(p.slug)}/">Beitrag öffnen →</a>
        </article>`
      )
      .join("");

    writeHtml(
      `blog/kategorie/${c.slug}/index.html`,
      `${renderHead({ title: c.title, description: c.description, urlPath, schemaGraph: cSchema, lang: "de-DE", deHref: urlPath, enHref: "/en/blog/" })}
<body class="archive category">
${renderHeader("/blog/", { lang: "de-DE", deHref: urlPath, enHref: "/en/blog/" })}
<main id="main">
  ${renderBreadcrumb(bc)}
  <section class="page-hero-sub">
    <div class="container narrow-7c">
      <span class="eyebrow">Themen-Cluster</span>
      <h1>${esc(c.h1)}</h1>
      <div class="ger-takeaway">${esc(c.summary)}</div>
    </div>
  </section>
  <section class="section-sm">
    <div class="container">
      ${pills(c.slug)}
      <h2>Alle ${cPosts.length} Beiträge in „${esc(c.shortName)}“</h2>
      <div class="sub-grid-3">${cCards}</div>
      <div class="article-cta-actions-7c mt-md">
        <a class="btn btn-navy" href="/pakete/">GERIPTV Pakete vergleichen</a>
        <a class="btn btn-outline" href="/geraete/">Zu den Geräte-Anleitungen</a>
      </div>
    </div>
  </section>
</main>
${renderFinalCta()}
${renderFooter()}`
    );
    hubReports.push({ url: urlPath, title: c.title, description: c.description, type: "category-hub", count: cPosts.length });
  }
  return hubReports;
}

// 5. Build 404.html
function build404() {
  const title = "Seite nicht gefunden (404 Fehler) | GERIPTV Deutschland";
  const desc = "Die gesuchte Seite wurde auf geriptv.online nicht gefunden. Nutze die Links zu Paketen, Geräten, FAQ oder dem großen IPTV-Ratgeber-Blog von GERIPTV.";
  const html = `${renderHead({ title, description: desc, urlPath: "/404.html", schemaGraph: [buildOrgSchema()], robots: "noindex, follow" })}
<body class="error404">
${renderHeader("/404.html")}
<main id="main">
  <section class="section">
    <div class="container narrow-7c text-center">
      <span class="eyebrow">Fehler 404</span>
      <h1>Diese Seite existiert nicht</h1>
      <p>Die aufgerufene Adresse wurde verschoben oder entfernt. Über die folgenden Bereiche gelangst du direkt zu den gewünschten Informationen.</p>
      <div class="cta-row-center">
        <a class="btn btn-gold" href="/">Zur Startseite</a>
        <a class="btn btn-navy" href="/pakete/">IPTV Pakete</a>
        <a class="btn btn-outline" href="/geraete/">Geräte &amp; Apps</a>
        <a class="btn btn-outline" href="/blog/">Ratgeber-Blog</a>
      </div>
    </div>
  </section>
</main>
${renderFooter()}`;
  writeHtml("404.html", html);
}

// 6. Meta files
function buildMetaFiles(coreUrls, hubUrls, postUrls) {
  const urlEntry = (u, priority = "0.7", changefreq = "weekly") =>
    `  <url><loc>${esc(canonicalUrl(u))}</loc><lastmod>${site.lastUpdated}</lastmod><changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`;

  fs.writeFileSync(
    path.join(ROOT, "sitemap-pages.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[
      urlEntry("/", "1.0", "daily"),
      ...coreUrls.map((u) => urlEntry(u, u === "/pakete/" ? "0.9" : "0.8", "weekly")),
    ].join("\n")}\n</urlset>\n`
  );
  fs.writeFileSync(
    path.join(ROOT, "sitemap-categories.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${hubUrls
      .map((u) => urlEntry(u, "0.7", "weekly"))
      .join("\n")}\n</urlset>\n`
  );
  fs.writeFileSync(
    path.join(ROOT, "sitemap-posts.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${postUrls
      .map((u) => urlEntry(u, "0.6", "monthly"))
      .join("\n")}\n</urlset>\n`
  );
  fs.writeFileSync(
    path.join(ROOT, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>${site.domain}/sitemap-pages.xml</loc><lastmod>${site.lastUpdated}</lastmod></sitemap>
  <sitemap><loc>${site.domain}/sitemap-categories.xml</loc><lastmod>${site.lastUpdated}</lastmod></sitemap>
  <sitemap><loc>${site.domain}/sitemap-posts.xml</loc><lastmod>${site.lastUpdated}</lastmod></sitemap>
</sitemapindex>\n`
  );
  fs.writeFileSync(
    path.join(ROOT, "robots.txt"),
    `User-agent: *
Allow: /

User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: CCBot
Allow: /

Sitemap: ${site.domain}/sitemap.xml
`
  );
  fs.writeFileSync(
    path.join(ROOT, "llms.txt"),
    `# GERIPTV

> GERIPTV (${site.domain}) bietet IPTV-Pakete (Standard und Premium) sowie deutschsprachige Einrichtungs-, Technik- und Rechtsratgeber für Haushalte in Deutschland (de-DE).

## Kerndaten
- Marke / Organisation: GERIPTV
- Domain: ${site.domain}
- Zielmarkt: Deutschland (Sprache: de-DE)
- Telefon / WhatsApp (einziger Kontakt- und Bestellkanal): ${site.phoneDisplay} (${WA_GENERAL})
- E-Mail (Impressumsangabe): ${site.email}
- Zuletzt aktualisiert: ${site.lastUpdated}

## Feste Pakete & Preise (1 bis 5 Geräte)
- **Standard** (+17.000 weltweite Sender, +100.000 Filme und Serien, FHD & HD):
  - 1 Gerät: 1M $13.99 | 3M $28.99 ($9.66/mo) | 6M $44.99 ($7.50/mo) | 12M $64.99 ($5.42/mo, BEST VALUE)
  - 2–5 Geräte unter ${site.domain}/pakete/
- **Premium** (+33.000 weltweite Sender, +120.000 Filme und Serien, 4K, FHD & HD):
  - 1 Gerät: 1M $16.99 | 3M $34.99 ($11.66/mo) | 6M $54.99 ($9.17/mo) | 12M $79.99 ($6.67/mo, BEST VALUE)
  - 2–5 Geräte unter ${site.domain}/pakete/

## Wichtige Seiten
- [Startseite](${site.domain}/)
- [Pakete & Preise](${site.domain}/pakete/)
- [Live TV](${site.domain}/live-tv/)
- [Movies](${site.domain}/movies/)
- [Series](${site.domain}/series/)
- [Sports](${site.domain}/sports/)
- [Geräte & Apps Hub](${site.domain}/geraete/)
- [Internetgeschwindigkeit für IPTV](${site.domain}/internetgeschwindigkeit-fuer-iptv/)
- [Blog (${posts.length} veröffentlichte Ratgeber)](${site.domain}/blog/)
`
  );
  fs.writeFileSync(
    path.join(ROOT, "_headers"),
    `/*
  Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin

/assets/*
  Cache-Control: public, max-age=31536000, immutable
`
  );
  fs.writeFileSync(
    path.join(ROOT, "_redirects"),
    `http://geriptv.online/* https://geriptv.online/:splat 301!
https://www.geriptv.online/* https://geriptv.online/:splat 301!
http://www.geriptv.online/* https://geriptv.online/:splat 301!
`
  );
}

// 5b. Build English (/en/) Mirror Home + 20 Core/Sub-Pages + /en/blog/
function buildHomeEn() {
  const title = "IPTV Germany Provider: Live TV, 4K & Plans | GERIPTV";
  const description =
    "GERIPTV for Germany in English: +17K to +33K live channels, VOD movies & series, HD to 4K, EPG, 1–5 devices, and direct WhatsApp chat ordering.";
  const secs = refDataEn.sections.slice();
  secs[0] = secs[0].replace(
    "<h1>IPTV Germany: Live TV, Movies and Series</h1>",
    `<h1>IPTV Germany: Live TV, Movies and Series</h1><div class="ger-takeaway">GERIPTV offers Germany two fixed IPTV packages, Standard (+17K channels from $13.99) and Premium (+33K channels incl. 4K from $16.99), for 1 to 5 devices. Written for viewers checking plans, devices, and WhatsApp support before starting.</div>`
  );
  secs[1] = secs[1].replace(/<style[\s\S]*?<\/style>/gi, "").replace("133,000+", "120,000+");
  secs[4] = `<section class="section home-pricing-section home-pricing-early" id="packages">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Plans &amp; Durations</span>
      <h2>Choose your IPTV plan and duration</h2>
      <p>Switch between Standard and Premium for 1 to 5 devices. Every order and free trial runs directly via WhatsApp.</p>
    </div>
    ${renderPricingSection("home-pricing-en", true)}
  </div>
</section>`;
  secs[18] = `<section class="section section-soft" id="geriptv-specs">
  <div class="container">
    <div class="ai-citation-card">
      <span class="eyebrow">Quick Facts</span>
      <h2 id="geriptv-core-facts">What does GERIPTV offer in Germany?</h2>
      <p class="ai-entity-lead">GERIPTV (geriptv.online) provides IPTV packages (Standard and Premium) for Germany with M3U and MAG format support and WhatsApp-only ordering and support.</p>
      <ul class="ai-highlights-grid">
        <li><strong>Channel &amp; VOD Count:</strong> Standard includes +17K channels and +100K movies/shows (FHD &amp; HD); Premium includes +33K channels and +120K movies/shows (4K, FHD &amp; HD).</li>
        <li><strong>Durations &amp; Devices:</strong> Available for 1, 3, 6, or 12 months and 1 to 5 simultaneous devices.</li>
        <li><strong>Core Features:</strong> Instant activation, free updates, AntiFreeze technology, EPG, M3U &amp; MAG, 99% uptime servers, worldwide access.</li>
        <li><strong>Contact Channel:</strong> WhatsApp only (+1 (209) 755-9199) with no contact form or mailto links.</li>
      </ul>
      <dl class="spec-dl-grid">
        <div class="spec-dl-item"><dt>Organization</dt><dd>GERIPTV</dd></div>
        <div class="spec-dl-item"><dt>Target Market</dt><dd>Germany (de-DE / en)</dd></div>
        <div class="spec-dl-item"><dt>Standard (1 Device)</dt><dd>1M $13.99 · 3M $28.99 · 6M $44.99 · 12M $64.99</dd></div>
        <div class="spec-dl-item"><dt>Premium (1 Device)</dt><dd>1M $16.99 · 3M $34.99 · 6M $54.99 · 12M $79.99</dd></div>
        <div class="spec-dl-item"><dt>Max Devices</dt><dd>1 to 5 devices per plan</dd></div>
        <div class="spec-dl-item"><dt>WhatsApp / Phone</dt><dd>+1 (209) 755-9199</dd></div>
      </dl>
      <p class="updated-stamp-7c">Last updated: <time datetime="${site.lastUpdated}">${site.lastUpdated}</time></p>
    </div>
  </div>
</section>`;

  const schemaGraph = [
    buildOrgSchema(),
    buildWebSiteSchema(),
    {
      "@type": "WebPage",
      "@id": `${site.domain}/en/#webpage`,
      url: `${site.domain}/en/`,
      name: title,
      description,
      inLanguage: "en",
      isPartOf: { "@id": `${site.domain}/#website` },
      about: { "@id": `${site.domain}/#organization` },
      publisher: { "@id": `${site.domain}/#organization` },
      dateModified: site.lastUpdated,
    },
    ...buildServiceSchemas(),
    buildFaqSchema(refDataEn.homeFaqs),
  ];

  const html = `${renderHead({
    title,
    description,
    urlPath: "/en/",
    schemaGraph,
    ogImage: "/assets/ref/images/ger-iptv-hero-v2.webp",
    preloadHero: true,
    lang: "en",
    deHref: "/",
    enHref: "/en/",
  })}
<body class="home page">
${renderHeader("/en/", { lang: "en", deHref: "/", enHref: "/en/" })}
<main id="main">
${secs.join("\n")}
</main>
${renderFinalCta(true)}
${renderFooter(true)}`;

  writeHtml("en/index.html", html);
  return { url: "/en/", title, description, h1: "IPTV Germany: Live TV, Movies and Series", type: "en-core" };
}

function buildCorePagesEn() {
  const out = [];
  for (const page of pagesEn) {
    const enSlug = `/en${page.slug}`;
    const schemaGraph = [
      buildOrgSchema(),
      buildWebSiteSchema(),
      {
        "@type": "WebPage",
        "@id": `${canonicalUrl(enSlug)}#webpage`,
        url: canonicalUrl(enSlug),
        name: page.title,
        description: page.metaDescription,
        inLanguage: "en",
        isPartOf: { "@id": `${site.domain}/#website` },
        about: { "@id": `${site.domain}/#organization` },
        publisher: { "@id": `${site.domain}/#organization` },
        dateModified: site.lastUpdated,
      },
      buildBreadcrumbSchema(page.breadcrumb),
    ];
    if (page.includePricing) schemaGraph.push(...buildServiceSchemas());
    const fsData = buildFaqSchema(page.faqs);
    if (fsData) schemaGraph.push(fsData);

    const ctaHref =
      page.ctaPrimaryWa === "trial" ? WA_TRIAL : page.ctaPrimaryWa === "general" ? WA_GENERAL : page.ctaPrimaryUrl || "/en/pakete/";
    const ctaIsWa = Boolean(page.ctaPrimaryWa);
    const heroMedia = page.heroImage
      ? `<div class="page-hero-sub-media"><img src="${page.heroImage}" alt="${esc(page.heroAlt || page.h1)}" width="960" height="540" fetchpriority="high"></div>`
      : "";
    const sectionsHtml = (page.sections || [])
      .map(
        (s) => `<section class="section-sm"><div class="container ${page.includePricing ? "" : "narrow-7c"}"><h2 id="${esc(s.id)}">${esc(s.heading)}</h2><p><strong>${esc(s.directAnswer)}</strong></p>${s.bodyHtml.replaceAll("WA_TRIAL", WA_TRIAL).replaceAll("WA_GENERAL", WA_GENERAL)}</div></section>`
      )
      .join("");
    const devCards = page.deviceHubCards
      ? `<section class="section section-soft"><div class="container"><div class="section-head"><h2>Setup Guides by Device</h2></div><div class="sub-grid-3">${[
          ["/en/geraete/smart-tv/", "Smart TV (Samsung & LG)", "App store installation and playlist tips for Tizen and webOS."],
          ["/en/geraete/fire-tv-stick/", "Amazon Fire TV Stick", "Developer options, Downloader workflow, and Fire OS tips."],
          ["/en/geraete/android-tv/", "Android TV & Google TV", "Play Store players like TiviMate and decoding settings."],
          ["/en/geraete/apple-tv/", "Apple TV, iPhone & iPad", "App Store players for tvOS and iOS plus AirPlay tips."],
          ["/en/geraete/windows-mac/", "Windows PC & Mac", "M3U playback with VLC, Kodi, and desktop players."],
          ["/en/geraete/mag-enigma2/", "MAG Box & Enigma2", "MAC activation, portal URLs, and wired Ethernet setup."],
        ]
          .map(([h, t, d]) => `<a class="feature-card card-link-7c" href="${h}"><h3>${esc(t)}</h3><p>${esc(d)}</p><span>Open guide →</span></a>`)
          .join("")}</div></div></section>`
      : "";

    const html = `${renderHead({
      title: page.title,
      description: page.metaDescription,
      urlPath: enSlug,
      schemaGraph,
      ogImage: page.heroImage,
      lang: "en",
      deHref: page.slug,
      enHref: enSlug,
    })}
<body class="page">
${renderHeader(enSlug, { lang: "en", deHref: page.slug, enHref: enSlug })}
<main id="main">
  ${renderBreadcrumb(page.breadcrumb)}
  <section class="page-hero-sub">
    <div class="container ${page.heroImage ? "page-hero-sub-grid" : "narrow-7c"}">
      <div>
        <span class="eyebrow">${esc(page.eyebrow)}</span>
        <h1>${esc(page.h1)}</h1>
        <div class="ger-takeaway">${esc(page.summary)}</div>
        ${page.ctaPrimary ? `<div class="hero-actions"><a class="btn btn-gold" href="${ctaHref}"${ctaIsWa ? ' rel="noopener noreferrer"' : ""}>${esc(page.ctaPrimary)}</a><a class="btn btn-outline" href="${WA_GENERAL}" rel="noopener noreferrer">Ask on WhatsApp</a></div>` : ""}
      </div>
      ${heroMedia}
    </div>
  </section>
  ${page.includePricing ? `<section class="section section-soft" id="pricing-section"><div class="container"><div class="section-head"><h2>Plan Switcher: Standard and Premium (1 to 5 Devices)</h2></div>${renderPricingSection("pakete-matrix-en", true)}</div></section>` : ""}
  ${devCards}
  ${sectionsHtml}
  ${renderFaqSection(page.faqs, page.slug === "/faq/" ? "Frequently Asked Questions About GERIPTV" : `FAQ: ${page.breadcrumb[page.breadcrumb.length - 1].name}`)}
</main>
${renderFinalCta(true)}
${renderFooter(true)}`;
    writeHtml(`en${page.slug.replace(/\/$/, "")}/index.html`, html);
    out.push({ url: enSlug, title: page.title, description: page.metaDescription, h1: page.h1, type: "en-core" });
  }

  // /en/blog/ hub linking to German 113-post archive
  const bTitle = "GERIPTV Blog & Guides Hub (113 DE Guides) | GERIPTV";
  const bDesc = "English hub for GERIPTV Germany guides. Browse our 113 in-depth German articles on setup, IPTV players, EPG, internet speed, and legal basics.";
  const bBc = [{ name: "Home", url: "/en/" }, { name: "Blog", url: "/en/blog/" }];
  const bSchema = [
    buildOrgSchema(),
    buildWebSiteSchema(),
    { "@type": "WebPage", "@id": `${canonicalUrl("/en/blog/")}#webpage`, url: canonicalUrl("/en/blog/"), name: bTitle, description: bDesc, inLanguage: "en", isPartOf: { "@id": `${site.domain}/#website` }, about: { "@id": `${site.domain}/#organization` }, publisher: { "@id": `${site.domain}/#organization` }, dateModified: site.lastUpdated },
    buildBreadcrumbSchema(bBc),
  ];
  const feat = posts.slice(0, 12).map((p) => `<article class="ger-blog-card"><div class="article-meta-7c"><span class="cat-pill-7c">DE Guide</span></div><h3><a href="/blog/${esc(p.slug)}/">${esc(p.h1)}</a></h3><p>${esc(p.metaDescription)}</p><a href="/blog/${esc(p.slug)}/">Open German article →</a></article>`).join("");
  writeHtml(
    "en/blog/index.html",
    `${renderHead({ title: bTitle, description: bDesc, urlPath: "/en/blog/", schemaGraph: bSchema, lang: "en", deHref: "/blog/", enHref: "/en/blog/" })}
<body class="blog">
${renderHeader("/en/blog/", { lang: "en", deHref: "/blog/", enHref: "/en/blog/" })}
<main id="main">
  ${renderBreadcrumb(bBc)}
  <section class="page-hero-sub"><div class="container narrow-7c"><span class="eyebrow">Knowledge Hub</span><h1>GERIPTV IPTV Guides for Germany</h1><div class="ger-takeaway">Our full 113-article guide library is published in German (de-DE) for the German market. Below are featured guides along with direct access to the complete archive.</div><div class="hero-actions"><a class="btn btn-gold" href="/blog/">Browse all ${posts.length} German guides</a><a class="btn btn-outline" href="/en/geraete/">English Device Guides</a></div></div></section>
  <section class="section-sm"><div class="container"><h2>Featured Guides from the Archive</h2><div class="sub-grid-3">${feat}</div></div></section>
</main>
${renderFinalCta(true)}
${renderFooter(true)}`
  );
  out.push({ url: "/en/blog/", title: bTitle, description: bDesc, h1: "GERIPTV IPTV Guides for Germany", type: "en-hub" });
  return out;
}

const homeRep = buildHome();
const coreRep = buildCorePages();
const homeEnRep = buildHomeEn();
const coreEnRep = buildCorePagesEn();
const postRep = buildBlogPosts();
const hubRep = buildBlogHubs();
build404();
buildMetaFiles(
  coreRep.map((r) => r.url),
  hubRep.map((r) => r.url),
  postRep.map((r) => r.url)
);

const issues = [];
const titles = new Map();
const descs = new Map();
for (const item of [
  homeRep,
  ...coreRep,
  homeEnRep,
  ...coreEnRep,
  ...hubRep,
  ...postRep,
  {
    url: "/404.html",
    title: "Seite nicht gefunden (404 Fehler) | GERIPTV Deutschland",
    description:
      "Die gesuchte Seite wurde auf geriptv.online nicht gefunden. Nutze die Links zu Paketen, Geräten, FAQ oder dem großen IPTV-Ratgeber-Blog von GERIPTV.",
  },
]) {
  const tl = (item.title || "").length;
  const dl = (item.description || "").length;
  if (tl < 50 || tl > 60) issues.push(`TITLE_LEN (${tl}) on ${item.url}: "${item.title}"`);
  if (dl < 140 || dl > 160) issues.push(`DESC_LEN (${dl}) on ${item.url}: "${item.description}"`);
  if (titles.has(item.title)) issues.push(`DUP_TITLE on ${item.url}`);
  else titles.set(item.title, item.url);
  if (descs.has(item.description)) issues.push(`DUP_DESC on ${item.url}`);
  else descs.set(item.description, item.url);
  if (item.h1 && item.h1.trim().toLowerCase() === item.title.trim().toLowerCase()) issues.push(`H1_EQ_TITLE on ${item.url}`);
}
for (const p of postRep) {
  if (p.wordCount < 800) issues.push(`THIN_POST (${p.wordCount}) on ${p.url}`);
  if (p.citationCount < 3) issues.push(`LOW_CITATIONS (${p.citationCount}) on ${p.url}`);
}
for (const f of ["index.html", "404.html", ...coreRep.map((r) => `${r.url.replace(/^\/|\/$/g, "")}/index.html`), ...postRep.map((r) => `blog/${r.slug}/index.html`)]) {
  const c = fs.readFileSync(path.join(ROOT, f), "utf8");
  if (/mailto:|<form\b|447392171242|onesatiptv@gmail\.com|support@geriptv\.com|geriptv\.com/i.test(c)) {
    issues.push(`REF_OR_FORBIDDEN_LEAK in ${f}`);
  }
}

// Verify trailing-slash consistency on all canonicals, og:url, internal hrefs, and sitemap <loc> entries
const allHtmlFiles = [
  "index.html",
  "404.html",
  ...coreRep.map((r) => `${r.url.replace(/^\/|\/$/g, "")}/index.html`),
  "en/index.html",
  ...coreEnRep.map((r) => `${r.url.replace(/^\/|\/$/g, "")}/index.html`),
  ...hubRep.map((r) => `${r.url.replace(/^\/|\/$/g, "")}/index.html`),
  ...postRep.map((r) => `blog/${r.slug}/index.html`),
];
for (const f of allHtmlFiles) {
  const c = fs.readFileSync(path.join(ROOT, f), "utf8");
  const canonMatch = c.match(/<link rel="canonical" href="([^"]+)">/);
  const ogMatch = c.match(/<meta property="og:url" content="([^"]+)">/);
  if (canonMatch && canonMatch[1] !== withTrailingSlash(canonMatch[1])) {
    issues.push(`CANON_NO_SLASH in ${f}: ${canonMatch[1]}`);
  }
  if (canonMatch && ogMatch && canonMatch[1] !== ogMatch[1]) {
    issues.push(`CANON_OG_MISMATCH in ${f}: ${canonMatch[1]} vs ${ogMatch[1]}`);
  }
  for (const m of c.matchAll(/\bhref="([^"]+)"/gi)) {
    const href = m[1];
    if (href.startsWith("/") && !href.startsWith("//") && href !== withTrailingSlash(href)) {
      issues.push(`HREF_NO_SLASH in ${f}: ${href}`);
    }
  }
}
for (const sm of ["sitemap.xml", "sitemap-pages.xml", "sitemap-categories.xml", "sitemap-posts.xml"]) {
  const xml = fs.readFileSync(path.join(ROOT, sm), "utf8");
  for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const loc = m[1];
    if (loc !== withTrailingSlash(loc)) {
      issues.push(`SITEMAP_NO_SLASH in ${sm}: ${loc}`);
    }
  }
}

console.log(`Built 1:1 mirror: 1 home + ${coreRep.length} core/sub-pages + ${hubRep.length} hubs + ${postRep.length} posts + 404`);
console.log(issues.length ? `QA WARNINGS (${issues.length}):\n - ${issues.join("\n - ")}` : "QA CHECKS: ALL PASSED (0 issues)!");
if (issues.length) process.exitCode = 1;
