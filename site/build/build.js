// Builds the static site for scopyocr.com into ../public. Run: cd site/build && npm install && node build.js
// The output is committed, so Cloudflare only has to serve public/.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), katex = require("katex");
const OUT = path.join(__dirname, "../public"), A = path.join(OUT, "assets");
const SITE = "https://scopyocr.com", MAIL = "support@scopyocr.com";
const STORE = "https://chromewebstore.google.com/detail/cgfncfdaidicoknpgmocbddecbgphaab";
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
fs.mkdirSync(path.join(A, "fonts"), { recursive: true });

// Fonts: text face plus only the math fonts these pages use.
const kdir = path.dirname(require.resolve("katex/dist/katex.min.css"));
const MATHFONTS = ["Main-Regular", "Math-Italic", "Size1-Regular", "Size2-Regular"];
for (const f of MATHFONTS) fs.copyFileSync(`${kdir}/fonts/KaTeX_${f}.woff2`, `${A}/fonts/KaTeX_${f}.woff2`);
fs.copyFileSync(require.resolve("@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2"), `${A}/fonts/schibsted.woff2`);
const kcss = fs.readFileSync(`${kdir}/katex.min.css`, "utf8").replace(/@font-face\{[^}]*\}/g, (m) => {
  const n = /KaTeX_([\w-]+)\.woff2/.exec(m)[1];
  return MATHFONTS.includes(n) ? m.replace(/src:[^;}]*/, `src:url(fonts/KaTeX_${n}.woff2) format("woff2")`) : "";
});
const write = (name, body) => { fs.writeFileSync(path.join(A, name), body); return `/assets/${name}?v=${crypto.createHash("sha1").update(body).digest("hex").slice(0, 8)}`; };
const css = write("site.css", kcss + read("site.css")), js = write("demo.js", read("demo.js"));

const math = (t) => t.replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => katex.renderToString(m, { displayMode: true })).replace(/\$([^$]+?)\$/g, (_, m) => katex.renderToString(m));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const mark = (s) => `<svg class="mark" width="${s}" height="${s}" viewBox="0 0 128 128" aria-hidden="true"><rect width="128" height="128" rx="30" fill="#0A84FF"/><path d="M89 33H49a14 14 0 0 0-14 14v9M39 95h40a14 14 0 0 0 14-14v-9M52 64h24" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const add = `<a class="add" href="${STORE}">Add to Chrome</a>`;

const page = ({ file, title, desc, body, script = "", head = "", index = true }) => {
  const url = SITE + (file === "index" ? "/" : "/" + file);
  fs.writeFileSync(path.join(OUT, file + ".html"), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${index ? `<link rel="canonical" href="${url}">` : `<meta name="robots" content="noindex">`}
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="icon" href="/icon-48.png" sizes="48x48" type="image/png">
<link rel="apple-touch-icon" href="/icon-180.png">
<link rel="preload" href="/assets/fonts/schibsted.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${css}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Scopy">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${head}</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top wrap">
  <a class="brand" href="/">${mark(36)}<span>Scopy</span></a>
  <nav aria-label="Site"><a href="/support"${file === "support" ? ' aria-current="page"' : ""}>Support</a><a href="/privacy"${file === "privacy" ? ' aria-current="page"' : ""}>Privacy</a></nav>
</header>
<main id="main">
${body}
</main>
<footer class="foot"><div class="wrap">
  <a class="brand" href="/">${mark(28)}<span>Scopy</span></a>
  <p><a href="${STORE}">Chrome Web Store</a><a href="/support">Support</a><a href="/privacy">Privacy</a><a href="mailto:${MAIL}">${MAIL}</a></p>
</div></footer>
${script}</body>
</html>
`);
};

const P = JSON.parse(read("problems.json"));
const data = JSON.stringify(P.map(({ text, latex }) => ({ text, latex }))).replace(/</g, "\\u003c");
const DESC = "Scopy is a free Chrome extension. Drag a box around text, word problems or equations on a web page and copy them as text or LaTeX. Everything is read on your device.";

page({
  file: "index", title: "Scopy: copy word problems, math and all", desc: DESC,
  head: `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "SoftwareApplication", name: "Scopy", description: DESC, url: SITE + "/", image: SITE + "/icon-180.png", applicationCategory: "BrowserApplication", operatingSystem: "Chrome", installUrl: STORE, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } })}</script>\n`,
  script: `<script type="application/json" id="results">${data}</script>\n<script src="${js}" defer></script>\n`,
  body: `<section class="hero wrap">
  <h1>Copy word problems, math and all.</h1>
  <div class="pitch">
    <p>Drag a box around anything on a web page. Scopy turns it into text you can paste, equations included.</p>
    <p class="cta">${add}<span>Free, with no account</span></p>
  </div>
</section>

<section class="stage" aria-labelledby="try">
  <div class="wrap bench">
    <div class="left">
      <div class="lead"><h2 id="try">Try it on this homework</h2>
      <p class="hint"><span class="for-mouse">Drag a box around a problem, or around all three.</span><span class="for-touch">Tap a problem to box it.</span></p></div>
      <div class="sheet" id="sheet">
        <ol>
${P.map((x, i) => `          <li data-i="${i}"><div class="q"><b>${i + 1}.</b> ${math(x.html)}</div><button type="button" class="pick" aria-label="Box problem ${i + 1}"></button></li>`).join("\n")}
        </ol>
        <div class="box" id="box" aria-hidden="true"><svg><path class="tl"/><path class="br"/></svg></div>
      </div>
      <button type="button" class="all" id="all">Box all three</button>
    </div>
    <div class="panel" role="group" aria-label="Scopy result">
      <div class="bar"><span class="brand">${mark(30)}<span>Scopy</span></span>
        <span class="seg" role="group" aria-label="Copy as"><button type="button" data-fmt="text" aria-pressed="true">Text</button><button type="button" data-fmt="latex" aria-pressed="false">LaTeX</button></span></div>
      <div class="out" id="out" tabindex="0" role="region" aria-label="Copied text" aria-live="polite">${esc(P[1].text)}</div>
      <button type="button" class="copy" id="copy">Copy text</button>
      <span class="sr" role="status" id="said"></span>
    </div>
    <p class="note">These are Scopy’s real results for this sheet. In Chrome, a scan takes a few seconds.</p>
  </div>
</section>

<section class="wrap split" aria-labelledby="what">
  <h2 id="what">What you can copy</h2>
  <dl>
    <div><dt>Words and equations together</dt><dd>Fractions, powers, roots, integrals and matrices stay in place, with the sentence around them. Box one formula or a whole problem set.</dd></div>
    <div><dt>Text or LaTeX</dt><dd>Plain text for notes and documents. LaTeX for Overleaf. Your favorite AI can read either one.</dd></div>
    <div><dt>Pages that block copying</dt><dd>Selecting, right-click and copy work again on many sites that turn them off.</dd></div>
    <div><dt>Images and scans</dt><dd>Printed text inside pictures, slides and scanned pages becomes text you can paste.</dd></div>
    <div><dt>Words you clipped</dt><dd>If your box slices through a word, Scopy picks up the missing letters.</dd></div>
  </dl>
</section>

<section class="wrap split" aria-labelledby="how">
  <h2 id="how">How to use it</h2>
  <ol class="steps">
    <li><b>Open Scopy.</b> Click its icon, or press <span class="keys"><kbd>⌘</kbd> <kbd>Shift</kbd> <kbd>S</kbd></span> on a Mac and <span class="keys"><kbd>Ctrl</kbd> <kbd>Shift</kbd> <kbd>S</kbd></span> on Windows.</li>
    <li><b>Drag a box</b> around what you want.</li>
    <li><b>Copy the result</b> and paste it anywhere.</li>
  </ol>
</section>

<section class="wrap split" aria-labelledby="private">
  <h2 id="private">Private because nothing leaves</h2>
  <div class="prose"><p>Scopy does the reading on your own computer. Your pages and pictures are never uploaded, there is no account, and nothing tracks you.</p><p><a href="/privacy">Read the privacy policy</a></p></div>
</section>

<section class="wrap split" aria-labelledby="limits">
  <h2 id="limits">What it can’t do yet</h2>
  <ul class="prose">
    <li>Handwriting. Scanning reads printed English.</li>
    <li>Graphs and drawings. Scopy marks where they were.</li>
    <li>Be right every time. Check small marks like ≠ before you rely on them.</li>
    <li>Run on Chrome’s own pages or the Chrome Web Store. Chrome doesn’t allow it.</li>
  </ul>
</section>

<section class="wrap end"><p>Stop retyping your homework.</p>${add}</section>`,
});

page({
  file: "support", title: "Scopy support", desc: "Help with the Scopy Chrome extension: common fixes, settings, and how to reach us.",
  body: `<article class="wrap doc">
<h1>Support</h1>
<p class="big">Something not working, or an idea for Scopy? Email <a href="mailto:${MAIL}">${MAIL}</a>. If a page gives you trouble, its address and a screenshot help a lot.</p>
<h2>Nothing happens when I open Scopy</h2>
<p>Chrome doesn’t let extensions run on its own pages (such as settings and new tabs) or on the Chrome Web Store. Try it on a normal website. If you just installed or updated Scopy, reload the page once.</p>
<h2>The keyboard shortcut doesn’t work</h2>
<p>Another extension may already use it. Type <code>chrome://extensions/shortcuts</code> in the address bar and choose a new one for Scopy. Clicking the Scopy icon always does the same thing.</p>
<h2>The result has a mistake</h2>
<p>Zoom in on the page and scan again, because bigger text reads better. Leave a little space around the text when you draw the box. Scopy reads printed English, not handwriting, and graphs can’t be copied as text.</p>
<h2>A website acts strangely with Scopy on</h2>
<p>Scopy turns copying and right-click back on, and a few web apps don’t expect that. Right-click the Scopy icon, choose Options, and add the site under “Sites to leave alone”. Then reload the page. Scanning still works there.</p>
<h2>How do I switch between text and LaTeX?</h2>
<p>Use the Text and LaTeX buttons at the top of the result. Scopy remembers your choice.</p>
<h2>Is it really free?</h2>
<p>Yes. There is no account and nothing to pay.</p>
</article>`,
});

page({
  file: "privacy", title: "Scopy privacy policy", desc: "Scopy reads everything on your device. It collects nothing, uploads nothing and has no tracking.",
  body: `<article class="wrap doc">
<h1>Privacy policy</h1>
<p class="meta">Last updated December 28, 2026</p>
<p class="big">Scopy does its work on your device. It does not collect, upload, sell or share your data.</p>
<h2>What Scopy reads</h2>
<p>When you draw a box, Scopy takes a picture of the visible tab, keeps the part inside your box and reads the text and formulas in it. It may also read the page’s own text in that area, because that is more accurate. All of this happens in your browser’s memory, only to show you the result. Pictures and results are not saved to disk or sent anywhere, to us or to anyone else.</p>
<p>The text and formula readers are included in the extension. Scopy has no server and makes no network requests with your data. It has no analytics, ads or trackers.</p>
<h2>What Scopy saves</h2>
<p>Your settings are saved in Chrome’s extension storage:</p>
<ul>
<li>which features are on, and the sites you asked Scopy to leave alone. If you use Chrome Sync, Google copies these between your own devices.</li>
<li>whether you last used text or LaTeX, and where you left the result panel. These stay on this device.</li>
<li>how many results you have copied (up to five) and on which days (up to three), only to decide when to ask for a review. This stays on this device.</li>
</ul>
<p>Removing Scopy from Chrome clears what it saved on that device.</p>
<h2>Why Scopy asks for each permission</h2>
<ul>
<li><b>All websites:</b> any site could block copying, so the feature that turns copying back on has to be able to run on any site.</li>
<li><b>Active tab:</b> to take the picture of the tab when you start a scan.</li>
<li><b>Scripting:</b> to start Scopy on a page that was already open when you installed or updated it.</li>
<li><b>Storage:</b> to keep the settings listed above.</li>
<li><b>Offscreen:</b> to run the text and formula readers in the background, on your device.</li>
</ul>
<p>Scopy’s use of information follows the <a href="https://developer.chrome.com/docs/webstore/program-policies/user-data-faq">Chrome Web Store User Data Policy</a>, including its Limited Use requirements.</p>
<h2>This website</h2>
<p>scopyocr.com has no analytics, ads or accounts, and we set no cookies. The demo on the home page runs in your browser. The site is hosted by Cloudflare, which handles technical details such as IP addresses in order to deliver pages and stop abuse.</p>
<h2>If you email us</h2>
<p>We use your address and message only to reply and to fix the problem you describe.</p>
<h2>Changes and contact</h2>
<p>If this policy changes, the new version will be posted here with a new date. Questions: <a href="mailto:${MAIL}">${MAIL}</a>.</p>
</article>`,
});

page({ file: "404", title: "Page not found | Scopy", desc: "This page does not exist.", index: false,
  body: `<article class="wrap doc"><h1>There’s no page here</h1><p class="big">The address may be mistyped. Go to the <a href="/">Scopy home page</a> or <a href="/support">get support</a>.</p></article>` });

fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${["/", "/support", "/privacy"].map((u) => `  <url><loc>${SITE}${u}</loc></url>`).join("\n")}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, "_headers"), `/*
  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Strict-Transport-Security: max-age=31536000
/assets/*
  Cache-Control: public, max-age=31536000, immutable
`);
console.log("built", fs.readdirSync(OUT).join(" "));
