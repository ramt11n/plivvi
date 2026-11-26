import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { loadEnv } from 'vite';
import { tools } from '../src/lib/catalog.ts';
import { structuredData } from '../src/seo/schema.ts';
const sitePages = JSON.parse(await readFile('src/seo/site-pages.json', 'utf8'));
const guides = JSON.parse(await readFile('src/seo/guides.json', 'utf8'));
const manifest = [];
const features = JSON.parse(await readFile('src/seo/features.json', 'utf8'));
const brand = JSON.parse(await readFile('src/brand.json', 'utf8'));
const social = JSON.parse(await readFile('src/seo/social.json', 'utf8'));
const identity = (value) => String(value).replaceAll('{brand}', brand.name);
const env = { ...loadEnv('production', process.cwd(), ''), ...process.env },
  origin = (env.VITE_SITE_URL || 'https://plivvi.pages.dev').replace(/\/$/, ''),
  content = JSON.parse(await readFile('src/seo/content.json', 'utf8')),
  base = await readFile('dist/index.html', 'utf8');
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const schema = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
const nav =
  '<nav aria-label="Main navigation"><a href="/">{brand}.</a><a href="/pdf-reader/">PDF reader</a><a href="/tools/">All tools</a><a href="/notebooks/">Free notebooks</a><a href="/guides/">Practical guides</a><a href="/about/">About</a><a href="/support/">Support</a><a href="/contact/">Contact</a></nav>';
const footer =
  '<footer><p>Free. Open source. Vibe coded. Made by <a href="https://github.com/ramt11n">Ramtin Neshatvar</a>.</p><a href="/privacy/">Privacy</a> · <a href="/source.zip">Application source</a> · <a href="mailto:plivvi.pages@gmail.com">Contact & sponsorship</a></footer>';
const routes = [];
async function page(route, title, description, body, ld = {}, index = true) {
  const main = Object.values(sitePages).find((item) => item.path === route);
  if (main) {
    title = main.title;
    description = main.description;
  }
  const url = origin + route,
    head = `<link rel="canonical" href="${esc(url)}">
<meta name="robots" content="${index ? 'index,follow' : 'noindex,nofollow'}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(origin + social.image)}">
<meta property="og:image:secure_url" content="${esc(origin + social.image)}">
<meta property="og:image:type" content="${social.type}">
<meta property="og:image:width" content="${social.width}">
<meta property="og:image:height" content="${social.height}">
<meta property="og:image:alt" content="${esc(social.alt)}">
<meta property="og:site_name" content="{brand}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(origin + social.image)}">
<meta name="twitter:image:alt" content="${esc(social.alt)}">
<script id="plivvi-seo-data" type="application/ld+json">${schema(structuredData(origin, route, title, description, Object.entries(content).find(([, d]) => route === '/' + d.slug + '/')?.[0] ?? Object.values(features).find((d) => route === '/' + d.slug + '/')?.toolId))}</script>`;
  let html = base
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(
      /<meta\s+name="description"[^>]*>/,
      `<meta name="description" content="${esc(description)}">`,
    )
    .replace('</head>', head + '</head>')
    .replace(
      '<div id="root"></div>',
      `<div id="root"><div class="seo-prerender">${nav}<main>${body}</main>${footer}<noscript><p>Document processing needs JavaScript and WebAssembly. These guides are available without JavaScript.</p></noscript></div></div>`,
    );
  html = identity(html);
  const destination = route === '/' ? 'dist/index.html' : `dist${route}index.html`;
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, html);
  if (index) {
    routes.push(route);
    manifest.push({
      url,
      lastModified:
        main?.updated ??
        Object.values(guides).find((guide) => route === '/guides/' + guide.slug + '/')?.updated,
      hash: createHash('sha256')
        .update(identity(title + description + body))
        .digest('hex'),
    });
  }
  return html;
}
const links =
  tools
    .map(
      (t) =>
        `<a class="seo-tool-link" href="/${content[t.id].slug}/"><strong>${esc(t.title)}</strong><span>${esc(t.description)}</span></a>`,
    )
    .join('') +
  Object.values(features)
    .map(
      (f) =>
        `<a class="seo-tool-link" href="/${f.slug}/"><strong>${esc(f.title.split(' — ')[0])}</strong><span>${esc(f.description)}</span></a>`,
    )
    .join('');
const appSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: '{brand}',
  url: origin,
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Web browser',
  isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  author: { '@type': 'Person', name: 'Ramtin Neshatvar', url: 'https://github.com/ramt11n' },
  license: origin + '/LICENSE.txt',
  description: 'Free, open-source, vibe-coded PDF tools with browser-local document processing.',
};
await page(
  '/',
  '{brand} — Free PDF Tools, Editor & Digital Notebooks',
  'Free PDF reader, scanner, editor, converter, OCR, merge, split, and document tools. Open source and vibe coded by Ramtin Neshatvar.',
  `<span class="eyebrow">FREE. OPEN SOURCE. VIBE CODED.</span><h1>Your docs. Your next move.</h1><p>${esc(sitePages.home.intro)}</p><nav aria-label="Start with Plivvi"><a href="/pdf-reader/">Read and edit a PDF</a> · <a href="/merge-pdf/">Merge PDFs</a> · <a href="/file-converter/">Convert a file</a> · <a href="/notebooks/">Start a digital notebook</a></nav><h2>A tool for every little task.</h2><div class="seo-tools">${links}</div><h2>Practical guides for your next task</h2><p><a href="/guides/">Private PDF workflows, iPhone scanning, Apple Pencil notes and multilingual OCR</a></p><h2>Your files. Your choice.</h2><p>Documents are processed in your browser. Save outputs locally, download a copy, or choose an optional cloud connection. Loaded tools can be cached for offline use.</p>`,
  appSchema,
);
await page(
  '/tools/',
  'Free PDF Tools — {brand}',
  'Browse all free PDF tools for reading, editing, scanning, conversion, OCR, organization, and protection. No document feature paywalls.',
  `<h1>Free tools for your everyday paperwork.</h1><p>Choose a task, add your file, and make a new copy. Every tool is available without a subscription or required account.</p><div class="seo-tools">${links}</div>`,
  appSchema,
);
await page(
  '/notebooks/',
  'Free Digital Notebook & Apple Pencil Writing — {brand}',
  'Create free notebooks with lined, dotted, grid, Cornell, or blank paper. Handwrite, type, add photos, and export PDF or images. No subscription.',
  '<h1>A fresh page. A world of possibility.</h1><p>Free digital notebooks for handwritten notes, study, sketches, and planning. Keep notebook pages and ink on your device, with optional account workspaces.</p><h2>Make paper work your way</h2><p>Choose ruled, dotted, graph, Cornell, or blank pages. Duplicate, reorder, or add pages as your ideas grow. Write with Apple Pencil or another digital pen using pressure and tilt where supported by your browser. Add photographs and multilingual text.</p><h2>Your notes, yours to keep</h2><p>Export PDF, PNG, or JPG, and back up through Files. Local notebook storage does not automatically sync across devices. Apple Pencil hardware features vary by iPad, Pencil model, and browser. Native squeeze and double-tap actions are not exposed by the web editor.</p><h2>What does Plivvi mean?</h2><p>Plivvi is an invented name, pronounced PLIV-ee. It is a little space for your next good idea.</p>',
  { ...appSchema, name: '{brand} Digital Notebooks' },
);
const guideLinks = (items) =>
  items
    .map(
      (g) =>
        `<a class="seo-tool-link" href="/guides/${g.slug}/"><strong>${esc(g.heading)}</strong><span>${esc(g.description)}</span></a>`,
    )
    .join('');
await page(
  '/guides/',
  sitePages.guides.title,
  sitePages.guides.description,
  `<h1>A useful way through the paperwork.</h1><p>Practical workflows, clear instructions, and a few things to check before sharing the result.</p><div class="seo-tools">${guideLinks(Object.values(guides))}</div>`,
);
for (const [id, guide] of Object.entries(guides)) {
  const actions = guide.toolIds
    .map((id) => `<a href="/${content[id].slug}/">${esc(tools.find((t) => t.id === id).title)}</a>`)
    .join(' · ');
  await page(
    '/guides/' + guide.slug + '/',
    guide.title,
    guide.description,
    `<article class="public-page workflow-guide"><nav aria-label="Breadcrumbs"><a href="/guides/">Guides</a></nav><h1>${esc(guide.heading)}</h1><p>${esc(guide.intro)}</p><p>By <a href="https://github.com/ramt11n">Ramtin Neshatvar</a> · Updated <time datetime="${guide.updated}">5 November 2026</time></p><h2>Get started</h2><ol>${guide.steps.map((step) => `<li>${esc(step)}</li>`).join('')}</ol><nav aria-label="Tools for this guide">${actions}${id === 'pencil-notebooks' ? ' · <a href="/notebooks/">Start a free notebook</a>' : ''}${id === 'persian-arabic-ocr' ? ' · <a href="/persian-ocr/">Persian OCR</a> · <a href="/arabic-ocr/">Arabic OCR</a>' : ''}</nav>${guide.sections.map((section) => `<section><h2>${esc(section.heading)}</h2>${section.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}</section>`).join('')}${guide.sample ? `<a href="${esc(guide.sample.href)}" download>${esc(guide.sample.label)}</a>` : ''}<p><a href="/guides/">Browse all practical guides</a> · <a href="/tools/">Explore all free tools</a></p></article>`,
  );
}
for (const tool of [
  ...tools,
  ...Object.entries(features).map(([id, data]) => ({
    ...tools.find((tool) => tool.id === data.toolId),
    id,
  })),
]) {
  const d = content[tool.id] ?? features[tool.id],
    route = '/' + d.slug + '/',
    steps = d.steps.map((s, i) => `<li><span>${i + 1}</span><p>${esc(s)}</p></li>`).join(''),
    faqs = d.faqs
      .map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`)
      .join('');
  await page(
    route,
    d.title + ' · {brand}',
    d.description,
    `<article class="tool-landing"><div class="tool-landing-hero"><span class="eyebrow">FREE. OPEN SOURCE. ON YOUR DEVICE.</span><h1>${esc(d.title.split(' — ')[0])}</h1><p>${esc(d.description)}</p><a class="button primary" href="#start">${esc(tool.action)}</a><p>No feature paywalls. Sign-in is optional.</p></div><section class="tool-guide" id="start"><div><h2>${esc(d.heading)}</h2><p>${esc(tool.description)} ${esc(tool.note ?? 'Create a new output while keeping your original file unchanged.')}</p></div><ol>${steps}</ol></section><section class="tool-faq"><h2>A few useful answers.</h2>${faqs}<details><summary>Can I use it on a phone or tablet?</summary><p>Yes. {brand} adapts to modern phones, tablets, laptops, and desktop browsers. File import works without a camera. Load tools online before relying on offline use.</p></details></section><p>Keep the tools free: <a href="/support/">sponsor the project</a>, <a href="/contact/">send feedback</a>, or contribute to the open-source application.</p>${Object.values(guides).some((g) => g.toolIds.includes(d.toolId ?? tool.id)) ? `<h2>Put this tool to work</h2><div class="seo-tools">${guideLinks(Object.values(guides).filter((g) => g.toolIds.includes(d.toolId ?? tool.id)))}</div>` : ''}${d.reverse?.length ? `<nav aria-label="Reverse conversions">${d.reverse.map((link) => `<a href="/${esc(link.slug)}/">${esc(link.label)}</a>`).join(' · ')}</nav>` : ''}<h2>More document tools</h2><div class="seo-tools">${tools
      .filter((t) => t.id !== tool.id && t.group === tool.group)
      .slice(0, 4)
      .map((t) => `<a href="/${content[t.id].slug}/">${esc(t.title)}</a>`)
      .join('')}</div></article>`,
    {
      '@context': 'https://schema.org',
      '@graph': [
        {
          ...appSchema,
          '@context': undefined,
          name: d.title.split(' — ')[0],
          url: origin + route,
          description: d.description,
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: '{brand}', item: origin + '/' },
            { '@type': 'ListItem', position: 2, name: tool.title, item: origin + route },
          ],
        },
      ],
    },
  );
}
const pages = {
  about: [
    'About {brand} — Open Source & Vibe Coded',
    'Meet {brand}, a free and open-source PDF toolkit made by Ramtin Neshatvar.',
    '<h1>Paperwork deserves a friendlier place.</h1><p>{brand} is free, open-source, and proudly vibe coded. Ramtin Neshatvar uses AI-assisted development, practical tests, and open community contributions to build useful everyday document tools.</p><h2>Source available. Features free.</h2><p>The app is distributed under AGPL-3.0-or-later. You can inspect, improve, and run the source yourself. Known limits and build instructions are documented with the project.</p><h2>Meet the maker</h2><p><a href="https://github.com/ramt11n">Ramtin Neshatvar on GitHub</a> · <a href="https://linkedin.com/in/ramtin-neshatvar-185534263">LinkedIn</a> · <a href="https://ramtin-neshatvar-cv.asa-adv-agency2.chatgpt.site">CV</a></p>',
  ],
  privacy: [
    'Privacy — {brand}',
    'How {brand} handles local documents, optional accounts, cloud connections, and sponsorship.',
    '<h1>Your paperwork stays yours.</h1><h2>Local processing</h2><p>PDF, image, and OCR operations run in your browser. Engine code and language packs download when needed, but your document is not part of those requests.</p><h2>Browser storage</h2><p>Workspace outputs and reader drafts stay in this browser. They do not sync automatically and may be removed if browser data is cleared. Download important copies.</p><h2>Accounts and cloud</h2><p>When enabled, Firebase handles optional authentication. Google Drive and OneDrive transfer selected files directly between your browser and the chosen provider only when you request import or export.</p><h2>Sponsorship</h2><p>Current sponsor placements are first-party content and email links. There are no active advertising-network scripts or behavioral trackers. Hosting receives normal website request metadata.</p><p>Questions: <a href="mailto:plivvi.pages@gmail.com">plivvi.pages@gmail.com</a>.</p>',
  ],
  contact: [
    'Contact Ramtin — {brand}',
    'Contact Ramtin Neshatvar for feedback, sponsorship, contributions, or custom document workflows.',
    '<h1>Say hello to Ramtin.</h1><p>Contact <a href="mailto:plivvi.pages@gmail.com">plivvi.pages@gmail.com</a> for questions, sponsorship, bug reports, or custom workflow help.</p><h2>Help reproduce a bug</h2><p>Include the tool, browser, device, and reproduction steps. Use synthetic or anonymized samples and keep private documents, passwords, and identifiers out of public reports.</p><p><a href="https://github.com/ramt11n">GitHub</a> · <a href="https://linkedin.com/in/ramtin-neshatvar-185534263">LinkedIn</a></p>',
  ],
  support: [
    'Support {brand} — Keep Every Feature Free',
    'Support Plivvi with optional crypto donations: USDT on five networks, Bitcoin, Ethereum, and more. Keep every open-source document tool free.',
    '<h1>A free workshop can still have a future.</h1><p>Support maintenance, testing, and better document workflows through direct sponsorship. Every reader, scanner, and PDF feature remains free.</p><h2>Donate crypto, directly to the maker</h2><p>Choose USDT on Ethereum (ERC-20), TRON (TRC-20), BNB Smart Chain (BEP-20), Polygon, or Avalanche C-Chain. Bitcoin, ETH, SOL, TWT, TRX, DOGE, POL, XRP, and BCH receiving options are also available. Select the exact asset and network before opening Trust Wallet or copying an address. Donations are optional; every feature stays free.</p><h2>Support the project</h2><p>Discuss a community-support credit or ongoing sponsorship with Ramtin.</p><h2>Sponsor a useful tool</h2><p>Clearly labeled placements can appear on public guides, away from private document views. Audience numbers and paid impressions are not invented or guaranteed.</p><h2>Custom workflow help</h2><p>Contact Ramtin about separate paid setup, branding, or custom workflow work.</p><p><a href="mailto:plivvi.pages@gmail.com?subject=Sponsor%20{brand}%20PDF%20Workshop">Discuss sponsorship</a>. Pricing and scope are agreed directly before publication.</p>',
  ],
  templates: [
    'Document Templates & Copy Layouts — {brand}',
    'Start with blank, lined, graph, invoice, letter, and checklist pages, or arrange genuine identity-document scans.',
    '<h1>Start one step ahead.</h1><p>Choose blank paper, lined notes, graph paper, a formal letter, a simple invoice, or a checklist. Open the result in the reader to type, draw, and annotate.</p><h2>Document copy layouts</h2><p>ID front-and-back and passport-copy presets arrange authentic scans you provide. They do not create credentials or promise acceptance by government agencies.</p>',
  ],
};
for (const [route, [title, description, body]] of Object.entries(pages))
  await page(
    '/' + route + '/',
    title,
    description,
    `<article class="public-page">${body}</article>`,
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: title,
      url: origin + '/' + route + '/',
    },
  );
await page(
  '/documents/',
  'Your Local Documents · {brand}',
  'Your browser-local document workspace.',
  '<h1>Your local documents</h1><p>This workspace is stored in the current browser. JavaScript is required to display your saved outputs.</p>',
  {},
  false,
);
await page(
  '/account/',
  'Optional Account · {brand}',
  'Optional account sign-in. Every PDF feature also works as a guest.',
  '<h1>A small account. No paywalls.</h1><p>Every PDF tool works without signing in. Optional account availability depends on this deployment.</p>',
  {},
  false,
);
const notFound = await page(
  '/404/',
  'Page Not Found · {brand}',
  'Find a document tool or return to {brand}.',
  '<h1>That page isn’t in this pocket.</h1><p><a href="/tools/">Explore the document tools</a> or <a href="/">return home</a>.</p>',
  {},
  false,
);
await writeFile('dist/404.html', notFound);
const xmlHeader = '<?xml version="1.0" encoding="UTF-8"?>';
const urlset = (entries) =>
  xmlHeader +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
  entries
    .map(
      (entry) =>
        `<url><loc>${esc(entry.url)}</loc>${entry.lastModified ? `<lastmod>${esc(entry.lastModified)}</lastmod>` : ''}</url>`,
    )
    .join('') +
  '</urlset>';
// Preserve the original URL while exposing a small, categorized sitemap index.
await writeFile('dist/sitemap.xml', urlset(manifest));
await mkdir('dist/sitemaps', { recursive: true });
const groups = {
  pages: manifest.filter((entry) =>
    Object.values(sitePages).some((p) => origin + p.path === entry.url),
  ),
  tools: manifest.filter((entry) =>
    [...Object.values(content), ...Object.values(features)].some(
      (p) => origin + '/' + p.slug + '/' === entry.url,
    ),
  ),
  guides: manifest.filter((entry) =>
    Object.values(guides).some((p) => origin + '/guides/' + p.slug + '/' === entry.url),
  ),
};
for (const [name, entries] of Object.entries(groups))
  await writeFile(`dist/sitemaps/${name}.xml`, urlset(entries));
await writeFile(
  'dist/sitemap-index.xml',
  xmlHeader +
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    Object.keys(groups)
      .map(
        (name) => `<sitemap><loc>${esc(origin)}/sitemaps/${name}.xml</loc></sitemap>`,
      )
      .join('') +
    '</sitemapindex>',
);
await writeFile(
  'dist/robots.txt',
  `User-agent: *\nAllow: /\nDisallow: /documents/\nDisallow: /account/\nDisallow: /redirect.html\nSitemap: ${origin}/sitemap-index.xml\n`,
);
await writeFile(
  'dist/search-manifest.json',
  JSON.stringify({ origin, version: brand.version, entries: manifest }, null, 2),
);
console.log(
  `Generated ${routes.length} indexable pages, categorized sitemaps, search manifest, and social metadata for ${origin}`,
);

await writeFile(
  'dist/version.json',
  JSON.stringify({
    version: brand.version,
    builtAt: new Date().toISOString(),
    entry: base.match(/<script[^>]+src="([^"]+)"/)?.[1],
  }),
);
