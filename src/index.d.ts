export type LavTheme = 'light' | 'dark';
export type LavViewMode = 'graph' | 'tree' | 'raw' | 'triples' | 'turtle';
export type LavLayout = 'force' | 'radial';
export type LavAccentPreset = 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky' | 'violet' | 'teal' | 'slate';
export type LavAccent = LavAccentPreset | (string & {});
export type BuiltinLavLocale = 'en' | 'fr' | 'de' | 'es' | 'it' | 'cy' | 'ar' | 'nl' | 'pt' | 'el';
export type LavLocale = BuiltinLavLocale | 'auto' | (string & {});
export type LavDirection = 'ltr' | 'rtl';

export interface LavLocaleInfo {
  code: string;
  label: string;
  nativeLabel: string;
  dir: LavDirection;
}

export type LavMessages = Record<string, string>;

export interface LavThemeTokens {
  accent?: LavAccent;
  accentStrong?: string;
  accentSoft?: string;
  fontSans?: string;
  fontMono?: string;
  surfaceBg?: string;
  panelBg?: string;
  borderColor?: string;
  radius?: string;
  graphBg?: string;
  edgeColor?: string;
  edgeLabelColor?: string;
  nodeLabelColor?: string;
  nodeTypeColor?: string;
  nodeColors?: Record<string, string>;
  cssVars?: Record<string, string>;
}

export interface LavTimeSpan {
  label: string | null;
  begin: string | null;
  end: string | null;
  duration: string | number | null;
}

export interface LavAttributionProvenance {
  assigned_by: string | null;
  technique: string | null;
  rationale: string | null;
}

export interface LavGraphNode {
  id: string;
  type: string;
  label: string;
  content: string | null;
  value: string | number | null;
  defined_by: string | null;
  assignmentProvenance: LavAttributionProvenance | null;
  imageUrl: string | null;
  isIiif: boolean;
  manifestUrl: string | null;
  format: string | null;
  timeSpan: LavTimeSpan | null;
  actors: string[];
  places: string[];
  x?: number;
  y?: number;
}

export interface LavGraphLink {
  source: string | LavGraphNode;
  target: string | LavGraphNode;
  label: string;
}

export interface LavGraph {
  nodes: LavGraphNode[];
  links: LavGraphLink[];
}

export interface LavLogoOptions {
  src: string;
  alt?: string;
  href?: string;
  /** Maximum width in pixels (clamped to 36). */
  width?: number;
  /** Maximum height in pixels (clamped to 36). */
  height?: number;
}

export interface LinkedArtViewerOptions {
  url?: string;
  data?: Record<string, unknown> | string | null;
  theme?: LavTheme;
  accent?: LavAccent;
  themeTokens?: LavThemeTokens | null;
  customCss?: string;
  logo?: string | LavLogoOptions | null;
  locale?: LavLocale;
  messages?: Partial<LavMessages> | null;
  showLocaleSelector?: boolean;
  layout?: LavLayout;
  modal?: boolean;
  buttonText?: string;
  showUrlInput?: boolean;
  fetchOptions?: RequestInit;
  /** Optional custom resolver/proxy for Expand URI dereferencing (e.g. to bypass CORS). */
  resolveUri?: (uri: string) => Promise<Record<string, unknown>>;
  height?: string;
  onNodeSelect?: (node: LavGraphNode | null) => void;
  onModeChange?: (mode: LavViewMode) => void;
  onThemeChange?: (theme: LavTheme) => void;
  onLocaleChange?: (locale: string) => void;
  onDataLoad?: (data: Record<string, unknown>) => void;
  onError?: (error: Error) => void;
}

export interface AccentPalette {
  50: string;
  200: string;
  300: string;
  400: string;
  500: string;
  600: string;
  700: string;
  800: string;
  900: string;
  950: string;
}

export interface ResolvedLavTheme {
  cssVars: Record<string, string>;
  accentHex: string;
  accentName: string;
  nodeColors: Record<string, string>;
}

export declare const LAV_ACCENT_PRESETS: Record<LavAccentPreset, AccentPalette>;
export declare const NODE_COLORS: Record<string, string>;
export declare const BUNDLED_LINKED_ART_CONTEXT: Record<string, unknown>;
export declare const BUILTIN_LAV_LOCALES: readonly BuiltinLavLocale[];
export declare const LAV_LOCALE_STORAGE_KEY: string;

export declare function registerLocale(
  code: string,
  messages: Partial<LavMessages>,
  options?: { label?: string; nativeLabel?: string; dir?: LavDirection }
): void;
export declare function getRegisteredLocales(): LavLocaleInfo[];
export declare function normalizeLocaleCode(raw?: string | null): string | null;
export declare function detectBrowserLocale(): string;
export declare function getLocaleInfo(locale: LavLocale): LavLocaleInfo;
export declare function getLocaleDirection(locale: LavLocale): LavDirection;
export declare function resolveMessages(locale: LavLocale, overrides?: Partial<LavMessages> | null): LavMessages;
export declare function formatMessage(template: string, params?: Record<string, string | number>): string;
export declare function createTranslator(
  locale: LavLocale,
  overrides?: Partial<LavMessages> | null
): (key: string, params?: Record<string, string | number>) => string;

export declare function isLavAccentPreset(value: string): value is LavAccentPreset;
export declare function resolveLavThemeStyles(accent?: LavAccent, tokens?: LavThemeTokens | null): ResolvedLavTheme;
export declare function parseLinkedArtGraph(root: Record<string, unknown>): LavGraph;
export declare function mergeLinkedArtSubgraph(
  existingGraph: LavGraph,
  expandedPayload: Record<string, unknown>,
  anchorNodeId?: string | null
): LavGraph & { addedNodes: number };
export declare function getNodeColor(type: string): string;
export declare function convertToNQuads(data: Record<string, unknown>, fetchOptions?: RequestInit): Promise<string>;
export declare function nquadsToTurtle(nquadsText: string): string;
export declare function sanitizeHtml(input: unknown): string;
export declare function sanitizeUrl(rawUrl: string, allowMailto?: boolean): string | null;
export declare function createLinkedArtDocumentLoader(fetchOptions?: RequestInit): (url: string) => Promise<{
  contextUrl: string | null;
  document: Record<string, unknown>;
  documentUrl: string;
}>;

export declare class LinkedArtViewer {
  container: HTMLElement;
  options: Required<
    Omit<LinkedArtViewerOptions, 'onNodeSelect' | 'onModeChange' | 'onThemeChange' | 'onDataLoad' | 'onError'>
  > &
    Pick<LinkedArtViewerOptions, 'onNodeSelect' | 'onModeChange' | 'onThemeChange' | 'onDataLoad' | 'onError'>;
  wrapper: HTMLDivElement;
  shell: HTMLElement;
  resolvedTheme: ResolvedLavTheme;

  constructor(target: string | HTMLElement, options?: LinkedArtViewerOptions);

  openModal(): void;
  closeModal(): void;
  setTheme(theme: LavTheme): void;
  toggleTheme(): void;
  setAccent(accent: LavAccent): void;
  setThemeTokens(tokens: LavThemeTokens | null): void;
  setCustomCss(css: string): void;
  setLogo(logo: string | LavLogoOptions | null): void;
  getLocale(): string;
  setLocale(locale: LavLocale): void;
  setMessages(overrides: Partial<LavMessages> | null): void;
  setLayout(layout: LavLayout): void;
  loadUrl(url: string): Promise<void>;
  setData(jsonOrString: Record<string, unknown> | string): void;
  expandUri(uri: string): Promise<void>;
  setMode(mode: LavViewMode): Promise<void>;
  toggleLegend(): void;
  openLegend(): void;
  closeLegend(): void;
  toggleFilterGroup(group: string): void;
  clearFilters(): void;
  setSearchQuery(query: string): void;
  zoomBy(factor: number): void;
  zoomToFit(): void;
  resetLayout(): void;
  exportSvg(): void;
  exportPng(): void;
  destroy(): void;
}

export default LinkedArtViewer;
