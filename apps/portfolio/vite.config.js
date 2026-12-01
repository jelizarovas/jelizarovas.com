import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';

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

export default defineConfig({
  plugins: [react(), tailwindcss(), wwwzardPlacement()],
  base: '/'
});
