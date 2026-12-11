# Linked Art Viewer (`@micropasts/linked-art-viewer`)

A standalone, framework-agnostic viewer for applications that create or consume [Linked Art](https://linked.art/) JSON-LD. Linked Art Viewer turns Linked Art objects into navigable network graphs, collapsible trees, formatted JSON and RDF exports without requiring a host framework or runtime CDN.

Built with D3.js, `jsonld.js` and bundled Tailwind CSS v4, it is available as a standard JavaScript class and as an encapsulated **Shadow DOM Web Component** (`<linked-art-viewer>`).

| Live demo | Documentation | npm package |
| --- | --- | --- |
| [Interactive playground](https://micropasts.github.io/linked-art-viewer/) | [Integration guide](https://micropasts.github.io/linked-art-viewer/guide/) | [`@micropasts/linked-art-viewer`](https://www.npmjs.com/package/@micropasts/linked-art-viewer) |

![Linked Art Viewer showing a connected Linked Art network graph](./images/screenshot.jpg)

The project supports modern browsers and works with any bundler or CMS. It is intended for applications that already produce or retrieve Linked Art JSON-LD. It has no runtime CDN dependency, no required host CSS framework, and no server-side Linked Art service.

### What is Linked Art?

[Linked Art](https://linked.art/) is a practical, community-developed model for describing artworks, objects, people, places and events as interoperable JSON-LD. It uses familiar web identifiers and explicit relationships to connect museum and collection data across institutions and applications.

For implementation details, consult the [Linked Art documentation](https://linked.art/), [API specification](https://linked.art/api/1.0/) and [worked examples](https://linked.art/example/).

### Who uses Linked Art

Linked Art is used across the museum and cultural heritage sector. Examples include:

* [Yale LUX](https://lux.collections.yale.edu/) for connected Yale museum, library and archive collections.
* [J. Paul Getty Trust](https://www.getty.edu/research/tools/provenance/) for Getty collection information and Linked Open Data services.
* [The Fitzwilliam Museum](https://collection.beta.fitz.ms/) for a Linked Data collection platform.
* [The Rijksmuseum](https://www.rijksmuseum.nl/en/collection) for collection publishing and Linked Data resources.

---

## Features

* **Five synchronized inspection views:** display Linked Art JSON-LD as an interactive D3 network graph, rich node inspector, collapsible JSON tree, formatted JSON-LD or RDF N-Quads/Turtle.
* **Semantic graph navigation:** force-directed and radial layouts, pan and zoom, node dragging, legend filtering, search, keyboard navigation, SVG/PNG export and CIDOC CRM / Linked Art color coding.
* **Connected record details:** view provenance, IIIF manifests, WKT coordinates, temporal spans, actors, places, inscriptions, measurements and visual depictions.
* **Framework-neutral integration:** use the JavaScript class in vanilla HTML, React or Vue, or register the encapsulated `<linked-art-viewer>` custom element.
* **Theme and layout control:** use light or dark themes, eight accent presets, custom colors, design tokens and optional custom CSS.
* **Internationalised interface:** ten built-in locales, including Arabic with RTL layout, plus runtime locale registration and synchronisation events.
* **Flexible data loading:** fetch from a URL, paste or upload JSON-LD, pass an object or JSON string, or update a mounted viewer with `setData()`.
* **Inline or modal presentation:** embed directly in a page or mount a compact trigger button that opens an accessible full-screen dialog.

---

## Architecture

The viewer separates parsing, graph rendering, RDF conversion and presentation so the same data can be used in Light DOM and Shadow DOM integrations:

```mermaid
flowchart LR
  Input["URL / Object / JSON string"] --> Parse["Linked Art Parser"]
  Parse --> Graph["D3 Graph Model"]
  Parse --> Tree["JSON Tree"]
  Parse --> RDF["N-Quads / Turtle"]
  Graph --> Inspector["Node Inspector"]
  Graph --> Export["SVG / PNG Export"]
  Parse --> Shell["Linked Art Viewer Shell"]
  Shell --> WC["Shadow DOM Web Component"]
  Shell --> Framework["JavaScript / React / Vue"]
```

Core source areas:

* `src/index.js` — public class API and viewer state.
* `src/parser.js` — Linked Art graph normalization.
* `src/views.js` — tree, RDF and HTML rendering helpers.
* `src/template.js` — inline, modal and viewer shell markup.
* `src/theme.js` and `src/style.css` — themes and design tokens.
* `src/web-component.js` — encapsulated custom element.
* `src/i18n/` — locale definitions and runtime localisation.

---

## Installation & Quick Start

Install the package via npm:

```bash
npm install @micropasts/linked-art-viewer
```

### Standard JavaScript Import

Import both the `LinkedArtViewer` class and its bundled stylesheet:

```javascript
import { LinkedArtViewer } from '@micropasts/linked-art-viewer';
import '@micropasts/linked-art-viewer/style.css';

// Initialize an inline viewer from a Linked Art endpoint URL
const viewer = new LinkedArtViewer('#viewer', {
  url: 'https://data.getty.edu/museum/collection/object/cbeb7d35-e11e-426c-b48d-f028a7c3e056',
  theme: 'dark',
  accent: 'indigo',
  showUrlInput: true,
  height: '680px',
});
```

Ensure your HTML contains the target mount element:

```html
<div id="viewer"></div>
```

### Zero-CSS Web Component Quick Start

If you want complete style isolation inside Shadow DOM without importing a global stylesheet:

```javascript
import '@micropasts/linked-art-viewer/web-component';
```

```html
<linked-art-viewer
  url="https://data.getty.edu/museum/collection/object/cbeb7d35-e11e-426c-b48d-f028a7c3e056"
  theme="dark"
  accent="emerald"
  height="640px"
></linked-art-viewer>
```

---

## Usage Patterns

### 1. Parse from a JavaScript Variable (Object or JSON String)

Pass a pre-loaded JSON-LD object or raw JSON string via the `data` option at initialization, or update an existing viewer instance at any time with `setData()`:

```javascript
import { LinkedArtViewer } from '@micropasts/linked-art-viewer';
import '@micropasts/linked-art-viewer/style.css';

const linkedArtRecord = {
  '@context': 'https://linked.art/ns/v1/linked-art.json',
  id: 'https://example.org/object/1',
  type: 'HumanMadeObject',
  _label: 'Marble Bust',
  produced_by: {
    type: 'Production',
    _label: 'Carving of Marble Bust',
    carried_out_by: [
      {
        id: 'https://example.org/person/1',
        type: 'Person',
        _label: 'Unknown Sculptor',
      },
    ],
  },
};

const viewer = new LinkedArtViewer('#viewer', {
  data: linkedArtRecord,
  showUrlInput: false, // Hide the URL input bar when using local data only
});

// Later, swap in a different record
viewer.setData(anotherRecord);
```

### 2. Modal Trigger Mode

Set `modal: true` to render a trigger button that fetches and displays the Linked Art viewer inside an accessible modal overlay (supports `Escape` key and backdrop click to close):

```javascript
import { LinkedArtViewer } from '@micropasts/linked-art-viewer';
import '@micropasts/linked-art-viewer/style.css';

const modalViewer = new LinkedArtViewer('#linked-art-button', {
  modal: true,
  buttonText: 'View Linked Art JSON-LD',
  url: '/api/objects/42/linked-art',
  theme: 'dark',
});
```

### 3. Custom Fetch Headers & Authentication

Pass standard `fetch()` options (such as credentials or authorization headers) via `fetchOptions`:

```javascript
const viewer = new LinkedArtViewer('#viewer', {
  url: '/api/private/linked-art/123',
  fetchOptions: {
    credentials: 'same-origin',
    headers: {
      'X-Requested-With': 'XMLHttpRequest',
    },
  },
});
```

### 4. Framework Integration Examples

#### Vanilla HTML / UMD Script Tag

If you are not using a bundler, load the UMD build and stylesheet directly from `node_modules` or a CDN:

```html
<link rel="stylesheet" href="./node_modules/@micropasts/linked-art-viewer/dist/linked-art-viewer.css" />
<div id="viewer"></div>

<script src="./node_modules/@micropasts/linked-art-viewer/dist/linked-art-viewer.umd.cjs"></script>
<script>
  const viewer = new LinkedArtViewer.LinkedArtViewer('#viewer', {
    url: 'https://data.getty.edu/museum/collection/object/cbeb7d35-e11e-426c-b48d-f028a7c3e056',
  });
</script>
```

#### React

```jsx
import { useEffect, useRef } from 'react';
import { LinkedArtViewer } from '@micropasts/linked-art-viewer';
import '@micropasts/linked-art-viewer/style.css';

export function LinkedArtPanel({ url, data, theme = 'dark', accent = 'indigo' }) {
  const containerRef = useRef(null);
  const viewerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;
    viewerRef.current = new LinkedArtViewer(containerRef.current, {
      url,
      data,
      theme,
      accent,
    });
    return () => viewerRef.current?.destroy();
  }, []);

  useEffect(() => {
    if (viewerRef.current && data) {
      viewerRef.current.setData(data);
    }
  }, [data]);

  useEffect(() => {
    if (viewerRef.current) {
      viewerRef.current.setTheme(theme);
    }
  }, [theme]);

  useEffect(() => {
    if (viewerRef.current) {
      viewerRef.current.setAccent(accent);
    }
  }, [accent]);

  return <div ref={containerRef} />;
}
```

#### Vue 3

```vue
<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { LinkedArtViewer } from '@micropasts/linked-art-viewer';
import '@micropasts/linked-art-viewer/style.css';

const props = defineProps({
  url: String,
  data: Object,
  theme: { type: String, default: 'dark' },
  accent: { type: String, default: 'indigo' },
});

const container = ref(null);
let viewer = null;

onMounted(() => {
  viewer = new LinkedArtViewer(container.value, {
    url: props.url,
    data: props.data,
    theme: props.theme,
    accent: props.accent,
  });
});

onUnmounted(() => {
  viewer?.destroy();
});

watch(() => props.data, (newData) => {
  if (viewer && newData) viewer.setData(newData);
});

watch(() => props.theme, (newTheme) => {
  if (viewer) viewer.setTheme(newTheme);
});

watch(() => props.accent, (newAccent) => {
  if (viewer) viewer.setAccent(newAccent);
});
</script>

<template>
  <div ref="container" />
</template>
```

---

## Shadow DOM Web Component

The `@micropasts/linked-art-viewer/web-component` entry registers a `<linked-art-viewer>` Custom Element backed by an open **Shadow DOM** root. All compiled Tailwind v4 styles are inlined inside the shadow root (and Tailwind `@property` declarations are hoisted once to `document.head`), guaranteeing that host CSS frameworks (Bootstrap, WordPress, Drupal, legacy museum CMS styles) never clash with the viewer—and the viewer never leaks styles into your page.

### Importing & Registration

```javascript
// Auto-registers <linked-art-viewer>
import '@micropasts/linked-art-viewer/web-component';

// Or register under a custom tag name
import { defineLinkedArtViewer } from '@micropasts/linked-art-viewer/web-component';
defineLinkedArtViewer('museum-linked-art');
```

### HTML Attributes

| Attribute | Maps To | Example |
| :--- | :--- | :--- |
| `url` | `url` | `url="https://data.getty.edu/..."` |
| `data` | `data` (JSON string) | `data='{"type":"HumanMadeObject",...}'` |
| `theme` | `theme` (`'light' \| 'dark'`) | `theme="dark"` |
| `accent` | `accent` (preset or CSS color) | `accent="amber"` or `accent="#0d9488"` |
| `modal` | `modal` (boolean) | `modal` or `modal="true"` |
| `button-text` | `buttonText` | `button-text="Inspect Linked Art"` |
| `show-url-input` | `showUrlInput` (boolean) | `show-url-input="false"` |
| `height` | `height` | `height="580px"` |
| `custom-css` | `customCss` | `custom-css=".lav-root { ... }"` |
| `locale` | `locale` (`'en'`, `'fr'`, ..., `'ar'`, `'auto'`) | `locale="cy"` |
| `show-locale-selector` | `showLocaleSelector` (boolean) | `show-locale-selector="true"` |
| `messages` | `messages` (JSON overrides) | `messages='{"brandBadge":"Museum Graph"}'` |
| `logo-src`, `logo-alt`, `logo-href`, `logo-width`, `logo-height` | `logo` (clamped to max 36×36 px) | `logo-src="./logo.webp" logo-alt="MicroPasts" logo-width="32" logo-height="32"` |
| `theme-tokens` | `themeTokens` (JSON object) | `theme-tokens='{"radius":"16px"}'` |
| `accent-strong`, `accent-soft` | `themeTokens.accentStrong` / `accentSoft` | `accent-strong="#b45309"` |
| `font-sans`, `font-mono` | `themeTokens.fontSans` / `fontMono` | `font-sans="Georgia, serif"` |
| `surface-bg`, `panel-bg`, `border-color`, `radius` | Surface & layout tokens | `surface-bg="#0b1120" radius="1rem"` |
| `graph-bg`, `edge-color`, `edge-label-color`, `node-label-color`, `node-type-color` | D3 graph canvas tokens | `graph-bg="#090d18" edge-color="#475569"` |
| `fetch-options` | `fetchOptions` (JSON object) | `fetch-options='{"credentials":"include"}'` |

### Events, Properties & Shadow Parts

`<linked-art-viewer>` dispatches bubbling, composed `CustomEvent`s across the shadow boundary:

| Event | `event.detail` | Triggered When |
| :--- | :--- | :--- |
| `lav-select` | `node \| null` | User clicks a node in the graph or closes the inspector |
| `lav-mode-change` | `'graph' \| 'tree' \| 'raw' \| 'triples'` | Active view tab changes |
| `lav-theme-change` | `'light' \| 'dark'` | Theme switches via header toggle or API |
| `lav-locale-change` | `string` (locale code) | Active locale changes via header selector or `setLocale()` |
| `lav-data-load` | `object` | A Linked Art JSON-LD document is parsed and rendered |
| `lav-error` | `Error` | Fetching or parsing a Linked Art payload fails |

```javascript
const el = document.querySelector('linked-art-viewer');

// Listen for node selections across Shadow DOM
el.addEventListener('lav-select', (event) => {
  console.log('Selected entity:', event.detail);
});

// Pass a JS object directly or inject shadow-scoped CSS
el.data = samplePayload;
el.accent = 'rose';
el.styles = `
  [part="header"] { border-bottom-width: 2px; }
`;
```

You can also style exposed Shadow DOM parts from your host stylesheet using `::part()`:

```css
linked-art-viewer::part(shell) {
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
}
linked-art-viewer::part(header) {
  letter-spacing: 0.01em;
}
linked-art-viewer::part(inspector) {
  backdrop-filter: blur(12px);
}
```

Available parts: `container`, `shell`, `header`, `legend`, `body`, `inspector`, `trigger`, and `modal`.

---

## CSS Theming & Design Tokens

Both `LinkedArtViewer` and `<linked-art-viewer>` support scoped CSS theming without affecting the host document.

### 1. Built-in Accent Presets & Custom Colors

Choose one of 8 curated accent palettes (`indigo`, `emerald`, `amber`, `rose`, `sky`, `violet`, `teal`, `slate`) or pass any valid CSS color (`#hex`, `rgb()`, `hsl()`, `oklch()`):

```javascript
const viewer = new LinkedArtViewer('#viewer', {
  data: samplePayload,
  theme: 'dark',
  accent: 'teal', // or '#b45309' or 'oklch(0.65 0.18 250)'
});

// Update dynamically at runtime
viewer.setAccent('amber');
```

### 2. Fine-Grained Design Tokens (`themeTokens`)

Pass `themeTokens` to customize surfaces, typography, border radii, D3 graph canvas colors, and per-class CIDOC-CRM node colors:

```javascript
const viewer = new LinkedArtViewer('#viewer', {
  data: samplePayload,
  theme: 'dark',
  accent: 'amber',
  themeTokens: {
    fontSans: '"Inter", system-ui, sans-serif',
    fontMono: '"JetBrains Mono", monospace',
    surfaceBg: '#0c0a09',
    panelBg: '#1c1917',
    borderColor: '#44403c',
    radius: '1rem',
    graphBg: '#141210',
    edgeColor: '#78716c',
    edgeLabelColor: '#a8a29e',
    nodeLabelColor: '#fafaf9',
    nodeTypeColor: '#d6d3d1',
    nodeColors: {
      HumanMadeObject: '#eab308',
      Person: '#38bdf8',
      Place: '#34d399',
    },
    cssVars: {
      '--lav-accent-strong': '#d97706',
    },
  },
});
```

### 3. Pure CSS Custom Properties

You can also theme the viewer purely from CSS (works on a parent container in Light DOM or directly on `<linked-art-viewer>` in Shadow DOM, because CSS custom properties inherit across the shadow boundary):

```css
linked-art-viewer.museum-theme,
.museum-theme .lav-root {
  --lav-surface: #0f172a;
  --lav-panel: #1e293b;
  --lav-border: #334155;
  --lav-graph-bg: #020617;
  --lav-radius: 14px;
  --lav-font-sans: 'Source Sans 3', system-ui, sans-serif;
  --lav-edge-color: #64748b;
  --lav-edge-label: #94a3b8;
  --lav-node-label: #f8fafc;
  --lav-node-type: #cbd5e1;
  --lav-node-HumanMadeObject: #f59e0b;
  --lav-node-Place: #10b981;
}
```

---

## Internationalisation (i18n)

`@micropasts/linked-art-viewer` ships with the same **10 built-in languages** as `@micropasts/chrono-manifest`, with automatic BCP-47 normalisation (`fr-CA` → `fr`, `cy-GB` → `cy`, `ar-EG` → `ar`), automatic right-to-left (`dir="rtl"`) layout mirroring for Arabic, and runtime locale synchronisation.

| Code | Language | Native Label | Direction |
| :--- | :--- | :--- | :--- |
| `en` | English | English | `ltr` |
| `fr` | French | Français | `ltr` |
| `de` | German | Deutsch | `ltr` |
| `es` | Spanish | Español | `ltr` |
| `it` | Italian | Italiano | `ltr` |
| `cy` | Welsh | Cymraeg | `ltr` |
| `ar` | Arabic | العربية | `rtl` |
| `nl` | Dutch | Nederlands | `ltr` |
| `pt` | Portuguese | Português | `ltr` |
| `el` | Greek | Ελληνικά | `ltr` |

### Synchronising with ChronoManifest (or any Host App)

Pass `locale` at construction time and call `viewer.setLocale(locale)` whenever your host application's language changes (for example, inside `LinkedArtStagePane.tsx` or `ProvenanceDrawer.tsx` in `@micropasts/chrono-manifest`):

```javascript
import { LinkedArtViewer, registerLocale } from '@micropasts/linked-art-viewer';

const viewer = new LinkedArtViewer('#viewer', {
  data: record,
  locale: 'cy', // or 'auto' to detect from navigator.languages
  showLocaleSelector: false, // set true to show an in-header language dropdown
  onLocaleChange: (nextLocale) => {
    console.log('Viewer locale changed to:', nextLocale);
  },
});

// Sync dynamically when the host app switches language (e.g. from ChronoManifest)
viewer.setLocale('ar'); // Switches all UI text to Arabic and applies dir="rtl"

// Register a custom language at runtime (falls back to English for omitted keys)
registerLocale('ja', { modeGraph: 'グラフ', modeTree: 'ツリー' }, { label: 'Japanese', nativeLabel: '日本語', dir: 'ltr' });
```

---

## Configuration Options & API

Pass these options as the second argument to `new LinkedArtViewer(target, options)`:

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `url` | `string` | `''` | Linked Art JSON-LD endpoint URL to fetch. In inline mode, loads immediately on mount; in modal mode, lazy-loads when the modal opens. |
| `data` | `object \| string \| null` | `null` | Pre-loaded Linked Art JSON-LD object or JSON string. Takes precedence over `url` on initial render. |
| `theme` | `'light' \| 'dark'` | `'dark'` | Initial color theme of the viewer UI and D3 graph canvas. Users can switch themes via the header toggle button. |
| `accent` | `string` | `''` (`'indigo'`) | Accent preset (`indigo`, `emerald`, `amber`, `rose`, `sky`, `violet`, `teal`, `slate`) or any valid CSS color. |
| `themeTokens` | `object \| null` | `null` | Scoped design token overrides (`surfaceBg`, `panelBg`, `borderColor`, `radius`, `fontSans`, `fontMono`, `graphBg`, `edgeColor`, `edgeLabelColor`, `nodeLabelColor`, `nodeTypeColor`, `nodeColors`, `cssVars`). |
| `customCss` | `string` | `''` | Optional CSS string injected into a `<style>` tag inside the viewer wrapper. |
| `logo` | `string \| { src, alt?, href?, width?, height? } \| null` | `null` | Optional toolbar logo rendered in the header (automatically constrained to a maximum of `36×36` px). |
| `locale` | `string` | `'en'` | UI locale (`'en'`, `'fr'`, `'de'`, `'es'`, `'it'`, `'cy'`, `'ar'`, `'nl'`, `'pt'`, `'el'`, `'auto'`, or a custom registered locale). |
| `messages` | `Record<string, string> \| null` | `null` | Per-instance translation overrides merged on top of the active locale dictionary. |
| `showLocaleSelector` | `boolean` | `false` | Displays a compact language selector dropdown in the viewer header. |
| `onLocaleChange` | `(locale: string) => void` | `null` | Callback fired when the active locale changes. |
| `modal` | `boolean` | `false` | When `true`, mounts a trigger button that opens the viewer inside a modal dialog. When `false`, renders inline. |
| `buttonText` | `string` | `'View Linked Art JSON-LD'` | Label text for the modal trigger button (used when `modal: true`). |
| `showUrlInput` | `boolean` | `true` | Displays an interactive URL input bar and Load button in the viewer header. |
| `height` | `string` | `'680px'` | CSS height of the inline viewer container (minimum `520px`). Ignored when `modal: true` (uses `85vh`). |
| `fetchOptions` | `RequestInit` | `{}` | Additional options passed to `fetch()` when requesting `url` (e.g., `headers`, `credentials`). |
| `onNodeSelect` | `(node \| null) => void` | `null` | Callback fired when a graph node is selected or deselected. |
| `onModeChange` | `(mode) => void` | `null` | Callback fired when the active view mode changes. |
| `onThemeChange` | `(theme) => void` | `null` | Callback fired when the theme toggles between `'light'` and `'dark'`. |
| `onDataLoad` | `(data) => void` | `null` | Callback fired when a Linked Art payload is parsed and loaded. |
| `onError` | `(err: Error) => void` | `null` | Callback fired when fetching or parsing fails. |

### Instance Methods

Once instantiated (`const viewer = new LinkedArtViewer(...)`), the following methods are available:

| Method | Signature | Description |
| :--- | :--- | :--- |
| `loadUrl(url)` | `(url: string) => Promise<void>` | Fetches Linked Art JSON-LD from `url` and renders the active view. |
| `setData(json)` | `(json: object \| string) => void` | Parses and renders a JSON-LD object or JSON string immediately. |
| `setMode(mode)` | `(mode: 'graph' \| 'tree' \| 'raw' \| 'triples' \| 'turtle') => Promise<void>` | Switches the active tab (`graph`, `tree`, `raw` JSON, `triples` N-Quads, or `turtle` `.ttl`). |
| `setLayout(layout)` | `(layout: 'force' \| 'radial') => void` | Switches between Force-Directed and Radial Tree graph layouts. |
| `expandUri(uri)` | `(uri: string) => Promise<void>` | Dereferences a Linked Art entity URI and merges its subgraph into the current graph. |
| `zoomToFit()` | `() => void` | Fits the active graph neatly within the viewport. |
| `exportSvg()` / `exportPng()` | `() => void` | Downloads the current graph visualization as SVG or 2x PNG. |
| `setTheme(theme)` | `(theme: 'light' \| 'dark') => void` | Sets the viewer theme and re-renders graph node/edge colors to match. |
| `toggleTheme()` | `() => void` | Toggles between `'light'` and `'dark'` themes. |
| `setAccent(accent)` | `(accent: string) => void` | Updates the accent preset or custom color and refreshes graph styling. |
| `setThemeTokens(tokens)` | `(tokens: object \| null) => void` | Updates scoped CSS custom property tokens and refreshes graph/inspector styling. |
| `setCustomCss(css)` | `(css: string) => void` | Replaces the viewer's injected custom CSS string. |
| `setLogo(logo)` | `(logo: string \| object \| null) => void` | Sets or clears the toolbar logo (clamped to 36×36 px max). |
| `setLocale(locale)` | `(locale: string) => void` | Switches the UI language, updates `lang` and `dir` (`ltr`/`rtl`), and re-renders localized strings while preserving loaded data and view state. |
| `getLocale()` | `() => string` | Returns the currently active normalised locale code. |
| `setMessages(overrides)` | `(overrides: object \| null) => void` | Applies or clears per-instance translation overrides. |
| `openModal()` | `() => void` | Opens the modal dialog (when `modal: true`). |
| `closeModal()` | `() => void` | Closes the modal dialog (when `modal: true`). |
| `destroy()` | `() => void` | Stops any running D3 force simulation, removes global listeners, and clears the container. |

---

## Visual Indicators & Node Legend

In **Graph** mode, click **Legend & Filters** in the graph bar to open the slide-over **Legend Drawer** (`part="legend-drawer"`), which displays live entity counts for the active record, interactive category filters, and full coverage of Linked Art v1.0 / v1.1 CIDOC-CRM classes:

* **Node Colors by Linked Art Category:**
  * **Amber / Yellow (`#f59e0b` – `#eab308`):** `HumanMadeObject`, `Set`, `Collection`, `PhysicalThing`, `PhysicalFeature`
  * **Purple (`#a855f7` – `#6d28d9`):** `Production`, `Creation`, `Modification`, `Destruction`, `Activity`, `Event`, `Period`, `Encounter`, `Move`, `Acquisition`, `TransferOfCustody`, `TransferOfTitle`, `Payment`, `AttributeAssignment`, `Formation`, `Dissolution`, `Birth`, `Death`, `Joining`, `Leaving`, `BeginningOfExistence`, `EndOfExistence`, `PartAddition`, `PartRemoval`, `ProvenanceEntry`
  * **Indigo (`#818cf8`):** `TimeSpan`
  * **Blue (`#3b82f6` / `#0284c7`):** `Person`, `Group`, `Actor`
  * **Emerald (`#10b981`):** `Place`
  * **Pink (`#ec4899` / `#f472b6`):** `Type`, `Language`, `Concept`
  * **Orange (`#fb923c`):** `Material`
  * **Cyan (`#06b6d4` – `#0ea5e9`):** `Dimension`, `MeasurementUnit`, `MonetaryAmount`, `Currency`
  * **Teal / Sky (`#14b8a6` – `#38bdf8`):** `LinguisticObject`, `Name`, `Identifier`, `InformationObject`, `PropositionalObject`
  * **Rose (`#f43f5e` – `#e11d48`):** `VisualItem`, `DigitalObject`, `DigitalService`
  * **Red / Coral (`#ef4444` / `#f97316`):** `Right`, `Phase`
* **Corner Dots on Nodes:**
  * **Green dot (top-right):** Node has WKT geographic coordinates (`defined_by`) with an OpenStreetMap link in the inspector.
  * **Rose dot (top-right):** Node has an associated image preview (`access_point` / `digitally_shown_by`).
  * **Indigo dot (top-left):** Event or activity node has an attached `TimeSpan`.

---

## Development & Building

```bash
# Install dependencies
npm install

# Start local dev sandbox (serves index.html)
npm run dev

# Build npm library bundle + Shadow DOM web component (outputs to dist/)
npm run build

# Regenerate the multi-page documentation site in docs/guide/ from readme.md
npm run docs:sync

# Run automated test suite
npm test

# Build static GitHub Pages demo site + docs/guide/ (outputs to docs/)
npm run build:docs

# Preview the generated GitHub Pages build locally
npm run preview:docs
```

---

## License

This project is licensed under the **Mozilla Public License Version 2.0 (MPL-2.0)** — see the [LICENSE.md](./LICENSE.md) file for details.
