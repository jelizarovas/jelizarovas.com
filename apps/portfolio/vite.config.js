import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';
import { shareImage } from '../../core/domain/page-info.js';

const placementFile = fileURLToPath(new URL('./src/characters/wwwzard-placement.json', import.meta.url));

// Dev server only: saves the placement tuner's values (src/characters/PlacementTuner.jsx)
// into wwwzard-placement.json. Accepts known scenes and breakpoints and bounded numbers only.
function wwwzardPlacement() {
  return {
    name: 'wwwzard-placement',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__wwwzard-placement', (request, response) => {
        if (request.method !== 'POST') { response.statusCode = 405; response.end(); return; }
        let body = '';
        request.on('data', chunk => { body += chunk; if (body.length > 2000) request.destroy(); });
        request.on('end', () => {
          try {
            const { section, breakpoint, width, x, y } = JSON.parse(body);
            const placement = JSON.parse(fs.readFileSync(placementFile, 'utf8'));
            const number = (value, min, max) => {
              if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) throw new Error('bad value');
              return Math.round(value * 100) / 100;
            };
            if (!Object.hasOwn(placement, section) || !['desktop', 'mobile'].includes(breakpoint)) throw new Error('bad target');
            placement[section][breakpoint] = { width: number(width, 4, 40), x: number(x, -30, 30), y: number(y, -30, 30) };
            fs.writeFileSync(placementFile, `${JSON.stringify(placement, null, 2)}\n`);
            response.setHeader('Content-Type', 'application/json');
            response.end(JSON.stringify(placement[section][breakpoint]));
          } catch {
            response.statusCode = 400;
            response.end();
          }
        });
      });
    }
  };
}

const appRoot = fileURLToPath(new URL('.', import.meta.url));
const synced = path.join(appRoot, 'src/api/portfolio.local.json');
const fallback = path.join(appRoot, 'src/api/portfolio.json');
const portfolioPath = () => fs.existsSync(synced) ? synced : fallback;

// Build lazy, hashed detail chunks from the same reviewed snapshot as the list.
// No runtime API calls, index of drafts or stale generated source files.
function portfolioContent() {
  const prefix = 'virtual:portfolio/';
  return {
    name: 'portfolio-content',
    resolveId(id) {
      if (id.startsWith(prefix)) return '\0' + id;
    },
    load(id) {
      if (!id.startsWith('\0' + prefix)) return;
      const file = portfolioPath();
      this.addWatchFile(file);
      const data = JSON.parse(fs.readFileSync(file, 'utf8'));
      const key = id.slice(prefix.length + 1);
      if (key !== 'catalog') {
        const [kind, slug] = key.split('/');
        const item = data[kind].find(row => row.slug === slug);
        if (!item) throw new Error('Missing published portfolio item.');
        return 'export default ' + JSON.stringify(kind === 'stories' ? item.contentHtml : item.caseStudy);
      }
      const loaders = [];
      for (const kind of ['projects', 'stories']) {
        for (const item of data[kind]) {
          const body = kind === 'stories' ? 'contentHtml' : 'caseStudy';
          if (!item[body]) continue;
          const route = kind + '/' + item.slug;
          loaders.push(JSON.stringify(route) + ': () => import(' + JSON.stringify(prefix + route) + ')');
          delete item[body];
        }
      }
      return 'export default ' + JSON.stringify(data) + '; export const details = {' + loaders.join(',') + '};';
    }
  };
}

// Preserve the source artwork for future publications. Only copy covers and
// icons referenced by the current public snapshot into the Pages artifact.
function publishedAssets() {
  return {
    name: 'published-portfolio-assets',
    apply: 'build',
    writeBundle({ dir }) {
      const data = fs.readFileSync(portfolioPath(), 'utf8');
      const assets = new Set(data.match(/\/images\/[\w./-]+\.(?:webp|svg|png)/g) || []);
      const folder = path.join(appRoot, 'public');
      fs.cpSync(folder, dir, { recursive: true, filter(file) {
        const url = '/' + path.relative(folder, file).split(path.sep).join('/');
        if (!url.startsWith('/images/') || fs.statSync(file).isDirectory()) return true;
        return url === shareImage || url.startsWith('/images/dock/') || assets.has(url);
      } });
    }
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), wwwzardPlacement(), portfolioContent(), publishedAssets()],
  build: { copyPublicDir: false },
  base: '/'
});
