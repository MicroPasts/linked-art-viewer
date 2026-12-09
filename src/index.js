/* Copyright (c) 2026 Daniel Pett / MicroPasts
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import * as d3 from 'd3';
import './style.css';
import {
  parseLinkedArtGraph,
  mergeLinkedArtSubgraph,
  getNodeColor,
  isEventType,
  getMapUrl,
  NODE_COLORS,
} from './parser.js';
import { renderTreeHtml, formatNQuads, formatTurtle, escapeHtml, sanitizeHtml, sanitizeUrl } from './views.js';
import { renderModalWrapper, renderInlineWrapper, renderViewerShell, renderLogoHtml } from './template.js';
import { LAV_ACCENT_PRESETS, isLavAccentPreset, resolveLavThemeStyles } from './theme.js';
import { convertToNQuads, nquadsToTurtle, createLinkedArtDocumentLoader, BUNDLED_LINKED_ART_CONTEXT } from './rdf.js';
import {
  BUILTIN_LAV_LOCALES,
  LAV_LOCALE_STORAGE_KEY,
  registerLocale,
  getRegisteredLocales,
  normalizeLocaleCode,
  detectBrowserLocale,
  getLocaleInfo,
  getLocaleDirection,
  resolveMessages,
  formatMessage,
  createTranslator,
} from './i18n/index.js';

export {
  LAV_ACCENT_PRESETS,
  isLavAccentPreset,
  resolveLavThemeStyles,
  NODE_COLORS,
  parseLinkedArtGraph,
  mergeLinkedArtSubgraph,
  getNodeColor,
  convertToNQuads,
  nquadsToTurtle,
  createLinkedArtDocumentLoader,
  BUNDLED_LINKED_ART_CONTEXT,
  sanitizeHtml,
  sanitizeUrl,
  BUILTIN_LAV_LOCALES,
  LAV_LOCALE_STORAGE_KEY,
  registerLocale,
  getRegisteredLocales,
  normalizeLocaleCode,
  detectBrowserLocale,
  getLocaleInfo,
  getLocaleDirection,
  resolveMessages,
  formatMessage,
  createTranslator,
};

const LEGEND_CATEGORIES = [
  {
    id: 'object',
    labelKey: 'catObject',
    color: '#f59e0b',
    types: ['HumanMadeObject', 'Set', 'Collection', 'PhysicalThing', 'PhysicalFeature'],
  },
  {
    id: 'event',
    labelKey: 'catEvent',
    color: '#a855f7',
    types: [
      'Production',
      'Creation',
      'Modification',
      'Destruction',
      'Activity',
      'Event',
      'Period',
      'Encounter',
      'Move',
      'Acquisition',
      'TransferOfCustody',
      'TransferOfTitle',
      'Payment',
      'AttributeAssignment',
      'Formation',
      'Dissolution',
      'Birth',
      'Death',
      'Joining',
      'Leaving',
      'BeginningOfExistence',
      'EndOfExistence',
      'PartAddition',
      'PartRemoval',
      'ProvenanceEntry',
    ],
  },
  {
    id: 'timespan',
    labelKey: 'catTimeSpan',
    color: '#818cf8',
    types: ['TimeSpan'],
  },
  {
    id: 'actor',
    labelKey: 'catActor',
    color: '#3b82f6',
    types: ['Person', 'Group', 'Actor'],
  },
  {
    id: 'place',
    labelKey: 'catPlace',
    color: '#10b981',
    types: ['Place'],
  },
  {
    id: 'type',
    labelKey: 'catType',
    color: '#ec4899',
    types: ['Type', 'Language', 'Concept'],
  },
  {
    id: 'material',
    labelKey: 'catMaterial',
    color: '#fb923c',
    types: ['Material'],
  },
  {
    id: 'dimension',
    labelKey: 'catDimension',
    color: '#06b6d4',
    types: ['Dimension', 'MeasurementUnit', 'MonetaryAmount', 'Currency'],
  },
  {
    id: 'text',
    labelKey: 'catText',
    color: '#14b8a6',
    types: ['LinguisticObject', 'Name', 'Identifier', 'InformationObject', 'PropositionalObject'],
  },
  {
    id: 'visual',
    labelKey: 'catVisual',
    color: '#f43f5e',
    types: ['VisualItem', 'DigitalObject', 'DigitalService'],
  },
  {
    id: 'rights',
    labelKey: 'catRights',
    color: '#ef4444',
    types: ['Right', 'Phase'],
  },
];

function getLegendGroup(type) {
  for (const cat of LEGEND_CATEGORIES) {
    if (cat.types.includes(type)) return cat.id;
  }
  return 'other';
}

export class LinkedArtViewer {
  constructor(target, options = {}) {
    this.container = typeof target === 'string' ? document.querySelector(target) : target;
    if (!this.container) {
      throw new Error('LinkedArtViewer: Target container element not found.');
    }

    const resolvedLocale =
      options.locale === 'auto'
        ? detectBrowserLocale()
        : normalizeLocaleCode(options.locale) || 'en';

    this.options = {
      url: options.url || '',
      data: options.data || null,
      theme: options.theme || 'dark', // 'light' | 'dark'
      accent: options.accent || '',
      themeTokens: options.themeTokens || null,
      customCss: options.customCss || '',
      logo: options.logo || null,
      locale: resolvedLocale,
      messages: options.messages || null,
      showLocaleSelector: options.showLocaleSelector ?? false,
      layout: options.layout === 'radial' ? 'radial' : 'force',
      modal: options.modal ?? false,
      buttonText: options.buttonText || '',
      showUrlInput: options.showUrlInput ?? true,
      fetchOptions: options.fetchOptions || {},
      resolveUri: typeof options.resolveUri === 'function' ? options.resolveUri : null,
      height: options.height || '680px',
      onNodeSelect: typeof options.onNodeSelect === 'function' ? options.onNodeSelect : null,
      onModeChange: typeof options.onModeChange === 'function' ? options.onModeChange : null,
      onThemeChange: typeof options.onThemeChange === 'function' ? options.onThemeChange : null,
      onLocaleChange: typeof options.onLocaleChange === 'function' ? options.onLocaleChange : null,
      onDataLoad: typeof options.onDataLoad === 'function' ? options.onDataLoad : null,
      onError: typeof options.onError === 'function' ? options.onError : null,
    };

    this.state = {
      open: !this.options.modal,
      loading: false,
      loadingStatus: '',
      error: null,
      data: null,
      rawJson: '',
      graph: null,
      viewMode: 'graph',
      layout: this.options.layout,
      selectedNode: null,
      legendOpen: false,
      activeFilters: new Set(),
      searchQuery: '',
      nquadsText: '',
      nquadsLineCount: 0,
      turtleText: '',
      theme: this.options.theme,
      accent: this.options.accent,
      themeTokens: this.options.themeTokens,
      customCss: this.options.customCss,
      logo: this.options.logo,
      locale: resolvedLocale,
      messages: this.options.messages,
      currentUrl: this.options.url,
      expandStatus: null,
    };

    this.t = createTranslator(this.state.locale, this.state.messages);

    this._simulation = null;
    this._svg = null;
    this._zoomBehavior = null;
    this._graphLayer = null;
    this._graphDims = { width: 800, height: 480 };
    this._nodeSelection = null;
    this._linkSelection = null;
    this._linkTextSelection = null;
    this._onKeyDown = null;
    this._appliedCssVarKeys = [];
    this.resolvedTheme = resolveLavThemeStyles(this.state.accent, this.state.themeTokens);

    this.mount();

    if (this.options.data) {
      this.setData(this.options.data);
    } else if (this.options.url && !this.options.modal) {
      this.loadUrl(this.options.url);
    }
  }

  mount() {
    this.wrapper = document.createElement('div');
    this.wrapper.className = this.state.theme === 'dark' ? 'lav-root dark' : 'lav-root';
    this.applyLocaleAttributes();
    this.container.innerHTML = '';
    this.container.appendChild(this.wrapper);

    const btnText = this.options.buttonText || this.t('modalDefaultButton');
    this.wrapper.innerHTML = this.options.modal
      ? renderModalWrapper(btnText)
      : renderInlineWrapper(this.options.height);

    this.customStyleEl = document.createElement('style');
    this.customStyleEl.setAttribute('data-el', 'custom-css');
    this.wrapper.prepend(this.customStyleEl);

    this.shell = this.wrapper.querySelector('[data-el="viewer-shell"]');
    this.applyThemeStyles();
    this.applyCustomCss();
    this.renderShell();
    this.bindEvents();
  }

  applyLocaleAttributes() {
    if (!this.wrapper) return;
    this.wrapper.setAttribute('lang', this.state.locale);
    this.wrapper.setAttribute('dir', getLocaleDirection(this.state.locale));
  }

  applyThemeStyles() {
    this.resolvedTheme = resolveLavThemeStyles(this.state.accent, this.state.themeTokens);

    for (const prevKey of this._appliedCssVarKeys) {
      this.wrapper.style.removeProperty(prevKey);
    }
    this._appliedCssVarKeys = Object.keys(this.resolvedTheme.cssVars);

    for (const [key, value] of Object.entries(this.resolvedTheme.cssVars)) {
      this.wrapper.style.setProperty(key, value);
    }

    this.wrapper.toggleAttribute('data-lav-surface', Boolean(this.resolvedTheme.cssVars['--lav-surface']));
    this.wrapper.toggleAttribute('data-lav-panel', Boolean(this.resolvedTheme.cssVars['--lav-panel']));
    this.wrapper.toggleAttribute('data-lav-border', Boolean(this.resolvedTheme.cssVars['--lav-border']));
    this.wrapper.toggleAttribute('data-lav-graph-bg', Boolean(this.resolvedTheme.cssVars['--lav-graph-bg']));
  }

  applyCustomCss() {
    if (this.customStyleEl) {
      this.customStyleEl.textContent = this.state.customCss || '';
    }
  }

  resolveNodeColor(type) {
    if (this.resolvedTheme?.nodeColors && this.resolvedTheme.nodeColors[type]) {
      return this.resolvedTheme.nodeColors[type];
    }
    if (typeof getComputedStyle === 'function' && this.wrapper) {
      const cssVar = getComputedStyle(this.wrapper).getPropertyValue(`--lav-node-${type}`).trim();
      if (cssVar) return cssVar;
    }
    return getNodeColor(type);
  }

  renderShell() {
    this.shell.innerHTML = renderViewerShell({
      showUrlInput: this.options.showUrlInput,
      currentUrl: this.state.currentUrl,
      modal: this.options.modal,
      logo: this.state.logo,
      locale: this.state.locale,
      showLocaleSelector: this.options.showLocaleSelector,
      locales: getRegisteredLocales(),
      t: this.t,
    });

    const searchInput = this.shell.querySelector('[data-el="graph-search"]');
    if (searchInput && this.state.searchQuery) {
      searchInput.value = this.state.searchQuery;
    }

    const contextEl = this.shell.querySelector('[data-el="context-url"]');
    if (contextEl && this.state.data && typeof this.state.data['@context'] === 'string') {
      contextEl.textContent = this.state.data['@context'];
    }

    this.bindShellEvents();
    this.updateModeButtons();
    this.updateLayoutButton();
    this.updateFilterPills();
  }

  bindShellEvents() {
    const searchInput = this.shell.querySelector('[data-el="graph-search"]');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.setSearchQuery(e.target.value || '');
      });
    }

    const localeSelect = this.shell.querySelector('[data-el="locale-select"]');
    if (localeSelect) {
      localeSelect.addEventListener('change', (e) => {
        this.setLocale(e.target.value);
      });
    }

    const urlForm = this.shell.querySelector('[data-el="url-form"]');
    if (urlForm) {
      urlForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = this.shell.querySelector('[data-el="url-input"]');
        if (input && input.value.trim()) {
          this.loadUrl(input.value.trim());
        }
      });
    }
  }

  bindEvents() {
    this.wrapper.addEventListener('click', (e) => {
      const filterPill = e.target.closest('[data-filter-group]');
      if (filterPill) {
        this.toggleFilterGroup(filterPill.dataset.filterGroup);
        return;
      }

      const actionEl = e.target.closest('[data-action]');
      if (actionEl) {
        const action = actionEl.dataset.action;
        if (action === 'open-modal') this.openModal();
        if (action === 'close-modal') this.closeModal();
        if (action === 'toggle-theme') this.toggleTheme();
        if (action === 'copy') this.copyToClipboard(actionEl);
        if (action === 'download') this.downloadActiveSerialization();
        if (action === 'toggle-legend') this.toggleLegend();
        if (action === 'close-legend') this.closeLegend();
        if (action === 'clear-filters') this.clearFilters();
        if (action === 'zoom-in') this.zoomBy(1.25);
        if (action === 'zoom-out') this.zoomBy(0.8);
        if (action === 'zoom-fit') this.zoomToFit();
        if (action === 'reset-layout') this.resetLayout();
        if (action === 'toggle-layout') this.setLayout(this.state.layout === 'force' ? 'radial' : 'force');
        if (action === 'export-svg') this.exportSvg();
        if (action === 'export-png') this.exportPng();
        if (action === 'expand-uri') {
          const uri = actionEl.dataset.uri;
          if (uri) this.expandUri(uri);
        }
        if (action === 'copy-text') {
          const val = actionEl.dataset.copyValue;
          if (val && navigator.clipboard) {
            navigator.clipboard.writeText(val);
            const prev = actionEl.textContent;
            actionEl.textContent = this.t('copied');
            setTimeout(() => {
              actionEl.textContent = prev;
            }, 1500);
          }
        }
        if (action === 'close-inspector') {
          this.state.selectedNode = null;
          this.state.expandStatus = null;
          this.renderInspector();
          this.options.onNodeSelect?.(null);
        }
        if (action === 'expand-tree') {
          const root = this.shell.querySelector('[data-el="tree-root"]');
          root.querySelectorAll('.tree-children').forEach((el) => (el.style.display = ''));
          root.querySelectorAll('.tree-icon').forEach((el) => (el.textContent = '▼'));
        }
        if (action === 'collapse-tree') {
          const root = this.shell.querySelector('[data-el="tree-root"]');
          root.querySelectorAll('.tree-children').forEach((el) => (el.style.display = 'none'));
          root.querySelectorAll('.tree-icon').forEach((el) => (el.textContent = '▶'));
        }
        return;
      }

      const modeEl = e.target.closest('[data-mode]');
      if (modeEl) {
        this.setMode(modeEl.dataset.mode);
        return;
      }

      const treeToggle = e.target.closest('.tree-toggle');
      if (treeToggle) {
        const node = treeToggle.closest('.tree-node');
        const children = node?.querySelector(':scope > .tree-children');
        const icon = treeToggle.querySelector('.tree-icon');
        if (children) {
          const isHidden = children.style.display === 'none';
          children.style.display = isHidden ? '' : 'none';
          if (icon) icon.textContent = isHidden ? '▼' : '▶';
        }
      }
    });

    if (this.options.modal) {
      this._onKeyDown = (e) => {
        if (e.key === 'Escape' && this.state.open) {
          this.closeModal();
        }
      };
      document.addEventListener('keydown', this._onKeyDown);
    }
  }

  destroy() {
    if (this._simulation) {
      this._simulation.stop();
      this._simulation = null;
    }
    if (this._onKeyDown) {
      document.removeEventListener('keydown', this._onKeyDown);
      this._onKeyDown = null;
    }
    if (this.container) {
      this.container.innerHTML = '';
    }
  }

  // --- Public API ---

  openModal() {
    if (!this.options.modal) return;
    this.state.open = true;
    const backdrop = this.wrapper.querySelector('[data-el="modal-backdrop"]');
    backdrop?.classList.remove('hidden');

    if (!this.state.data && this.state.currentUrl) {
      this.loadUrl(this.state.currentUrl);
    } else if (this.state.data && this.state.viewMode === 'graph') {
      requestAnimationFrame(() => this.renderGraph());
    }
  }

  closeModal() {
    if (!this.options.modal) return;
    this.state.open = false;
    const backdrop = this.wrapper.querySelector('[data-el="modal-backdrop"]');
    backdrop?.classList.add('hidden');
  }

  setTheme(theme) {
    const next = theme === 'light' ? 'light' : 'dark';
    const changed = this.state.theme !== next;
    this.state.theme = next;
    this.wrapper.classList.toggle('dark', this.state.theme === 'dark');
    if (this.state.data && this.state.viewMode === 'graph') {
      this.renderGraph();
    }
    if (changed) {
      this.options.onThemeChange?.(this.state.theme);
    }
  }

  toggleTheme() {
    this.setTheme(this.state.theme === 'dark' ? 'light' : 'dark');
  }

  setAccent(accent) {
    this.state.accent = accent || '';
    this.applyThemeStyles();
    if (this.state.data && this.state.viewMode === 'graph') {
      this.renderGraph();
    }
  }

  setThemeTokens(tokens) {
    this.state.themeTokens = tokens && typeof tokens === 'object' ? { ...tokens } : null;
    this.applyThemeStyles();
    if (this.state.data && this.state.viewMode === 'graph') {
      this.renderGraph();
    }
    if (this.state.selectedNode) {
      this.renderInspector();
    }
  }

  setCustomCss(css) {
    this.state.customCss = css ? String(css) : '';
    this.applyCustomCss();
  }

  setLogo(logo) {
    this.state.logo = logo || null;
    const slot = this.shell?.querySelector('[data-el="logo-slot"]');
    if (slot) {
      slot.innerHTML = renderLogoHtml(this.state.logo);
    }
  }

  getLocale() {
    return this.state.locale;
  }

  setLocale(locale) {
    const next =
      locale === 'auto'
        ? detectBrowserLocale()
        : normalizeLocaleCode(locale) || 'en';
    const changed = this.state.locale !== next;
    this.state.locale = next;
    this.t = createTranslator(this.state.locale, this.state.messages);
    this.applyLocaleAttributes();
    this._refreshLocalizedUi();
    if (changed) {
      this.options.onLocaleChange?.(this.state.locale);
    }
  }

  setMessages(overrides) {
    this.state.messages = overrides && typeof overrides === 'object' ? { ...overrides } : null;
    this.t = createTranslator(this.state.locale, this.state.messages);
    this._refreshLocalizedUi();
  }

  _refreshLocalizedUi() {
    if (this.options.modal && !this.options.buttonText) {
      const triggerBtn = this.wrapper.querySelector('[data-action="open-modal"]');
      if (triggerBtn) {
        const iconSvg = triggerBtn.querySelector('svg');
        triggerBtn.textContent = '';
        if (iconSvg) triggerBtn.appendChild(iconSvg);
        triggerBtn.appendChild(document.createTextNode(' ' + this.t('modalDefaultButton')));
      }
    }

    this.renderShell();
    if (this.state.data) {
      this.shell.querySelector('[data-el="empty-state"]')?.classList.add('hidden');
      this.setMode(this.state.viewMode);
      this.renderInspector();
    }
    if (this.state.error) {
      this.setError(this.state.error);
    }
  }

  setLayout(layout) {
    this.state.layout = layout === 'radial' ? 'radial' : 'force';
    this.updateLayoutButton();
    if (this.state.data && this.state.viewMode === 'graph') {
      this.renderGraph();
    }
  }

  updateLayoutButton() {
    const btn = this.shell.querySelector('[data-action="toggle-layout"]');
    if (btn) {
      btn.textContent = this.state.layout === 'radial' ? this.t('layoutRadial') : this.t('layoutForce');
    }
  }

  async loadUrl(url) {
    this.state.currentUrl = url;
    const urlInput = this.shell.querySelector('[data-el="url-input"]');
    if (urlInput) urlInput.value = url;

    this.setLoading(true, this.t('loadingFetch'));
    this.setError(null);

    try {
      const response = await fetch(url, {
        ...this.options.fetchOptions,
        headers: {
          Accept: 'application/ld+json, application/json',
          ...(this.options.fetchOptions.headers || {}),
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const json = await response.json();
      this.setData(json);
    } catch (err) {
      this.setError(err.message || this.t('errorFetchFailed'));
    } finally {
      this.setLoading(false);
    }
  }

  setData(jsonOrString) {
    try {
      const parsed = typeof jsonOrString === 'string' ? JSON.parse(jsonOrString) : jsonOrString;
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Expected a JSON object or Linked Art JSON-LD document.');
      }
      this.state.data = parsed;
      this.state.rawJson = JSON.stringify(parsed, null, 2);
      this.state.graph = parseLinkedArtGraph(parsed);
      this.state.nquadsText = '';
      this.state.nquadsLineCount = 0;
      this.state.turtleText = '';
      this.state.selectedNode = null;
      this.state.expandStatus = null;
      this.setError(null);

      const contextEl = this.shell.querySelector('[data-el="context-url"]');
      if (contextEl) {
        contextEl.textContent = typeof parsed['@context'] === 'string' ? parsed['@context'] : '';
      }

      if (parsed.id && typeof parsed.id === 'string' && !this.state.currentUrl) {
        const urlInput = this.shell.querySelector('[data-el="url-input"]');
        if (urlInput && !urlInput.value) urlInput.value = parsed.id;
      }

      this.shell.querySelector('[data-el="empty-state"]')?.classList.add('hidden');
      this.renderInspector();
      this.setMode(this.state.viewMode);
      this.options.onDataLoad?.(parsed);
    } catch (err) {
      this.setError(this.t('errorInvalidPayload', { message: err.message }));
    }
  }

  /**
   * Builds candidate fetch attempts for a Linked Art URI, upgrading http->https
   * and trying preflight-free `.json` / `.jsonld` endpoints before content-negotiated
   * requests so heritage vocabularies (Getty AAT, Nomisma, etc.) resolve reliably in browsers.
   */
  _buildDereferenceCandidates(uri) {
    const clean = String(uri).trim().replace(/#.*$/, '');
    const httpsUri = clean.startsWith('http://') ? `https://${clean.slice('http://'.length)}` : clean;
    const hasExtension = /\.(json|jsonld)(\?.*)?$/i.test(httpsUri);
    const hasQuery = httpsUri.includes('?');
    const baseNoTrail = httpsUri.replace(/\/$/, '');

    const candidates = [];
    const seen = new Set();
    const push = (url, withAccept) => {
      const key = `${url}|${withAccept ? '1' : '0'}`;
      if (!seen.has(key)) {
        seen.add(key);
        candidates.push({ url, withAccept });
      }
    };

    const isIiifLike = /\/iiif\/|\/manifest\b/i.test(httpsUri);

    // 1. For IIIF manifest endpoints, try the exact URL first (preflight-free GET)
    if (isIiifLike) {
      push(httpsUri, false);
      push(httpsUri, true);
    }

    // 2. Preflight-free simple GETs on .json / .jsonld (avoids CORS OPTIONS failures on Getty AAT, Nomisma, etc.)
    if (!hasExtension && !hasQuery) {
      push(`${baseNoTrail}.json`, false);
      push(`${baseNoTrail}.jsonld`, false);
    }
    push(httpsUri, false);

    // 3. Content-negotiated JSON-LD request
    push(httpsUri, true);

    // 3. Original http:// URL fallback if page is not https
    if (clean !== httpsUri && (typeof location === 'undefined' || location.protocol !== 'https:')) {
      if (!hasExtension && !hasQuery) {
        push(`${clean.replace(/\/$/, '')}.json`, false);
      }
      push(clean, true);
    }

    return candidates;
  }

  /**
   * Fetches a linked entity URI (e.g. a Person, Place, or Group) and merges its
   * Linked Art subgraph into the active graph canvas.
   */
  async expandUri(uri) {
    if (!uri || !this.state.graph) return;
    this.state.expandStatus = { state: 'loading', message: this.t('expandFetching') };
    this.renderInspector();

    try {
      let payload = null;
      let lastError = null;

      if (this.options.resolveUri) {
        payload = await this.options.resolveUri(uri);
      } else {
        const candidates = this._buildDereferenceCandidates(uri);
        for (const { url, withAccept } of candidates) {
          try {
            const init = { ...this.options.fetchOptions };
            if (withAccept) {
              init.headers = {
                Accept: 'application/ld+json, application/json',
                ...(this.options.fetchOptions.headers || {}),
              };
            } else if (this.options.fetchOptions.headers) {
              init.headers = { ...this.options.fetchOptions.headers };
            }

            const response = await fetch(url, init);
            if (!response.ok) {
              lastError = new Error(`HTTP ${response.status} ${response.statusText}`);
              continue;
            }
            const text = await response.text();
            if (!text.trim().startsWith('{') && !text.trim().startsWith('[')) {
              lastError = new Error('Endpoint returned non-JSON content (likely HTML).');
              continue;
            }
            const parsed = JSON.parse(text);
            if (parsed && typeof parsed === 'object') {
              payload = parsed;
              break;
            }
          } catch (err) {
            lastError = err;
          }
        }
      }

      if (!payload || typeof payload !== 'object') {
        throw lastError || new Error('CORS blocked or endpoint does not serve Linked Art JSON-LD.');
      }

      const merged = mergeLinkedArtSubgraph(this.state.graph, payload, uri);
      this.state.graph = { nodes: merged.nodes, links: merged.links };
      if (this.state.selectedNode) {
        const refreshed = merged.nodes.find((n) => n.id === this.state.selectedNode.id);
        if (refreshed) this.state.selectedNode = refreshed;
      }
      this.state.expandStatus = {
        state: 'success',
        message:
          merged.addedNodes > 0
            ? this.t('expandMerged', {
                count: merged.addedNodes,
                entityWord: merged.addedNodes === 1 ? this.t('expandEntitySingular') : this.t('expandEntityPlural'),
              })
            : this.t('expandAlreadyLoaded'),
      };
      this.renderGraph();
      this.renderInspector();
    } catch (err) {
      const reason = err?.message || 'CORS or network error';
      const isCorsLike = /load failed|failed to fetch|networkerror/i.test(reason);
      this.state.expandStatus = {
        state: 'error',
        message: isCorsLike ? this.t('expandCorsBlocked') : this.t('expandFailed', { reason }),
      };
      this.renderInspector();
    }
  }

  toggleLegend() {
    this.state.legendOpen = !this.state.legendOpen;
    this.renderLegendDrawer();
  }

  openLegend() {
    this.state.legendOpen = true;
    this.renderLegendDrawer();
  }

  closeLegend() {
    this.state.legendOpen = false;
    this.renderLegendDrawer();
  }

  renderLegendDrawer() {
    const drawer = this.shell.querySelector('[data-el="legend-drawer"]');
    const toggleBtn = this.shell.querySelector('[data-action="toggle-legend"]');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-expanded', this.state.legendOpen ? 'true' : 'false');
    }
    if (!drawer) return;

    const shouldShow = this.state.legendOpen && this.state.viewMode === 'graph';
    drawer.classList.toggle('hidden', !shouldShow);
    if (!shouldShow) return;

    const nodes = this.state.graph?.nodes || [];
    const typeCounts = new Map();
    const groupCounts = new Map();

    for (const n of nodes) {
      typeCounts.set(n.type, (typeCounts.get(n.type) || 0) + 1);
      const g = getLegendGroup(n.type);
      groupCounts.set(g, (groupCounts.get(g) || 0) + 1);
    }

    const hasFilters = this.state.activeFilters.size > 0;

    const categoriesHtml = LEGEND_CATEGORIES.map((cat) => {
      const count = groupCounts.get(cat.id) || 0;
      const active = this.state.activeFilters.has(cat.id);
      const presentTypes = cat.types.filter((t) => typeCounts.has(t));
      const sampleTypes = presentTypes.length ? presentTypes : cat.types.slice(0, 5);
      const moreCount = presentTypes.length ? 0 : Math.max(0, cat.types.length - sampleTypes.length);
      const swatchColor = this.resolveNodeColor(cat.types[0]) || cat.color;

      return `
        <button
          type="button"
          data-filter-group="${cat.id}"
          aria-pressed="${active ? 'true' : 'false'}"
          class="w-full text-left p-2 rounded-lg border transition cursor-pointer ${
            active
              ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-400 dark:border-indigo-500/70'
              : 'bg-slate-50/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          } ${hasFilters && !active ? 'opacity-55' : ''}"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="inline-flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100 text-[11px]">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${escapeHtml(swatchColor)}"></span>
              ${escapeHtml(this.t(cat.labelKey))}
            </span>
            <span class="px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
              count > 0
                ? 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold'
                : 'text-slate-400 dark:text-slate-600'
            }">${count}</span>
          </div>
          <div class="mt-1 flex flex-wrap gap-1">
            ${sampleTypes
              .map((t) => {
                const tc = typeCounts.get(t) || 0;
                return `<span class="px-1.5 py-0.2 rounded text-[9.5px] font-mono ${
                  tc > 0
                    ? 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    : 'text-slate-400 dark:text-slate-500'
                }">${escapeHtml(t)}${tc > 0 ? ` (${tc})` : ''}</span>`;
              })
              .join('')}
            ${moreCount > 0 ? `<span class="text-[9.5px] text-slate-400 dark:text-slate-500">${escapeHtml(this.t('legendMoreCount', { count: moreCount }))}</span>` : ''}
          </div>
        </button>
      `;
    }).join('');

    drawer.innerHTML = `
      <div class="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h4 class="text-xs font-bold text-slate-900 dark:text-slate-100">${escapeHtml(this.t('legendDrawerTitle'))}</h4>
          <p class="text-[10px] text-slate-500 dark:text-slate-400">${escapeHtml(this.t('legendDrawerSubtitle'))}</p>
        </div>
        <button type="button" data-action="close-legend" aria-label="${escapeHtml(this.t('legendCloseAria'))}" class="text-slate-400 hover:text-slate-800 dark:hover:text-white transition p-1">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div class="space-y-1.5">
        ${categoriesHtml}
      </div>

      <div class="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-[10.5px] text-slate-600 dark:text-slate-400">
        <div class="font-semibold uppercase tracking-wider text-[10px] text-slate-500 dark:text-slate-400">${escapeHtml(this.t('nodeIndicatorsHeading'))}</div>
        <div class="flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0"></span> ${escapeHtml(this.t('indicatorCoords'))}</div>
        <div class="flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0"></span> ${escapeHtml(this.t('indicatorVisual'))}</div>
        <div class="flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-full bg-indigo-400 shrink-0"></span> ${escapeHtml(this.t('indicatorTimeSpan'))}</div>
      </div>
    `;
  }

  // --- Filtering & Search ---

  toggleFilterGroup(group) {
    if (this.state.activeFilters.has(group)) {
      this.state.activeFilters.delete(group);
    } else {
      this.state.activeFilters.add(group);
    }
    this.updateFilterPills();
    this.renderLegendDrawer();
    this.applyGraphHighlighting();
  }

  clearFilters() {
    this.state.activeFilters.clear();
    this.state.searchQuery = '';
    const searchInput = this.shell.querySelector('[data-el="graph-search"]');
    if (searchInput) searchInput.value = '';
    this.updateFilterPills();
    this.renderLegendDrawer();
    this.applyGraphHighlighting();
  }

  setSearchQuery(query) {
    this.state.searchQuery = String(query || '').trim().toLowerCase();
    this.updateFilterPills();
    const firstMatch = this.applyGraphHighlighting();
    if (firstMatch && Number.isFinite(firstMatch.x) && Number.isFinite(firstMatch.y)) {
      this.focusNode(firstMatch);
    }
  }

  updateFilterPills() {
    const filterCount = this.state.activeFilters.size;
    const badge = this.shell.querySelector('[data-el="filter-count-badge"]');
    if (badge) {
      badge.textContent = String(filterCount);
      badge.classList.toggle('hidden', filterCount === 0);
    }
    const resetBtn = this.shell.querySelector('[data-action="clear-filters"]');
    if (resetBtn) {
      resetBtn.classList.toggle('hidden', filterCount === 0 && !this.state.searchQuery);
    }
  }

  applyGraphHighlighting() {
    if (!this._nodeSelection || !this._linkSelection) return null;
    const hasFilters = this.state.activeFilters.size > 0;
    const q = this.state.searchQuery;

    const matchesNode = (d) => {
      const groupOk = !hasFilters || this.state.activeFilters.has(getLegendGroup(d.type));
      const searchOk =
        !q ||
        (d.label && d.label.toLowerCase().includes(q)) ||
        (d.type && d.type.toLowerCase().includes(q)) ||
        (d.id && d.id.toLowerCase().includes(q));
      return groupOk && searchOk;
    };

    let firstMatch = null;
    const matchedIds = new Set();

    this._nodeSelection.each((d) => {
      if (matchesNode(d)) {
        matchedIds.add(d.id);
        if (!firstMatch && q) firstMatch = d;
      }
    });

    const dimmingActive = hasFilters || Boolean(q);

    this._nodeSelection.attr('opacity', (d) => (!dimmingActive || matchedIds.has(d.id) ? 1 : 0.16));
    this._linkSelection.attr('stroke-opacity', (l) => {
      if (!dimmingActive) return 0.8;
      const s = typeof l.source === 'object' ? l.source.id : l.source;
      const t = typeof l.target === 'object' ? l.target.id : l.target;
      return matchedIds.has(s) && matchedIds.has(t) ? 0.85 : 0.1;
    });
    if (this._linkTextSelection) {
      this._linkTextSelection.attr('opacity', (l) => {
        if (!dimmingActive) return 1;
        const s = typeof l.source === 'object' ? l.source.id : l.source;
        const t = typeof l.target === 'object' ? l.target.id : l.target;
        return matchedIds.has(s) && matchedIds.has(t) ? 1 : 0.1;
      });
    }

    return firstMatch;
  }

  // --- Graph Camera & Export ---

  zoomBy(factor) {
    if (!this._svg || !this._zoomBehavior) return;
    this._svg.transition().duration(200).call(this._zoomBehavior.scaleBy, factor);
  }

  focusNode(node) {
    if (!this._svg || !this._zoomBehavior) return;
    const { width, height } = this._graphDims;
    const scale = 1.25;
    const transform = d3.zoomIdentity.translate(width / 2 - node.x * scale, height / 2 - node.y * scale).scale(scale);
    this._svg.transition().duration(300).call(this._zoomBehavior.transform, transform);
  }

  zoomToFit() {
    if (!this._svg || !this._zoomBehavior || !this._graphLayer) return;
    const node = this._graphLayer.node();
    if (!node || typeof node.getBBox !== 'function') return;
    const bounds = node.getBBox();
    if (!bounds.width || !bounds.height) return;

    const { width, height } = this._graphDims;
    const padding = 48;
    const scale = Math.min(2, Math.max(0.2, Math.min((width - padding) / bounds.width, (height - padding) / bounds.height)));
    const tx = width / 2 - scale * (bounds.x + bounds.width / 2);
    const ty = height / 2 - scale * (bounds.y + bounds.height / 2);

    this._svg.transition().duration(300).call(this._zoomBehavior.transform, d3.zoomIdentity.translate(tx, ty).scale(scale));
  }

  resetLayout() {
    if (this.state.data) {
      this.state.graph = parseLinkedArtGraph(this.state.data);
      this.renderGraph();
    }
  }

  _buildExportSvg() {
    const svgNode = this.shell.querySelector('[data-el="view-graph"] svg');
    if (!svgNode) return null;

    const clone = svgNode.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

    // Reset pan/zoom transform on the cloned graph layer so the full unclipped graph is captured
    const clonedGraphLayer = clone.querySelector('g');
    if (clonedGraphLayer) {
      clonedGraphLayer.removeAttribute('transform');
    }

    // Compute full graph bounding box in un-transformed SVG coordinates
    let bounds = null;
    const liveLayer = this._graphLayer?.node?.();
    if (liveLayer && typeof liveLayer.getBBox === 'function') {
      const b = liveLayer.getBBox();
      if (b && Number.isFinite(b.width) && Number.isFinite(b.height) && b.width > 0 && b.height > 0) {
        bounds = { x: b.x, y: b.y, width: b.width, height: b.height };
      }
    }

    if (!bounds) {
      bounds = { x: 0, y: 0, width: this._graphDims.width, height: this._graphDims.height };
    }

    const pad = 48;
    const vbX = Math.floor(bounds.x - pad);
    const vbY = Math.floor(bounds.y - pad);
    const vbW = Math.ceil(bounds.width + pad * 2);
    const vbH = Math.ceil(bounds.height + pad * 2);

    clone.setAttribute('viewBox', `${vbX} ${vbY} ${vbW} ${vbH}`);
    clone.setAttribute('width', String(vbW));
    clone.setAttribute('height', String(vbH));

    const computed = typeof getComputedStyle === 'function' ? getComputedStyle(this.wrapper) : null;
    const customGraphBg = computed?.getPropertyValue('--lav-graph-bg')?.trim();
    const bg = customGraphBg || (this.state.theme === 'dark' ? '#0f172a' : '#f8fafc');

    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('x', String(vbX));
    rect.setAttribute('y', String(vbY));
    rect.setAttribute('width', String(vbW));
    rect.setAttribute('height', String(vbH));
    rect.setAttribute('fill', bg);
    clone.insertBefore(rect, clone.firstChild);

    const serializer = new XMLSerializer();
    return {
      svgString: serializer.serializeToString(clone),
      width: vbW,
      height: vbH,
      bg,
    };
  }

  exportSvg() {
    const exported = this._buildExportSvg();
    if (!exported) return;
    this._triggerDownload(
      new Blob([exported.svgString], { type: 'image/svg+xml;charset=utf-8' }),
      'linked-art-graph.svg'
    );
  }

  exportPng() {
    const exported = this._buildExportSvg();
    if (!exported) return;

    const { svgString, width, height, bg } = exported;
    const svgUrl = URL.createObjectURL(new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' }));

    const img = new Image();
    img.onload = () => {
      // Render at 2x resolution while staying within safe browser canvas limits
      const maxDim = 4096;
      const scale = Math.min(2, maxDim / Math.max(width, height, 1));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(svgUrl);
      canvas.toBlob((blob) => {
        if (blob) this._triggerDownload(blob, 'linked-art-graph.png');
      }, 'image/png');
    };
    img.src = svgUrl;
  }

  _triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // --- Internal Rendering ---

  setLoading(isLoading, status = '') {
    this.state.loading = isLoading;
    const overlay = this.shell.querySelector('[data-el="loading-overlay"]');
    const text = this.shell.querySelector('[data-el="loading-text"]');
    if (overlay) overlay.classList.toggle('hidden', !isLoading);
    if (text && status) text.textContent = status;
  }

  setError(message) {
    this.state.error = message;
    const box = this.shell.querySelector('[data-el="error-box"]');
    const text = this.shell.querySelector('[data-el="error-text"]');
    if (box) box.classList.toggle('hidden', !message);
    if (text) text.textContent = message || '';
    if (message) {
      this.options.onError?.(new Error(message));
    }
  }

  updateModeButtons() {
    this.shell.querySelectorAll('[data-mode]').forEach((btn) => {
      const active = btn.dataset.mode === this.state.viewMode;
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      btn.className = active
        ? 'px-2.5 py-1 text-xs font-medium rounded transition flex items-center gap-1 bg-indigo-600 text-white shadow-xs'
        : 'px-2.5 py-1 text-xs font-medium rounded transition flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white';
    });

    const copyBtn = this.shell.querySelector('[data-action="copy"]');
    if (copyBtn) {
      const label =
        this.state.viewMode === 'triples'
          ? this.t('modeNQuads')
          : this.state.viewMode === 'turtle'
            ? this.t('modeTurtle')
            : this.t('modeJson');
      copyBtn.textContent = this.t('copyFormat', { format: label });
    }

    const legend = this.shell.querySelector('[data-el="legend-bar"]');
    if (legend) {
      legend.classList.toggle('hidden', this.state.viewMode !== 'graph');
    }

    const toolbar = this.shell.querySelector('[data-el="graph-toolbar"]');
    if (toolbar) {
      toolbar.classList.toggle('hidden', this.state.viewMode !== 'graph' || !this.state.data);
    }

    const stats = this.shell.querySelector('[data-el="graph-stats"]');
    if (stats) {
      const nCount = this.state.graph?.nodes?.length || 0;
      const lCount = this.state.graph?.links?.length || 0;
      stats.textContent = nCount ? this.t('graphStats', { nodes: nCount, links: lCount }) : '';
    }

    this.renderLegendDrawer();
  }

  async setMode(mode) {
    const prevMode = this.state.viewMode;
    this.state.viewMode = mode;
    this.updateModeButtons();
    if (prevMode !== mode) {
      this.options.onModeChange?.(mode);
    }

    const views = ['graph', 'tree', 'raw', 'triples', 'turtle'];
    views.forEach((v) => {
      const el = this.shell.querySelector(`[data-el="view-${v}"]`);
      if (el) el.classList.toggle('hidden', v !== mode || !this.state.data);
    });

    if (!this.state.data) return;

    if (mode === 'graph') {
      requestAnimationFrame(() => this.renderGraph());
    } else if (mode === 'raw') {
      this.shell.querySelector('[data-el="raw-pre"]').textContent = this.state.rawJson;
    } else if (mode === 'tree') {
      this.shell.querySelector('[data-el="tree-root"]').innerHTML = renderTreeHtml(this.state.data);
    } else if (mode === 'triples') {
      await this.renderTriples();
    } else if (mode === 'turtle') {
      await this.renderTurtle();
    }
  }

  async _ensureRdfSerialized() {
    if (!this.state.nquadsText) {
      try {
        const nquads = await convertToNQuads(this.state.data, this.options.fetchOptions);
        this.state.nquadsText = nquads;
        this.state.nquadsLineCount = nquads ? nquads.split('\n').length : 0;
        this.state.turtleText = nquadsToTurtle(nquads);
      } catch (err) {
        this.state.nquadsText = `# Conversion Error: ${err.message}`;
        this.state.nquadsLineCount = 0;
        this.state.turtleText = `# Conversion Error: ${err.message}`;
      }
    }
  }

  async renderTriples() {
    const container = this.shell.querySelector('[data-el="triples-content"]');
    if (!this.state.nquadsText) {
      container.innerHTML = `<div class="text-indigo-600 dark:text-indigo-400 py-4">${escapeHtml(this.t('convertingNQuads'))}</div>`;
    }
    await this._ensureRdfSerialized();

    container.innerHTML = `
      <div class="space-y-3">
        <div class="pb-2 border-b border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <div class="flex items-center gap-2">
            <span class="font-semibold text-slate-700 dark:text-slate-300">${escapeHtml(this.t('nquadsTitle'))}</span>
            <span class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-mono text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">${escapeHtml(this.t('statementsCount', { count: this.state.nquadsLineCount }))}</span>
          </div>
          <span class="text-[10px]">${escapeHtml(this.t('nquadsPrefixes'))}</span>
        </div>
        <pre dir="ltr" class="whitespace-pre-wrap break-all overflow-x-auto p-2 font-mono leading-relaxed text-[11px] select-all">${formatNQuads(this.state.nquadsText)}</pre>
      </div>
    `;
  }

  async renderTurtle() {
    const container = this.shell.querySelector('[data-el="turtle-content"]');
    if (!this.state.turtleText) {
      container.innerHTML = `<div class="text-indigo-600 dark:text-indigo-400 py-4">${escapeHtml(this.t('serializingTurtle'))}</div>`;
    }
    await this._ensureRdfSerialized();

    container.innerHTML = `
      <div class="space-y-3">
        <div class="pb-2 border-b border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <div class="flex items-center gap-2">
            <span class="font-semibold text-slate-700 dark:text-slate-300">${escapeHtml(this.t('turtleTitle'))}</span>
            <span class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-mono text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">${escapeHtml(this.t('statementsCount', { count: this.state.nquadsLineCount }))}</span>
          </div>
          <span class="text-[10px]">${escapeHtml(this.t('turtleSubtitle'))}</span>
        </div>
        <pre dir="ltr" class="whitespace-pre-wrap break-words overflow-x-auto p-2 font-mono leading-relaxed text-[11px] select-all">${formatTurtle(this.state.turtleText)}</pre>
      </div>
    `;
  }

  copyToClipboard(btn) {
    const content =
      this.state.viewMode === 'triples'
        ? this.state.nquadsText
        : this.state.viewMode === 'turtle'
          ? this.state.turtleText
          : this.state.rawJson;
    if (!content || !navigator.clipboard) return;
    navigator.clipboard.writeText(content);
    const prev = btn.textContent;
    btn.textContent = this.t('copied');
    btn.classList.add('text-emerald-600', 'dark:text-emerald-400');
    setTimeout(() => {
      btn.textContent = prev;
      btn.classList.remove('text-emerald-600', 'dark:text-emerald-400');
    }, 2000);
  }

  async downloadActiveSerialization() {
    if (!this.state.data) return;
    if (this.state.viewMode === 'triples') {
      await this._ensureRdfSerialized();
      this._triggerDownload(new Blob([this.state.nquadsText], { type: 'application/n-quads;charset=utf-8' }), 'linked-art.nq');
    } else if (this.state.viewMode === 'turtle') {
      await this._ensureRdfSerialized();
      this._triggerDownload(new Blob([this.state.turtleText], { type: 'text/turtle;charset=utf-8' }), 'linked-art.ttl');
    } else {
      this._triggerDownload(new Blob([this.state.rawJson], { type: 'application/ld+json;charset=utf-8' }), 'linked-art.jsonld');
    }
  }

  _computeRadialPositions(nodes, links, width, height) {
    const cx = width / 2;
    const cy = height / 2;
    if (!nodes.length) return;

    const adj = new Map();
    for (const n of nodes) adj.set(n.id, []);
    for (const l of links) {
      const s = typeof l.source === 'object' ? l.source.id : l.source;
      const t = typeof l.target === 'object' ? l.target.id : l.target;
      if (adj.has(s)) adj.get(s).push(t);
      if (adj.has(t)) adj.get(t).push(s);
    }

    const levels = new Map();
    const visited = new Set();
    const queue = [{ id: nodes[0].id, depth: 0 }];
    visited.add(nodes[0].id);

    while (queue.length) {
      const { id, depth } = queue.shift();
      if (!levels.has(depth)) levels.set(depth, []);
      levels.get(depth).push(id);
      for (const next of adj.get(id) || []) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push({ id: next, depth: depth + 1 });
        }
      }
    }

    // Any disconnected nodes go on outer ring
    const maxDepth = Math.max(0, ...levels.keys());
    for (const n of nodes) {
      if (!visited.has(n.id)) {
        const d = maxDepth + 1;
        if (!levels.has(d)) levels.set(d, []);
        levels.get(d).push(n.id);
      }
    }

    const posMap = new Map();
    const ringStep = Math.max(120, Math.min(width, height) / (2 * Math.max(1, levels.size)));

    for (const [depth, ids] of levels.entries()) {
      if (depth === 0) {
        posMap.set(ids[0], { x: cx, y: cy });
      } else {
        const r = depth * ringStep;
        ids.forEach((id, i) => {
          const angle = (2 * Math.PI * i) / ids.length - Math.PI / 2;
          posMap.set(id, {
            x: cx + r * Math.cos(angle),
            y: cy + r * Math.sin(angle),
          });
        });
      }
    }

    for (const n of nodes) {
      const pos = posMap.get(n.id) || { x: cx, y: cy };
      n.x = pos.x;
      n.y = pos.y;
      n.fx = pos.x;
      n.fy = pos.y;
    }
  }

  renderGraph() {
    const container = this.shell.querySelector('[data-el="view-graph"]');
    if (!container || !this.state.data) return;

    if (this._simulation) {
      this._simulation.stop();
      this._simulation = null;
    }

    container.innerHTML = '';
    const isDark = this.state.theme === 'dark';
    const computed = typeof getComputedStyle === 'function' ? getComputedStyle(this.wrapper) : null;
    const readCssVar = (name, fallback) => {
      const val = computed?.getPropertyValue(name)?.trim();
      return val || fallback;
    };

    const edgeColor = readCssVar('--lav-edge-color', isDark ? '#475569' : '#cbd5e1');
    const arrowColor = readCssVar('--lav-edge-color', isDark ? '#64748b' : '#94a3b8');
    const edgeLabelColor = readCssVar('--lav-edge-label', isDark ? '#94a3b8' : '#64748b');
    const nodeLabelColor = readCssVar('--lav-node-label', isDark ? '#f1f5f9' : '#1e293b');
    const nodeTypeColor = readCssVar('--lav-node-type', isDark ? '#94a3b8' : '#64748b');

    const rect = container.getBoundingClientRect();
    const width = Math.max(Math.floor(rect.width), 800);
    const height = Math.max(Math.floor(rect.height), 480);
    this._graphDims = { width, height };

    if (!this.state.graph) {
      this.state.graph = parseLinkedArtGraph(this.state.data);
    }

    const nodes = this.state.graph.nodes.map((n) => ({ ...n }));
    const links = this.state.graph.links.map((l) => ({
      source: typeof l.source === 'object' ? l.source.id : l.source,
      target: typeof l.target === 'object' ? l.target.id : l.target,
      label: l.label,
    }));

    const svg = d3
      .select(container)
      .append('svg')
      .attr('width', '100%')
      .attr('height', '100%')
      .attr('viewBox', [0, 0, width, height])
      .attr('preserveAspectRatio', 'xMidYMid meet')
      .attr('role', 'img')
      .attr('aria-label', this.t('graphAria'))
      .attr('class', 'select-none');

    this._svg = svg;

    svg.on('click', () => {
      this.state.selectedNode = null;
      this.state.expandStatus = null;
      this.renderInspector();
      this.options.onNodeSelect?.(null);
    });

    const g = svg.append('g');
    this._graphLayer = g;
    const zoom = d3.zoom().scaleExtent([0.15, 4]).on('zoom', (event) => g.attr('transform', event.transform));
    this._zoomBehavior = zoom;
    svg.call(zoom);

    const markerId = `arrow-${Math.random().toString(36).substring(2, 8)}`;
    svg
      .append('defs')
      .append('marker')
      .attr('id', markerId)
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 24)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', arrowColor);

    const isRadial = this.state.layout === 'radial';
    if (isRadial) {
      this._computeRadialPositions(nodes, links, width, height);
    }

    const simulation = d3
      .forceSimulation(nodes)
      .force('link', d3.forceLink(links).id((d) => d.id).distance(125))
      .force('charge', d3.forceManyBody().strength(-360))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(48));

    if (isRadial) {
      simulation.alpha(0.05).stop();
    }

    this._simulation = simulation;

    const link = g
      .append('g')
      .attr('stroke', edgeColor)
      .attr('stroke-opacity', 0.8)
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke-width', 1.5)
      .attr('marker-end', `url(#${markerId})`);

    const linkText = g
      .append('g')
      .selectAll('text')
      .data(links)
      .join('text')
      .attr('fill', edgeLabelColor)
      .attr('font-size', '9px')
      .attr('text-anchor', 'middle')
      .text((d) => d.label);

    const selectNode = (d) => {
      this.state.selectedNode = d;
      this.state.expandStatus = null;
      this.renderInspector();
      this.options.onNodeSelect?.(d);
    };

    const node = g
      .append('g')
      .selectAll('g')
      .data(nodes)
      .join('g')
      .attr('class', 'lav-node cursor-pointer')
      .attr('tabindex', '0')
      .attr('role', 'button')
      .attr('aria-label', (d) => `${d.type}: ${d.label}`)
      .on('click', (event, d) => {
        event.stopPropagation();
        selectNode(d);
      })
      .on('keydown', (event, d) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          selectNode(d);
        } else if (event.key === 'Escape') {
          this.state.selectedNode = null;
          this.state.expandStatus = null;
          this.renderInspector();
          this.options.onNodeSelect?.(null);
        } else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
          event.preventDefault();
          const all = Array.from(container.querySelectorAll('.lav-node'));
          const idx = all.indexOf(event.currentTarget);
          all[(idx + 1) % all.length]?.focus();
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
          event.preventDefault();
          const all = Array.from(container.querySelectorAll('.lav-node'));
          const idx = all.indexOf(event.currentTarget);
          all[(idx - 1 + all.length) % all.length]?.focus();
        }
      })
      .call(
        d3
          .drag()
          .on('start', (event, d) => {
            if (!isRadial && !event.active) simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
          })
          .on('drag', (event, d) => {
            d.fx = event.x;
            d.fy = event.y;
            if (isRadial) {
              d.x = event.x;
              d.y = event.y;
              updatePositions();
            }
          })
          .on('end', (event, d) => {
            if (!isRadial) {
              if (!event.active) simulation.alphaTarget(0);
              d.fx = null;
              d.fy = null;
            }
          })
      );

    this._nodeSelection = node;
    this._linkSelection = link;
    this._linkTextSelection = linkText;

    const nodeStrokeBase = isDark ? '#0f172a' : '#ffffff';

    node
      .append('circle')
      .attr('r', (d) => {
        if (d.type === 'HumanMadeObject') return 22;
        if (isEventType(d.type)) return 19;
        if (d.type === 'TimeSpan') return 14;
        return 16;
      })
      .attr('fill', (d) => this.resolveNodeColor(d.type))
      .attr('stroke', (d) => {
        if (d.defined_by) return '#10b981';
        if (d.imageUrl) return '#f43f5e';
        if (isEventType(d.type)) return '#c084fc';
        return nodeStrokeBase;
      })
      .attr('stroke-width', (d) => (d.defined_by || d.imageUrl || isEventType(d.type) ? 2.5 : 2));

    node
      .filter((d) => !!d.defined_by)
      .append('circle')
      .attr('r', 5)
      .attr('cx', 12)
      .attr('cy', -12)
      .attr('fill', '#10b981')
      .attr('stroke', nodeStrokeBase)
      .attr('stroke-width', 1.5);

    node
      .filter((d) => !!d.imageUrl)
      .append('circle')
      .attr('r', 5)
      .attr('cx', 12)
      .attr('cy', -12)
      .attr('fill', '#f43f5e')
      .attr('stroke', nodeStrokeBase)
      .attr('stroke-width', 1.5);

    node
      .filter((d) => !!d.timeSpan)
      .append('circle')
      .attr('r', 4.5)
      .attr('cx', -12)
      .attr('cy', -12)
      .attr('fill', '#818cf8')
      .attr('stroke', nodeStrokeBase)
      .attr('stroke-width', 1.5);

    node
      .append('text')
      .attr('y', 28)
      .attr('text-anchor', 'middle')
      .attr('fill', nodeLabelColor)
      .attr('font-size', '10px')
      .attr('font-weight', '600')
      .text((d) => {
        const plain = String(d.label || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        return plain.length > 20 ? plain.substring(0, 18) + '...' : plain;
      });

    node
      .append('text')
      .attr('y', 40)
      .attr('text-anchor', 'middle')
      .attr('fill', nodeTypeColor)
      .attr('font-size', '8px')
      .text((d) => d.type);

    const updatePositions = () => {
      link
        .attr('x1', (d) => d.source.x)
        .attr('y1', (d) => d.source.y)
        .attr('x2', (d) => d.target.x)
        .attr('y2', (d) => d.target.y);

      linkText
        .attr('x', (d) => (d.source.x + d.target.x) / 2)
        .attr('y', (d) => (d.source.y + d.target.y) / 2 - 3);

      node.attr('transform', (d) => `translate(${d.x},${d.y})`);
    };

    if (isRadial) {
      updatePositions();
      requestAnimationFrame(() => this.zoomToFit());
    } else {
      simulation.on('tick', updatePositions);
    }

    this.applyGraphHighlighting();
    this.updateModeButtons();
  }

  renderInspector() {
    const el = this.shell.querySelector('[data-el="inspector"]');
    const node = this.state.selectedNode;
    if (!el) return;

    if (!node) {
      el.classList.add('hidden');
      el.innerHTML = '';
      return;
    }

    const color = this.resolveNodeColor(node.type);
    const mapUrl = sanitizeUrl(getMapUrl(node.defined_by), false);
    const safeImageUrl = sanitizeUrl(node.imageUrl, false);
    const safeManifestUrl = sanitizeUrl(node.manifestUrl, false);
    const safeNodeUri = sanitizeUrl(node.id, false);
    const isHttpUri = Boolean(safeNodeUri);
    const prov = node.assignmentProvenance;
    const expandStatus = this.state.expandStatus;
    const hasBlockHtml = typeof node.content === 'string' && /<(p|div|ul|ol|li|blockquote|br|h[1-6]|pre)\b/i.test(node.content);

    el.classList.remove('hidden');
    el.innerHTML = `
      <div class="flex items-start justify-between pb-3 mb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <span class="inline-block px-2 py-0.5 rounded text-[10px] font-bold tracking-wide uppercase mb-1"
            style="background-color: ${color}22; color: ${color}; border: 1px solid ${color}44">
            ${escapeHtml(node.type)}
          </span>
          <h4 class="lav-rich-html text-sm font-semibold text-slate-900 dark:text-slate-100">${sanitizeHtml(node.label)}</h4>
        </div>
        <button type="button" data-action="close-inspector" aria-label="${escapeHtml(this.t('closeInspectorAria'))}" class="text-slate-400 hover:text-slate-800 dark:hover:text-white transition p-1">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div class="space-y-3 text-slate-700 dark:text-slate-300">
        ${
          node.defined_by
            ? `<div class="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/40 rounded-md space-y-2">
                <div class="flex items-center justify-between">
                  <span class="text-[10px] font-semibold uppercase text-emerald-700 dark:text-emerald-400 tracking-wider">${escapeHtml(this.t('geoCoordsHeading'))}</span>
                  ${mapUrl ? `<a href="${escapeHtml(mapUrl)}" target="_blank" rel="noopener noreferrer" class="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-semibold">${escapeHtml(this.t('openMap'))}</a>` : ''}
                </div>
                <div dir="ltr" class="p-2 bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-500/20 rounded font-mono text-emerald-700 dark:text-emerald-300 select-all break-all text-[11px]">${escapeHtml(node.defined_by)}</div>
              </div>`
            : ''
        }

        ${
          prov && (prov.assigned_by || prov.technique || prov.rationale)
            ? `<div class="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/30 rounded-lg space-y-1.5">
                <span class="text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400 block">${escapeHtml(this.t('attributionHeading'))}</span>
                ${prov.assigned_by ? `<p class="text-[11px]"><strong class="text-slate-600 dark:text-slate-400">${escapeHtml(this.t('assignedBy'))}</strong> <span class="lav-rich-html">${sanitizeHtml(prov.assigned_by)}</span></p>` : ''}
                ${prov.technique ? `<p class="text-[11px]"><strong class="text-slate-600 dark:text-slate-400">${escapeHtml(this.t('technique'))}</strong> <span class="lav-rich-html">${sanitizeHtml(prov.technique)}</span></p>` : ''}
                ${prov.rationale ? `<div class="text-[11px]"><strong class="text-slate-600 dark:text-slate-400">${escapeHtml(this.t('rationale'))}</strong> <span class="lav-rich-html">${sanitizeHtml(prov.rationale)}</span></div>` : ''}
              </div>`
            : ''
        }

        ${
          node.timeSpan || node.actors?.length || node.places?.length
            ? `<div class="p-3 bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-500/30 rounded-lg space-y-2">
                <span class="text-[10px] font-semibold uppercase tracking-wider text-purple-700 dark:text-purple-400 block">${escapeHtml(this.t('temporalHeading'))}</span>
                ${node.timeSpan?.label ? `<p class="lav-rich-html font-medium text-purple-900 dark:text-purple-200">${sanitizeHtml(node.timeSpan.label)}</p>` : ''}
                ${
                  node.timeSpan?.begin || node.timeSpan?.end
                    ? `<div dir="ltr" class="font-mono text-[11px] text-purple-800 dark:text-purple-300 bg-white dark:bg-slate-900/60 p-2 rounded border border-purple-200 dark:border-purple-500/20">
                        ${escapeHtml(node.timeSpan.begin || '…')} → ${escapeHtml(node.timeSpan.end || '…')}
                      </div>`
                    : ''
                }
                ${
                  node.actors?.length
                    ? `<div><span class="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400 block mb-1">${escapeHtml(this.t('carriedOutBy'))}</span>
                       <div class="flex flex-wrap gap-1">${node.actors.map((a) => `<span class="lav-rich-html px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30 text-[11px]">${sanitizeHtml(a)}</span>`).join('')}</div></div>`
                    : ''
                }
                ${
                  node.places?.length
                    ? `<div><span class="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400 block mb-1">${escapeHtml(this.t('tookPlaceAt'))}</span>
                       <div class="flex flex-wrap gap-1">${node.places.map((p) => `<span class="lav-rich-html px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-[11px]">${sanitizeHtml(p)}</span>`).join('')}</div></div>`
                    : ''
                }
              </div>`
            : ''
        }

        ${
          node.isIiif && safeManifestUrl
            ? `<div class="p-3 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-500/30 rounded-lg space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[10px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">${escapeHtml(this.t('iiifHeading'))}</span>
                  <div class="flex items-center gap-1">
                    <button type="button" data-action="expand-uri" data-uri="${escapeHtml(safeManifestUrl)}" class="px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-semibold">${escapeHtml(this.t('iiifExpand'))}</button>
                    <button type="button" data-action="copy-text" data-copy-value="${escapeHtml(safeManifestUrl)}" class="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-300 text-[10px] font-semibold">${escapeHtml(this.t('copy'))}</button>
                    <a href="${escapeHtml(safeManifestUrl)}" target="_blank" rel="noopener noreferrer" class="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-300 text-[10px] font-semibold">${escapeHtml(this.t('open'))}</a>
                  </div>
                </div>
                <div dir="ltr" class="p-2 bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-500/20 rounded font-mono text-[10px] text-indigo-700 dark:text-indigo-300 break-all">${escapeHtml(safeManifestUrl)}</div>
                ${
                  node.iiifCanvases?.length
                    ? `<div class="space-y-1.5 pt-1">
                        <div class="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">${escapeHtml(this.t('iiifCanvasesCount', { count: node.iiifTotalCanvases || node.iiifCanvases.length }))}</div>
                        <div class="grid grid-cols-3 gap-1.5">
                          ${node.iiifCanvases
                            .slice(0, 6)
                            .map((c) => {
                              const thumb = sanitizeUrl(c.imageUrl, false);
                              return `<div class="rounded border border-indigo-200/70 dark:border-indigo-500/30 bg-white dark:bg-slate-900 overflow-hidden text-[9.5px]">
                                ${thumb ? `<img src="${escapeHtml(thumb)}" alt="${escapeHtml(c.label)}" class="w-full h-14 object-cover" loading="lazy" />` : `<div class="w-full h-14 flex items-center justify-center text-slate-400">${escapeHtml(this.t('iiifCanvasFallback'))}</div>`}
                                <div class="px-1 py-0.5 truncate text-slate-700 dark:text-slate-300" title="${escapeHtml(c.label)}">${escapeHtml(c.label)}</div>
                              </div>`;
                            })
                            .join('')}
                        </div>
                      </div>`
                    : ''
                }
                ${
                  node.iiifMetadata?.length
                    ? `<dl class="space-y-1 pt-1 border-t border-indigo-200/60 dark:border-indigo-500/20 text-[10.5px]">
                        ${node.iiifMetadata
                          .slice(0, 6)
                          .map(
                            (m) =>
                              `<div><dt class="inline font-semibold text-slate-600 dark:text-slate-400">${escapeHtml(m.label)}:</dt> <dd class="inline lav-rich-html text-slate-800 dark:text-slate-200">${sanitizeHtml(m.value)}</dd></div>`
                          )
                          .join('')}
                      </dl>`
                    : ''
                }
              </div>`
            : ''
        }

        ${
          safeImageUrl
            ? `<div class="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 p-2.5">
                <span class="text-[10px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400 block mb-2">${escapeHtml(this.t('visualDepictionHeading'))}</span>
                <div class="rounded bg-white dark:bg-slate-950 overflow-hidden border border-slate-200 dark:border-slate-800/60 aspect-video flex items-center justify-center">
                  <img src="${escapeHtml(safeImageUrl)}" alt="${escapeHtml(node.label)}" class="max-h-full max-w-full object-contain" loading="lazy" />
                </div>
              </div>`
            : ''
        }

        ${
          node.content
            ? `<div>
                <span class="block text-[10px] font-semibold uppercase text-teal-600 dark:text-teal-400 tracking-wider mb-1">${escapeHtml(this.t('textInscriptionHeading'))}</span>
                <div class="lav-rich-html p-3 bg-slate-50 dark:bg-slate-900 border border-teal-200 dark:border-teal-500/30 rounded-md text-xs text-teal-800 dark:text-teal-200 break-words ${hasBlockHtml ? 'leading-relaxed' : 'font-mono whitespace-pre-wrap'}">${sanitizeHtml(node.content)}</div>
              </div>`
            : ''
        }

        ${
          node.value && !node.content
            ? `<div>
                <span class="block text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400 tracking-wider mb-1">${escapeHtml(this.t('measurementHeading'))}</span>
                <div class="p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded font-mono text-cyan-700 dark:text-cyan-300 font-semibold">${escapeHtml(node.value)}</div>
              </div>`
            : ''
        }

        ${
          node.id && !node.id.startsWith('node_')
            ? `<div class="space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="block text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400 tracking-wider">${escapeHtml(this.t('linkedDataUriHeading'))}</span>
                  ${
                    isHttpUri
                      ? `<button type="button" data-action="expand-uri" data-uri="${escapeHtml(safeNodeUri)}" class="px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-semibold transition">${escapeHtml(this.t('expandUri'))}</button>`
                      : ''
                  }
                </div>
                ${
                  safeNodeUri
                    ? `<a dir="ltr" href="${escapeHtml(safeNodeUri)}" target="_blank" rel="noopener noreferrer" class="block p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded text-cyan-700 dark:text-cyan-400 hover:underline break-all">${escapeHtml(safeNodeUri)}</a>`
                    : `<div dir="ltr" class="block p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded font-mono text-slate-600 dark:text-slate-400 break-all">${escapeHtml(node.id)}</div>`
                }
                ${
                  expandStatus
                    ? `<p class="text-[11px] ${
                        expandStatus.state === 'error'
                          ? 'text-red-600 dark:text-red-400'
                          : expandStatus.state === 'success'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-indigo-600 dark:text-indigo-400'
                      }">${escapeHtml(expandStatus.message)}</p>`
                    : ''
                }
              </div>`
            : ''
        }
      </div>
    `;
  }
}

export default LinkedArtViewer;
