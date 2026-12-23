#!/usr/bin/env node
/* i18n:check - fails when
 *  1. a key exists in en but not in ta / hi (dev-only namespaces are skipped), or
 *  2. a static t('key') used in src/ is missing in en.
 * Hindi values starting with "[HI]" are placeholders waiting for client review (reported, not failed). */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', 'src');
const LOCALES = path.join(ROOT, 'core', 'i18n', 'locales');
const DEV_ONLY = ['gallery', 'demo', 'dev'];
/** Keys filled at runtime (server labels, form field ids) are looked up with defaultValue and are not checked. */
const DYNAMIC_PREFIXES = ['form.'];

const flat = (o, p = '', out = {}) => {
  Object.entries(o).forEach(([k, v]) => (v && typeof v === 'object' ? flat(v, p ? `${p}.${k}` : k, out) : (out[p ? `${p}.${k}` : k] = v)));
  return out;
};
const load = l => flat(JSON.parse(fs.readFileSync(path.join(LOCALES, l, 'common.json'), 'utf8')));
const en = load('en');
const ta = load('ta');
const hi = load('hi');
const bn = load('bn');
const base = k => k.replace(/_(one|other|zero|two|few|many)$/, '');
const enBases = new Set(Object.keys(en).map(base));

let failed = false;
const report = (title, list) => {
  if (list.length) {
    failed = true;
    console.error(`\n✖ ${title} (${list.length})`);
    list.slice(0, 80).forEach(k => console.error('   ' + k));
    if (list.length > 80) console.error(`   ... +${list.length - 80} more`);
  }
};

const skip = k => DEV_ONLY.includes(k.split('.')[0]) || DYNAMIC_PREFIXES.some(p => k.startsWith(p));
report('keys in en but missing in ta', Object.keys(en).filter(k => !skip(k) && !(k in ta)));
report('keys in en but missing in hi', Object.keys(en).filter(k => !skip(k) && !(k in hi)));
report('keys in en but missing in bn', Object.keys(en).filter(k => !skip(k) && !(k in bn)));

const files = [];
(function walk(d) {
  fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== '__tests__' && e.name !== 'locales') walk(p); }
    else if (/\.(ts|tsx)$/.test(e.name) && !/\.test\./.test(e.name)) files.push(p);
  });
})(ROOT);
const used = new Map();
const re = /\bt\(\s*(['"`])([A-Za-z][\w.]*)\1\s*[,)]/g;
const reKey = /\b(?:titleKey|labelKey|messageKey)\s*[:=]\s*(['"`])([A-Za-z][\w.]*)\1/g;
files.forEach(f => {
  const s = fs.readFileSync(f, 'utf8');
  for (const r of [re, reKey]) for (const m of s.matchAll(r)) if (m[2].includes('.')) used.set(m[2], path.relative(ROOT, f));
});
report('t() keys used in code but missing in en', [...used].filter(([k]) => !enBases.has(k) && !skip(k)).map(([k, f]) => `${k}   (${f})`));

const placeholders = Object.entries(hi).filter(([, v]) => typeof v === 'string' && v.startsWith('[HI]')).length;
console.log(`\ni18n: en ${Object.keys(en).length} keys, ta ${Object.keys(ta).length}, hi ${Object.keys(hi).length}; Hindi placeholders awaiting review: ${placeholders}; bn ${Object.keys(bn).length}`);
if (failed) process.exit(1);
console.log('✔ i18n:check passed');
