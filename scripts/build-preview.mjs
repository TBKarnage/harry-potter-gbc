import fs from 'node:fs';
import path from 'node:path';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

const rootDir = path.resolve(import.meta.dirname, '..');
const outDir = path.join(rootDir, 'dist-preview');
const versionTag = process.argv[2] || 'v1';
const artifactDir =
  process.env.ARTIFACT_DIR ||
  '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/ccb112eb-7b60-4a27-bbaa-4949debd8cf9';

const pwaStubPlugin = {
  name: 'pwa-register-stub',
  resolveId(id) {
    if (id === 'virtual:pwa-register') return '\0virtual:pwa-register';
    return null;
  },
  load(id) {
    if (id === '\0virtual:pwa-register') {
      return 'export function registerSW() { return () => Promise.resolve(); }';
    }
    return null;
  },
};

await build({
  root: rootDir,
  configFile: false,
  base: './',
  plugins: [pwaStubPlugin, react()],
  build: {
    outDir,
    emptyOutDir: true,
    cssCodeSplit: false,
    assetsInlineLimit: 3_000_000,
    rollupOptions: {
      input: path.join(rootDir, 'src/main.tsx'),
      output: {
        format: 'iife',
        name: 'HogwartsPocketChroniclesApp',
        entryFileNames: 'bundle.js',
        assetFileNames: 'assets/[name].[ext]',
      },
    },
  },
});

const jsCode = fs
  .readFileSync(path.join(outDir, 'bundle.js'), 'utf8')
  .replace(/<\/script/gi, '<\\/script');

let cssCode = '';
const assetsDir = path.join(outDir, 'assets');
if (fs.existsSync(assetsDir)) {
  for (const f of fs.readdirSync(assetsDir)) {
    if (f.endsWith('.css')) {
      cssCode += fs.readFileSync(path.join(assetsDir, f), 'utf8') + '\n';
    }
  }
}

const svgRaw = fs.readFileSync(path.join(rootDir, 'public/icons/icon.svg'), 'utf8');
const svgDataUri = `data:image/svg+xml;base64,${Buffer.from(svgRaw, 'utf8').toString('base64')}`;

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
    <title>Hogwarts Pocket Chronicles — Game Boy Color RPG Sub-Hub</title>
    <link rel="icon" type="image/svg+xml" href="${svgDataUri}" />
    <style>
${cssCode}
/* Explicit pixel height override so inline <agent-embed> never collapses to zero height */
html, body, #root, .app-shell {
  height: max(680px, 100vh) !important;
  min-height: 680px !important;
}
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script>
${jsCode}
    </script>
  </body>
</html>
`;

fs.mkdirSync(artifactDir, { recursive: true });
const artifactHtmlPath = path.join(artifactDir, `harry-potter-gbc_${versionTag}.html`);
fs.writeFileSync(artifactHtmlPath, html, 'utf8');

const metadataPath = `${artifactHtmlPath}.metadata.json`;
fs.writeFileSync(
  metadataPath,
  JSON.stringify(
    {
      artifactType: 'ARTIFACT_TYPE_OTHER',
      summary: `Interactive standalone live preview of Hogwarts Pocket Chronicles (${versionTag}) — Game Boy Color RPG sub-hub featuring Book 1 (The Sorcerer's Stone) and Book 2 (The Chamber of Secrets) powered by wizarding-rpg-engine.`,
      userFacing: true,
    },
    null,
    2
  ),
  'utf8'
);

console.log(
  `Built standalone preview: ${artifactHtmlPath} (${Math.round(html.length / 1024)} KB)`
);
