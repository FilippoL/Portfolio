#!/usr/bin/env node
// Run after a build: node scripts/check-site.mjs [outputDir]
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

const out = resolve(process.argv[2] || '_site');
const SITE = /^https?:\/\/(www\.)?filippolibardi\.co\.uk(?=[/?#]|$)/;

// linked from the publications list but never committed; drop entries once the PDFs exist
const KNOWN_MISSING = new Set([
    '/Curriculum/papers/libardi_2021_nrppg.pdf',
    '/Curriculum/papers/mattas_libardi_2021_bias.pdf',
    '/Curriculum/papers/libardi_2020_decentralised.pdf'
]);

const LEGACY = [
    '/about/',
    '/articles/',
    ...[
        'a-node-alone-is-nothing',
        'centralised-federated-or-peer-to-peer',
        'inheritance-as-a-smart-contract',
        'no-point-stands-alone',
        'old-things-built-to-last',
        'power-of-decentralisation',
        'reactions-werent-built-for-this',
        'what-torrents-already-proved'
    ].map((slug) => `/articles/posts/${slug}/`),
    '/Curriculum/CV.pdf',
    '/Projects/BubbleShooter.zip',
    '/Projects/ZombieHolocaust.zip',
    '/Projects/Glove/FinalReport.pdf',
    '/Projects/HunterGame/HunterWindowsBuild.zip',
    '/Projects/MyBot/BotPresentation.pdf',
    '/Projects/Protodev/PrototypeDevelopmentDocumentation.htm'
];

const walk = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]
    );

// file that would be served for a URL path, or null
function served(path) {
    let file = join(out, path);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    return existsSync(file) ? file : null;
}

if (!existsSync(out)) {
    console.error(`No build at ${out}`);
    process.exit(1);
}

const errors = LEGACY.filter((url) => !served(url)).map((url) => `missing legacy URL ${url}`);
const warnings = new Set();
const ids = new Map();
const idsOf = (file) => {
    if (!ids.has(file)) {
        ids.set(file, new Set([...readFileSync(file, 'utf8').matchAll(/\sid=["']([^"']+)["']/g)].map((m) => m[1])));
    }
    return ids.get(file);
};

for (const file of walk(out)) {
    const rel = relative(out, file).split(sep).join('/');
    // Projects/ and Curriculum/ are archived downloads, not pages of this site
    if (/^(Projects|Curriculum)\//.test(rel) || !/\.(html|css)$/.test(rel)) continue;

    let text = readFileSync(file, 'utf8');
    const refs = [];
    if (rel.endsWith('.html')) {
        // code samples and scripts quote URLs that are not real links; nav-data is real
        const nav = text.match(/<script[^>]*id="nav-data"[^>]*>([\s\S]*?)<\/script>/);
        if (nav) refs.push(...[...nav[1].matchAll(/"(?:href|url)":"([^"]*)"/g)].map((m) => m[1]));
        text = text.replace(/<!--[\s\S]*?-->|<(pre|code)\b[\s\S]*?<\/\1>/g, '')
            .replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/g, '$1</script>');
        for (const [, name, a, b] of text.matchAll(/\s(href|src|srcset|poster)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
            const value = a ?? b;
            refs.push(...(name === 'srcset' ? value.split(',').map((s) => s.trim().split(/\s+/)[0]) : [value]));
        }
    }
    refs.push(...[...text.matchAll(/url\(\s*["']?([^"')]+?)["']?\s*\)/g)].map((m) => m[1]));

    const base = `http://site.invalid/${rel}`;
    for (const raw of refs) {
        const ref = raw.replace(/&amp;/g, '&').replace(SITE, '') || '/';
        const url = new URL(ref, base);
        if (url.host !== 'site.invalid') continue;
        const path = decodeURIComponent(url.pathname);
        const target = served(path);
        if (!target) {
            if (KNOWN_MISSING.has(path)) warnings.add(path);
            else errors.push(`${rel}: broken link ${raw}`);
        } else if (url.hash.length > 1 && target.endsWith('.html') && !idsOf(target).has(decodeURIComponent(url.hash.slice(1)))) {
            errors.push(`${rel}: missing anchor ${raw}`);
        }
    }
}

for (const path of warnings) console.warn(`warning: known missing file ${path}`);
for (const error of [...new Set(errors)]) console.error(error);
console.log(errors.length ? `check-site: ${new Set(errors).size} error(s)` : 'check-site: ok');
process.exit(errors.length ? 1 : 0);
