// Bundles the admin panel into ONE self-contained file you can open by double-click or host anywhere.
// Run: node scripts/build-panel.mjs   (writes AhmadQteit-Admin.html). Needs esbuild (npm i -D esbuild).
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

for (const [entry, page, out, name] of [['src/admin/main.tsx', 'admin.html', 'AhmadQteit-Admin.html', 'site editor'], ['src/crm/main.tsx', 'crm.html', 'AhmadQteit-CRM.html', 'CRM']]) {
const r = await build({ entryPoints: [entry], bundle: true, minify: true, write: false, outdir: 'out', format: 'iife', jsx: 'automatic', loader: { '.png': 'dataurl', '.jpg': 'dataurl' } });
const js = r.outputFiles.find((f) => f.path.endsWith('.js')).text.replace(/<\/script/g, '<\\/script');
const css = r.outputFiles.find((f) => f.path.endsWith('.css')).text;
const html = readFileSync(page, 'utf8')
  .replace(/<script type="module"[^>]*><\/script>/, '')
  .replace('<meta charset="utf-8" />', `<meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; connect-src https://*.neon.tech; base-uri 'none'; form-action 'none'" />`)
  .replace('</head>', () => `<style>${css}</style></head>`)
  .replace('</body>', () => `<script>${js}</script></body>`);
writeFileSync(out, html);
console.log(name, (html.length / 1024).toFixed(0) + ' KB');
}
