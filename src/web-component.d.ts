import type {
  LavAccent,
  LavLayout,
  LavLocale,
  LavLogoOptions,
  LavMessages,
  LavTheme,
  LavThemeTokens,
  LavViewMode,
  LinkedArtViewer,
  LinkedArtViewerOptions,
} from './index';

export declare const LAV_OBSERVED_ATTRIBUTES: readonly string[];

export declare function ensureDocumentTwProperties(cssText: string): void;
export declare function attributesToLavOptions(el: HTMLElement): Partial<LinkedArtViewerOptions>;
export declare function defineLinkedArtViewer(tagName?: string): void;

export declare class LinkedArtViewerElement extends HTMLElement {
  static readonly observedAttributes: string[];
  readonly viewer: LinkedArtViewer | null;
  options: Partial<LinkedArtViewerOptions>;
  styles: string;
  data: Record<string, unknown> | string | null;
  url: string;
  theme: LavTheme;
  accent: LavAccent;
  themeTokens: LavThemeTokens | null;
  logo: string | LavLogoOptions | null;
  locale: LavLocale;
  messages: Partial<LavMessages> | null;

  loadUrl(url: string): Promise<void> | undefined;
  setData(jsonOrString: Record<string, unknown> | string): void;
  setMode(mode: LavViewMode): Promise<void> | undefined;
  setTheme(theme: LavTheme): void;
  toggleTheme(): void;
  setAccent(accent: LavAccent): void;
  setThemeTokens(tokens: LavThemeTokens | null): void;
  setLogo(logo: string | LavLogoOptions | null): void;
  getLocale(): string;
  setLocale(locale: LavLocale): void;
  setMessages(overrides: Partial<LavMessages> | null): void;
  setLayout(layout: LavLayout): void;
  expandUri(uri: string): Promise<void> | undefined;
  zoomToFit(): void;
  exportSvg(): void;
  exportPng(): void;
  toggleLegend(): void;
  openLegend(): void;
  closeLegend(): void;
  openModal(): void;
  closeModal(): void;
}

declare global {
  interface HTMLElementTagNameMap {
    'linked-art-viewer': LinkedArtViewerElement;
  }
}
