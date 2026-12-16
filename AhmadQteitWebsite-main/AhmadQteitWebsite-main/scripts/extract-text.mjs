// Lists every t('English', 'Arabic') on the site so the admin panel can edit it.
// Run: node scripts/extract-text.mjs   (writes src/admin/manifest.json)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'src/app/components';
const seen = new Map();

function readString(src, i) {
  const q = src[i];
  if (q !== "'" && q !== '"' && q !== '`') return null;
  let out = '';
  for (i++; i < src.length; i++) {
    const c = src[i];
    if (c === '\\') {
      const n = src[++i];
      out += n === 'n' ? '\n' : n === 'u' ? String.fromCharCode(parseInt(src.slice(i + 1, i + 5), 16)) : n;
      if (n === 'u') i += 4;
    } else if (c === q) return { s: out, end: i + 1 };
    else if (q === '`' && c === '$' && src[i + 1] === '{') return null; // template with variables
    else out += c;
  }
  return null;
}
const skip = (src, i) => { while (/\s/.test(src[i])) i++; return i; };

for (const f of readdirSync(dir).filter((x) => x.endsWith('.tsx'))) {
  const src = readFileSync(join(dir, f), 'utf8');
  const re = /(?<![\w.$])t\(/g;
  let m;
  while ((m = re.exec(src))) {
    let i = skip(src, m.index + 2);
    const a = readString(src, i);
    if (!a) continue;
    i = skip(src, a.end);
    if (src[i] !== ',') continue;
    i = skip(src, i + 1);
    const b = readString(src, i);
    if (!b) continue;
    if (!seen.has(a.s)) seen.set(a.s, { key: a.s, en: a.s, ar: b.s, section: f.replace('.tsx', '') });
  }
}
const list = [...seen.values()].filter((x) => /[A-Za-z؀-ۿ]/.test(x.en));
writeFileSync('src/admin/manifest.json', JSON.stringify(list, null, 1));
console.log(list.length + ' editable texts');
