/* Copyright (c) 2026 Daniel Pett / MicroPasts
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

export const NODE_COLORS = {
  // Objects & Collections
  HumanMadeObject: '#f59e0b',
  Set: '#eab308',
  Collection: '#d97706',
  PhysicalThing: '#f59e0b',
  PhysicalFeature: '#fbbf24',

  // Events, Activities & Provenance
  Production: '#a855f7',
  Creation: '#9333ea',
  Modification: '#8b5cf6',
  Destruction: '#7e22ce',
  Activity: '#8b5cf6',
  Event: '#7c3aed',
  Period: '#6d28d9',
  Encounter: '#9333ea',
  Move: '#a855f7',
  Acquisition: '#7c3aed',
  TransferOfCustody: '#8b5cf6',
  TransferOfTitle: '#7c3aed',
  Payment: '#9333ea',
  AttributeAssignment: '#a855f7',
  Formation: '#8b5cf6',
  Dissolution: '#6d28d9',
  Birth: '#a855f7',
  Death: '#6d28d9',
  Joining: '#8b5cf6',
  Leaving: '#7c3aed',
  BeginningOfExistence: '#a855f7',
  EndOfExistence: '#6d28d9',
  PartAddition: '#9333ea',
  PartRemoval: '#7e22ce',
  ProvenanceEntry: '#7c3aed',

  // Temporal
  TimeSpan: '#818cf8',

  // Actors
  Person: '#3b82f6',
  Group: '#0284c7',
  Actor: '#2563eb',

  // Geography
  Place: '#10b981',

  // Concepts, Types & Languages
  Type: '#ec4899',
  Language: '#f472b6',
  Concept: '#db2777',

  // Materials
  Material: '#fb923c',

  // Measurements & Monetary
  Dimension: '#06b6d4',
  MeasurementUnit: '#22d3ee',
  MonetaryAmount: '#0891b2',
  Currency: '#0ea5e9',

  // Texts, Appellations & Information
  LinguisticObject: '#14b8a6',
  Identifier: '#6366f1',
  Name: '#818cf8',
  InformationObject: '#38bdf8',
  PropositionalObject: '#0d9488',

  // Visual & Digital
  VisualItem: '#f43f5e',
  DigitalObject: '#fb7185',
  DigitalService: '#e11d48',

  // Rights & Phases
  Right: '#ef4444',
  Phase: '#f97316',
};

export function getNodeColor(type) {
  return NODE_COLORS[type] || '#94a3b8';
}

export function isEventType(type) {
  return [
    'Event',
    'Activity',
    'Production',
    'Creation',
    'Modification',
    'Destruction',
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
    'Period',
  ].includes(type);
}

export function getMapUrl(wktPoint) {
  if (!wktPoint || !wktPoint.includes('POINT')) return null;
  const match = wktPoint.match(/POINT\s*\(\s*([-\d.]+)\s+([-\d.]+)\s*\)/i);
  if (!match) return null;
  const [, lon, lat] = match;
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=14/${lat}/${lon}`;
}

function extractImageUrl(item) {
  if (!item || typeof item !== 'object') return null;

  if (item.access_point) {
    const aps = Array.isArray(item.access_point) ? item.access_point : [item.access_point];
    for (const ap of aps) {
      if (ap?.id && typeof ap.id === 'string' && ap.id.match(/\.(jpeg|jpg|gif|png|webp|svg)(\?.*)?$/i)) {
        return ap.id;
      }
      if (ap?.format?.startsWith('image/') && ap.id) {
        return ap.id;
      }
    }
  }

  if (item.digitally_shown_by) {
    const dsb = Array.isArray(item.digitally_shown_by) ? item.digitally_shown_by : [item.digitally_shown_by];
    for (const entry of dsb) {
      const found = extractImageUrl(entry);
      if (found) return found;
    }
  }

  if (item.id && typeof item.id === 'string' && item.id.match(/\.(jpeg|jpg|gif|png|webp|svg)(\?.*)?$/i)) {
    return item.id;
  }

  return null;
}

function extractTimeSpan(item) {
  if (!item || typeof item !== 'object') return null;
  const ts = item.timespan || (item.type === 'TimeSpan' ? item : null);
  if (!ts) return null;

  return {
    label: ts._label || ts.label || null,
    begin: ts.begin_of_the_begin || ts.begin || null,
    end: ts.end_of_the_end || ts.end || null,
    duration: ts.duration?.value || null,
  };
}

export function parseLinkedArtGraph(root) {
  const nodes = [];
  const links = [];
  const seenNodes = new Map();

  const addOrUpdateNode = (
    id,
    type,
    label,
    content = null,
    value = null,
    defined_by = null,
    assignmentProvenance = null,
    extra = {}
  ) => {
    if (seenNodes.has(id)) {
      const existing = seenNodes.get(id);
      if (!existing.defined_by && defined_by) existing.defined_by = defined_by;
      if (!existing.content && content) existing.content = content;
      if (!existing.value && value) existing.value = value;
      if (!existing.assignmentProvenance && assignmentProvenance) existing.assignmentProvenance = assignmentProvenance;
      if (!existing.imageUrl && extra.imageUrl) existing.imageUrl = extra.imageUrl;
      if (!existing.isIiif && extra.isIiif) existing.isIiif = extra.isIiif;
      if (!existing.manifestUrl && extra.manifestUrl) existing.manifestUrl = extra.manifestUrl;
      if (!existing.format && extra.format) existing.format = extra.format;
      if (!existing.timeSpan && extra.timeSpan) existing.timeSpan = extra.timeSpan;
      if (extra.actors?.length) {
        existing.actors = Array.from(new Set([...(existing.actors || []), ...extra.actors]));
      }
      if (extra.places?.length) {
        existing.places = Array.from(new Set([...(existing.places || []), ...extra.places]));
      }
      return;
    }

    const nodeObj = {
      id,
      type: type || 'Resource',
      label: label || id,
      content,
      value,
      defined_by,
      assignmentProvenance,
      imageUrl: extra.imageUrl || null,
      isIiif: extra.isIiif || false,
      manifestUrl: extra.manifestUrl || null,
      format: extra.format || null,
      timeSpan: extra.timeSpan || null,
      actors: extra.actors || [],
      places: extra.places || [],
    };

    seenNodes.set(id, nodeObj);
    nodes.push(nodeObj);
  };

  const traverse = (parent, parentId, inheritedManifestUrl = null) => {
    if (!parent || typeof parent !== 'object') return;

    for (const [key, value] of Object.entries(parent)) {
      if (key === '@context') continue;
      const items = Array.isArray(value) ? value : [value];

      items.forEach((child) => {
        if (!child || typeof child !== 'object') return;

        if (child.type === 'AttributeAssignment') {
          const target = child.assigned || child.assigned_attribute || child.assigned_property;
          const carriedOutBy = child.carried_out_by
            ? Array.isArray(child.carried_out_by)
              ? child.carried_out_by[0]
              : child.carried_out_by
            : null;

          const provenanceMeta = {
            assigned_by: carriedOutBy?._label || carriedOutBy?.label || null,
            technique: child.technique?._label || child.technique?.label || null,
            rationale: child.rationale || null,
          };

          const targetItems = Array.isArray(target) ? target : [target];
          targetItems.forEach((targetChild) => {
            if (targetChild && typeof targetChild === 'object') {
              const targetId = targetChild.id || `node_${parentId}_att_${Math.random().toString(36).substring(2, 7)}`;
              const targetType = targetChild.type || 'Type';
              const targetLabel = targetChild._label || targetChild.value || targetId;

              addOrUpdateNode(
                targetId,
                targetType,
                targetLabel,
                targetChild.content || null,
                targetChild.value || null,
                targetChild.defined_by || null,
                provenanceMeta
              );

              links.push({
                source: parentId,
                target: targetId,
                label: child.assigned_property ? child.assigned_property.replace(/_/g, ' ') : 'attributed as',
              });

              traverse(targetChild, targetId, inheritedManifestUrl);
            }
          });
          return;
        }

        let eventActors = [];
        if (child.carried_out_by) {
          const acts = Array.isArray(child.carried_out_by) ? child.carried_out_by : [child.carried_out_by];
          eventActors = acts.map((a) => a?._label || a?.label || a?.id).filter(Boolean);
        }

        let eventPlaces = [];
        if (child.took_place_at) {
          const pls = Array.isArray(child.took_place_at) ? child.took_place_at : [child.took_place_at];
          eventPlaces = pls.map((p) => p?._label || p?.label || p?.id).filter(Boolean);
        }

        const isCurrentChildManifest =
          child.type === 'DigitalObject' &&
          ((child.format && child.format.includes('iiif')) ||
            (child.id && child.id.endsWith('/manifest')) ||
            (child.conforms_to && JSON.stringify(child.conforms_to).includes('iiif')) ||
            (child.classified_as && JSON.stringify(child.classified_as).includes('300444105')));

        const currentManifestUrl = isCurrentChildManifest ? child.id : inheritedManifestUrl;
        const isIiif = isCurrentChildManifest || Boolean(currentManifestUrl);
        const imageUrl = extractImageUrl(child);
        const timeSpan = extractTimeSpan(child);

        const childId = child.id || `node_${parentId}_${key}_${Math.random().toString(36).substring(2, 7)}`;
        const childType = child.type || key;

        let childLabel = child._label;
        if (!childLabel && child.content) {
          const plainContent = String(child.content).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
          childLabel = plainContent.length > 25 ? plainContent.substring(0, 22) + '...' : plainContent;
        }
        if (!childLabel && child.value) childLabel = String(child.value);
        if (!childLabel && timeSpan?.label) childLabel = timeSpan.label;
        if (!childLabel) childLabel = child.type ? `${child.type}` : childId;

        addOrUpdateNode(
          childId,
          childType,
          childLabel,
          child.content || null,
          child.value || null,
          child.defined_by || null,
          null,
          {
            imageUrl,
            isIiif,
            manifestUrl: currentManifestUrl,
            format: child.format || null,
            timeSpan,
            actors: eventActors,
            places: eventPlaces,
          }
        );

        links.push({
          source: parentId,
          target: childId,
          label: key.replace(/_/g, ' '),
        });

        traverse(child, childId, currentManifestUrl);
      });
    }
  };

  if (Array.isArray(root?.['@graph']) && !root.type) {
    const graphItems = root['@graph'].filter((item) => item && typeof item === 'object');
    if (graphItems.length === 1) {
      return parseLinkedArtGraph(graphItems[0]);
    }
    const synthRootId = root.id || 'linked_art_graph';
    addOrUpdateNode(synthRootId, 'Set', root._label || 'Linked Art Graph');
    graphItems.forEach((item, idx) => {
      const itemId = item.id || `graph_item_${idx}`;
      addOrUpdateNode(itemId, item.type || 'Resource', item._label || itemId, item.content || null, item.value || null, item.defined_by || null, null, {
        imageUrl: extractImageUrl(item),
        timeSpan: extractTimeSpan(item),
      });
      links.push({ source: synthRootId, target: itemId, label: 'member' });
      traverse(item, itemId);
    });
    return { nodes, links };
  }

  const rootId = root.id || 'root_object';
  const rootType = root.type || 'HumanMadeObject';
  const rootLabel = root._label || 'Object';

  addOrUpdateNode(rootId, rootType, rootLabel, null, null, root.defined_by || null, null, {
    imageUrl: extractImageUrl(root),
    timeSpan: extractTimeSpan(root),
  });

  traverse(root, rootId);
  return { nodes, links };
}

/**
 * Merges a newly fetched Linked Art payload into an existing `{ nodes, links }` graph,
 * preserving existing node positions and deduplicating nodes and edges.
 */
export function mergeLinkedArtSubgraph(existingGraph, expandedPayload, anchorNodeId = null) {
  const nextGraph = parseLinkedArtGraph(expandedPayload);
  const nodeMap = new Map();

  for (const n of existingGraph.nodes) {
    nodeMap.set(n.id, n);
  }

  let addedNodes = 0;
  for (const incoming of nextGraph.nodes) {
    if (nodeMap.has(incoming.id)) {
      const existing = nodeMap.get(incoming.id);
      if (!existing.defined_by && incoming.defined_by) existing.defined_by = incoming.defined_by;
      if (!existing.content && incoming.content) existing.content = incoming.content;
      if (!existing.value && incoming.value) existing.value = incoming.value;
      if (!existing.assignmentProvenance && incoming.assignmentProvenance) {
        existing.assignmentProvenance = incoming.assignmentProvenance;
      }
      if (!existing.imageUrl && incoming.imageUrl) existing.imageUrl = incoming.imageUrl;
      if (!existing.isIiif && incoming.isIiif) existing.isIiif = incoming.isIiif;
      if (!existing.manifestUrl && incoming.manifestUrl) existing.manifestUrl = incoming.manifestUrl;
      if (!existing.timeSpan && incoming.timeSpan) existing.timeSpan = incoming.timeSpan;
      if (incoming.actors?.length) {
        existing.actors = Array.from(new Set([...(existing.actors || []), ...incoming.actors]));
      }
      if (incoming.places?.length) {
        existing.places = Array.from(new Set([...(existing.places || []), ...incoming.places]));
      }
    } else {
      nodeMap.set(incoming.id, incoming);
      addedNodes++;
    }
  }

  const edgeKey = (l) => {
    const s = typeof l.source === 'object' ? l.source.id : l.source;
    const t = typeof l.target === 'object' ? l.target.id : l.target;
    return `${s}::${l.label}::${t}`;
  };

  const mergedLinks = [];
  const seenEdges = new Set();

  for (const l of existingGraph.links) {
    const s = typeof l.source === 'object' ? l.source.id : l.source;
    const t = typeof l.target === 'object' ? l.target.id : l.target;
    const clean = { source: s, target: t, label: l.label };
    const k = edgeKey(clean);
    if (!seenEdges.has(k)) {
      seenEdges.add(k);
      mergedLinks.push(clean);
    }
  }

  for (const l of nextGraph.links) {
    const k = edgeKey(l);
    if (!seenEdges.has(k)) {
      seenEdges.add(k);
      mergedLinks.push({ source: l.source, target: l.target, label: l.label });
    }
  }

  // If the expanded payload has a different root ID than the anchor node, connect them
  const incomingRootId = nextGraph.nodes[0]?.id;
  if (anchorNodeId && incomingRootId && anchorNodeId !== incomingRootId && nodeMap.has(anchorNodeId)) {
    const bridge = { source: anchorNodeId, target: incomingRootId, label: 'dereferenced' };
    const k = edgeKey(bridge);
    if (!seenEdges.has(k)) {
      seenEdges.add(k);
      mergedLinks.push(bridge);
    }
  }

  return {
    nodes: Array.from(nodeMap.values()),
    links: mergedLinks,
    addedNodes,
  };
}