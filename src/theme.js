/* Copyright (c) 2026 Daniel Pett / MicroPasts
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

export const LAV_ACCENT_PRESETS = {
  indigo: {
    50: '#eef2ff',
    200: '#c7d2fe',
    300: '#a5b4fc',
    400: '#818cf8',
    500: '#6366f1',
    600: '#4f46e5',
    700: '#4338ca',
    800: '#3730a3',
    900: '#312e81',
    950: '#1e1b4b',
  },
  emerald: {
    50: '#ecfdf5',
    200: '#a7f3d0',
    300: '#6ee7b7',
    400: '#34d399',
    500: '#10b981',
    600: '#059669',
    700: '#047857',
    800: '#065f46',
    900: '#064e3b',
    950: '#022c22',
  },
  amber: {
    50: '#fffbeb',
    200: '#fde68a',
    300: '#fcd34d',
    400: '#fbbf24',
    500: '#f59e0b',
    600: '#d97706',
    700: '#b45309',
    800: '#92400e',
    900: '#78350f',
    950: '#451a03',
  },
  rose: {
    50: '#fff1f2',
    200: '#fecdd3',
    300: '#fda4af',
    400: '#fb7185',
    500: '#f43f5e',
    600: '#e11d48',
    700: '#be123c',
    800: '#9f1239',
    900: '#881337',
    950: '#4c0519',
  },
  sky: {
    50: '#f0f9ff',
    200: '#bae6fd',
    300: '#7dd3fc',
    400: '#38bdf8',
    500: '#0ea5e9',
    600: '#0284c7',
    700: '#0369a1',
    800: '#075985',
    900: '#0c4a6e',
    950: '#082f49',
  },
  violet: {
    50: '#f5f3ff',
    200: '#ddd6fe',
    300: '#c4b5fd',
    400: '#a78bfa',
    500: '#8b5cf6',
    600: '#7c3aed',
    700: '#6d28d9',
    800: '#5b21b6',
    900: '#4c1d95',
    950: '#2e1065',
  },
  teal: {
    50: '#f0fdfa',
    200: '#99f6e4',
    300: '#5eead4',
    400: '#2dd4bf',
    500: '#14b8a6',
    600: '#0d9488',
    700: '#0f766e',
    800: '#115e59',
    900: '#134e4a',
    950: '#042f2e',
  },
  slate: {
    50: '#f8fafc',
    200: '#e2e8f0',
    300: '#cbd5e1',
    400: '#94a3b8',
    500: '#64748b',
    600: '#475569',
    700: '#334155',
    800: '#1e293b',
    900: '#0f172a',
    950: '#020617',
  },
};

function parseHexRgb(color) {
  const trimmed = String(color || '').trim();
  const short = /^#([0-9a-fA-F]{3})$/.exec(trimmed);
  if (short) {
    const [r, g, b] = short[1].split('').map((c) => parseInt(c + c, 16));
    return [r, g, b];
  }
  const full = /^#([0-9a-fA-F]{6})$/.exec(trimmed);
  if (full) {
    const hex = full[1];
    return [
      parseInt(hex.slice(0, 2), 16),
      parseInt(hex.slice(2, 4), 16),
      parseInt(hex.slice(4, 6), 16),
    ];
  }
  return null;
}

function mixHex(rgb, target, ratio) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  const r = clamp(rgb[0] + (target[0] - rgb[0]) * ratio);
  const g = clamp(rgb[1] + (target[1] - rgb[1]) * ratio);
  const b = clamp(rgb[2] + (target[2] - rgb[2]) * ratio);
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

function buildPaletteFromColor(color) {
  const rgb = parseHexRgb(color);
  if (rgb) {
    const white = [255, 255, 255];
    const black = [0, 0, 0];
    return {
      50: mixHex(rgb, white, 0.92),
      200: mixHex(rgb, white, 0.72),
      300: mixHex(rgb, white, 0.52),
      400: mixHex(rgb, white, 0.28),
      500: mixHex(rgb, white, 0.08),
      600: mixHex(rgb, black, 0.0),
      700: mixHex(rgb, black, 0.16),
      800: mixHex(rgb, black, 0.32),
      900: mixHex(rgb, black, 0.48),
      950: mixHex(rgb, black, 0.68),
    };
  }

  // Non-hex CSS color (rgb/hsl/oklch/named): build shades via CSS color-mix
  const safe = String(color).trim();
  return {
    50: `color-mix(in srgb, ${safe} 10%, white)`,
    200: `color-mix(in srgb, ${safe} 30%, white)`,
    300: `color-mix(in srgb, ${safe} 50%, white)`,
    400: `color-mix(in srgb, ${safe} 74%, white)`,
    500: `color-mix(in srgb, ${safe} 92%, white)`,
    600: safe,
    700: `color-mix(in srgb, ${safe} 84%, black)`,
    800: `color-mix(in srgb, ${safe} 68%, black)`,
    900: `color-mix(in srgb, ${safe} 52%, black)`,
    950: `color-mix(in srgb, ${safe} 34%, black)`,
  };
}

export function isLavAccentPreset(value) {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(LAV_ACCENT_PRESETS, value);
}

/**
 * Resolves `accent` and `themeTokens` into scoped CSS custom properties applied on
 * `.lav-root`, overriding Tailwind v4's `--color-indigo-*` ramp and Linked Art Viewer's
 * `--lav-*` design tokens without affecting the host document.
 */
export function resolveLavThemeStyles(accent, tokens) {
  const cssVars = {};
  const rawAccent = (accent ?? tokens?.accent ?? '').trim();

  let accentHex = LAV_ACCENT_PRESETS.indigo[500];
  let accentName = 'indigo';

  if (rawAccent) {
    const normalized = rawAccent.toLowerCase();
    const palette = isLavAccentPreset(normalized)
      ? LAV_ACCENT_PRESETS[normalized]
      : buildPaletteFromColor(rawAccent);

    accentName = isLavAccentPreset(normalized) ? normalized : 'custom';
    accentHex = palette[500];

    // Override Tailwind v4 indigo tokens locally so every primary UI accent updates in unison
    cssVars['--color-indigo-50'] = palette[50];
    cssVars['--color-indigo-200'] = palette[200];
    cssVars['--color-indigo-300'] = palette[300];
    cssVars['--color-indigo-400'] = tokens?.accentSoft || palette[400];
    cssVars['--color-indigo-500'] = palette[500];
    cssVars['--color-indigo-600'] = tokens?.accentStrong || palette[600];
    cssVars['--color-indigo-700'] = palette[700];
    cssVars['--color-indigo-800'] = palette[800];
    cssVars['--color-indigo-900'] = palette[900];
    cssVars['--color-indigo-950'] = palette[950];

    cssVars['--lav-accent'] = palette[500];
    cssVars['--lav-accent-strong'] = tokens?.accentStrong || palette[600];
    cssVars['--lav-accent-soft'] = tokens?.accentSoft || palette[400];
  } else {
    if (tokens?.accentStrong) {
      cssVars['--lav-accent-strong'] = tokens.accentStrong;
      cssVars['--color-indigo-600'] = tokens.accentStrong;
    }
    if (tokens?.accentSoft) {
      cssVars['--lav-accent-soft'] = tokens.accentSoft;
      cssVars['--color-indigo-400'] = tokens.accentSoft;
    }
  }

  if (tokens?.fontSans) {
    cssVars['--lav-font-sans'] = tokens.fontSans;
    cssVars['--font-sans'] = tokens.fontSans;
  }
  if (tokens?.fontMono) {
    cssVars['--lav-font-mono'] = tokens.fontMono;
    cssVars['--font-mono'] = tokens.fontMono;
  }
  if (tokens?.surfaceBg) {
    cssVars['--lav-surface'] = tokens.surfaceBg;
  }
  if (tokens?.panelBg) {
    cssVars['--lav-panel'] = tokens.panelBg;
  }
  if (tokens?.borderColor) {
    cssVars['--lav-border'] = tokens.borderColor;
  }
  if (tokens?.radius) {
    cssVars['--lav-radius'] = tokens.radius;
    cssVars['--radius-xl'] = tokens.radius;
    cssVars['--radius-lg'] = tokens.radius;
  }
  if (tokens?.graphBg) {
    cssVars['--lav-graph-bg'] = tokens.graphBg;
  }
  if (tokens?.edgeColor) {
    cssVars['--lav-edge-color'] = tokens.edgeColor;
  }
  if (tokens?.edgeLabelColor) {
    cssVars['--lav-edge-label'] = tokens.edgeLabelColor;
  }
  if (tokens?.nodeLabelColor) {
    cssVars['--lav-node-label'] = tokens.nodeLabelColor;
  }
  if (tokens?.nodeTypeColor) {
    cssVars['--lav-node-type'] = tokens.nodeTypeColor;
  }

  if (tokens?.cssVars && typeof tokens.cssVars === 'object') {
    for (const [key, val] of Object.entries(tokens.cssVars)) {
      if (key.startsWith('--') && typeof val === 'string' && val.trim()) {
        cssVars[key] = val.trim();
      }
    }
  }

  const nodeColors =
    tokens?.nodeColors && typeof tokens.nodeColors === 'object' ? { ...tokens.nodeColors } : {};

  return { cssVars, accentHex, accentName, nodeColors };
}
