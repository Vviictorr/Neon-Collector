// Neon Collector — lógica pura compartida (script clásico, sin módulos).
// Se carga antes que el script principal para capturar a tiempo el evento
// de instalación y la navegación guardada. También se puede probar en Node.
(function (global) {
  'use strict';

  var APP_VERSION = 'Neon Collector v1 · 11 dic 2026';
  var NAV_KEY = 'neonCollector_nav_v1';
  var FILTER_MODES = ['all', 'owned', 'missing'];

  function navKeyFor(uid) {
    return uid ? NAV_KEY + ':' + uid : NAV_KEY;
  }

  // Valida el estado de navegación guardado; devuelve null si no sirve.
  function sanitizeNavState(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var filterMode = FILTER_MODES.indexOf(raw.filterMode) >= 0 ? raw.filterMode : 'all';
    var activeCollectionId = null;
    if (typeof raw.activeCollectionId === 'string' && raw.activeCollectionId.length > 0 && raw.activeCollectionId.length <= 200) {
      activeCollectionId = raw.activeCollectionId;
    }
    return { activeCollectionId: activeCollectionId, filterMode: filterMode };
  }

  function parseNavState(text) {
    if (!text) return null;
    try { return sanitizeNavState(JSON.parse(text)); } catch (e) { return null; }
  }

  // Estado del botón "Instalar app".
  function getInstallState(opts) {
    opts = opts || {};
    if (opts.isStandalone) return 'installed';
    if (opts.protocol === 'file:') return 'file';
    if (opts.hasPrompt) return 'ready';
    return 'unavailable';
  }

  function cleanString(value, max) {
    if (typeof value !== 'string') return '';
    return value.slice(0, max || 500);
  }

  function sanitizeDocList(list, fields, maxItems) {
    if (!Array.isArray(list)) return [];
    var out = [];
    var seen = {};
    for (var i = 0; i < list.length && out.length < (maxItems || 5000); i++) {
      var raw = list[i];
      if (!raw || typeof raw !== 'object') continue;
      var id = cleanString(raw.id, 200);
      if (!id || seen[id]) continue;
      seen[id] = true;
      var doc = { id: id };
      fields.forEach(function (f) { doc[f] = cleanString(raw[f], f === 'imageUrl' ? 2000 : 500); });
      out.push(doc);
    }
    return out;
  }

  // Valida y normaliza una copia de seguridad importada a los campos existentes.
  // Devuelve null si no es una copia válida de Neon Collector.
  function sanitizeBackup(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (raw.app !== 'neon-collector') return null;
    var collections = sanitizeDocList(raw.collections, ['name', 'imageUrl', 'createdBy', 'createdAt']);
    var sections = sanitizeDocList(raw.sections, ['name', 'collectionId', 'createdBy', 'createdAt']);
    var items = sanitizeDocList(raw.items, ['name', 'description', 'imageUrl', 'sectionId', 'collectionId', 'createdBy', 'createdAt']);
    var ownedItems = [];
    if (Array.isArray(raw.ownedItems)) {
      var seen = {};
      raw.ownedItems.forEach(function (entry) {
        var id = typeof entry === 'string' ? entry : (entry && entry.id);
        id = cleanString(id, 200);
        if (!id || seen[id]) return;
        seen[id] = true;
        ownedItems.push({ id: id, ownedAt: cleanString(entry && entry.ownedAt, 100) });
      });
    }
    return {
      app: 'neon-collector',
      version: 1,
      collections: collections,
      sections: sections,
      items: items,
      ownedItems: ownedItems
    };
  }

  var api = {
    APP_VERSION: APP_VERSION,
    NAV_KEY: NAV_KEY,
    FILTER_MODES: FILTER_MODES,
    navKeyFor: navKeyFor,
    sanitizeNavState: sanitizeNavState,
    parseNavState: parseNavState,
    getInstallState: getInstallState,
    sanitizeBackup: sanitizeBackup
  };

  global.NeonCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
