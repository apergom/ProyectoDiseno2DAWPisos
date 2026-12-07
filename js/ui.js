// Funciones de dibujo: convierten los datos en HTML.
// Incluyen además los tres estados visuales de cualquier lista que depende
// del servidor: cargando, vacía y con error.

// Etiqueta válida para un estado: dentro de una lista va <li>, fuera <p>.
function etiquetaDeEstado(contenedor) {
  return contenedor.tagName === 'UL' || contenedor.tagName === 'OL' ? 'li' : 'p';
}

// Pinta un estado (cargando, vacío o error) dentro de un listado o bloque.
function pintarEstado(contenedor, clase, texto, rol) {
  const elemento = document.createElement(etiquetaDeEstado(contenedor));
  elemento.className = clase;
  elemento.textContent = texto;
  if (rol) {
    elemento.setAttribute('role', rol);
  }
  contenedor.replaceChildren(elemento);
  return elemento;
}

// «Cargando…» mientras la petición no ha contestado todavía.
export function pintarCargando(contenedor, texto) {
  pintarEstado(contenedor, 'vacia vacia--carga', texto || 'Cargando…', 'status');
}

// Lista vacía: la petición ha ido bien pero no hay nada que mostrar.
export function pintarVacio(contenedor, texto) {
  pintarEstado(contenedor, 'vacia', texto, 'status');
}

// Fallo de red o del servidor, con botón para volver a intentarlo.
export function pintarError(contenedor, mensaje, alReintentar) {
  const elemento = pintarEstado(contenedor, 'vacia vacia--error', mensaje, 'alert');

  if (alReintentar) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'boton boton--secundario';
    boton.textContent = 'Reintentar';
    boton.addEventListener('click', alReintentar);
    elemento.appendChild(boton);
  }
}

// Mensaje para la persona a partir del error que lanza almacen.js.
// Con código HTTP el fallo lo ha dado el servidor; sin él, fetch ni siquiera
// ha recibido respuesta (la API está parada).
export function mensajeDeError(error, accion) {
  if (error && error.status) {
    return 'No se ha podido ' + accion + ': el servidor ha respondido con el código ' + error.status + '.';
  }
  return 'No se ha podido ' + accion + ': no responde la API. Comprueba que sigue abierta la terminal con «npm run api».';
}

// Escapa el texto que escribe el usuario antes de meterlo en HTML.
export function escapar(texto) {
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Devuelve el nombre de la categoría de una tarea.
export function nombreCategoria(tarea, categorias) {
  for (const categoria of categorias) {
    if (categoria.id === tarea.categoriaId) {
      return categoria.nombre;
    }
  }
  return 'Sin categoría';
}

// Dibuja la lista de tareas dentro del elemento indicado.
export function pintarListado(contenedor, tareas) {
  if (tareas.length === 0) {
    contenedor.innerHTML = '<li class="vacia">No hay tareas que coincidan con el filtro.</li>';
    return;
  }

  let html = '';

  for (const tarea of tareas) {
    const claseHecha = tarea.estado === 'hecha' ? ' tarjeta--hecha' : '';
    const claseCasilla = tarea.estado === 'hecha' ? ' tarjeta__casilla--hecha' : '';
    const marca = tarea.estado === 'hecha' ? '✓' : '';

    html += `
      <li class="tarjeta${claseHecha}">
        <a class="tarjeta__enlace" href="detalle.html?id=${tarea.id}">
          <span class="tarjeta__casilla${claseCasilla}" aria-hidden="true">${marca}</span>
          <span class="tarjeta__textos">
            <span class="tarjeta__titulo">${escapar(tarea.titulo)}</span>
            <span class="tarjeta__meta">${escapar(tarea.responsable)} · ${escapar(tarea.dia)} ${escapar(tarea.hora)}</span>
          </span>
        </a>
      </li>`;
  }

  contenedor.innerHTML = html;
}

// Dibuja la ficha completa de una tarea dentro del elemento indicado.
export function pintarFicha(contenedor, tarea, categorias) {
  const categoria = nombreCategoria(tarea, categorias);

  let estadoClase = 'ficha__estado';
  if (tarea.estado !== 'hecha') {
    estadoClase += ' ficha__estado--pendiente';
  }

  const estadoTexto = tarea.estado === 'hecha' ? 'Hecha' : 'Pendiente';

  contenedor.innerHTML = `
    <p class="ficha__categoria">${escapar(categoria)}</p>
    <h1 class="ficha__titulo">${escapar(tarea.titulo)}</h1>
    <p class="ficha__descripcion">${escapar(tarea.descripcion)}</p>
    <dl class="ficha__datos">
      <dt>Responsable</dt><dd>${escapar(tarea.responsable)}</dd>
      <dt>Cuándo</dt><dd>${escapar(tarea.dia)} a las ${escapar(tarea.hora)}</dd>
      <dt>Estado</dt><dd><span class="${estadoClase}">${estadoTexto}</span></dd>
    </dl>
    <a class="boton" href="index.html">← Volver al panel</a>`;
}

// Actualiza el texto y la barra de progreso del panel.
export function pintarProgreso(tareas) {
  let hechas = 0;
  for (const tarea of tareas) {
    if (tarea.estado === 'hecha') {
      hechas++;
    }
  }

  const total = tareas.length;
  const porcentaje = total === 0 ? 0 : Math.round((hechas / total) * 100);

  const relleno = document.getElementById('progreso-relleno');
  const texto = document.getElementById('progreso-texto');
  const resumen = document.getElementById('resumen');

  if (relleno) {
    relleno.style.width = porcentaje + '%';
  }
  if (texto) {
    texto.textContent = hechas + ' de ' + total + ' completadas';
  }
  if (resumen) {
    resumen.textContent = 'Semana del 13 al 19 · ' + (total === 1 ? '1 tarea' : total + ' tareas');
  }
}

// Rellena el desplegable de categorías. Se puede volver a llamar sin que se
// dupliquen las opciones, porque antes se vacía el desplegable.
export function rellenarCategorias(categorias) {
  const selectCategoria = document.getElementById('filtro-categoria');
  selectCategoria.innerHTML = '<option value="">Todas</option>';

  for (const categoria of categorias) {
    const opcion = document.createElement('option');
    opcion.value = String(categoria.id);
    opcion.textContent = categoria.nombre;
    selectCategoria.appendChild(opcion);
  }
}

// Rellena el desplegable de personas a partir de las tareas cargadas.
export function rellenarPersonas(tareas) {
  const selectPersona = document.getElementById('filtro-persona');
  selectPersona.innerHTML = '<option value="">Todas</option>';

  const personas = [];
  for (const tarea of tareas) {
    if (!personas.includes(tarea.responsable)) {
      personas.push(tarea.responsable);
    }
  }

  for (const persona of personas) {
    const opcion = document.createElement('option');
    opcion.value = persona;
    opcion.textContent = persona;
    selectPersona.appendChild(opcion);
  }
}
