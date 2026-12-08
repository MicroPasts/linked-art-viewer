import fs from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const VIRTUAL_CSS_ID = 'virtual:linked-art-viewer-css';
const RESOLVED_VIRTUAL_CSS_ID = `\0${VIRTUAL_CSS_ID}`;

/**
 * Inlines the freshly compiled `dist/linked-art-viewer.css` into the Shadow DOM
 * web component bundle and points `./index.js` at the sibling `./linked-art-viewer.js`
 * entry so zero viewer code is duplicated between the two entry points.
 */
function shadowDomEntryPlugin() {
  const distCssPath = resolve(__dirname, 'dist/linked-art-viewer.css');
  const indexSourcePath = resolve(__dirname, 'src/index.js');

  return {
    name: 'linked-art-viewer-shadow-dom-entry',
    enforce: 'pre',
    resolveId(source, importer) {
      if (source === VIRTUAL_CSS_ID) {
        return RESOLVED_VIRTUAL_CSS_ID;
      }
      if (
        importer &&
        importer.replace(/\\/g, '/').endsWith('/src/web-component.js') &&
        (source === './index.js' || resolve(resolve(importer, '..'), source) === indexSourcePath)
      ) {
        return { id: './linked-art-viewer.js', external: true };
      }
      return null;
    },
    load(id) {
      if (id === RESOLVED_VIRTUAL_CSS_ID) {
        const css = fs.existsSync(distCssPath) ? fs.readFileSync(distCssPath, 'utf8') : '';
        return `export default ${JSON.stringify(css)};\n`;
      }
      return null;
    },
  };
}

export default defineConfig({
  plugins: [shadowDomEntryPlugin()],
  publicDir: false,
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    lib: {
      entry: resolve(__dirname, 'src/web-component.js'),
      name: 'LinkedArtViewerWebComponent',
      formats: ['es'],
      fileName: () => 'web-component.js',
    },
    rollupOptions: {
      external: (id) => id === './linked-art-viewer.js',
    },
  },
});
