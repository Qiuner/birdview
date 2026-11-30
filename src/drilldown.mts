import type { Architecture, Module } from './contracts/models.mjs';

/** Resolve one authored level and retain only evidenced parent-level connections.
 * The boundary node deliberately has no invented edges to internal components.
 */
export function resolveDrilldown(root: Architecture, requested?: string | null) {
  const entries = root.drilldown || [];
  const entry = entries.find(item => item.map.mapId === requested);
  const authored: Architecture = entry?.map || root;
  const breadcrumbs: { mapId: string; module?: Module }[] = [];
  let ancestor = entry;
  while (ancestor) {
    const parent: Architecture = entries.find(item => item.map.mapId === ancestor!.parent.mapId)?.map || root;
    const module = parent.modules.find(item => item.id === ancestor!.parent.moduleId);
    breadcrumbs.unshift({ mapId: ancestor.map.mapId, ...(module ? { module } : {}) });
    ancestor = entries.find(item => item.map.mapId === parent.mapId);
  }
  breadcrumbs.unshift({ mapId: root.mapId });
  const contextIds = new Set<string>();
  if (!entry) return { map: authored, authored, breadcrumbs, contextIds };
  const parent = entries.find(item => item.map.mapId === entry.parent.mapId)?.map || root;
  const boundary = parent.modules.find(item => item.id === entry.parent.moduleId)!;
  const relations = parent.relationships.filter(item => item.from === boundary.id || item.to === boundary.id);
  if (!relations.length) return { map: authored, authored, breadcrumbs, contextIds };
  const sources = parent.modules.filter(item => item.id === boundary.id || relations.some(edge => edge.from === item.id || edge.to === item.id));
  const aliases = new Map<string, string>();
  for (const source of sources) {
    let id = `context-${source.id}`;
    while (authored.modules.some(item => item.id === id) || contextIds.has(id)) id = `context-${id}`;
    aliases.set(source.id, id);
    contextIds.add(id);
  }
  const context = sources.map((source, column): Module => ({
    ...source, id: aliases.get(source.id)!, kind: 'external', ownership: [], layout: { row: 0, column }
  }));
  const map: Architecture = { ...authored,
    modules: [...authored.modules.map(module => ({ ...module, layout: { ...module.layout, row: module.layout.row + 1 } })), ...context],
    relationships: [...authored.relationships, ...relations.map((edge, index) => {
      let id = `context-edge-${index}`;
      while (authored.relationships.some(item => item.id === id)) id = `context-${id}`;
      return { ...edge, id, from: aliases.get(edge.from)!, to: aliases.get(edge.to)!, visibility: 'overview' as const };
    })]
  };
  return { map, authored, breadcrumbs, contextIds };
}
