# Órbita 3: maquetación de Planificador

## Enlaces

| Qué | Enlace |
|---|---|
| Aplicación publicada | https://apergom.github.io/ProyectoDiseno2DAWPisos/ |
| Página de componentes | https://apergom.github.io/ProyectoDiseno2DAWPisos/componentes.html |
| Archivo de Figma (versión "Entrega Órbita 2") | [Plantilla · Entrega Órbita 2](https://www.figma.com/design/QX5iyAm2XAjWIZJy5VUftF/Plantilla-para-iniciar-proyectos--Community-?node-id=831-9) |

## Decisiones

**Sass.** Una carpeta por capa de ITCSS y un `main.scss` que la carga en el orden del triángulo, cada capa envuelta en su `@layer` con `meta.load-css()` como en los apuntes (no se puede usar `@use` dentro de un `@layer`). De Sass solo se usan además las variables de los breakpoints y el mixin `from()` del apartado 3: el resto es CSS normal dentro de los parciales.

**Del sistema al código.** Los tokens llevan los mismos nombres y valores que en Figma (comprobado contra los estilos del archivo: `heading-1` 32/40, `heading-2` 24/32, `heading-3` 20/28, `body` 16/24, `label` 14/20 bold, `caption` 14/20). Los niveles de encabezado los decide la estructura y el tamaño sale de la escala: los títulos de pantalla usan `--font-heading-2` y las secciones y tarjetas, `--font-heading-3`; `--font-heading-1` no aparece en los mockups. Dos diferencias detectadas al maquetar se corrigieron también en Figma: los títulos de «Panel de tareas» y «Calendario» usaban `heading-3` y pasaron a `heading-2` como el resto, y el componente Tarjeta ganó la variante `Disposición=En fila` (meta a la derecha) para el ancho de escritorio.

**Componentes.** Los 15 del sistema de Figma, uno por fichero: botón (primario, secundario, ancho, adaptable, inline, carga, desactivado), icono-botón (normal y relleno), casilla, chip (pendiente, curso, hecha), campo (normal, error, desactivado, de casilla), desplegable, fila de opción, progreso (corta y completa), enlace, tarjeta (pendiente, hecha, apilada, en fila), cabecera, navegación (barra inferior y lateral), calendario (hoy, seleccionado, con tareas, fuera de mes), aviso (informativo, éxito, error), diálogo y avatar (normal y grande). Todos con hover, foco, pulsado, desactivado y error donde aplica, y la página `componentes.html` los muestra en modo claro y oscuro.

**Diseño adaptable.** Breakpoints en `rem`, cada uno movido por el ancho de una persona:

| Breakpoint | Ancho | Qué cambia y de quién es ese ancho |
|---|---|---|
| `$bp-sm` 30 rem (480 px) | Móvil grande | Pantallas anchas de Lucía y Samuel; el diseño móvil aguanta hasta aquí sin apreturas |
| `$bp-md` 48 rem (768 px) | Tableta | El punto donde el formulario pasa a dos columnas (fecha y hora) y las tarjetas dejan de estar apretadas |
| `$bp-lg` 64 rem (1024 px) | Escritorio | Donde cabe la barra lateral de 240 px (`size-sidebar`) sin robar ancho al contenido; la pantalla de escritorio de Álex es de 1280 px y llega holgada |

La **container query** es la tarjeta de tarea, que aparece en el listado y en el lateral «Otras tareas» del detalle: por debajo de 24 rem muestra la meta debajo del título y por encima, a su derecha, igual que la variante `En fila` de Figma.

**Modo oscuro.** Todos los tokens semánticos llevan `light-dark(claro, oscuro)` y la página declara `color-scheme: light dark`; se comprobó el contraste de las parejas de texto en los dos modos y las superficies elevadas (tarjetas, cabecera, navegación) van más claras que el fondo, sin negro puro.

## Funcionalidades del MVP

Además de las diez pantallas del happy path de Figma y `elegir-hora` (para la funcionalidad de DWEC), la aplicación cubre el flujo completo de un MVP:

- **Mi perfil**: `mi-perfil.html` con tus datos y tu progreso semanal, y `editar-perfil.html` para cambiar nombre, usuario y foto. Se accede desde la primera fila de «Ver perfiles».
- **Salir del grupo**: `salir-grupo.html` confirma la salida con un aviso de que no se puede deshacer y devuelve a «Invitaciones», donde se acepta otra invitación o se crea un grupo nuevo.
- **Gestionar una tarea**: el botón «Editar y gestionar tarea» del detalle abre `editar-tarea.html` (formulario precargado con «Guardar cambios») y desde ahí `eliminar-tarea.html`, que confirma la eliminación con aviso antes de volver al panel.
- **Chat**: `chat.html` completa la cuarta pestaña de la navegación con el hilo de mensajes del piso y su campo de envío.
- **Experiencia de usuario**: interruptor de modo claro/oscuro en todas las pantallas (una casilla con `:has()`), tachado de la tarea al marcar su casilla y contraste ampliado con `prefers-contrast`.
- **Navegación completa**: las tarjetas abren el detalle, las filas de «Ver perfiles» abren el perfil de cada persona y cada pantalla vuelve a la anterior.

Los perfiles se abren como **tarjetas superpuestas** (`<dialog>` con `:target`) y las confirmaciones destructivas siguen siendo pantallas con `<form>`. La aplicación no tiene ni una línea de JavaScript: el interruptor de tema y la apertura de los perfiles funcionan con CSS puro (`:has()` y `:target`). La preferencia de tema no se conserva entre pantallas, porque guardarla con `localStorage` exigiría JavaScript: queda pendiente del módulo de DWEC, como toda la lógica de la aplicación.

## Uso de IA y pendientes

He usado la IA como asistente de ejecución en modo plan: para cada paso le pedí un plan —tokens, componentes, pantallas y las correcciones contra Figma y los apuntes—, revisé cada resultado (validador W3C, capturas a 360 y 1280 px, cotejo con los mockups) y conservé o cambié cada propuesta antes de seguir. La IA también corrigió en Figma las diferencias que aparecieron al maquetar (títulos de panel y calendario, variante `En fila` de la tarjeta, tachado del estado pendiente, avatares con foto). El detalle de cada uso está en el [CHANGELOG.md](CHANGELOG.md).

Pendientes: la lógica de los botones que la aplicación solo representa (`Invitar`, `Rechazar`, envío de mensajes del chat) es el JavaScript de DWEC; las fotos de los avatares son imágenes generadas de personas ficticias, y su optimización y licencias se trabajan en la Órbita 4.
