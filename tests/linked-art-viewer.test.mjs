import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { parseLinkedArtGraph, mergeLinkedArtSubgraph, getMapUrl, NODE_COLORS, isEventType } from '../src/parser.js';
import { resolveLavThemeStyles, LAV_ACCENT_PRESETS, isLavAccentPreset } from '../src/theme.js';
import { convertToNQuads, nquadsToTurtle } from '../src/rdf.js';
import { renderTreeHtml, formatNQuads, formatTurtle, sanitizeHtml, sanitizeUrl } from '../src/views.js';
import { renderLogoHtml } from '../src/template.js';
import {
  BUILTIN_LAV_LOCALES,
  getRegisteredLocales,
  normalizeLocaleCode,
  getLocaleDirection,
  resolveMessages,
  createTranslator,
  registerLocale,
} from '../src/i18n/index.js';
import { en } from '../src/i18n/locales/en.js';
import { syncDocsFromReadme } from '../scripts/build-docs-pages.mjs';

const SAMPLE_RECORD = {
  '@context': 'https://linked.art/ns/v1/linked-art.json',
  id: 'https://example.org/object/1',
  type: 'HumanMadeObject',
  _label: 'Roman Gold Aureus',
  produced_by: {
    type: 'Production',
    _label: 'Minting at Rome',
    timespan: {
      type: 'TimeSpan',
      _label: 'AD 119-122',
      begin_of_the_begin: '0119-01-01',
      end_of_the_end: '0122-12-31',
    },
    carried_out_by: [{ id: 'http://nomisma.org/id/hadrian', type: 'Person', _label: 'Hadrian' }],
    took_place_at: [{ id: 'http://nomisma.org/id/rome', type: 'Place', _label: 'Rome', defined_by: 'POINT(12.4964 41.9028)' }],
  },
  assigned_by: [
    {
      type: 'AttributeAssignment',
      assigned_property: 'classified_as',
      carried_out_by: { type: 'Person', _label: 'Curator' },
      technique: { type: 'Type', _label: 'Typology' },
      rationale: 'Matches RIC II 110',
      assigned: { id: 'http://nomisma.org/id/ric.2.hdn.110', type: 'Type', _label: 'RIC II 110' },
    },
  ],
  subject_of: [
    {
      id: 'https://example.org/iiif/object/1/manifest',
      type: 'DigitalObject',
      _label: 'IIIF Manifest',
      format: 'application/ld+json;profile="http://iiif.io/api/presentation/3/context.json"',
    },
  ],
};

describe('parseLinkedArtGraph & mergeLinkedArtSubgraph', () => {
  it('extracts nodes, links, WKT coordinates, provenance, and IIIF manifest metadata', () => {
    const graph = parseLinkedArtGraph(SAMPLE_RECORD);
    assert.ok(graph.nodes.length >= 6);
    assert.ok(graph.links.length >= 5);

    const place = graph.nodes.find((n) => n.id === 'http://nomisma.org/id/rome');
    assert.ok(place);
    assert.equal(place.defined_by, 'POINT(12.4964 41.9028)');
    assert.match(getMapUrl(place.defined_by), /openstreetmap\.org\/\?mlat=41\.9028&mlon=12\.4964/);

    const attributed = graph.nodes.find((n) => n.id === 'http://nomisma.org/id/ric.2.hdn.110');
    assert.ok(attributed);
    assert.equal(attributed.assignmentProvenance?.assigned_by, 'Curator');
    assert.equal(attributed.assignmentProvenance?.technique, 'Typology');
    assert.equal(attributed.assignmentProvenance?.rationale, 'Matches RIC II 110');

    const manifest = graph.nodes.find((n) => n.id === 'https://example.org/iiif/object/1/manifest');
    assert.ok(manifest);
    assert.equal(manifest.isIiif, true);
    assert.equal(manifest.manifestUrl, 'https://example.org/iiif/object/1/manifest');
  });

  it('handles JSON-LD @graph arrays cleanly', () => {
    const graphDoc = {
      '@context': 'https://linked.art/ns/v1/linked-art.json',
      '@graph': [
        { id: 'https://example.org/a', type: 'HumanMadeObject', _label: 'Object A' },
        { id: 'https://example.org/b', type: 'Person', _label: 'Artist B' },
      ],
    };
    const parsed = parseLinkedArtGraph(graphDoc);
    assert.equal(parsed.nodes.length, 3);
    assert.equal(parsed.links.length, 2);
  });

  it('merges a dereferenced subgraph without duplicating nodes or links', () => {
    const base = parseLinkedArtGraph(SAMPLE_RECORD);
    const expanded = {
      id: 'http://nomisma.org/id/hadrian',
      type: 'Person',
      _label: 'Emperor Hadrian',
      classified_as: [{ id: 'http://vocab.getty.edu/aat/300025480', type: 'Type', _label: 'Emperor' }],
    };
    const merged = mergeLinkedArtSubgraph(base, expanded, 'http://nomisma.org/id/hadrian');
    assert.equal(merged.addedNodes, 1);
    assert.ok(merged.nodes.some((n) => n.id === 'http://vocab.getty.edu/aat/300025480'));
  });

  it('expands IIIF Presentation 3 manifests into canvases, provider, rights, and metadata', () => {
    const base = parseLinkedArtGraph(SAMPLE_RECORD);
    const iiifManifest = {
      '@context': 'http://iiif.io/api/presentation/3/context.json',
      id: 'https://example.org/iiif/object/1/manifest',
      type: 'Manifest',
      label: { en: ['Temple Drawing Manifest'] },
      summary: { en: ['<em>High-resolution scans</em>'] },
      rights: 'https://creativecommons.org/publicdomain/zero/1.0/',
      provider: [{ id: 'https://www.getty.edu', type: 'Agent', label: { en: ['J. Paul Getty Museum'] } }],
      metadata: [{ label: { en: ['Medium'] }, value: { en: ['Graphite on paper'] } }],
      items: [
        {
          id: 'https://example.org/iiif/object/1/canvas/1',
          type: 'Canvas',
          label: { en: ['Recto'] },
          width: 4000,
          height: 3000,
          thumbnail: [{ id: 'https://example.org/iiif/object/1/thumb.jpg', type: 'Image' }],
        },
      ],
    };

    const merged = mergeLinkedArtSubgraph(base, iiifManifest, 'https://example.org/iiif/object/1/manifest');
    assert.equal(merged.addedNodes, 3); // 1 canvas + 1 provider + 1 rights
    const manifestNode = merged.nodes.find((n) => n.id === 'https://example.org/iiif/object/1/manifest');
    assert.equal(manifestNode.iiifCanvases?.length, 1);
    assert.equal(manifestNode.iiifMetadata?.[0]?.label, 'Medium');
    assert.ok(merged.nodes.some((n) => n.id === 'https://example.org/iiif/object/1/canvas/1' && n.type === 'VisualItem'));
    assert.ok(merged.nodes.some((n) => n.id === 'https://www.getty.edu' && n.type === 'Group'));
    assert.ok(merged.nodes.some((n) => n.id === 'https://creativecommons.org/publicdomain/zero/1.0/' && n.type === 'Right'));
  });

  it('covers all core Linked Art v1.0 / v1.1 classes in NODE_COLORS and isEventType', () => {
    const requiredClasses = [
      'HumanMadeObject',
      'Set',
      'PhysicalThing',
      'PhysicalFeature',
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
      'TimeSpan',
      'Person',
      'Group',
      'Actor',
      'Place',
      'Type',
      'Language',
      'Material',
      'Dimension',
      'MeasurementUnit',
      'MonetaryAmount',
      'Currency',
      'LinguisticObject',
      'Identifier',
      'Name',
      'InformationObject',
      'PropositionalObject',
      'VisualItem',
      'DigitalObject',
      'DigitalService',
      'Right',
      'Phase',
    ];
    for (const cls of requiredClasses) {
      assert.ok(NODE_COLORS[cls], `Expected NODE_COLORS to define ${cls}`);
    }
    assert.equal(isEventType('Acquisition'), true);
    assert.equal(isEventType('TransferOfCustody'), true);
    assert.equal(isEventType('Payment'), true);
    assert.equal(isEventType('Destruction'), true);
    assert.equal(isEventType('HumanMadeObject'), false);
  });
});

describe('resolveLavThemeStyles', () => {
  it('resolves built-in accent presets and custom colors', () => {
    assert.equal(isLavAccentPreset('teal'), true);
    assert.equal(isLavAccentPreset('not-a-preset'), false);

    const preset = resolveLavThemeStyles('emerald');
    assert.equal(preset.accentName, 'emerald');
    assert.equal(preset.cssVars['--lav-accent'], LAV_ACCENT_PRESETS.emerald[500]);

    const hex = resolveLavThemeStyles('#b45309', {
      surfaceBg: '#111111',
      graphBg: '#090909',
      nodeColors: { HumanMadeObject: '#facc15' },
    });
    assert.equal(hex.accentName, 'custom');
    assert.equal(hex.cssVars['--lav-surface'], '#111111');
    assert.equal(hex.cssVars['--lav-graph-bg'], '#090909');
    assert.equal(hex.nodeColors.HumanMadeObject, '#facc15');

    const oklch = resolveLavThemeStyles('oklch(0.65 0.18 250)');
    assert.match(oklch.cssVars['--color-indigo-50'], /^color-mix\(/);
  });
});

describe('Offline RDF N-Quads & Turtle serialization', () => {
  it('converts Linked Art JSON-LD to N-Quads offline and serializes to Turtle', async () => {
    const nquads = await convertToNQuads(SAMPLE_RECORD);
    assert.ok(nquads.length > 0);
    assert.match(nquads, /E22_Human-Made_Object/);

    const turtle = nquadsToTurtle(nquads);
    assert.match(turtle, /@prefix crm: <http:\/\/www\.cidoc-crm\.org\/cidoc-crm\/> \./);
    assert.match(turtle, /\ba crm:E22_Human-Made_Object/);

    assert.match(formatNQuads(nquads), /crm:/);
    const highlightedTurtle = formatTurtle(turtle);
    assert.match(highlightedTurtle, /@prefix/);
    assert.doesNotMatch(highlightedTurtle, /class="[^"]*<span/);
    assert.match(renderTreeHtml(SAMPLE_RECORD), /HumanMadeObject/);
  });
});

describe('HTML & URL sanitization for inspector popups', () => {
  it('renders safe museum markup while stripping scripts, event handlers, and unsafe protocols', () => {
    const safe = sanitizeHtml('<p>Inscribed <em>IMP CAESAR</em> — see <a href="https://nomisma.org/id/hadrian" onclick="alert(1)">Nomisma</a><br/>Line 2</p>');
    assert.match(safe, /<p>Inscribed <em>IMP CAESAR<\/em>/);
    assert.match(safe, /<a href="https:\/\/nomisma\.org\/id\/hadrian" target="_blank" rel="noopener noreferrer">Nomisma<\/a>/);
    assert.match(safe, /<br>/);
    assert.doesNotMatch(safe, /onclick/i);

    const malicious = sanitizeHtml(
      '<script>alert("xss")</script><img src=x onerror="alert(1)"><svg onload="alert(2)"></svg><iframe src="https://evil.example"></iframe><a href="javascript:alert(3)">Click</a><b onmouseover="steal()">Safe Bold</b>'
    );
    assert.doesNotMatch(malicious, /<script/i);
    assert.doesNotMatch(malicious, /<img/i);
    assert.doesNotMatch(malicious, /<svg/i);
    assert.doesNotMatch(malicious, /<iframe/i);
    assert.doesNotMatch(malicious, /javascript:/i);
    assert.doesNotMatch(malicious, /onerror|onload|onmouseover/i);
    assert.match(malicious, /<b>Safe Bold<\/b>/);
  });

  it('rejects javascript:, data:, and control-character obfuscated URLs', () => {
    assert.equal(sanitizeUrl('https://data.getty.edu/museum/collection/object/1'), 'https://data.getty.edu/museum/collection/object/1');
    assert.equal(sanitizeUrl('mailto:info@micropasts.org', true), 'mailto:info@micropasts.org');
    assert.equal(sanitizeUrl('mailto:info@micropasts.org', false), null);
    assert.equal(sanitizeUrl('javascript:alert(1)'), null);
    assert.equal(sanitizeUrl('  java\tscript:alert(1)'), null);
    assert.equal(sanitizeUrl('data:text/html,<script>alert(1)</script>'), null);
  });

  it('renders toolbar logos clamped to 36x36 max and blocks unsafe logo URLs', () => {
    const html = renderLogoHtml({
      src: './micropasts-logo.webp',
      alt: 'MicroPasts',
      href: 'https://micropasts.org/',
      width: 120,
      height: 80,
    });
    assert.match(html, /max-width: 36px; max-height: 36px; width: 36px; height: 36px;/);
    assert.match(html, /src="\.\/micropasts-logo\.webp"/);
    assert.match(html, /href="https:\/\/micropasts\.org\/"/);

    assert.equal(renderLogoHtml({ src: 'javascript:alert(1)' }), '');
    const strippedHref = renderLogoHtml({ src: './micropasts-logo.webp', href: 'javascript:alert(1)' });
    assert.doesNotMatch(strippedHref, /<a\b/i);
  });
});

describe('Internationalisation (10 locales + RTL + custom registration)', () => {
  it('registers all 10 chrono-manifest locales with complete translation coverage', () => {
    assert.deepEqual(BUILTIN_LAV_LOCALES, ['en', 'fr', 'de', 'es', 'it', 'cy', 'ar', 'nl', 'pt', 'el']);
    const enKeys = Object.keys(en);

    for (const code of BUILTIN_LAV_LOCALES) {
      const msgs = resolveMessages(code);
      for (const key of enKeys) {
        assert.equal(typeof msgs[key], 'string', `Missing key "${key}" in locale "${code}"`);
        assert.ok(msgs[key].length > 0, `Empty key "${key}" in locale "${code}"`);
      }
    }

    assert.equal(getLocaleDirection('ar'), 'rtl');
    assert.equal(getLocaleDirection('cy'), 'ltr');
    assert.equal(normalizeLocaleCode('fr-CA'), 'fr');
    assert.equal(normalizeLocaleCode('ar_EG'), 'ar');
    assert.equal(normalizeLocaleCode('cy-GB'), 'cy');
  });

  it('interpolates placeholders, supports overrides, and registers custom locales', () => {
    const tFr = createTranslator('fr', { brandBadge: 'Musée Test' });
    assert.equal(tFr('brandBadge'), 'Musée Test');
    assert.equal(tFr('graphStats', { nodes: 12, links: 18 }), '12 entités · 18 liens');

    registerLocale('ja', { modeGraph: 'グラフ' }, { label: 'Japanese', nativeLabel: '日本語', dir: 'ltr' });
    assert.ok(getRegisteredLocales().some((l) => l.code === 'ja' && l.nativeLabel === '日本語'));
    const tJa = createTranslator('ja');
    assert.equal(tJa('modeGraph'), 'グラフ');
    assert.equal(tJa('modeTree'), en.modeTree); // English fallback for omitted keys
  });
});

describe('Documentation generator (syncDocsFromReadme)', () => {
  it('generates multi-page guide and valid search-index.json from readme.md', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lav-docs-test-'));
    const outDir = path.join(tmpDir, 'guide');
    const result = syncDocsFromReadme({
      rootDir: process.cwd(),
      outDir,
    });

    assert.ok(result.pageCount >= 6);
    assert.ok(fs.existsSync(path.join(outDir, 'index.html')));
    assert.ok(fs.existsSync(path.join(outDir, 'docs.css')));
    assert.ok(fs.existsSync(path.join(outDir, 'docs.js')));

    const searchIndex = JSON.parse(fs.readFileSync(path.join(outDir, 'search-index.json'), 'utf8'));
    assert.ok(Array.isArray(searchIndex) && searchIndex.length > 5);

    const homeHtml = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
    assert.match(homeHtml, /href="\.\.\/index\.html"/);
    assert.match(homeHtml, /src="\.\.\/images\/screenshot\.jpg"/);

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});
