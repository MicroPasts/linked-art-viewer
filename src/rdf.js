/* Copyright (c) 2026 Daniel Pett / MicroPasts
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import jsonld from 'jsonld';

export const RDF_PREFIXES = [
  { prefix: 'crm', uri: 'http://www.cidoc-crm.org/cidoc-crm/' },
  { prefix: 'crmsci', uri: 'http://www.ics.forth.gr/isl/CRMsci/' },
  { prefix: 'crmdig', uri: 'http://www.ics.forth.gr/isl/CRMdig/' },
  { prefix: 'la', uri: 'https://linked.art/ns/terms/' },
  { prefix: 'aat', uri: 'http://vocab.getty.edu/aat/' },
  { prefix: 'nomisma', uri: 'http://nomisma.org/id/' },
  { prefix: 'os', uri: 'http://data.ordnancesurvey.co.uk/doc/' },
  { prefix: 'rdf', uri: 'http://www.w3.org/1999/02/22-rdf-syntax-ns#' },
  { prefix: 'rdfs', uri: 'http://www.w3.org/2000/01/rdf-schema#' },
  { prefix: 'xsd', uri: 'http://www.w3.org/2001/XMLSchema#' },
  { prefix: 'dc', uri: 'http://purl.org/dc/elements/1.1/' },
  { prefix: 'dcterms', uri: 'http://purl.org/dc/terms/' },
];

/**
 * Offline-capable fallback JSON-LD context covering core Linked Art v1.0 / v1.1
 * and CIDOC-CRM terms so RDF conversion works reliably without network access
 * or when remote context endpoints block CORS.
 */
export const BUNDLED_LINKED_ART_CONTEXT = {
  '@context': {
    '@version': 1.1,
    crm: 'http://www.cidoc-crm.org/cidoc-crm/',
    la: 'https://linked.art/ns/terms/',
    rdf: 'http://www.w3.org/1999/02/22-rdf-syntax-ns#',
    rdfs: 'http://www.w3.org/2000/01/rdf-schema#',
    xsd: 'http://www.w3.org/2001/XMLSchema#',
    dc: 'http://purl.org/dc/elements/1.1/',
    dcterms: 'http://purl.org/dc/terms/',
    dig: 'http://www.ics.forth.gr/isl/CRMdig/',
    sci: 'http://www.ics.forth.gr/isl/CRMsci/',
    id: '@id',
    type: '@type',
    _label: 'rdfs:label',
    content: 'crm:P190_has_symbolic_content',
    value: 'crm:P90_has_value',
    format: 'dc:format',
    conforms_to: { '@id': 'dcterms:conformsTo', '@type': '@id' },
    access_point: { '@id': 'la:access_point', '@type': '@id' },
    defined_by: 'crm:P168_place_is_defined_by',
    begin_of_the_begin: { '@id': 'crm:P82a_begin_of_the_begin', '@type': 'xsd:dateTime' },
    end_of_the_end: { '@id': 'crm:P82b_end_of_the_end', '@type': 'xsd:dateTime' },
    begin_of_the_end: { '@id': 'crm:P81a_end_of_the_begin', '@type': 'xsd:dateTime' },
    end_of_the_begin: { '@id': 'crm:P81b_begin_of_the_end', '@type': 'xsd:dateTime' },
    HumanMadeObject: 'crm:E22_Human-Made_Object',
    PhysicalThing: 'crm:E18_Physical_Thing',
    PhysicalFeature: 'crm:E26_Physical_Feature',
    Collection: 'crm:E78_Curated_Holding',
    Production: 'crm:E12_Production',
    Creation: 'crm:E65_Creation',
    Modification: 'crm:E11_Modification',
    Destruction: 'crm:E6_Destruction',
    Activity: 'crm:E7_Activity',
    Event: 'crm:E5_Event',
    Period: 'crm:E4_Period',
    Encounter: 'sci:S19_Encounter_Event',
    Move: 'crm:E9_Move',
    Acquisition: 'crm:E8_Acquisition',
    TransferOfCustody: 'crm:E10_Transfer_of_Custody',
    TransferOfTitle: 'crm:E8_Acquisition',
    Payment: 'la:Payment',
    Formation: 'crm:E66_Formation',
    Dissolution: 'crm:E68_Dissolution',
    Birth: 'crm:E67_Birth',
    Death: 'crm:E69_Death',
    Joining: 'crm:E85_Joining',
    Leaving: 'crm:E86_Leaving',
    BeginningOfExistence: 'crm:E63_Beginning_of_Existence',
    EndOfExistence: 'crm:E64_End_of_Existence',
    PartAddition: 'crm:E79_Part_Addition',
    PartRemoval: 'crm:E80_Part_Removal',
    ProvenanceEntry: 'crm:E7_Activity',
    TimeSpan: 'crm:E52_Time-Span',
    Person: 'crm:E21_Person',
    Group: 'crm:E74_Group',
    Actor: 'crm:E39_Actor',
    Place: 'crm:E53_Place',
    Type: 'crm:E55_Type',
    Material: 'crm:E57_Material',
    Dimension: 'crm:E54_Dimension',
    MeasurementUnit: 'crm:E58_Measurement_Unit',
    Identifier: 'crm:E42_Identifier',
    Name: 'crm:E33_E41_Linguistic_Appellation',
    LinguisticObject: 'crm:E33_Linguistic_Object',
    PropositionalObject: 'crm:E89_Propositional_Object',
    VisualItem: 'crm:E36_Visual_Item',
    DigitalObject: 'dig:D1_Digital_Object',
    DigitalService: 'dig:D1_Digital_Object',
    InformationObject: 'crm:E73_Information_Object',
    Set: 'la:Set',
    AttributeAssignment: 'crm:E13_Attribute_Assignment',
    Right: 'crm:E30_Right',
    Phase: 'la:Phase',
    Currency: 'crm:E98_Currency',
    MonetaryAmount: 'crm:E97_Monetary_Amount',
    Language: 'crm:E56_Language',
    classified_as: { '@id': 'crm:P2_has_type', '@type': '@id' },
    identified_by: { '@id': 'crm:P1_is_identified_by', '@type': '@id' },
    referred_to_by: { '@id': 'crm:P67i_is_referred_to_by', '@type': '@id' },
    produced_by: { '@id': 'crm:P108i_was_produced_by', '@type': '@id' },
    created_by: { '@id': 'crm:P94i_was_created_by', '@type': '@id' },
    modified_by: { '@id': 'crm:P31i_was_modified_by', '@type': '@id' },
    carried_out_by: { '@id': 'crm:P14_carried_out_by', '@type': '@id' },
    took_place_at: { '@id': 'crm:P7_took_place_at', '@type': '@id' },
    timespan: { '@id': 'crm:P4_has_time-span', '@type': '@id' },
    dimension: { '@id': 'crm:P43_has_dimension', '@type': '@id' },
    unit: { '@id': 'crm:P91_has_unit', '@type': '@id' },
    made_of: { '@id': 'crm:P45_consists_of', '@type': '@id' },
    representation: { '@id': 'crm:P138i_has_representation', '@type': '@id' },
    shows: { '@id': 'crm:P65_shows_visual_item', '@type': '@id' },
    represents: { '@id': 'crm:P138_represents', '@type': '@id' },
    digitally_shown_by: { '@id': 'la:digitally_shown_by', '@type': '@id' },
    digitally_carried_by: { '@id': 'la:digitally_carried_by', '@type': '@id' },
    subject_of: { '@id': 'crm:P129i_is_subject_of', '@type': '@id' },
    about: { '@id': 'crm:P129_is_about', '@type': '@id' },
    part: { '@id': 'crm:P46_is_composed_of', '@type': '@id' },
    part_of: { '@id': 'crm:P46i_forms_part_of', '@type': '@id' },
    member_of: { '@id': 'la:member_of', '@type': '@id' },
    current_owner: { '@id': 'crm:P52_has_current_owner', '@type': '@id' },
    current_keeper: { '@id': 'crm:P50_has_current_keeper', '@type': '@id' },
    current_location: { '@id': 'crm:P55_has_current_location', '@type': '@id' },
    changed_ownership_through: { '@id': 'crm:P24i_changed_ownership_through', '@type': '@id' },
    transferred_title_from: { '@id': 'crm:P23_transferred_title_from', '@type': '@id' },
    transferred_title_to: { '@id': 'crm:P22_transferred_title_to', '@type': '@id' },
    subject_to: { '@id': 'crm:P104_is_subject_to', '@type': '@id' },
    language: { '@id': 'crm:P72_has_language', '@type': '@id' },
    equivalent: { '@id': 'la:equivalent', '@type': '@id' },
    assigned: { '@id': 'crm:P141_assigned', '@type': '@id' },
    assigned_by: { '@id': 'crm:P140i_was_attributed_by', '@type': '@id' },
    assigned_property: 'crm:P177_assigned_property_of_type',
    technique: { '@id': 'crm:P32_used_general_technique', '@type': '@id' },
    influenced_by: { '@id': 'crm:P15_was_influenced_by', '@type': '@id' },
    used_specific_object: { '@id': 'crm:P16_used_specific_object', '@type': '@id' },
    encountered: { '@id': 'sci:O19_has_found_object', '@type': '@id' },
  },
};

const contextCache = new Map();

function isKnownLinkedArtContext(url) {
  return (
    typeof url === 'string' &&
    (/linked\.art\/ns\/v[\d.]+\/linked-art\.json/i.test(url) ||
      /static\.getty\.edu\/contexts\/linked\.art\//i.test(url))
  );
}

/**
 * Creates a jsonld.js `documentLoader` that resolves Linked Art contexts cleanly
 * with in-memory caching and an automatic bundled fallback when offline or blocked by CORS.
 */
export function createLinkedArtDocumentLoader(fetchOptions = {}) {
  return async (url) => {
    if (contextCache.has(url)) {
      return {
        contextUrl: null,
        document: contextCache.get(url),
        documentUrl: url,
      };
    }

    if (isKnownLinkedArtContext(url)) {
      contextCache.set(url, BUNDLED_LINKED_ART_CONTEXT);
      return {
        contextUrl: null,
        document: BUNDLED_LINKED_ART_CONTEXT,
        documentUrl: url,
      };
    }

    try {
      const response = await fetch(url, {
        ...fetchOptions,
        headers: {
          Accept: 'application/ld+json, application/json',
          ...(fetchOptions.headers || {}),
        },
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const doc = await response.json();
      contextCache.set(url, doc);
      return {
        contextUrl: null,
        document: doc,
        documentUrl: url,
      };
    } catch {
      // Fallback to bundled Linked Art context if remote context cannot be fetched
      return {
        contextUrl: null,
        document: BUNDLED_LINKED_ART_CONTEXT,
        documentUrl: url,
      };
    }
  };
}

export async function convertToNQuads(data, fetchOptions = {}) {
  const nquads = await jsonld.toRDF(data, {
    format: 'application/n-quads',
    documentLoader: createLinkedArtDocumentLoader(fetchOptions),
  });
  return nquads.trim();
}

const STATEMENT_REGEX =
  /^\s*(<[^>]+>|_:\S+)\s+(<[^>]+>)\s+("(?:\\[\s\S]|[^"\\])*"(?:\^\^<[^>]+>|@[a-zA-Z-]+)?|<[^>]+>|_:\S+)(?:\s+(<[^>]+>|_:\S+))?\s*\.\s*$/;

/**
 * Converts N-Quads text into readable, subject-grouped RDF Turtle (.ttl) with
 * `@prefix` declarations for standard cultural heritage vocabularies.
 */
export function nquadsToTurtle(nquadsText) {
  if (!nquadsText || !nquadsText.trim()) return '';

  const usedPrefixes = new Set();
  const shortenIri = (rawIri) => {
    for (const p of RDF_PREFIXES) {
      if (rawIri.startsWith(p.uri)) {
        const local = rawIri.substring(p.uri.length);
        if (/^[A-Za-z0-9_.-]+$/.test(local)) {
          usedPrefixes.add(p.prefix);
          return `${p.prefix}:${local}`;
        }
      }
    }
    return `<${rawIri}>`;
  };

  const formatTerm = (term, isPredicate = false) => {
    if (term.startsWith('<') && term.endsWith('>')) {
      const raw = term.slice(1, -1);
      if (isPredicate && raw === 'http://www.w3.org/1999/02/22-rdf-syntax-ns#type') {
        return 'a';
      }
      return shortenIri(raw);
    }
    if (term.startsWith('"')) {
      const m = term.match(/^(".*")\^\^<([^>]+)>$/s);
      if (m) {
        const [, lit, dt] = m;
        if (dt === 'http://www.w3.org/2001/XMLSchema#string') return lit;
        return `${lit}^^${shortenIri(dt)}`;
      }
    }
    return term;
  };

  const subjectMap = new Map();
  const lines = nquadsText.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const match = trimmed.match(STATEMENT_REGEX);
    if (!match) continue;

    const [, rawSubj, rawPred, rawObj] = match;
    const subj = formatTerm(rawSubj, false);
    const pred = formatTerm(rawPred, true);
    const obj = formatTerm(rawObj, false);

    if (!subjectMap.has(subj)) {
      subjectMap.set(subj, new Map());
    }
    const predMap = subjectMap.get(subj);
    if (!predMap.has(pred)) {
      predMap.set(pred, []);
    }
    const objs = predMap.get(pred);
    if (!objs.includes(obj)) {
      objs.push(obj);
    }
  }

  const prefixHeader = RDF_PREFIXES.filter((p) => usedPrefixes.has(p.prefix))
    .map((p) => `@prefix ${p.prefix}: <${p.uri}> .`)
    .join('\n');

  const blocks = [];
  for (const [subj, predMap] of subjectMap.entries()) {
    const predEntries = Array.from(predMap.entries());
    // Put `a` (rdf:type) first for clean idiomatic Turtle
    predEntries.sort(([a], [b]) => (a === 'a' ? -1 : b === 'a' ? 1 : a.localeCompare(b)));

    const predLines = predEntries.map(([pred, objs], idx) => {
      const sep = idx === predEntries.length - 1 ? ' .' : ' ;';
      return `  ${pred} ${objs.join(', ')}${sep}`;
    });

    blocks.push(`${subj}\n${predLines.join('\n')}`);
  }

  return prefixHeader ? `${prefixHeader}\n\n${blocks.join('\n\n')}` : blocks.join('\n\n');
}
