# Mejoras de Neon Collector

## Ronda 1 — 11 dic 2026

Mismo tratamiento que BingeTracker: entrar directo sin 404, al recargar
seguir donde estabas, y al instalarla en el móvil entrar solo a la app,
sin barra de Brave ni del navegador. Rama `mejora-v1`, creada desde
`arreglo-404-index` (incluye el renombrado a `index.html` que arregla el
404 de la raíz de GitHub Pages). `main` sin tocar.

### Qué se cambió

- **Manifiesto de verdad:** nuevo `manifest.json` completo (`name`,
  `short_name`, `id`, `start_url: ./index.html`, `scope: ./`,
  `display: standalone`, `display_override: ["standalone", "minimal-ui"]`,
  colores `#050510` acordes al diseño, `lang: "es"`, descripción y
  categorías), enlazado desde el HTML. Se quitó la generación dinámica con
  Blob, que hacía que el navegador no reconociera bien la app como
  instalable.
- **Icono en texto:** nuevo `icon.svg` (fondo oscuro y círculos neón cian y
  morado, el mismo diseño que generaba el código, con margen para la zona
  segura), declarado 192/512 `any` y 512 `maskable`. Es SVG porque la vía
  de subida a GitHub disponible no admite archivos binarios nuevos.
- **Service worker** nuevo `sw.js`, network-first con fallback a caché
  (solo respuestas OK; Firebase y CDN siempre por red), `skipWaiting` +
  `clients.claim`, actualización al cargar y al volver a primer plano, y
  recarga única cuando un service worker nuevo toma el control. Caché
  `neon-collector-v1`. En `file://` (ZIP descargado) no se registra y la
  app funciona igual.
- **Marca de versión visible** en el pie de la app:
  «Neon Collector v1 · 11 dic 2026». Regla de cada ronda: subir la caché
  del service worker y esta marca, o el móvil puede seguir sirviendo la
  versión vieja sin forma de saberlo.
- **Recarga sin perder el sitio:** se persiste en `localStorage` la
  colección abierta y el filtro (Todos / Tengo / Faltan), con espejo
  global para restaurar antes del login y clave por usuario que manda
  tras iniciar sesión. Se guarda al cambiar de vista o filtro y al
  ocultar/cerrar la página. Si la colección guardada ya no existe, se
  vuelve a la lista (se espera a que lleguen los datos para no borrar el
  sitio con una primera lectura vacía). Al cerrar sesión se limpia el
  espejo para que otro usuario no herede el sitio.
- **Botón «Instalar app» siempre visible** en la cabecera (antes solo
  aparecía si el navegador ofrecía el instalador). El evento
  `beforeinstallprompt` se captura en un script temprano, antes de que
  Firebase termine de cargar. Si ya se ejecuta instalada, el botón dice
  «App instalada». Si el navegador no ofrece el instalador, un modal
  explica: borrar el acceso directo viejo, abrir el enlace en Chrome y
  elegir «Instalar app» en el menú (no «Añadir a pantalla de inicio»,
  que solo crea un acceso directo que sigue abriéndose en el navegador).
  Desde el ZIP como `file://` explica que hay que abrir el enlace web.
- **Copia de seguridad** (no tenía ninguna): en el pie, «Exportar copia»
  descarga un JSON con colecciones, secciones, objetos y tu progreso
  (con fechas). «Importar copia» valida el archivo a los campos
  existentes y pregunta fusionar o sobrescribir con un modal que cuenta
  lo que trae la copia. La base de datos global se fusiona siempre y
  nunca se borra al importar, para no afectar a otros usuarios;
  sobrescribir solo reemplaza tu progreso personal.
- **Datos intactos:** `firebaseConfig` idéntica (comprobado por hash),
  sin tocar colecciones (`artifacts/<projectId>/public/data/...` y
  `artifacts/<projectId>/users/<uid>/owned_items`) ni nombres de campos.
  No se ha quitado nada de lo que la app ya hacía.

### Archivos

- `index.html` (manifiesto real, scripts tempranos, botón de instalación,
  navegación persistida, copia de seguridad, pie con versión)
- `app-core.js` (nuevo: lógica pura — navegación, estado de instalación y
  validación de copias — en script clásico, probable en Node)
- `sw.js` (nuevo), `manifest.json` (nuevo), `icon.svg` (nuevo)
- `MEJORA.md` (este documento)

### Pruebas

- `node --check` OK en `app-core.js`, `sw.js` y los scripts inline de
  `index.html`.
- Servidor local: `/`, `/index.html`, `/manifest.json`, `/icon.svg`,
  `/sw.js` y `/app-core.js` dan 200; la raíz sirve Neon Collector.
- Manifiesto JSON válido, `standalone`, iconos 192/512 `any` y 512
  `maskable`.
- Lógica pura en Node: 21/21 pasadas (navegación válida/inválida, clave
  por usuario, estados de instalación, copia saneada con campos
  desconocidos fuera y duplicados eliminados, copia de otra app
  rechazada).
- Sin ids duplicados y todos los `onclick` resuelven.
- **No probado:** login/Firestore reales (sin credenciales), recarga real
  en móvil ni la instalación real en Android con Brave/Chrome.

### Pasos para Víctor tras fusionar

1. Borrar el acceso directo o instalación vieja de Neon Collector de la
   pantalla de inicio; no se convierte sola en app.
2. Abrir el enlace web en **Chrome** — si Brave sigue enseñando su
   interfaz, Chrome es el que mejor instala estas apps en Android; la
   app no puede obligar al navegador a cambiar su forma de instalar —.
3. Comprobar en el pie de la app que pone «Neon Collector v1 · 11 dic
   2026»; si pone otra cosa o no aparece, cerrar del todo y reabrir con
   conexión (Pages puede tardar unos minutos en publicar tras fusionar).
4. Pulsar **«Instalar app»** en la cabecera, o menú del navegador →
   **«Instalar app»** (no «Añadir a pantalla de inicio»).
5. Abrirla desde su icono nuevo: debe entrar a pantalla completa, sin
   barra del navegador, y el botón debe decir «App instalada». Probar
   también recargar dentro de una colección con un filtro puesto: debe
   seguir ahí.
