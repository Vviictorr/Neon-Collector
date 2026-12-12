// Neon Collector — lógica pura compartida (script clásico, sin módulos).
// Se carga antes que el script principal para capturar a tiempo el evento
// de instalación y la navegación guardada. También se puede probar en Node.
(function (global) {
  'use strict';

  var APP_VERSION = 'Neon Collector v2 · 12 dic 2026';
  var NAV_KEY = 'neonCollector_nav_v1';
  var FILTER_MODES = ['all', 'owned', 'missing', 'wishlist', 'duplicates'];
  var SORT_MODES = ['name', 'progress', 'recent', 'count'];
  var ITEM_SORT_MODES = ['name', 'recent', 'missing'];

  // Plantillas para crear colecciones de cualquier tipo en un toque.
  // Solo sugieren nombre de ejemplo y secciones; todo es editable.
  var TEMPLATES = [
    { id: 'custom', label: 'Personalizada', icon: 'ph-sparkle', example: 'Mi colección', sections: [] },
    { id: 'cans', label: 'Latas', icon: 'ph-cylinder', example: 'Latas de Monster', sections: ['Normales', 'Sin azúcar', 'Ediciones limitadas'] },
    { id: 'coins', label: 'Monedas', icon: 'ph-coins', example: 'Monedas de España', sections: ['Céntimos', 'Euros', 'Conmemorativas'] },
    { id: 'cards', label: 'Cromos', icon: 'ph-cards', example: 'Cromos de fútbol', sections: ['Base', 'Especiales', 'Brillantes'] },
    { id: 'figures', label: 'Figuras', icon: 'ph-robot', example: 'Figuras coleccionables', sections: ['Comunes', 'Raras', 'Exclusivas'] },
    { id: 'games', label: 'Videojuegos', icon: 'ph-game-controller', example: 'Videojuegos', sections: ['Físicos', 'Ediciones coleccionista'] },
    { id: 'books', label: 'Libros y cómics', icon: 'ph-book-open', example: 'Cómics', sections: ['Serie principal', 'Especiales'] },
    { id: 'stamps', label: 'Sellos', icon: 'ph-stamp', example: 'Sellos', sections: ['Por años', 'Temáticos'] },
    { id: 'caps', label: 'Chapas y tapones', icon: 'ph-circle', example: 'Chapas', sections: ['Normales', 'Limitadas'] }
  ];

  function templateById(id) {
    for (var i = 0; i < TEMPLATES.length; i++) if (TEMPLATES[i].id === id) return TEMPLATES[i];
    return TEMPLATES[0];
  }

  function navKeyFor(uid) {
    return uid ? NAV_KEY + ':' + uid : NAV_KEY;
  }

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

  function normalizeText(value) {
    return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  }

  function matchesSearch(query, fields) {
    var q = normalizeText(query);
    if (!q) return true;
    var hay = normalizeText((fields || []).join(' '));
    return q.split(/\s+/).every(function (word) { return hay.indexOf(word) >= 0; });
  }

  // Progreso personal de un objeto. Documentos antiguos solo tenían ownedAt:
  // su presencia significa "lo tengo" con cantidad 1. Campos nuevos opcionales:
  // quantity (0 = no lo tengo), wishlist y note.
  function normalizeProgress(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    var quantity = raw.quantity;
    if (typeof quantity !== 'number' || !isFinite(quantity)) quantity = 1;
    quantity = Math.max(0, Math.min(999, Math.floor(quantity)));
    return {
      quantity: quantity,
      owned: quantity > 0,
      wishlist: raw.wishlist === true,
      note: cleanString(raw.note, 1000),
      ownedAt: cleanString(raw.ownedAt, 100)
    };
  }

  function progressOf(progressMap, itemId) {
    var raw = progressMap && typeof progressMap.get === 'function'
      ? progressMap.get(itemId)
      : (progressMap ? progressMap[itemId] : null);
    if (!raw) return { quantity: 0, owned: false, wishlist: false, note: '', ownedAt: '' };
    return normalizeProgress(raw);
  }

  // Visibilidad: colecciones antiguas sin campo = compartidas (como hasta ahora).
  // Nuevas: 'private' solo la ve su creador en la interfaz; 'shared' la ven todos.
  function isCollectionVisible(collection, uid) {
    if (!collection) return false;
    if (collection.visibility !== 'private') return true;
    return !!uid && collection.createdBy === uid;
  }

  function collectionStats(items, progressMap) {
    var total = 0, owned = 0, duplicates = 0, wishlist = 0;
    (items || []).forEach(function (item) {
      total++;
      var p = progressOf(progressMap, item.id);
      if (p.owned) { owned++; duplicates += Math.max(0, p.quantity - 1); }
      if (p.wishlist && !p.owned) wishlist++;
    });
    return {
      total: total, owned: owned, missing: total - owned,
      duplicates: duplicates, wishlist: wishlist,
      progress: total > 0 ? Math.round((owned / total) * 100) : 0,
      complete: total > 0 && owned === total
    };
  }

  function globalStats(collections, items, progressMap, uid) {
    var visible = (collections || []).filter(function (c) { return isCollectionVisible(c, uid); });
    var visibleIds = {};
    visible.forEach(function (c) { visibleIds[c.id] = true; });
    var visibleItems = (items || []).filter(function (i) { return visibleIds[i.collectionId]; });
    var base = collectionStats(visibleItems, progressMap);
    var nearest = null;
    visible.forEach(function (col) {
      var colItems = visibleItems.filter(function (i) { return i.collectionId === col.id; });
      var s = collectionStats(colItems, progressMap);
      if (s.total > 0 && !s.complete && (!nearest || s.missing < nearest.missing ||
          (s.missing === nearest.missing && s.progress > nearest.progress))) {
        nearest = { id: col.id, name: col.name || '', missing: s.missing, progress: s.progress, total: s.total };
      }
    });
    var completed = visible.filter(function (col) {
      return collectionStats(visibleItems.filter(function (i) { return i.collectionId === col.id; }), progressMap).complete;
    }).length;
    return {
      collections: visible.length, completedCollections: completed,
      total: base.total, owned: base.owned, missing: base.missing,
      duplicates: base.duplicates, wishlist: base.wishlist,
      progress: base.progress, nearest: nearest
    };
  }

  function sortCollections(list, items, progressMap, mode) {
    var arr = (list || []).slice();
    function stats(col) {
      return collectionStats((items || []).filter(function (i) { return i.collectionId === col.id; }), progressMap);
    }
    arr.sort(function (a, b) {
      if (mode === 'progress') return stats(b).progress - stats(a).progress || normalizeText(a.name).localeCompare(normalizeText(b.name));
      if (mode === 'count') return stats(b).total - stats(a).total || normalizeText(a.name).localeCompare(normalizeText(b.name));
      if (mode === 'recent') return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      return normalizeText(a.name).localeCompare(normalizeText(b.name), 'es', { numeric: true });
    });
    return arr;
  }

  function sortItems(list, progressMap, mode) {
    var arr = (list || []).slice();
    arr.sort(function (a, b) {
      if (mode === 'recent') return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      if (mode === 'missing') {
        var ao = progressOf(progressMap, a.id).owned ? 1 : 0;
        var bo = progressOf(progressMap, b.id).owned ? 1 : 0;
        if (ao !== bo) return ao - bo;
      }
      return normalizeText(a.name).localeCompare(normalizeText(b.name), 'es', { numeric: true });
    });
    return arr;
  }

  function filterItems(list, progressMap, filterMode, query) {
    return (list || []).filter(function (item) {
      var p = progressOf(progressMap, item.id);
      if (filterMode === 'owned' && !p.owned) return false;
      if (filterMode === 'missing' && p.owned) return false;
      if (filterMode === 'wishlist' && !(p.wishlist && !p.owned)) return false;
      if (filterMode === 'duplicates' && p.quantity < 2) return false;
      return matchesSearch(query, [item.name, item.description, p.note]);
    });
  }

  // Mensajes de error de acceso en español y entendibles.
  function authErrorMessage(code) {
    var messages = {
      'auth/invalid-credential': 'Correo o contraseña incorrectos.',
      'auth/wrong-password': 'Contraseña incorrecta.',
      'auth/user-not-found': 'No existe una cuenta con ese correo. Crea una nueva.',
      'auth/email-already-in-use': 'Ese correo ya tiene cuenta. Inicia sesión.',
      'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
      'auth/invalid-email': 'Ese correo no parece válido.',
      'auth/too-many-requests': 'Demasiados intentos seguidos. Espera un poco y prueba otra vez.',
      'auth/network-request-failed': 'Sin conexión con el servidor. Revisa tu internet e inténtalo otra vez.',
      'auth/operation-not-allowed': 'Ese método de acceso no está activado todavía en el proyecto.',
      'auth/popup-closed-by-user': 'Se cerró la ventana de acceso antes de terminar.',
      'auth/popup-blocked': 'El navegador bloqueó la ventana de acceso. Permite las ventanas emergentes e inténtalo otra vez.',
      'auth/unauthorized-domain': 'Este dominio no está autorizado para acceder con Google en el proyecto.'
    };
    return messages[code] || 'No se pudo completar el acceso. Inténtalo otra vez.';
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
      fields.forEach(function (f) {
        doc[f] = cleanString(raw[f], f === 'imageUrl' ? 400000 : 1000);
      });
      out.push(doc);
    }
    return out;
  }

  // Valida una copia importada. Acepta copias v1 y v2; conserva los campos
  // opcionales nuevos y descarta cualquier otro.
  function sanitizeBackup(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (raw.app !== 'neon-collector') return null;
    var collections = sanitizeDocList(raw.collections,
      ['name', 'imageUrl', 'createdBy', 'createdAt', 'description', 'category', 'visibility', 'copiedFrom']);
    collections.forEach(function (c) {
      if (c.visibility !== 'private' && c.visibility !== 'shared') c.visibility = '';
    });
    var sections = sanitizeDocList(raw.sections, ['name', 'collectionId', 'createdBy', 'createdAt', 'copiedFrom']);
    var items = sanitizeDocList(raw.items,
      ['name', 'description', 'imageUrl', 'sectionId', 'collectionId', 'createdBy', 'createdAt', 'copiedFrom']);
    var ownedItems = [];
    if (Array.isArray(raw.ownedItems)) {
      var seen = {};
      raw.ownedItems.forEach(function (entry) {
        var id = typeof entry === 'string' ? entry : (entry && entry.id);
        id = cleanString(id, 200);
        if (!id || seen[id]) return;
        seen[id] = true;
        var p = normalizeProgress(entry && typeof entry === 'object' ? entry : {});
        ownedItems.push({
          id: id, ownedAt: p.ownedAt, quantity: p.quantity,
          wishlist: p.wishlist, note: p.note
        });
      });
    }
    return {
      app: 'neon-collector',
      version: 2,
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
    SORT_MODES: SORT_MODES,
    ITEM_SORT_MODES: ITEM_SORT_MODES,
    TEMPLATES: TEMPLATES,
    templateById: templateById,
    navKeyFor: navKeyFor,
    sanitizeNavState: sanitizeNavState,
    parseNavState: parseNavState,
    getInstallState: getInstallState,
    normalizeText: normalizeText,
    matchesSearch: matchesSearch,
    normalizeProgress: normalizeProgress,
    progressOf: progressOf,
    isCollectionVisible: isCollectionVisible,
    collectionStats: collectionStats,
    globalStats: globalStats,
    sortCollections: sortCollections,
    sortItems: sortItems,
    filterItems: filterItems,
    authErrorMessage: authErrorMessage,
    sanitizeBackup: sanitizeBackup
  };

  global.NeonCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
