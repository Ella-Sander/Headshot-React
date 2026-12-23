import { readdir, readFile } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';
import { photographers } from '../src/data/photographers.js';
import { auditListings, checkSource } from '../src/listing-audit.js';
import { priceSample } from '../src/pricing-report.js';

const root = resolve('dist/client');
const origin = 'https://headshotscout.com';
const live = process.argv.includes('--live');
const sources = process.argv.includes('--sources');
const allSources = process.argv.includes('--all-sources');
const files = (await readdir(root, { recursive: true })).filter(file => file.endsWith('index.html'));
const pages = new Map(await Promise.all(files.map(async file => {
  const pathname = '/' + relative(root, resolve(root, file)).split(sep).join('/').replace(/index\.html$/, '');
  return [pathname, await readFile(resolve(root, file), 'utf8')];
})));
const get = async pathname => {
  const response = await fetch(origin + pathname, { redirect: 'manual', signal: AbortSignal.timeout(12000) });
  return { status: response.status, html: await response.text(), robots: response.headers.get('x-robots-tag') };
};
const sitemap = live ? (await get('/sitemap.xml')).html : await readFile(resolve(root, 'sitemap.xml'), 'utf8');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1], origin).pathname);
const indexed = new Set(urls);
const submissions = live ? JSON.parse((await get('/api/photographers')).html) : [];
const evidence = live ? JSON.parse((await get('/api/photographer-research')).html) : [];
const { photographerProfilePath } = await import('../src/seo.js');
const paths = [...new Set([...pages.keys(), ...urls, ...submissions.map(photographerProfilePath)])];
const findings = [];
let noindexCount = 0;
for (let offset = 0; offset < paths.length; offset += 10) {
  await Promise.all(paths.slice(offset, offset + 10).map(async pathname => {
    try {
      const { status, html, robots } = live ? await get(pathname) : { status: 200, html: pages.get(pathname) || '' };
      if (status !== 200) findings.push([pathname, status]);
      const noindex = /noindex/i.test(robots || '') || /<meta name="robots" content="noindex/i.test(html);
      if (noindex) noindexCount++;
      if (indexed.has(pathname) === noindex) findings.push([pathname, 'sitemap and indexability disagree']);
      if ((html.match(/<h1[\s>]/gi) || []).length !== 1) findings.push([pathname, 'expected one H1']);
      const canonical = html.match(/<link rel="canonical" href="([^"]+)"/i)?.[1];
      if (canonical !== origin + pathname) findings.push([pathname, 'unexpected canonical', canonical]);
      if (/adsbygoogle|pagead2\.googlesyndication/i.test(html)) findings.push([pathname, 'active ad loader']);
      for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) JSON.parse(match[1]);
      for (const match of html.matchAll(/<a\b[^>]*\bhref="(\/[^"?#]*)/gi)) {
        const target = match[1];
        if (!paths.includes(target)) findings.push([pathname, 'unresolved internal link', target]);
      }
    } catch (error) { findings.push([pathname, error.message]); }
  }));
}
if (live) {
  const missing = await get('/headshot-scout-audit-missing-page/');
  const facet = await get('/?specialty=Actor%20headshots&budget=300');
  if (missing.status !== 404) findings.push(['missing path', missing.status]);
  if (facet.status !== 200 || !facet.robots?.includes('noindex')) findings.push(['filtered directory', 'missing noindex header']);
  const sellers = await get('/ads.txt');
  if (sellers.status !== 200 || sellers.html.trim() !== (await readFile(resolve(root, 'ads.txt'), 'utf8')).trim()) findings.push(['/ads.txt', 'differs from reviewed build']);
}
const sample = priceSample(photographers, evidence);
const result = {
  mode: live ? 'live' : 'build', pagesChecked: paths.length, sitemapUrls: indexed.size, noindexPages: noindexCount,
  technicalFindings: findings, recordAudit: auditListings([...photographers, ...submissions], evidence),
  reportSample: sample.map(row => ({ name: row.provider.name, amount: row.amount, location: row.place, checked: row.date })),
};
if (sources) {
  const urls = [...new Set(sample.map(row => row.source))];
  result.reportSourceChecks = await Promise.all(urls.map(url => checkSource(url)));
}
if (allSources) {
  const urls = [...new Set([...photographers, ...submissions].flatMap(row => [row.source, row.pricingResearch?.sourceUrl]).filter(Boolean))];
  const checks = [];
  for (let offset = 0; offset < urls.length; offset += 12) {
    checks.push(...await Promise.all(urls.slice(offset, offset + 12).map(url => checkSource(url))));
  }
  result.externalSourcesChecked = checks.length;
  result.externalSourceIssues = checks.filter(check => typeof check.status !== 'number' || check.status < 200 || check.status >= 300);
}
console.log(JSON.stringify(result, null, 2));
if (findings.length) process.exitCode = 1;
