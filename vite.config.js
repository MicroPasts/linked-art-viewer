import fs from 'node:fs';
import path, { resolve } from 'node:path';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { syncDocsFromReadme } from './scripts/build-docs-pages.mjs';

const VIRTUAL_CSS_ID = 'virtual:linked-art-viewer-css';
const RESOLVED_VIRTUAL_CSS_ID = `\0${VIRTUAL_CSS_ID}`;

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

function createGuideMiddleware(rootDir) {
  const guideDir = path.resolve(rootDir, 'docs', 'guide');
  const imagesDir = path.resolve(rootDir, 'images');

  return (req, res, next) => {
    const urlPath = (req.url || '').split('?')[0];

    if (urlPath === '/guide') {
      res.statusCode = 302;
      res.setHeader('Location', '/guide/index.html');
      res.end();
      return;
    }

    if (urlPath === '/guide/' || urlPath.startsWith('/guide/')) {
      const rel = urlPath === '/guide/' ? 'index.html' : urlPath.slice('/guide/'.length);
      const safeFile = path.resolve(guideDir, rel);
      if (safeFile.startsWith(guideDir) && fs.existsSync(safeFile) && fs.statSync(safeFile).isFile()) {
        const ext = path.extname(safeFile).toLowerCase();
        res.setHeader('Content-Type', CONTENT_TYPES[ext] || 'application/octet-stream');
        fs.createReadStream(safeFile).pipe(res);
        return;
      }
    }

    if (urlPath.startsWith('/images/')) {
      const rel = urlPath.slice('/images/'.length);
      const safeFile = path.resolve(imagesDir, rel);
      if (safeFile.startsWith(imagesDir) && fs.existsSync(safeFile) && fs.statSync(safeFile).isFile()) {
        const ext = path.extname(safeFile).toLowerCase();
        res.setHeader('Content-Type', CONTENT_TYPES[ext] || 'application/octet-stream');
        fs.createReadStream(safeFile).pipe(res);
        return;
      }
    }

    next();
  };
}

/**
 * Automatically regenerates `docs/guide/` from `readme.md` on dev start and whenever
 * `readme.md` changes, while serving `/guide/*` and `/images/*` live during `npm run dev`
 * and `npm run preview:docs`.
 */
function syncReadmeDocsPlugin() {
  const rootDir = __dirname;
  const readmePath = path.resolve(rootDir, 'readme.md');

  return {
    name: 'linked-art-viewer-sync-readme-docs',
    configureServer(server) {
      syncDocsFromReadme({ rootDir });
      server.watcher.add(readmePath);
      server.watcher.on('change', (changedPath) => {
        if (path.resolve(changedPath) === readmePath) {
          const result = syncDocsFromReadme({ rootDir });
          server.config.logger.info(
            `[docs:sync] Rebuilt ${result.pageCount} documentation pages from readme.md`,
            { timestamp: true }
          );
          server.ws.send({ type: 'full-reload' });
        }
      });

      server.middlewares.use(createGuideMiddleware(rootDir));
    },
    configurePreviewServer(server) {
      server.middlewares.use(createGuideMiddleware(rootDir));
    },
  };
}

/**
 * Resolves `virtual:linked-art-viewer-css` during dev and docs builds by importing
 * the Tailwind-processed `src/style.css?inline` so `<linked-art-viewer>` renders
 * identically in the dev sandbox and live demo site.
 */
function devShadowCssPlugin() {
  const stylePath = resolve(__dirname, 'src/style.css').replace(/\\/g, '/');
  return {
    name: 'linked-art-viewer-dev-shadow-css',
    resolveId(source) {
      if (source === VIRTUAL_CSS_ID) {
        return RESOLVED_VIRTUAL_CSS_ID;
      }
      return null;
    },
    load(id) {
      if (id === RESOLVED_VIRTUAL_CSS_ID) {
        return `import css from ${JSON.stringify(`${stylePath}?inline`)};\nexport default css;\n`;
      }
      return null;
    },
  };
}

/**
 * Copies handwritten `.d.ts` files into `dist/` after library builds.
 */
function copyTypesPlugin() {
  return {
    name: 'linked-art-viewer-copy-types',
    closeBundle() {
      const distDir = resolve(__dirname, 'dist');
      if (!fs.existsSync(distDir)) return;
      for (const file of ['index.d.ts', 'web-component.d.ts']) {
        const src = resolve(__dirname, 'src', file);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, resolve(distDir, file));
        }
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  if (mode === 'docs') {
    return {
      base: './',
      plugins: [devShadowCssPlugin(), syncReadmeDocsPlugin(), tailwindcss()],
      build: {
        outDir: 'docs',
        emptyOutDir: true,
      },
    };
  }

  return {
    plugins: [devShadowCssPlugin(), syncReadmeDocsPlugin(), copyTypesPlugin(), tailwindcss()],
    build: {
      lib: {
        entry: resolve(__dirname, 'src/index.js'),
        name: 'LinkedArtViewer',
        fileName: 'linked-art-viewer',
      },
      cssCodeSplit: false,
    },
  };
});
