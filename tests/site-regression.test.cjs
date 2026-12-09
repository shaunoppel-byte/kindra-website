'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('document has essential semantic landmarks and responsive viewport', () => {
  assert.match(html, /<html\s+lang="en"/i);
  assert.match(html, /<meta\s+name="viewport"\s+content="width=device-width,initial-scale=1"/i);
  assert.match(html, /<main\s+id="main"/i);
  assert.match(html, /<nav\s+id="site-nav"\s+aria-label="Main navigation"/i);
  assert.match(html, /href="#main"[^>]*>Skip to content<\/a>/i);
  assert.equal((html.match(/<h1\b/gi) || []).length, 1);
});
test('internal navigation targets exist and IDs are unique', () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'Duplicate IDs disrupt fragment navigation and labels');
  const known = new Set(ids);
  for (const [, target] of html.matchAll(/\bhref="#([^"]+)"/g)) {
    assert.ok(known.has(target), 'Broken internal navigation target: #' + target);
  }
});
test('Maya image has useful alternative text and reserved dimensions', () => {
  const image = html.match(/<img\b[^>]*src="maya-kindra\.webp"[^>]*>/i);
  assert.ok(image, 'Maya portrait must be present');
  assert.match(image[0], /\balt="[^"]{20,}"/i);
  assert.match(image[0], /\bwidth="\d+"/i);
  assert.match(image[0], /\bheight="\d+"/i);
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'maya-kindra.webp')));
});
test('mobile menu communicates expanded state and Escape behavior', () => {
  assert.match(html, /<button\s+class="menu-toggle"[^>]*aria-controls="site-nav"[^>]*aria-expanded="false"/i);
  assert.match(html, /toggle\.setAttribute\('aria-expanded',String\(open\)\)/);
  assert.match(html, /e\.key==='Escape'/);
  assert.match(html, /toggle\.focus\(\)/);
});
test('pricing and Maya status do not imply a live service', () => {
  assert.match(html, /proposed USD subscription model/i);
  assert.match(html, /interactive AI companionship is in development/i);
  assert.match(html, /subscriptions, payments and interactive AI companionship are not available yet/i);
});
test('motion reduction is available for sensitive visitors', () => {
  assert.match(html, /@media\s*\(prefers-reduced-motion:\s*reduce\)/i);
});

test('all interactive buttons are explicitly typed and have accessible names', () => {
  for (const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)) {
    const attributes = match[1];
    const label = match[2].replace(/<[^>]*>/g, '').trim();
    assert.match(attributes, /\btype="button"/i, 'Avoid implicit form submission');
    assert.ok(label || /\baria-label="[^"]+"/i.test(attributes), 'Button needs accessible name');
  }
});
test('public site does not imply that payments or account creation are operational', () => {
  assert.doesNotMatch(html, /<form\b/i, 'Unexpected unreviewed data collection form');
  assert.doesNotMatch(html, /\b(?:stripe|checkout\.stripe\.com|paypal\.com)\b/i, 'Unexpected payment integration');
  assert.match(html, /No purchase, trial, registration or payment is offered/i);
});

test('official KINDRA contact and feedback routes use the approved mailbox', () => {
  const emailLinks = [...html.matchAll(/href="mailto:([^"?]+)\?subject=([^"]+)"/gi)];
  assert.equal(emailLinks.length, 2, 'Provide one enquiry and one feedback route');
  for (const [, address] of emailLinks) assert.equal(address.toLowerCase(), 'hello.kindra.ai@gmail.com');
  assert.ok(emailLinks.some(([, , subject]) => /enquiry/i.test(decodeURIComponent(subject))));
  assert.ok(emailLinks.some(([, , subject]) => /feedback/i.test(decodeURIComponent(subject))));
  assert.match(html, /links open your email application/i);
});

test('contact section is reachable from primary navigation and explains email behavior', () => {
  assert.match(html, /<nav[^>]*id="site-nav"[\s\S]*?href="#contact"/i);
  assert.match(html, /id="contact"\s+aria-labelledby="contact-title"/i);
  assert.match(html, /id="contact-title"/i);
  assert.match(html, /KINDRA does not collect your message on this website/i);
  assert.match(html, /href="mailto:Hello\.kindra\.ai@gmail\.com"/i);
});

test('hero image is prioritized and social previews remain configured', () => {
  assert.match(html, /rel="preload" as="image" href="maya-kindra\.webp"/i);
  assert.match(html, /src="maya-kindra\.webp"[^>]*loading="eager"[^>]*fetchpriority="high"/i);
  assert.match(html, /property="og:image"/i);
  assert.match(html, /name="twitter:description"/i);
});
test('anchor navigation and forced colors preserve accessible focus', () => {
  assert.match(html, /scroll-padding-top:90px/);
  assert.match(html, /@media\(forced-colors:active\)/);
  assert.match(html, /scroll-behavior:auto!important/);
});

test('mobile contact actions have accessible touch targets and do not overflow', () => {
  assert.match(html, /@media\(max-width:600px\)/);
  assert.match(html, /\.contact-actions \.btn\{[^}]*min-height:48px/);
  assert.match(html, /\.contact-email a\{overflow-wrap:anywhere\}/);
  assert.match(html, /html\{overflow-x:clip\}/);
});
test('keyboard focus and reduced motion are preserved in mobile polish', () => {
  assert.match(html, /a:focus-visible,button:focus-visible\{outline:3px solid/);
  assert.match(html, /@media\(prefers-reduced-motion:reduce\)/);
});

test('SEO metadata and crawler files reflect the actual public website', () => {
  const fs = require('node:fs');
  const root = path.join(__dirname, '..');
  const robots = fs.readFileSync(path.join(root, 'robots.txt'), 'utf8');
  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  assert.match(html, /type="application\/ld\+json"/);
  assert.match(html, /"@type":"Organization"/);
  assert.match(html, /"email":"Hello\.kindra\.ai@gmail\.com"/);
  assert.match(robots, /Sitemap: https:\/\/shaunoppel-byte\.github\.io\/kindra-website\/sitemap\.xml/);
  assert.match(sitemap, /<loc>https:\/\/shaunoppel-byte\.github\.io\/kindra-website\/<\/loc>/);
});

;require('node:test')('GP-21 Maya branding retains accurate availability disclosure',()=>{
 const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
 const assert=require('node:assert/strict');
 for(const phrase of ["a more thoughtful kind of digital companionship","Maya, KINDRA's fictional digital companion, smiling warmly in a cream sweater","Interactive AI companionship is in development and is not yet publicly available."])assert.ok(html.includes(phrase),phrase);
 assert.ok(!html.includes('a more thoughtful kind of AI companionship'));
 assert.match(require('node:fs').readFileSync(require('node:path').join(__dirname,'..','GROUP_ARCHITECTURE_PRINCIPLES.md'),'utf8'),/GP-21 — Benefit-led customer-facing terminology/);
});
