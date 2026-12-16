import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';

// Two pages: the public site (index.html) and the admin panel (admin.html).
// Content-Security-Policy for the built pages (not injected in dev, where Vite needs inline scripts).
const API = 'https://*.neon.tech';
const csp = (admin: boolean, inlineHashes: string[]) =>
  [
    "default-src 'self'",
    ["script-src 'self'", ...inlineHashes.map((h) => `'sha256-${h}'`)].join(' '),
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    'font-src https://fonts.gstatic.com',
    "img-src 'self' data:",
    `connect-src 'self' ${API}`,
    admin ? "frame-src 'none'" : 'frame-src https://www.youtube-nocookie.com https://player.vimeo.com',
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
const cspPlugin = () => ({
  name: 'csp',
  apply: 'build' as const,
  transformIndexHtml(html: string, ctx: { filename: string }) {
    const admin = /(admin|crm)\.html$/.test(ctx.filename);
    const hashes = [...html.matchAll(/<script>([^<]*)<\/script>/g)].map((m) => createHash('sha256').update(m[1]).digest('base64'));
    return html.replace('<meta charset="utf-8" />', `<meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="${csp(admin, hashes)}" />`);
  },
});

export default defineConfig({
  plugins: [react(), cspPlugin()],
  build: {
    rollupOptions: {
      input: { main: resolve(__dirname, 'index.html'), admin: resolve(__dirname, 'admin.html'), crm: resolve(__dirname, 'crm.html') },
    },
  },
});
