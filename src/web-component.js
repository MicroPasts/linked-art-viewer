/* Copyright (c) 2026 Daniel Pett / MicroPasts
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { LinkedArtViewer } from './index.js';
import bundledCss from 'virtual:linked-art-viewer-css';

const STRING_ATTR_MAP = {
  url: 'url',
  theme: 'theme',
  accent: 'accent',
  layout: 'layout',
  locale: 'locale',
  'button-text': 'buttonText',
  height: 'height',
  'custom-css': 'customCss',
};

const BOOLEAN_ATTR_MAP = {
  modal: 'modal',
  'show-url-input': 'showUrlInput',
  'show-locale-selector': 'showLocaleSelector',
};

const TOKEN_ATTR_MAP = {
  'accent-strong': 'accentStrong',
  'accent-soft': 'accentSoft',
  'font-sans': 'fontSans',
  'font-mono': 'fontMono',
  'surface-bg': 'surfaceBg',
  'panel-bg': 'panelBg',
  'border-color': 'borderColor',
  radius: 'radius',
  'graph-bg': 'graphBg',
  'edge-color': 'edgeColor',
  'edge-label-color': 'edgeLabelColor',
  'node-label-color': 'nodeLabelColor',
  'node-type-color': 'nodeTypeColor',
};

const LOGO_ATTRS = ['logo-src', 'logo-alt', 'logo-href', 'logo-width', 'logo-height'];
const JSON_ATTRS = ['data', 'theme-tokens', 'fetch-options', 'messages'];

export const LAV_OBSERVED_ATTRIBUTES = [
  ...Object.keys(STRING_ATTR_MAP),
  ...Object.keys(BOOLEAN_ATTR_MAP),
  ...Object.keys(TOKEN_ATTR_MAP),
  ...LOGO_ATTRS,
  ...JSON_ATTRS,
];

function parseBooleanAttribute(el, name) {
  if (!el.hasAttribute(name)) return undefined;
  const raw = el.getAttribute(name);
  if (raw === null) return undefined;
  const normalized = raw.trim().toLowerCase();
  if (normalized === '' || normalized === 'true' || normalized === '1' || normalized === name) {
    return true;
  }
  if (normalized === 'false' || normalized === '0') {
    return false;
  }
  return undefined;
}

/**
 * Extracts `@property` at-rules from compiled Tailwind v4 CSS and registers them
 * once in `document.head` so Tailwind v4 gradients, borders, rings, and shadows
 * initialize properly inside Shadow DOM (since CSS `@property` is document-scoped).
 */
export function ensureDocumentTwProperties(cssText) {
  if (typeof document === 'undefined' || !cssText) return;
  if (document.head.querySelector('style[data-lav-tw-properties]')) return;

  const propertyRules = cssText.match(/@property\s+--[a-zA-Z0-9_-]+\s*\{[^}]*\}/g);
  if (!propertyRules || propertyRules.length === 0) return;

  const styleEl = document.createElement('style');
  styleEl.setAttribute('data-lav-tw-properties', '');
  styleEl.textContent = propertyRules.join('\n');
  document.head.appendChild(styleEl);
}

/**
 * Converts HTML attributes on `<linked-art-viewer>` into `LinkedArtViewer` options.
 */
export function attributesToLavOptions(el) {
  const options = {};

  for (const [attr, optKey] of Object.entries(STRING_ATTR_MAP)) {
    if (el.hasAttribute(attr)) {
      const value = el.getAttribute(attr);
      if (value !== null) {
        if (attr === 'theme') {
          if (value === 'dark' || value === 'light') {
            options.theme = value;
          }
        } else {
          options[optKey] = value;
        }
      }
    }
  }

  for (const [attr, optKey] of Object.entries(BOOLEAN_ATTR_MAP)) {
    const parsed = parseBooleanAttribute(el, attr);
    if (parsed !== undefined) {
      options[optKey] = parsed;
    }
  }

  if (el.hasAttribute('logo-src')) {
    const src = el.getAttribute('logo-src') || '';
    if (src.trim()) {
      const widthAttr = Number(el.getAttribute('logo-width'));
      const heightAttr = Number(el.getAttribute('logo-height'));
      options.logo = {
        src: src.trim(),
        ...(el.hasAttribute('logo-alt') ? { alt: el.getAttribute('logo-alt') || undefined } : {}),
        ...(el.hasAttribute('logo-href') ? { href: el.getAttribute('logo-href') || undefined } : {}),
        ...(Number.isFinite(widthAttr) && widthAttr > 0 ? { width: Math.min(36, widthAttr) } : {}),
        ...(Number.isFinite(heightAttr) && heightAttr > 0 ? { height: Math.min(36, heightAttr) } : {}),
      };
    }
  }

  if (el.hasAttribute('data')) {
    const rawData = el.getAttribute('data');
    if (rawData !== null && rawData.trim()) {
      try {
        options.data = JSON.parse(rawData);
      } catch {
        options.data = rawData;
      }
    }
  }

  if (el.hasAttribute('messages')) {
    const rawMessages = el.getAttribute('messages');
    if (rawMessages) {
      try {
        const parsed = JSON.parse(rawMessages);
        if (parsed && typeof parsed === 'object') {
          options.messages = parsed;
        }
      } catch {
        // Ignore malformed JSON
      }
    }
  }

  if (el.hasAttribute('fetch-options')) {
    const rawFetch = el.getAttribute('fetch-options');
    if (rawFetch) {
      try {
        const parsed = JSON.parse(rawFetch);
        if (parsed && typeof parsed === 'object') {
          options.fetchOptions = parsed;
        }
      } catch {
        // Ignore malformed JSON
      }
    }
  }

  let parsedTokens;
  if (el.hasAttribute('theme-tokens')) {
    const rawTokens = el.getAttribute('theme-tokens');
    if (rawTokens) {
      try {
        const obj = JSON.parse(rawTokens);
        if (obj && typeof obj === 'object') {
          parsedTokens = { ...obj };
        }
      } catch {
        // Ignore malformed JSON
      }
    }
  }

  for (const [attr, tokenKey] of Object.entries(TOKEN_ATTR_MAP)) {
    if (el.hasAttribute(attr)) {
      const val = el.getAttribute(attr);
      if (val !== null && val.trim()) {
        parsedTokens = { ...(parsedTokens ?? {}), [tokenKey]: val.trim() };
      }
    }
  }

  if (parsedTokens) {
    options.themeTokens = parsedTokens;
  }

  return options;
}

const BaseHTMLElement = typeof HTMLElement !== 'undefined' ? HTMLElement : class {};

const HOST_SHADOW_CSS = `
:host {
  display: block;
  width: 100%;
  contain: layout style;
}
:host([modal]) {
  display: inline-block;
  width: auto;
}
`;

const STRUCTURAL_ATTRS = new Set(['modal', 'button-text', 'show-url-input', 'show-locale-selector', 'height']);

export class LinkedArtViewerElement extends BaseHTMLElement {
  static get observedAttributes() {
    return [...LAV_OBSERVED_ATTRIBUTES];
  }

  constructor() {
    super();
    this._viewerOptions = {};
    this._customCssText = '';
    this._viewer = null;

    this.shadow = this.attachShadow({ mode: 'open' });

    ensureDocumentTwProperties(bundledCss);

    this.baseStyleEl = document.createElement('style');
    this.baseStyleEl.setAttribute('data-lav-base-css', '');
    this.baseStyleEl.textContent = `${bundledCss}\n${HOST_SHADOW_CSS}`;

    this.customStyleEl = document.createElement('style');
    this.customStyleEl.setAttribute('data-lav-host-css', '');

    this.mountEl = document.createElement('div');
    this.mountEl.setAttribute('part', 'container');
    this.mountEl.style.cssText = 'width:100%;height:100%;';

    this.shadow.append(this.baseStyleEl, this.customStyleEl, this.mountEl);
  }

  connectedCallback() {
    this._mountViewer();
  }

  disconnectedCallback() {
    if (this._viewer) {
      this._viewer.destroy();
      this._viewer = null;
    }
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue || !this.isConnected) return;

    if (!this._viewer || STRUCTURAL_ATTRS.has(name)) {
      this._mountViewer();
      return;
    }

    const attrOpts = attributesToLavOptions(this);

    if (name === 'theme' && attrOpts.theme) {
      this._viewer.setTheme(attrOpts.theme);
    } else if (name === 'accent') {
      this._viewer.setAccent(attrOpts.accent || '');
    } else if (name === 'layout' && attrOpts.layout) {
      this._viewer.setLayout(attrOpts.layout);
    } else if (name === 'locale' && attrOpts.locale) {
      this._viewer.setLocale(attrOpts.locale);
    } else if (name === 'messages') {
      this._viewer.setMessages(attrOpts.messages || this._viewerOptions.messages || null);
    } else if (name === 'custom-css') {
      this._viewer.setCustomCss(attrOpts.customCss || '');
    } else if (LOGO_ATTRS.includes(name)) {
      this._viewer.setLogo(attrOpts.logo || this._viewerOptions.logo || null);
    } else if (name === 'theme-tokens' || Object.prototype.hasOwnProperty.call(TOKEN_ATTR_MAP, name)) {
      this._viewer.setThemeTokens(this._mergeThemeTokens(attrOpts.themeTokens));
    } else if (name === 'data' && attrOpts.data) {
      this._viewer.setData(attrOpts.data);
    } else if (name === 'url' && attrOpts.url) {
      this._viewer.loadUrl(attrOpts.url);
    }
  }

  // --- Properties ---

  get viewer() {
    return this._viewer;
  }

  set options(value) {
    this._viewerOptions = value && typeof value === 'object' ? { ...value } : {};
    if (this.isConnected) {
      this._mountViewer();
    }
  }

  get options() {
    return { ...this._viewerOptions };
  }

  set styles(value) {
    this._customCssText = String(value || '');
    this.customStyleEl.textContent = this._customCssText;
  }

  get styles() {
    return this._customCssText;
  }

  set data(value) {
    this._viewerOptions = { ...this._viewerOptions, data: value };
    if (this._viewer && value) {
      this._viewer.setData(value);
    } else if (this.isConnected) {
      this._mountViewer();
    }
  }

  get data() {
    return this._viewer?.state?.data ?? this._viewerOptions.data ?? null;
  }

  set url(value) {
    this._viewerOptions = { ...this._viewerOptions, url: value || '' };
    if (this._viewer && value) {
      this._viewer.loadUrl(value);
    } else if (this.isConnected) {
      this._mountViewer();
    }
  }

  get url() {
    return this._viewer?.state?.currentUrl ?? this._viewerOptions.url ?? '';
  }

  set theme(value) {
    this._viewerOptions = { ...this._viewerOptions, theme: value };
    if (this._viewer && (value === 'light' || value === 'dark')) {
      this._viewer.setTheme(value);
    }
  }

  get theme() {
    return this._viewer?.state?.theme ?? this._viewerOptions.theme ?? 'dark';
  }

  set accent(value) {
    this._viewerOptions = { ...this._viewerOptions, accent: value || '' };
    if (this._viewer) {
      this._viewer.setAccent(value || '');
    }
  }

  get accent() {
    return this._viewer?.state?.accent ?? this._viewerOptions.accent ?? '';
  }

  set themeTokens(value) {
    this._viewerOptions = { ...this._viewerOptions, themeTokens: value || null };
    if (this._viewer) {
      const attrOpts = attributesToLavOptions(this);
      this._viewer.setThemeTokens(this._mergeThemeTokens(attrOpts.themeTokens));
    }
  }

  get themeTokens() {
    return this._viewer?.state?.themeTokens ?? this._viewerOptions.themeTokens ?? null;
  }

  set logo(value) {
    this._viewerOptions = { ...this._viewerOptions, logo: value || null };
    if (this._viewer) {
      this._viewer.setLogo(value || null);
    }
  }

  get logo() {
    return this._viewer?.state?.logo ?? this._viewerOptions.logo ?? null;
  }

  setLogo(logo) {
    return this._viewer?.setLogo(logo);
  }

  set locale(value) {
    this._viewerOptions = { ...this._viewerOptions, locale: value || 'en' };
    if (this._viewer) {
      this._viewer.setLocale(value || 'en');
    }
  }

  get locale() {
    return this._viewer?.getLocale?.() ?? this._viewerOptions.locale ?? 'en';
  }

  set messages(value) {
    this._viewerOptions = { ...this._viewerOptions, messages: value || null };
    if (this._viewer) {
      this._viewer.setMessages(value || null);
    }
  }

  get messages() {
    return this._viewer?.state?.messages ?? this._viewerOptions.messages ?? null;
  }

  setLocale(locale) {
    return this._viewer?.setLocale(locale);
  }

  getLocale() {
    return this._viewer?.getLocale?.() ?? this.locale;
  }

  setMessages(overrides) {
    return this._viewer?.setMessages(overrides);
  }

  // --- Imperative Methods ---

  loadUrl(url) {
    return this._viewer?.loadUrl(url);
  }

  setData(jsonOrString) {
    return this._viewer?.setData(jsonOrString);
  }

  setMode(mode) {
    return this._viewer?.setMode(mode);
  }

  setTheme(theme) {
    return this._viewer?.setTheme(theme);
  }

  toggleTheme() {
    return this._viewer?.toggleTheme();
  }

  setAccent(accent) {
    return this._viewer?.setAccent(accent);
  }

  setThemeTokens(tokens) {
    return this._viewer?.setThemeTokens(tokens);
  }

  setLayout(layout) {
    return this._viewer?.setLayout(layout);
  }

  expandUri(uri) {
    return this._viewer?.expandUri(uri);
  }

  zoomToFit() {
    return this._viewer?.zoomToFit();
  }

  exportSvg() {
    return this._viewer?.exportSvg();
  }

  exportPng() {
    return this._viewer?.exportPng();
  }

  toggleLegend() {
    return this._viewer?.toggleLegend();
  }

  openLegend() {
    return this._viewer?.openLegend();
  }

  closeLegend() {
    return this._viewer?.closeLegend();
  }

  openModal() {
    return this._viewer?.openModal();
  }

  closeModal() {
    return this._viewer?.closeModal();
  }

  // --- Internal ---

  _mergeThemeTokens(attrTokens) {
    if (!attrTokens && !this._viewerOptions.themeTokens) return null;
    return {
      ...(attrTokens || {}),
      ...(this._viewerOptions.themeTokens || {}),
      ...(attrTokens?.nodeColors || this._viewerOptions.themeTokens?.nodeColors
        ? {
            nodeColors: {
              ...(attrTokens?.nodeColors || {}),
              ...(this._viewerOptions.themeTokens?.nodeColors || {}),
            },
          }
        : {}),
      ...(attrTokens?.cssVars || this._viewerOptions.themeTokens?.cssVars
        ? {
            cssVars: {
              ...(attrTokens?.cssVars || {}),
              ...(this._viewerOptions.themeTokens?.cssVars || {}),
            },
          }
        : {}),
    };
  }

  _mountViewer() {
    if (this._viewer) {
      this._viewer.destroy();
      this._viewer = null;
    }

    const attrOpts = attributesToLavOptions(this);
    const mergedTokens = this._mergeThemeTokens(attrOpts.themeTokens);

    const mergedOptions = {
      ...attrOpts,
      ...this._viewerOptions,
      ...(mergedTokens ? { themeTokens: mergedTokens } : {}),
      onNodeSelect: (node) => {
        this.dispatchEvent(
          new CustomEvent('lav-select', {
            detail: node,
            bubbles: true,
            composed: true,
          })
        );
        this._viewerOptions.onNodeSelect?.(node);
      },
      onModeChange: (mode) => {
        this.dispatchEvent(
          new CustomEvent('lav-mode-change', {
            detail: mode,
            bubbles: true,
            composed: true,
          })
        );
        this._viewerOptions.onModeChange?.(mode);
      },
      onThemeChange: (theme) => {
        this.dispatchEvent(
          new CustomEvent('lav-theme-change', {
            detail: theme,
            bubbles: true,
            composed: true,
          })
        );
        this._viewerOptions.onThemeChange?.(theme);
      },
      onLocaleChange: (locale) => {
        this.dispatchEvent(
          new CustomEvent('lav-locale-change', {
            detail: locale,
            bubbles: true,
            composed: true,
          })
        );
        this._viewerOptions.onLocaleChange?.(locale);
      },
      onDataLoad: (data) => {
        this.dispatchEvent(
          new CustomEvent('lav-data-load', {
            detail: data,
            bubbles: true,
            composed: true,
          })
        );
        this._viewerOptions.onDataLoad?.(data);
      },
      onError: (err) => {
        this.dispatchEvent(
          new CustomEvent('lav-error', {
            detail: err,
            bubbles: true,
            composed: true,
          })
        );
        this._viewerOptions.onError?.(err);
      },
    };

    this._viewer = new LinkedArtViewer(this.mountEl, mergedOptions);
  }
}

export function defineLinkedArtViewer(tagName = 'linked-art-viewer') {
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    customElements.define(tagName, LinkedArtViewerElement);
  }
}

defineLinkedArtViewer();
