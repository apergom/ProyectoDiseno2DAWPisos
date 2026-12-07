# Planificador · Las tareas del piso, sin discutir

Aplicación web para organizar y repartir por turnos las tareas domésticas de un piso compartido, con gestión de cuentas, grupos por código de invitación y canal de contacto.

## Cómo se pone en marcha

La aplicación necesita dos procesos: la API falsa y la web.

```bash
npm install   # solo la primera vez: instala json-server y las herramientas
npm run api   # terminal 1: levanta la API en http://localhost:3000 con db.json
```

En la **terminal 2** se abre la web con Live Server (botón «Go Live» de la barra de estado de VS Code) o con cualquier servidor estático apuntando a la raíz del proyecto. No vale abrir los ficheros con `file://`: los módulos ES y `fetch` necesitan http.

La API y la web van en dos terminales porque json-server está escribiendo en `db.json` cada vez que la app guarda algo; por eso `.vscode/settings.json` le dice a Live Server que ignore ese fichero y no recargue la página. Comprueba que todo funciona con `npm run lint`.

## Estado del proyecto

### Backlog
- [x] Landing de presentación (`landing.html`) y maquetación base accesible con hojas de estilo modulares (`css/styles.css`, `css/landing.css`).
- [x] Capa de persistencia centralizada (`js/almacen.js`). En el hito 2 era sobre `localStorage` con datos semilla (`js/datos.js`); en el hito 3 pasa a consumir la API falsa y `datos.js` desaparece.
- [x] API REST falsa con json-server (`db.json`, `npm run api`) y colecciones `categorias`, `tareas`, `usuarios`, `grupos` y `mensajes`, con datos de ejemplo.
- [x] Capa de datos asíncrona sobre `fetch` con `async/await` (`js/almacen.js`): GET, POST, PUT, PATCH y DELETE, comprobando `response.ok` y lanzando el error para que lo capture quien llama.
- [x] Estados visibles en todas las vistas: «cargando», lista vacía y mensaje de error con botón de reintento (`js/ui.js`), también al guardar y al borrar.
- [x] Buscador por texto, filtro de categoría y de persona, y ordenación, resueltos por el servidor con `URLSearchParams` (búsqueda, filtro y orden combinados).
- [x] Fichero de ayuda cargado con `fetch` y `response.text()` (`ayuda.txt`) y mostrado en el panel.
- [x] Módulo de validación reutilizable (`js/validacion.js`) y gestión común de eventos y accesibilidad ARIA en formularios (`js/formulario.js`).
- [x] Registro, edición y listado de usuarios (`registro.html`, `js/usuarios.js`) con almacenamiento seguro mediante hash SHA-256 (`js/contrasena.js`).
- [x] Inicio de sesión simulado con nombre de usuario y correo, sesión en `sessionStorage` (`login.html`, `js/login.js`, `js/sesion.js`), guardia de rutas (`js/guardia.js`) y grupos por código de invitación (`grupo.html`, `js/grupo.js`).
- [x] Permisos por sesión: editar y borrar cuentas y borrar mensajes solo con la sesión iniciada, comprobado también al hacer clic.
- [x] Formulario de contacto con recuerdo de nombre y correo mediante cookie (`contacto.html`, `js/contacto.js`) y listado de mensajes enviados con borrado por delegación (`mensajes.html`, `js/mensajes.js`).

---

## Hito 2 · Formularios, validación y persistencia

### Mapa de validación

| Formulario | Campo | Regla | Mensaje de error |
| --- | --- | --- | --- |
| Registro | Nombre de usuario | Obligatorio, 3-20 caracteres (`[a-zA-Z0-9._-]`), único | *Elige un nombre de usuario.* / *El nombre de usuario debe tener al menos 3 caracteres.* / *Ese nombre de usuario ya está en uso.* |
| Registro | Correo electrónico | Obligatorio, formato email válido, único | *Escribe tu correo electrónico.* / *El correo no tiene un formato válido (ejemplo: nombre@dominio.com).* / *Ya hay una cuenta con ese correo.* |
| Registro | Contraseña | Obligatoria al crear (opcional al editar), mín. 8 caracteres, 1 mayúscula y 1 número | *Escribe una contraseña.* / *La contraseña debe tener al menos 8 caracteres.* / *La contraseña debe incluir al menos una letra mayúscula.* / *La contraseña debe incluir al menos un número.* |
| Registro | Repetir contraseña | Obligatoria al crear, debe coincidir con la contraseña | *Repite la contraseña.* / *Las contraseñas no coinciden.* |
| Registro | Fecha de nacimiento | Obligatoria, no futura (`max` = hoy), edad mínima 16 años y máxima 120 | *Indica tu fecha de nacimiento.* / *La fecha de nacimiento no puede ser futura.* / *Tienes que tener al menos 16 años para usar el piso.* |
| Registro | Condiciones | Casilla obligatoria (`true`) | *Tienes que aceptar las condiciones para continuar.* |
| Inicio de sesión | Nombre de usuario | Obligatorio, 3-20 caracteres (`[a-zA-Z0-9._-]`) | *Elige un nombre de usuario.* / *Usa solo letras, números, punto, guion o guion bajo, sin espacios.* |
| Inicio de sesión | Correo electrónico | Obligatorio, formato email válido | *Escribe tu correo electrónico.* / *El correo no tiene un formato válido (ejemplo: nombre@dominio.com).* / *No hay ninguna cuenta con ese nombre de usuario y ese correo.* |
| Crear grupo | Nombre del piso | Obligatorio, entre 3 y 40 caracteres | *Ponle un nombre al piso.* / *El nombre del piso debe tener al menos 3 caracteres.* |
| Unirse a grupo | Código de invitación | Obligatorio, 6 caracteres alfanuméricos existentes | *Escribe el código de invitación.* / *El código tiene 6 caracteres, entre letras y números.* / *No hay ningún piso con ese código de invitación.* |
| Contacto | Nombre | Obligatorio, entre 2 y 60 caracteres | *Escribe tu nombre.* / *El nombre debe tener al menos 2 caracteres.* |
| Contacto | Correo electrónico | Obligatorio, formato email válido | *Escribe tu correo electrónico.* / *El correo no tiene un formato válido (ejemplo: nombre@dominio.com).* |
| Contacto | Teléfono | Opcional, obligatorio si se marca «Prefiero que me llaméis»; formato español (9 dígitos, opcional `+34`) | *Si prefieres que te llamemos, deja un teléfono de contacto.* / *Escribe un teléfono válido, por ejemplo 612 345 678.* |
| Contacto | Motivo | Obligatorio, valor incluido en `MOTIVOS` | *Elige el motivo del mensaje.* / *Elige uno de los motivos de la lista.* |
| Contacto | Mensaje | Obligatorio, entre 20 y 500 caracteres | *Escribe tu mensaje.* / *El mensaje debe tener al menos 20 caracteres.* |

### Balance del hito
* **Qué se ha hecho:** Capa de almacenamiento centralizada (`almacen.js`) con datos semilla (`datos.js`, sustituido en el Hito 3 por `db.json` y la API), módulo de validación (`validacion.js`) y gestor común de formularios con validación al perder el foco (`focusout`), en tiempo real (`input`/`change`) y al enviar (`submit`) en `formulario.js`. Se han implementado el CRUD de usuarios con hash SHA-256 (`usuarios.js`, `contrasena.js`), el sistema de sesión y acceso por grupo/invitación (`login.js`, `sesion.js`, `guardia.js`, `grupo.js`), el formulario de contacto con recuerdo por cookie (`contacto.js`) y la vista de mensajes enviados con borrado mediante delegación de eventos (`mensajes.js`).
* **Qué falta:** Conectar las tareas, el calendario semanal y el chat al grupo o modo personal activo de la sesión, y migrar la aplicación multipágina a una SPA con enrutado por hash.
* **Qué ha costado más:** Coordinar la validación cruzada entre campos (repetir contraseña y teléfono condicional según la casilla de llamada), gestionar el modo edición de usuarios haciendo opcional la contraseña y sincronizar el guardia de acceso (`guardia.js`) antes del renderizado de cada página.

## Hito 3 · API REST, código asíncrono y sesión

Todo el código sigue siendo **JavaScript vanilla**: módulos ES (`import`/`export`), `fetch`, `async`/`await` y DOM nativo. La única dependencia nueva es `json-server`, que no se importa en la app: es el servidor que responde a las peticiones HTTP.

### 1. Datos asíncronos: qué ha cambiado respecto a los datos en código

Antes los datos vivían en `datos.js`, un fichero con arrays escritos a mano que se importaba en sincrónico: `const tareas = obtenerTareas();` devolvía la lista ya hecha, en el mismo instante y sin red. Ahora esas colecciones están en `db.json`, que gestiona `json-server`, y se leen con `fetch`, que devuelve una **promesa**: la respuesta llega después (milisegundos o segundos, según la red o el servidor) y mientras tanto el JavaScript se queda esperando.

Ese «después» es lo que ha obligado a tocar casi toda la app:

* **Las cinco funciones de `js/almacen.js` son `async`** (`obtenerTodos`, `obtenerPorId`, `crear`, `actualizar`/`reemplazar`, `borrar`), así que ahora devuelven una promesa y hay que esperarlas con `await` dentro de otra función `async` con su `try/catch`. Quien captura el error decide qué mostrar.
* **La app ya no arranca con los datos puestos**: hay que pedirlos. Cada pantalla que muestra lista ahora pinta antes un estado de *cargando* (`pintarCargando`), y después uno de *vacío* (`pintarVacio`), de *error* con botón *Reintentar* (`pintarError`), o los datos de verdad. Antes esas tres situaciones no existían: los datos siempre estaban ahí.
* **Las validaciones que dependían de los datos se han vuelto compatibles con lo síncrono**: los desplegables se rellenan al cargar la respuesta y los validadores únicos de registro (usuario y correo ya en uso) consultan una caché local de usuarios rellenada desde la API.
* **Los guardias y la cabecera** ahora también dependen de la sesión leída de `sessionStorage`, no de variables globales del módulo.
* **Ventajas**: los datos son reales y compartidos (lo que guarda un formulario lo ven las otras páginas al recargar, y hay una sola fuente de verdad), la búsqueda y el orden los resuelve el servidor y la app no se carga de más, y un fallo se ve y se puede reintentar. **Inconvenientes**: hay más estados que pintar y más `try/catch`, la interfaz puede quedarse «a medias» si algo falla, hay que cuidar las respuestas tardías (en `cargarTareas()` un contador de peticiones descarta la respuesta si ya llegó otra más nueva) y la app necesita que la API esté levantada para funcionar.

### 2. Por qué `fetch` con `async`/`await`

Porque es la forma nativa, la más corta y la que da el mismo código que ya se venía usando. En `js/almacen.js` una lectura es esto:

```js
export async function obtenerTodos(coleccion, parametros) {
  let url = URL_API + '/' + coleccion;
  if (parametros) {
    const consulta = parametros.toString();
    if (consulta !== '') url += '?' + consulta;
  }
  const respuesta = await fetch(url);
  if (!respuesta.ok) {              // fetch NO falla con un 404 o un 500
    throw errorDeRespuesta(respuesta, 'leer', coleccion);
  }
  return respuesta.json();          // también es una promesa: se espera
}
```

y el que llama hace `const tareas = await obtenerTodos('tareas', parametros);` dentro de su `try/catch` (`js/main.js`), que es código plano y se lee de arriba a abajo.

* **Frente a `XMLHttpRequest`**: `XHR` es una API antigua con estado mutable (`onreadystatechange`, `readyState`, `status` a trozos); su equivalente serían 15 líneas de eventos para lo que aquí son 5, y `fetch` además trabaja con promesas, acepta `await` y viene en todos los navegadores sin librería.
* **Frente a `.then()`**: funciona igual, pero encadenar lectura + filtrado + pintado obliga a anidar promesas y a pasar el error por `.catch()` en cada nivel. Con `async`/`await`, el `try/catch` de `cargarTareas()` captura a la vez el fallo de red, el 404 y el 500 con un solo bloque, y los estados de carga van en `finally`/al principio sin anidar callbacks.
* **Coste**: el flujo deja de ser lineal en cuanto hay que esperar (todo lo que venga después del `await` está «un turno después»), por eso cada operación de `almacen.js` comprueba `respuesta.ok` y lanza el error en cuanto lo detecta.

### 3. Qué protege (y qué no) el inicio de sesión simulado

`login.html` + `js/login.js` piden **nombre de usuario y correo, sin contraseña**: construyen `GET /usuarios?usuario=ana&email=ana@ejemplo.com`, y si la lista que vuelve viene vacía, el acceso falla con un aviso junto al campo (`aria-live`), sin `alert`. Si hay coincidencia, `iniciarSesion()` guarda el usuario en **`sessionStorage`** (se borra al cerrar la pestaña), `pintarCabecera()` refresca la cabecera ahí mismo sin recargar, y `js/guardia.js` exige sesión en las páginas privadas: sin sesión, `grupo.html` redirige a `login.html` y, en el resto, las acciones que requieren identidad (editar o borrar usuarios, crear piso, invitar, borrar mensajes) no llegan a montarse en el DOM, porque se ocultan antes de renderizar. Eso es control de interfaz y de navegación, **no** de seguridad.

Lo que **sí** protege esto hoy: evita que alguien entre a las páginas privadas con la URL escribiéndola a mano y evita que la app muestre acciones de terceros sin identidad. Es suficiente para un entregable de aula, donde «atacar» es abrir la consola.

Lo que **no** protege, y que haría falta en una app real:

* La comprobación se hace **en el cliente contra una API que no valida nada**: cualquiera puede escribir `fetch('/usuarios')` en la consola, leer la lista completa (que aquí hasta incluiría las contraseñas) y llamar a `PUT`/`DELETE` sin estar identificado. El servidor debe exigir el permiso en **cada** petición.
* **Sin contraseña no hay autenticación**: si alguien conoce tu usuario y tu correo, entra. Un backend real guardaría la contraseña solo como hash (bcrypt/argon2) y solo el hash manda.
* Habría que usar **cookies de sesión o tokens (JWT)** con `HttpOnly`/`Secure`/`SameSite`, expiración y revocación; `sessionStorage` vive en el navegador y se lee con JavaScript (riesgo si hay XSS).
* **HTTPS**, límite de intentos con bloqueo temporal, «no revelar si existe el usuario» en los mensajes, protección CSRF y auditoría de accesos.

En resumen: el login de este hito es una **simulación de interfaz**, no una capa de seguridad; la seguridad real empieza cuando el servidor deja de atender peticiones de cualquiera.

### 4. Una petición real: URL, cuerpo y respuesta

Ejemplo del propio panel: buscar «platos», filtrar por la categoría 2 y ordenar por título ascendente dispara

```
GET http://localhost:3000/tareas?q=platos&categoriaId=2&_sort=titulo&_order=asc
```

* **URL**: `http://localhost:3000` (`URL_API`) + `/tareas` (colección) + la consulta que monta `montarParametros()` con `URLSearchParams`. `q` busca en todos los campos del registro, `categoriaId` y `responsable` filtran por igualdad, `_sort`/`_order` ordenan.
* **Cuerpo (body)**: **no lleva**. `GET`, `DELETE` no envían cuerpo; el criterio viaja en la URL. Lo llevan `POST`/`PUT`/`PATCH`, y aquí siempre igual:

  ```js
  const respuesta = await fetch(URL_API + '/' + coleccion, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dato),
  });
  ```
* **Respuesta**: estado `200`, cabecera `Content-Type: application/json` y un **array JSON** de tareas (con la clave `id` que añade `json-server`), que se convierte con `await respuesta.json()`. Si no coincide nada, viene `[]` y la pantalla pinta el estado vacío; si falla el servidor, `obtenerTodos` lanza el error y `cargarTareas()` lo pinta con *Reintentar*.
* **Contraste con el texto plano**: la ayuda no es JSON. `cargarAyuda()` hace `const respuesta = await fetch('ayuda.txt');` (misma URL + método, sin cuerpo) pero la lee con `await respuesta.text()`, devuelve un `string` con saltos de línea y se mete en el bloque con `textContent`. Mismo `fetch`, distinto «desempaquetado»: `json()` contra `text()` según lo que mande el servidor (`db.json`/API frente a un fichero estático).

### Balance del hito 3

* **Qué se ha hecho:** preparación de `db.json` y `npm run api`, borrado de `datos.js` y de toda escritura en `localStorage` (queda la cookie de contacto), las cinco operaciones asíncronas de `almacen.js` con estados de carga/vacío/error y reintentos en toda la app, la ayuda cargada con `response.text()`, búsqueda + filtro + orden resueltos por el servidor con `URLSearchParams` (con debounce y contador de peticiones para descartar respuestas tardías) y el login simulado de usuario + correo con sesión en `sessionStorage`, cabecera que se actualiza sin recargar y guardia de rutas.
* **Qué falta:** lo del Hito 2 (tareas, calendario y chat por grupo/modo personal, y la SPA con hash), más lo de seguridad descrito en el punto 3 si esto llegara a un backend de verdad.
* **Qué ha costado más:** los estados de carga/error en formularios donde el fallo no debe borrar lo escrito (contacto conserva el mensaje y el aviso se pinta aparte), evitar respuestas fuera de orden con el contador de peticiones, y un fallo de `json-server` 0.17.4: al borrar un usuario con `grupoId: null` la validación interna de referencias devolvía 500, se resolvió omitiendo `grupoId` en los usuarios sin piso y usando `PUT` en `grupo.js` para eliminar el campo en lugar de `PATCH` con `null`.
