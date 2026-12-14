# Planificador — organizar las tareas de un piso compartido

Aplicación publicada: https://apergom.github.io/ProyectoDiseno2DAWPisos/

Documentación: [BRIEF.md](BRIEF.md) · [ORBITA2.md](ORBITA2.md) · [ORBITA3.md](ORBITA3.md) · [DECISIONES.md](DECISIONES.md)

Proyecto de la **Órbita 1** del módulo de **Diseño de Interfaces Web**: *Diseñar para que funcione*.

Aplicación para que las personas que comparten piso repartan y den seguimiento a las tareas del hogar
sin discutir por quién toca cada cosa.

## Entregables

| Documento | Enlace |
| --- | --- |
| Brief del proyecto | [BRIEF.md](BRIEF.md) |
| Tablero de FigJam (hipótesis, referentes, entrevistas, personas, MVP, sitemap y user flows) | [Planificador Proyecto](https://www.figma.com/board/WoBiXXPG4DqxmQclQJ7Yhi/Planificador-Proyecto?node-id=0-1) |
| Archivo de Figma Design (wireframes) | [Plantilla · página Wireframes](https://www.figma.com/design/QX5iyAm2XAjWIZJy5VUftF/Plantilla-para-iniciar-proyectos--Community-?node-id=4-6) |
| Prototipo en modo presentación | [Flujo "Happy path"](https://www.figma.com/design/QX5iyAm2XAjWIZJy5VUftF/Plantilla-para-iniciar-proyectos--Community-?node-id=537-43) —8 flujos en total: happy path, piso nuevo (estado vacío), error de envío y alta de cuenta y grupo, en móvil y desktop |
| Registro de uso de IA | [CHANGELOG.md](CHANGELOG.md) |

## Backlog

Lista de funcionalidades partida en piezas pequeñas, ordenadas por prioridad.
Cada pieza se puede hacer en pocos días y probar por separado.

| # | Pieza | Estado |
| --- | --- | --- |
| 1 | Menú de navegación con todas las secciones enlazadas | Hecho (Hito 1) |
| 2 | Listado de tareas generado desde los datos | Hecho (Hito 1) |
| 3 | Detalle de tarea al pulsar una tarjeta | Hecho (Hito 1) |
| 4 | Buscar tareas por categoría y por persona | Hecho (Hito 1) |
| 5 | Alta de tarea con validación de campos | Hecho (Hito 4) |
| 6 | Marcar tarea como hecha y actualizar el % semanal | Hecho (Hito 4) |
| 7 | Calendario de la semana (7 días con sus tareas) | Hecho (Hito 4) |
| 8 | Vista de grupo: lista de miembros y ficha individual | Hecho (Hito 4) |
| 9 | Inicio de sesión, alta de cuenta e invitaciones | Hecho (Hito 4) |
| 10 | Guardar los datos entre sesiones | Hecho (Hito 4): los datos se guardan en la API (`db.json`) y la sesión en `sessionStorage` |
| 11 | Convertir las páginas normales en SPA con router (hash) | Hecho (Hito 4) |
| 12 | Modo oscuro (mismos tokens en la colección oscura) | Hecho (Hito 4) |

## Hito 4 · SPA

El proyecto ya no es multipágina: hay un único `index.html` (shell con interruptor de tema, cabecera,
navegación dinámica según la sesión, `<main id="app">` y pie) y un enrutador propio,
la clase `Enrutador` de `js/enrutador.js`, con rutas por hash (`#/ruta`) para que **F5 y las URLs
directas funcionen siempre sin dar 404**. Cada pantalla es un módulo de `js/vistas/` que se monta
dentro de `#app`, con sus guardas de sesión y de modo.

Cómo se arranca:

1. `npm install` (solo la primera vez).
2. Terminal 1: `npm run api` — API falsa de json-server sobre `db.json` en `http://localhost:3000`.
3. Terminal 2: un servidor estático sobre la raíz, por ejemplo `python -m http.server 5500`, y abrir la SPA.

### Mapa de rutas

| Ruta | Vista | Requiere sesión |
| --- | --- | --- |
| `#/` | `js/vistas/landing.js` | No |
| `#/login` | `js/vistas/login.js` | No (con sesión iniciada, redirige) |
| `#/registro` | `js/vistas/registro.js` | No (editar y borrar cuentas, sí) |
| `#/panel` | `js/vistas/panel.js` | Sí (+ modo de acceso) |
| `#/tarea/nueva` | `js/vistas/tarea.js` | Sí (+ modo de acceso) |
| `#/tarea/:id` | `js/vistas/detalle.js` | Sí (+ modo de acceso) |
| `#/tarea/:id/editar` | `js/vistas/tarea.js` | Sí (+ modo de acceso) |
| `#/tarea/:id/eliminar` | `js/vistas/eliminar.js` | Sí (+ modo de acceso) |
| `#/tarea/:id/hora` | `js/vistas/hora.js` | Sí (+ modo de acceso) |
| `#/calendario` | `js/vistas/calendario.js` | Sí (+ modo de acceso) |
| `#/chat` | `js/vistas/chat.js` | Sí (+ modo de acceso) |
| `#/grupo` | `js/vistas/grupo.js` | Sí |
| `#/grupo/crear` | `js/vistas/crear-grupo.js` | Sí |
| `#/grupo/salir` | `js/vistas/salir-grupo.js` | Sí |
| `#/grupo/invitar` | `js/vistas/invitaciones.js` | Sí |
| `#/perfil/:id` | `js/vistas/perfil.js` | Sí |
| `#/mi-perfil` | `js/vistas/mi-perfil.js` | Sí |
| `#/mi-perfil/editar` | `js/vistas/mi-perfil.js` | Sí |
| `#/mensajes` | `js/vistas/mensajes.js` | No |
| `#/contacto` | `js/vistas/contacto.js` | No |

Las 17 páginas HTML del prototipo multipágina se eliminaron al completar la SPA; siguen en el
historial de git (rama `orbita3`).

## Estructura del repositorio

- `index.html` — shell único de la SPA.
- `js/` — lógica de la aplicación: `enrutador.js` (clase `Enrutador`), `almacen.js` (peticiones a la API), `sesion.js`, `validacion.js`, `formulario.js`, `ui.js`, `usuarios.js` y `vistas/` (una vista por pantalla).
- `db.json` — datos de la API de json-server (`categorias`, `tareas`, `usuarios`, `grupos`, `mensajes`, `chat` e `invitaciones`).
- `scss/` y `css/` — fuentes Sass del sistema de diseño y su compilación.
- `BRIEF.md` — brief del proyecto (los cinco elementos del Paso 8).
- `CHANGELOG.md` — registro de cada uso de IA durante la órbita (criterio C8).
- `DECISIONES.md` — decisiones del estudio sobre el Hito 4.
- `.opencode/` — skills del estudio y configuración de OpenCode con el registro en Langfuse.
