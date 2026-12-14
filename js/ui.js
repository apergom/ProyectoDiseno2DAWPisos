function etiquetaDeEstado(contenedor) {
  return contenedor.tagName === 'UL' || contenedor.tagName === 'OL' ? 'li' : 'p';
}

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

export function pintarCargando(contenedor, texto) {
  pintarEstado(contenedor, 'nota', texto || 'Cargando…', 'status');
}

export function pintarVacio(contenedor, texto) {
  pintarEstado(contenedor, 'nota', texto, 'status');
}

export function pintarError(contenedor, mensaje, alReintentar) {
  const elemento = pintarEstado(contenedor, 'aviso aviso--error', mensaje, 'alert');

  if (alReintentar) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'boton boton--secundario';
    boton.textContent = 'Reintentar';
    boton.addEventListener('click', alReintentar);
    elemento.appendChild(boton);
  }
}

export function mensajeDeError(error, accion) {
  if (error && error.status) {
    return 'No se ha podido ' + accion + ': el servidor ha respondido con el código ' + error.status + '.';
  }
  return 'No se ha podido ' + accion + ': no responde la API. Comprueba que sigue abierta la terminal con «npm run api».';
}

export function escapar(texto) {
  return String(texto)
    .replace(/&/g, '\u0026amp;')
    .replace(/</g, '\u0026lt;')
    .replace(/>/g, '\u0026gt;')
    .replace(/"/g, '\u0026quot;');
}

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export function etiquetaDeFecha(valor) {
  const texto = String(valor);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    return texto;
  }

  const fecha = new Date(texto + 'T00:00:00');
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const diferencia = Math.round((fecha - hoy) / 86400000);

  if (diferencia === 0) {
    return 'Hoy';
  }
  if (diferencia === 1) {
    return 'Mañana';
  }
  if (diferencia > 1 && diferencia < 7) {
    return DIAS[fecha.getDay()];
  }

  const dia = String(fecha.getDate()).padStart(2, '0');
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  return dia + '/' + mes;
}

export function nombreCategoria(tarea, categorias) {
  for (const categoria of categorias) {
    if (categoria.id === tarea.categoriaId) {
      return categoria.nombre;
    }
  }
  return 'Sin categoría';
}

export function tarjetaDe(tarea, etiqueta = 'h2') {
  const hecha = tarea.estado === 'hecha';

  return `
    <article class="tarjeta${hecha ? ' tarjeta--hecha' : ''}">
      <label class="casilla-marco"><input class="casilla" type="checkbox" data-tarea="${tarea.id}"${hecha ? ' checked' : ''} aria-labelledby="t-${tarea.id}"></label>
      <header class="tarjeta__cuerpo">
        <${etiqueta} class="tarjeta__titulo" id="t-${tarea.id}"><a class="tarjeta__enlace" href="#/tarea/${tarea.id}">${escapar(tarea.titulo)}</a></${etiqueta}>
        <p class="tarjeta__meta">${escapar(tarea.responsable)} · ${escapar(etiquetaDeFecha(tarea.dia))} ${escapar(tarea.hora)}</p>
      </header>
      <a class="icono-boton" href="#/tarea/${tarea.id}/editar" aria-label="Más opciones"><svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/></svg></a>
    </article>`;
}

export function pintarListado(contenedor, tareas) {
  contenedor.innerHTML = tareas.map((tarea) => '<li>' + tarjetaDe(tarea) + '</li>').join('');
}

export function pintarFicha(contenedor, tarea, categorias) {
  const hecha = tarea.estado === 'hecha';

  contenedor.innerHTML = `
    <a class="icono-boton" href="#/panel" aria-label="Volver al panel"><svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg></a>
    <h1>${escapar(tarea.titulo)}</h1>
    <p class="cluster">
      <a class="icono-boton" href="#/tarea/${tarea.id}/editar" aria-label="Editar y gestionar tarea"><svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/></svg></a>
      <time class="nota">${escapar(etiquetaDeFecha(tarea.dia))}, ${escapar(tarea.hora)}</time>
      <data class="chip ${hecha ? 'chip--hecha' : 'chip--pendiente'} empuje" value="${escapar(tarea.estado)}">${hecha ? 'Hecha' : 'Pendiente'}</data>
    </p>
    <section class="stack stack--corta">
      <h2>Descripción</h2>
      <p>${escapar(tarea.descripcion)}</p>
    </section>
    <section class="stack stack--corta">
      <h2>Datos de la tarea</h2>
      <dl class="datos">
        <dt class="datos__etiqueta">Responsable</dt>
        <dd class="datos__valor">${escapar(tarea.responsable)}</dd>
        <dt class="datos__etiqueta">Categoría</dt>
        <dd class="datos__valor">${escapar(nombreCategoria(tarea, categorias))}</dd>
        <dt class="datos__etiqueta">Fecha límite</dt>
        <dd class="datos__valor">${escapar(etiquetaDeFecha(tarea.dia))}, ${escapar(tarea.hora)}</dd>
      </dl>
    </section>
    <form class="cluster empuje empuje--abajo" id="acciones-tarea">
      <input type="hidden" name="id" value="${tarea.id}">
      <input type="hidden" name="estado" value="${escapar(tarea.estado)}">
      <button class="boton boton--adaptable" type="submit">${hecha ? 'Marcar como pendiente' : 'Marcar como hecha'}</button>
      <a class="boton boton--secundario boton--adaptable" href="#/tarea/${tarea.id}/editar">Editar</a>
    </form>
  `;
}

export function pintarProgreso(tareas) {
  let hechas = 0;
  for (const tarea of tareas) {
    if (tarea.estado === 'hecha') {
      hechas++;
    }
  }

  const total = tareas.length;
  const resumen = hechas + ' de ' + total;

  const barra = document.getElementById('progreso');
  const texto = document.getElementById('progreso-texto');
  const cabecera = document.getElementById('resumen');

  if (barra) {
    barra.max = total;
    barra.value = hechas;
    barra.textContent = resumen;
    barra.setAttribute('aria-label', resumen + ' completadas');
  }
  if (texto) {
    texto.textContent = resumen + ' completadas';
  }
  if (cabecera) {
    cabecera.textContent = 'Semana del 13 al 19 · ' + (total === 1 ? '1 tarea' : total + ' tareas');
  }
}

export function rellenarCategorias(categorias) {
  const selectCategoria = document.getElementById('filtro-categoria');
  if (!selectCategoria) {
    return;
  }
  selectCategoria.innerHTML = '<option value="">Todas</option>';

  for (const categoria of categorias) {
    const opcion = document.createElement('option');
    opcion.value = String(categoria.id);
    opcion.textContent = categoria.nombre;
    selectCategoria.appendChild(opcion);
  }
}

export function rellenarPersonas(tareas) {
  const selectPersona = document.getElementById('filtro-persona');
  if (!selectPersona) {
    return;
  }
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

export function iniciales(nombre) {
  const trozos = String(nombre).trim().split(/\s+/).slice(0, 2);
  return trozos.map((trozo) => trozo.charAt(0).toUpperCase()).join('');
}

export function avatarDe(usuario, grande = false) {
  const clase = grande ? 'avatar avatar--grande' : 'avatar';
  const tamano = grande ? 64 : 40;

  if (usuario.foto) {
    return `<img class="${clase}" src="${escapar(usuario.foto)}" alt="" width="${tamano}" height="${tamano}" loading="lazy">`;
  }
  return `<p class="${clase}">${escapar(iniciales(usuario.nombre || usuario.usuario))}</p>`;
}

export function tarjetaDeSemana(tareas) {
  let hechas = 0;
  for (const tarea of tareas) {
    if (tarea.estado === 'hecha') {
      hechas++;
    }
  }

  const total = tareas.length;
  const resumen = hechas + ' de ' + total;

  return `
    <article class="tarjeta tarjeta--columna">
      <h2 class="etiqueta">Esta semana</h2>
      <p class="cluster">
        <progress class="progreso progreso--corta" max="${Math.max(total, 1)}" value="${hechas}" aria-label="Progreso de la semana">${resumen}</progress>
        <small class="nota">${resumen} completadas</small>
      </p>
    </article>`;
}

export function venceDeTareas(tareas) {
  const pendiente = tareas.find((tarea) => tarea.estado !== 'hecha');

  if (!pendiente) {
    return '';
  }

  const etiqueta = etiquetaDeFecha(pendiente.dia);
  return `<p class="suave">Vence ${etiqueta === 'Hoy' ? 'hoy' : etiqueta} · ${escapar(pendiente.titulo)}</p>`;
}

export function tareasDePersona(tareas, persona) {
  return tareas.filter((tarea) => tarea.responsable === persona.nombre || tarea.responsable === persona.usuario);
}
