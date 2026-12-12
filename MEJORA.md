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

## Ronda 2 — 12 dic 2026

Idea de Víctor: app de colecciones de todo tipo (latas de Pringles, latas de
Monster, monedas de numismática…). Dos tipos de colección, **pública** de
comunidad y **privada** solo tuya, con opción de **copiar** una colección a
tu copia privada editable. Rama `mejora-v2`, sin fusionar. Marca
«Neon Collector v2 · 12 dic 2026», caché `neon-collector-v2`.

### Modelo de comunidad y protección

- **Pública:** catálogo compartido en la ruta de siempre
  (`artifacts/<projectId>/public/data/...`). Todos la ven, participan
  marcando su progreso y aportan tipos y objetos. Editar o borrar una
  colección, tipo u objeto solo se ofrece a quien lo creó: nadie puede
  quitarle el trabajo a otro desde la app.
- **Privada:** se guarda en el espacio personal del dueño
  (`artifacts/<projectId>/users/<uid>/private_collections|private_sections|private_items`),
  separada del catálogo público, y se edita entera.
- **Copiar:** «Hacer mi copia privada» duplica colección, tipos y objetos
  con ids nuevos a tu espacio privado, con tu progreso incluido y campo
  opcional `copiedFrom`. A tu copia le metes y le quitas lo que quieras sin
  tocar la pública.
- Una pública no se puede volver privada de golpe (la comunidad ya
  participa); para eso está la copia. Una privada sí se puede publicar:
  se mueve al catálogo conservando ids y progreso.
- Colecciones antiguas sin campo `visibility` se tratan como públicas,
  como hasta ahora. Campos nuevos opcionales: `visibility`, `category`,
  `description`, `copiedFrom` en el catálogo; `quantity`, `wishlist` y
  `note` en el progreso personal (`owned_items`, documentos antiguos se
  leen como cantidad 1). `firebaseConfig` intacta (hash comprobado).

### Reglas de Firebase recomendadas (blindaje en servidor)

La interfaz ya protege, pero la seguridad de verdad la dan las reglas de
Firestore. Sin ver las reglas actuales del proyecto, estas son las que
harían falta para que nadie borre lo ajeno ni lea privadas ajenas aunque
manipule el cliente. Hay que pegarlas en Firebase Console → Firestore →
Reglas, ajustando si el proyecto ya tiene otras:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() { return request.auth != null; }
    function isCreator() { return signedIn() && resource.data.createdBy == request.auth.uid; }
    function createsOwn() { return signedIn() && request.resource.data.createdBy == request.auth.uid; }

    // Catálogo público de la comunidad: todos leen y aportan,
    // solo quien creó cada cosa puede editarla o borrarla.
    match /artifacts/{appId}/public/data/{kind}/{docId} {
      allow read: if signedIn();
      allow create: if createsOwn();
      allow update, delete: if isCreator();
    }

    // Espacio personal: privadas y progreso, solo su dueño.
    match /artifacts/{appId}/users/{uid}/{kind}/{docId} {
      allow read, write: if signedIn() && request.auth.uid == uid;
    }
  }
}
```

Ojo: si las reglas actuales son más abiertas (por ejemplo, escritura para
cualquier autenticado en la base pública), la protección de la interfaz no
basta contra alguien que manipule el cliente. Con las reglas de arriba,
además, conviene activar en Authentication el proveedor **Google** y
añadir el dominio de GitHub Pages a los dominios autorizados para que el
botón «Continuar con Google» funcione; si no está activado, la app lo dice
con un mensaje claro y el acceso con correo sigue funcionando.

### Qué más se cambió

- **Arranque que nunca se queda colgado:** si Firebase o un CDN no
  responde en 9 segundos, pantalla de error con reintento en vez de
  loader eterno; errores de datos visibles con botón de reintentar;
  CSS crítico propio para que acceso y error pinten aunque falle Tailwind.
- **Acceso fácil:** Continuar con Google, «He olvidado mi contraseña» y
  errores en español entendibles, con timeout de 20 s.
- **Crear colecciones de cualquier tipo:** plantillas (latas, monedas,
  cromos, figuras, videojuegos, libros/cómics, sellos, chapas) con tipos
  sugeridos que se crean solos, descripción y elección pública/privada.
- **Progreso de verdad:** tengo/me faltan, repetidos con cantidad,
  lista de deseos, nota privada por objeto y detalle al tocar la tarjeta.
- **Buscador y ordenación** en colecciones y objetos; filtros Todos /
  Tengo / Me faltan / Deseos / Repetidos.
- **Estadísticas** en Inicio: tu %, colecciones, te faltan, repetidos y
  la colección que casi completas. Celebración al completar una.
- **Foto desde el móvil** en colección y objeto: se reduce en el
  navegador y se guarda en el campo `imageUrl` existente, sin necesitar
  Firebase Storage. La URL sigue funcionando.
- **Copia de seguridad v2:** incluye visibilidad, categoría, origen de
  copia, cantidades, deseos y notas; copias v1 siguen importando. Al
  importar, las privadas van a tu espacio privado.
- Editar tipos (antes no se podía), avisos toast y errores de escritura
  visibles en vez de silenciosos.

### Pruebas

- `node --check` OK en `app-core.js`, `sw.js` y el script inline.
- Lógica pura en Node: 18/18 (plantillas, progreso antiguo, repetidos,
  deseos, visibilidad, estadísticas, buscador sin acentos, copia v1/v2).
- Servidor local 200 en todos los archivos, ninguno a 0 bytes.
- Chromium real móvil 390×844 y ordenador 1280×800 con Firebase simulado
  (sin login real): Inicio con estadísticas y distintivos pública/privada,
  detalle de Pringles con repetidos/deseos/nota, crear con plantillas y
  elección pública/privada, detalle de objeto, copia privada creada y
  abierta, y pantalla de sin conexión con reintento. Capturas en
  `~/workspace/neon-collector-capturas-v2/`.
- **No probado:** login/Firestore reales ni Google (depende de que el
  proveedor esté activado en el proyecto), ni las reglas de arriba
  aplicadas en el proyecto real.

### Pasos para Víctor tras fusionar

1. Cerrar y reabrir la app; en el pie debe poner
   «Neon Collector v2 · 12 dic 2026».
2. Crear una colección pública de Pringles y una privada de Monster y
   comprobar que la privada solo sale en tu cuenta.
3. Probar «Hacer mi copia privada» en una pública y quitar/añadir cosas
   en tu copia sin que cambie la pública.
4. Si quieres blindarlo de verdad, pegar las reglas de Firestore de
   arriba y activar Google en Authentication.

## Arreglo v2.1 — 12 dic 2026

Al entrar con su cuenta antigua, a Víctor le salía «No se han podido
cargar tus colecciones privadas» y la pantalla quedaba tapada. Causa: las
reglas actuales de Firestore no permiten la ruta nueva de la v2
(`users/<uid>/private_*`) y cualquier error de datos se enseñaba como un
bloqueo general. Marca «Neon Collector v2.1 · 12 dic 2026», caché
`neon-collector-v2-1`. No necesita cuenta nueva ni tocar Firebase.

### Arreglo

- Las colecciones privadas viven ahora como documentos marcados dentro
  del espacio personal que la app ya usaba desde la v1
  (`artifacts/<projectId>/users/<uid>/owned_items`, documentos
  `__neon_private__collections__<id>` etc. con campos
  `__neonPrivateKind`/`__neonPrivateId`), separados del catálogo público
  y del progreso (documentos sin marcar, id del objeto). Esa ruta es la
  que sus reglas actuales ya permiten para su cuenta de siempre.
- La ruta `private_*` de la v2 solo se intenta leer por si algo quedó
  allí; si las reglas la deniegan se ignora en silencio y la app sigue
  entera. Al editar/borrar una privada antigua, se escribe en la ruta
  compatible y se intenta borrar la antigua sin que un denegado rompa nada.
- Errores por zona: un fallo en privadas nunca tapa la app; las públicas
  y el progreso se pintan desde el primer momento y solo queda un aviso
  discreto ámbar con «Reintentar» en la zona privada. Reintentar vuelve a
  suscribir todo.
- Crear/editar/copiar/borrar privadas usa la ruta compatible; si una
  escritura falla se enseña un aviso claro («No se ha guardado…»), nunca
  un fallo silencioso.
- Copia de seguridad: exportar no mete los documentos privados en el
  progreso e importar sobrescribiendo el progreso nunca borra tus
  colecciones privadas.
- `firebaseConfig`, rutas públicas y campos existentes intactos; nadie
  pierde datos y la cuenta antigua sigue valiendo.

### Reglas opcionales (blindaje, no requisito)

La app funciona sin tocar Firebase. Las reglas recomendadas de la Ronda 2
siguen valiendo como blindaje en servidor (catálogo editable solo por su
creador y espacio personal solo para su dueño); con la ruta compatible,
el espacio personal incluye progreso y privadas bajo la misma regla de
dueño. Pegarlas es opcional y conviene probarlas antes en el simulador
de reglas de Firebase Console.

### Pruebas

- `node --check` OK en `app-core.js`, `sw.js` y el script inline.
- Lógica pura en Node: separación progreso/privadas en `owned_items`,
  ids privados ida y vuelta, unión con la ruta antigua mandando la
  compatible, y regresión de plantillas/progreso/copia.
- Servidor local 200 en todos los archivos, ninguno a 0 bytes.
- Chromium real móvil y ordenador con Firebase simulado denegando la
  ruta `private_*`: la app entra con la cuenta antigua, se ven públicas
  y progreso, sin banner de bloqueo, y crear una privada funciona en la
  ruta compatible. También con privadas funcionando.
- **No probado:** Firestore real con las reglas de Víctor (sin sus
  credenciales); la denegación se simuló tal como se vio en su captura.

## Arreglo v2.2 — 12 dic 2026

Con su cuenta antigua salía «No se han podido cargar los objetos
públicos» y todo a 0. Diagnóstico comparando con la v1: las rutas y
consultas públicas y personales de la v2 son **idénticas** a las de la
v1 (`artifacts/<projectId>/public/data/{collections,sections,items}` y
`artifacts/<projectId>/users/<uid>/owned_items`), sin `collectionGroup`
ni `where`/`orderBy` que exijan índices. Si Firestore deniega también
esas rutas, la causa está en las reglas del proyecto (probablemente las
de prueba caducadas), no en una consulta nueva. En la v1 ese error solo
iba a consola; por eso parecía que «ni funcionaba» sin decir nada.

Arreglo: el aviso enseña el código de error de Firebase
(`permission-denied`) y, si el acceso está denegado, la app entra en
**modo local en este dispositivo**: se puede crear, editar, copiar,
marcar progreso y exportar copia; todo queda en `localStorage` por
cuenta. Al pulsar «Reintentar» tras arreglar las reglas, lo guardado en
el dispositivo se sube solo a Firebase y se vuelve al modo normal.
Marca «Neon Collector v2.2 · 12 dic 2026», caché `neon-collector-v2-2`.

### Para que vuelva la nube (lo tiene que hacer Víctor, 2 minutos)

1. Entrar en https://console.firebase.google.com/ con su cuenta y abrir
   el proyecto **neon-collector-15fe6**.
2. Menú izquierdo: **Compilación → Firestore Database → pestaña Reglas**.
3. Borrar lo que haya y pegar las reglas de «Reglas de Firebase
   recomendadas» de la sección v2 de este documento.
4. Pulsar **Publicar**.
5. Volver a la app y pulsar **Reintentar**: lo creado en el dispositivo
   se sube solo.

Sin ese paso la app sigue usable en modo local, pero las colecciones
públicas de la comunidad no se comparten entre dispositivos.
