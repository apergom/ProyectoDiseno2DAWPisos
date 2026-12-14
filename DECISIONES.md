# Decisiones del estudio

Cada entrada deja claro qué se le pidió al agente, qué decidió el estudio y por qué, y qué conceptos concretos se aplican.

## Hito 4 · Enrutador con hash

- **Qué se le pidió al agente:** migrar el Planificador de multipágina a SPA con un enrutador propio que aguante F5 y las URLs directas en cualquier vista sin dar 404.
- **Qué decidió el estudio y por qué:** enrutado por hash (`#/ruta`) dentro de la clase `Enrutador`, en vez de History API, porque así F5 y las URLs directas resuelven siempre a `index.html` sin depender de ningún rewrite del servidor, ni en local ni en el despliegue estático. Se descartó History API porque exige configurar el servidor para cada subruta.
- **Ayuda del agente:** comparó las dos estrategias sobre los hechos del proyecto (`serve.json` con `cleanUrls: false` y despliegue estático) y enumeró el coste de cada una.

## Hito 4 · POO en la clase `Enrutador`

- **Qué se le pidió al agente:** una clase `Enrutador` que encapsule la navegación en lugar de funciones sueltas por vista.
- **Qué decidió el estudio y por qué:** una sola clase reutilizable para que el estado de la navegación (ruta actual y destino pendiente tras el login) no se pierda entre vistas y para poder cambiar de estrategia de URL tocando un único fichero.
- **Características de POO en JavaScript aplicadas:**
  - `class Enrutador` con `constructor` que recibe el contenedor `<main id="app">` y engancha los eventos globales (`hashchange` y clics en enlaces internos).
  - Campos privados `#contenedor`, `#rutas` y `#destino`, con métodos de instancia públicos (`registrar`, `iniciar`, `navegar`, `consumirDestino`, `refrescar`) y métodos privados (`#resolver`, `#renderizar`, `#pintarNavegacion`, `#pintarNoEncontrada`).
  - Composición mediante interfaz común: cada vista es un objeto con `montar(contenedor, parametros)` (y `desmontar()` cuando debe limpiar temporizadores o peticiones al salir) y el enrutador la monta sin conocer su implementación; las vistas navegan pidiéndoselo a la instancia única `enrutador` que se exporta junto a la clase.

## Hito 4 · Elección de acceso (tareas del piso o personales)

- **Qué se le pidió al agente:** que el panel fuera utilizable de punta a punta en el Trozo 2 conservando la lógica de sesión de los Hitos 2-3 (`entrarAlPiso` y la guarda de «modo»).
- **Qué decidió el estudio y por qué:** la elección entre «Tareas del piso» y «Mis tareas» aparece en el propio login, justo al iniciar sesión, en vez de en una pantalla aparte: se conserva el flujo original (elegir acceso antes de entrar al panel) sin crear una pantalla que el diseño de `orbita3` no contempla, y la ruta pedida antes de identificarse se recuerda hasta después de elegir.
- **Ayuda del agente:** detectó que la guarda de «modo» dejaba el panel inalcanzable mientras `#/grupo` no existiera y propuso esta solución frente a dos alternativas (elegir acceso al montar `#/grupo` en el Trozo 4, o un modo por defecto que decidiría por la persona).

## Hito 4 · Integración con el agente

- **Qué se le pidió al agente:** el Hito 4 completo (SPA sobre el diseño de `orbita3` con la lógica de `spa2`), dividido en trozos que se aprueban antes de escribir código.
- **Qué decidió el estudio y por qué:** trabajar con OpenCode siguiendo la skill `metodo-dawfs` ([PREGUNTA] / [ALTERNATIVAS] / [DECISIÓN] / [PLAN] / [COMPROBACIÓN]), aprobando cada trozo y dejando constancia de las decisiones en este fichero. Las sesiones quedan registradas en Langfuse para poder seguir el diseño y las decisiones del proyecto.
