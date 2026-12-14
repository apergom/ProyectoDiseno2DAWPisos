# AGENTS.md — Planificador de tareas del piso compartido

Reglas del estudio para trabajar con el agente en este proyecto. El agente propone, explica y programa lo que el estudio aprueba; las decisiones con consecuencias son siempre de la persona. Explicaciones en español.

## Proyecto y estructura

App para que las personas que comparten piso repartan y den seguimiento a las tareas del hogar sin discutir por quién toca cada cosa. Hoy es un prototipo estático de diseño (Diseño de Interfaces Web) y se convertirá en la aplicación completa del módulo.

- Raíz: las pantallas del prototipo (`index.html`, `panel.html`, `calendario.html`, …), `img/`, los documentos del proyecto (`BRIEF.md`, `CHANGELOG.md`, `ORBITA*.md`) y este fichero.
- `scss/`: fuentes Sass organizadas por capas (`settings/`, `generic/`, `elements/`, `objects/`, `components/`, `utilities/`, `tools/`), compiladas desde `scss/main.scss`. `css/main.css` es compilación y no se edita a mano.
- `client/` (React con Vite) y `server/` (Express con Mongoose y MongoDB) son dos proyectos npm independientes: cada uno con su `package.json`, sus scripts y sus dependencias.
- En `server/src/`: `routes/` para las rutas, `controllers/` para la lógica, `models/` para los modelos de Mongoose, `middlewares/` para validación, permisos y errores, y `config/` para la configuración, incluida la conexión a MongoDB.

## Comandos y pruebas

- Prototipo (raíz): `npm run dev` compila `scss/main.scss` en `css/main.css` con Sass en watch; `npm run build` genera la compilación comprimida.
- `client/` y `server/` (cuando existan): arrancar con `npm run dev` desde cada carpeta, en dos terminales.
- Pruebas y linter: `npm test` y `npm run lint` desde cada proyecto afectado, después de cada cambio. Hoy el prototipo no tiene pruebas ni linter configurados (`npm test` termina con error): si una tarea los necesita, dilo antes de empezar.
- Los ficheros de pruebas van en el proyecto al que pertenecen (`client/` o `server/`), junto al código que prueban.
- Cada cambio de API cubre el caso correcto y, como mínimo, un caso de error de la issue o una denegación de permisos.

## Configuración común

- El servidor usa `PORT` (por defecto, `3000`); el cliente, `5173`.
- La conexión a MongoDB se lee de `MONGODB_URI` en `server/.env`.
- La cata del servidor es `GET /api/health`: devuelve `200` con la base de datos disponible y `503` si falla la conexión.
- El prototipo estático no usa variables de entorno y se publica tal cual.

## Estilo e idioma

- JavaScript con módulos ES (`import` y `export`).
- Explicaciones en español; nombres de código, rutas y mensajes de commit en inglés.
- Ejemplo de estilo del estudio: `scss/components/_tarjeta.scss` (clases tipo bloque con elementos `__`, propiedades personalizadas para espacios, color y tipografía, mixins de `scss/tools/_mixins.scss` y `prefers-reduced-motion` respetado).

## Datos y seguridad

- Amplía el modelo de datos según las consultas de cada funcionalidad, no antes.
- Validación en el servidor, permisos por recurso y middleware central de errores.
- Datos ficticios en los ejemplos; secretos solo en `.env`, que nunca se sube al repositorio. En `.env.example` van únicamente nombres de variables y valores de ejemplo.
- Las sesiones con el agente se registran en Langfuse: no pegues credenciales, claves, cadenas de conexión ni datos personales reales en el chat, y no le enseñes al agente el `.env`.

## Git y permisos

- Una rama por issue: `feature/<n.º>-<tarea>` desde la rama de integración del estudio (`develop`; mientras el trabajo viva en una órbita, desde esa órbita, p. ej. `orbita3`).
- Integración mediante pull request a esa rama, con revisión de otra persona del estudio.
- El agente solo hace commit o push cuando se lo piden.

### Límites del agente

- Siempre: comprueba los permisos antes de devolver un documento privado y explica cada cambio.
- Pregunta antes de añadir dependencias, cambiar la API o el modelo de datos, borrar datos o ficheros, o tocar trabajo ajeno, `AGENTS.md`, las skills o la CI.
- Nunca desactives una prueba ni una regla del linter para que algo pase, ni escribas en `css/main.css`.

## Skills

- `metodo-dawfs` (`.opencode/skills/metodo-dawfs/`): método de trabajo obligatorio del módulo.
- Seguridad: si una tarea toca entradas de usuario, autenticación, permisos o datos, se carga `security-best-practices` antes de escribir código. Si todavía no está instalada, se avisa al estudio y se espera.

Instrucción de método, tal cual:

```
Carga y aplica siempre la skill `metodo-dawfs` de `.opencode/skills/metodo-dawfs/SKILL.md`
antes de diseñar, implementar, dividir trabajo en issues o depurar en este proyecto.
Si no puedes cargarla, avisa al estudio y espera a que esté disponible antes de
continuar con esa tarea.
```
