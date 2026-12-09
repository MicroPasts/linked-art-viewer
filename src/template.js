/* Copyright (c) 2026 Daniel Pett / MicroPasts
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { escapeHtml, sanitizeUrl } from './views.js';

function sanitizeLogoSrc(rawSrc) {
  if (typeof rawSrc !== 'string') return null;
  const cleaned = rawSrc.replace(/[\u0000-\u001F\u007F]+/g, '').trim();
  if (!cleaned) return null;
  // Allow relative paths (./, ../, / or simple filename) and safe image data URIs
  if (/^(\.{0,2}\/|[^:]+$)/.test(cleaned) && !cleaned.startsWith('//')) {
    return cleaned;
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,/i.test(cleaned)) {
    return cleaned;
  }
  return sanitizeUrl(cleaned, false);
}

export function renderLogoHtml(logo) {
  if (!logo) return '';
  const cfg = typeof logo === 'string' ? { src: logo } : logo;
  if (!cfg || typeof cfg !== 'object') return '';

  const safeSrc = sanitizeLogoSrc(cfg.src);
  if (!safeSrc) return '';

  const clampDim = (val) => {
    const num = Number(val);
    if (!Number.isFinite(num) || num <= 0) return null;
    return Math.min(36, Math.max(12, Math.round(num)));
  };

  const w = clampDim(cfg.width);
  const h = clampDim(cfg.height);
  const alt = escapeHtml(cfg.alt || 'Logo');
  const safeHref = cfg.href ? sanitizeUrl(cfg.href, false) : null;

  const sizeStyle = `max-width: 36px; max-height: 36px;${w ? ` width: ${w}px;` : ''}${h ? ` height: ${h}px;` : ''}`;
  const imgTag = `<img part="logo" src="${escapeHtml(safeSrc)}" alt="${alt}" style="${sizeStyle}" class="object-contain rounded shrink-0" />`;

  if (safeHref) {
    return `<a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center shrink-0 hover:opacity-90 transition" title="${alt}">${imgTag}</a>`;
  }
  return `<span class="inline-flex items-center shrink-0">${imgTag}</span>`;
}

export function renderModalWrapper(buttonText) {
  return `
    <button type="button" part="trigger" data-action="open-modal" class="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md shadow-xs hover:bg-slate-50 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:text-slate-300 dark:border-slate-800/60 dark:hover:bg-slate-800/60 dark:focus:ring-indigo-400 dark:bg-slate-900">
      <svg class="w-4 h-4 text-amber-600 dark:text-amber-400" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 2a10 10 0 1 0 10 10A10.011 10.011 0 0 0 12 2Zm0 18a8 8 0 1 1 8-8 8.009 8.009 0 0 1-8 8Zm-1-13h2v6h-2Zm0 8h2v2h-2Z"/>
      </svg>
      ${escapeHtml(buttonText)}
    </button>
    <div part="modal" data-el="modal-backdrop" class="hidden fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true">
      <div data-action="close-modal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity dark:bg-slate-950/70"></div>
      <div class="flex min-h-full items-center justify-center p-4">
        <div part="shell" data-el="viewer-shell" style="height: 85vh; min-height: 540px;" class="relative w-full max-w-6xl rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden"></div>
      </div>
    </div>
  `;
}

export function renderInlineWrapper(height) {
  return `
    <div part="shell" data-el="viewer-shell" style="height: ${escapeHtml(height)}; min-height: 520px;" class="relative w-full rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 shadow-lg flex flex-col overflow-hidden"></div>
  `;
}

export function renderViewerShell({
  showUrlInput,
  currentUrl,
  modal,
  logo,
  locale = 'en',
  showLocaleSelector = false,
  locales = [],
  t = (k) => k,
}) {
  const urlInputHtml = showUrlInput
    ? `
      <form data-el="url-form" class="flex items-center gap-1.5 flex-1 max-w-md mx-2">
        <input
          type="url"
          data-el="url-input"
          value="${escapeHtml(currentUrl)}"
          placeholder="${escapeHtml(t('urlPlaceholder'))}"
          aria-label="${escapeHtml(t('urlInputAria'))}"
          class="w-full px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
        />
        <button type="submit" class="px-2.5 py-1 text-xs font-medium rounded bg-indigo-600 hover:bg-indigo-500 text-white transition shrink-0">
          ${escapeHtml(t('loadBtn'))}
        </button>
      </form>
    `
    : '';

  const localeSelectHtml =
    showLocaleSelector && locales.length
      ? `
      <select
        data-el="locale-select"
        aria-label="${escapeHtml(t('languageSelectAria'))}"
        title="${escapeHtml(t('languageSelectAria'))}"
        class="px-2 py-1 text-xs font-medium rounded text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
      >
        ${locales
          .map(
            (loc) =>
              `<option value="${escapeHtml(loc.code)}"${loc.code === locale ? ' selected' : ''}>${escapeHtml(loc.nativeLabel)}</option>`
          )
          .join('')}
      </select>
    `
      : '';

  const closeBtnHtml = modal
    ? `
      <button type="button" data-action="close-modal" class="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition ml-1" title="${escapeHtml(t('closeBtn'))}" aria-label="${escapeHtml(t('closeBtn'))}">
        <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    `
    : '';

  const logoHtml = renderLogoHtml(logo);

  return `
    <!-- Header -->
    <div part="header" data-el="viewer-header" class="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/90">
      <div class="flex items-center gap-2.5">
        <span data-el="logo-slot" class="inline-flex items-center empty:hidden">${logoHtml}</span>
        <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30">
          ${escapeHtml(t('brandBadge'))}
        </span>
        <span data-el="context-url" class="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[180px] hidden xl:inline"></span>
      </div>

      ${urlInputHtml}

      <!-- Actions & Toggles -->
      <div class="flex flex-wrap items-center gap-1.5">
        <div role="tablist" aria-label="${escapeHtml(t('modesAria'))}" class="inline-flex rounded-md bg-slate-200/80 dark:bg-slate-900 p-0.5 border border-slate-300 dark:border-slate-700">
          <button type="button" role="tab" data-mode="graph" class="px-2.5 py-1 text-xs font-medium rounded transition flex items-center gap-1">${escapeHtml(t('modeGraph'))}</button>
          <button type="button" role="tab" data-mode="tree" class="px-2.5 py-1 text-xs font-medium rounded transition">${escapeHtml(t('modeTree'))}</button>
          <button type="button" role="tab" data-mode="raw" class="px-2.5 py-1 text-xs font-medium rounded transition">${escapeHtml(t('modeJson'))}</button>
          <button type="button" role="tab" data-mode="triples" class="px-2.5 py-1 text-xs font-medium rounded transition">${escapeHtml(t('modeNQuads'))}</button>
          <button type="button" role="tab" data-mode="turtle" class="px-2.5 py-1 text-xs font-medium rounded transition">${escapeHtml(t('modeTurtle'))}</button>
        </div>

        <button type="button" data-action="copy" class="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded transition">
          ${escapeHtml(t('copyFormat', { format: t('modeJson') }))}
        </button>

        <button type="button" data-action="download" title="${escapeHtml(t('downloadTitle'))}" class="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded transition">
          ${escapeHtml(t('downloadBtn'))}
        </button>

        ${localeSelectHtml}

        <!-- Light / Dark Theme Toggle -->
        <button type="button" data-action="toggle-theme" title="${escapeHtml(t('toggleThemeTitle'))}" aria-label="${escapeHtml(t('toggleThemeTitle'))}" class="p-1.5 rounded text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 transition">
          <svg data-el="icon-sun" class="w-4 h-4 hidden dark:block text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
          <svg data-el="icon-moon" class="w-4 h-4 block dark:hidden text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
          </svg>
        </button>

        ${closeBtnHtml}
      </div>
    </div>

    <!-- Graph Bar (Legend Drawer Toggle, Stats & Node Search) -->
    <div part="legend" data-el="legend-bar" class="shrink-0 flex flex-wrap items-center gap-2 px-4 py-2 bg-slate-100/70 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800/60 text-[11px] text-slate-600 dark:text-slate-400">
      <button
        type="button"
        data-action="toggle-legend"
        aria-expanded="false"
        aria-controls="lav-legend-drawer"
        class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold transition cursor-pointer"
      >
        <svg class="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h10" />
        </svg>
        <span>${escapeHtml(t('legendBtn'))}</span>
        <span data-el="filter-count-badge" class="hidden px-1.5 py-0.2 rounded-full bg-indigo-600 text-white text-[10px] font-bold">0</span>
      </button>

      <span data-el="graph-stats" class="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:inline"></span>

      <button type="button" data-action="clear-filters" class="hidden px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-semibold transition">${escapeHtml(t('resetFilters'))}</button>

      <div class="ms-auto flex items-center gap-2">
        <input
          type="search"
          data-el="graph-search"
          placeholder="${escapeHtml(t('searchNodesPlaceholder'))}"
          aria-label="${escapeHtml(t('searchNodesAria'))}"
          class="w-36 sm:w-48 px-2 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
        />
      </div>
    </div>

    <!-- Body -->
    <div part="body" data-el="viewer-body" class="relative flex-1 min-h-0 overflow-hidden bg-slate-50 dark:bg-slate-900">
      <!-- Loading Overlay -->
      <div data-el="loading-overlay" class="hidden absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 text-slate-700 dark:text-slate-300 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs">
        <svg class="animate-spin h-8 w-8 text-indigo-600 dark:text-indigo-500" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <span data-el="loading-text" class="text-sm font-medium">${escapeHtml(t('loadingDefault'))}</span>
      </div>

      <!-- Empty State -->
      <div data-el="empty-state" class="flex flex-col items-center justify-center h-full text-slate-500 dark:text-slate-400 text-sm p-6 text-center">
        <p class="font-medium">${escapeHtml(t('emptyTitle'))}</p>
        <p class="text-xs mt-1">${escapeHtml(t('emptyHint'))} <code class="px-1 py-0.5 rounded bg-slate-200 dark:bg-slate-800">setData()</code>.</p>
      </div>

      <!-- Error State -->
      <div data-el="error-box" class="hidden m-6 p-4 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">
        <p class="font-bold text-sm">${escapeHtml(t('errorTitle'))}</p>
        <p data-el="error-text" class="text-xs mt-1"></p>
      </div>

      <!-- Graph Canvas -->
      <div data-el="view-graph" class="hidden w-full h-full cursor-grab active:cursor-grabbing"></div>

      <!-- Legend & Filter Drawer -->
      <aside
        id="lav-legend-drawer"
        part="legend-drawer"
        data-el="legend-drawer"
        aria-label="${escapeHtml(t('legendDrawerAria'))}"
        class="hidden lav-scroll absolute start-3 top-3 bottom-14 z-10 w-80 max-w-[calc(100%-1.5rem)] overflow-y-auto bg-white/95 dark:bg-slate-950/95 border border-slate-200 dark:border-slate-700/80 rounded-lg p-4 shadow-2xl backdrop-blur-xs text-xs leading-relaxed"
      ></aside>

      <!-- Floating Graph Controls Toolbar -->
      <div data-el="graph-toolbar" class="hidden absolute start-3 bottom-3 z-10 flex flex-wrap items-center gap-1 p-1 rounded-lg bg-white/90 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-700/80 shadow-lg backdrop-blur-xs text-[11px]">
        <button type="button" data-action="zoom-in" title="${escapeHtml(t('zoomIn'))}" aria-label="${escapeHtml(t('zoomIn'))}" class="px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold">+</button>
        <button type="button" data-action="zoom-out" title="${escapeHtml(t('zoomOut'))}" aria-label="${escapeHtml(t('zoomOut'))}" class="px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold">−</button>
        <button type="button" data-action="zoom-fit" title="${escapeHtml(t('zoomFitTitle'))}" class="px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium">${escapeHtml(t('zoomFit'))}</button>
        <button type="button" data-action="reset-layout" title="${escapeHtml(t('resetLayoutTitle'))}" class="px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium">${escapeHtml(t('resetLayout'))}</button>
        <span class="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-0.5"></span>
        <button type="button" data-action="toggle-layout" title="${escapeHtml(t('toggleLayoutTitle'))}" class="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-medium">${escapeHtml(t('layoutForce'))}</button>
        <span class="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-0.5"></span>
        <button type="button" data-action="export-svg" title="${escapeHtml(t('exportSvgTitle'))}" class="px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium">SVG</button>
        <button type="button" data-action="export-png" title="${escapeHtml(t('exportPngTitle'))}" class="px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium">PNG</button>
      </div>

      <!-- Node Inspector Drawer -->
      <div part="inspector" data-el="inspector" class="hidden lav-scroll absolute end-4 top-4 z-10 w-96 max-w-[calc(100%-2rem)] max-h-[85%] overflow-y-auto bg-white/95 dark:bg-slate-950/95 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-2xl backdrop-blur-xs text-xs leading-relaxed"></div>

      <!-- Raw JSON View -->
      <div data-el="view-raw" dir="ltr" class="hidden lav-scroll h-full overflow-auto p-6 font-mono text-xs text-emerald-700 dark:text-emerald-400 bg-white dark:bg-slate-950">
        <pre data-el="raw-pre"></pre>
      </div>

      <!-- Tree View -->
      <div data-el="view-tree" class="hidden lav-scroll h-full overflow-auto p-6 font-mono text-xs bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 select-text">
        <div class="pb-3 mb-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <div class="flex items-center gap-2">
            <button type="button" data-action="expand-tree" class="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition">${escapeHtml(t('expandAll'))}</button>
            <button type="button" data-action="collapse-tree" class="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition">${escapeHtml(t('collapseAll'))}</button>
          </div>
          <span>${escapeHtml(t('treeHint'))}</span>
        </div>
        <div data-el="tree-root" dir="ltr" class="space-y-0.5 font-mono"></div>
      </div>

      <!-- N-Quads View -->
      <div data-el="view-triples" class="hidden lav-scroll h-full overflow-auto p-6 font-mono text-xs bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200">
        <div data-el="triples-content"></div>
      </div>

      <!-- Turtle View -->
      <div data-el="view-turtle" class="hidden lav-scroll h-full overflow-auto p-6 font-mono text-xs bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200">
        <div data-el="turtle-content"></div>
      </div>
    </div>
  `;
}
