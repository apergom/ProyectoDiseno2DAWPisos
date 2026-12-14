import { obtenerTodos, actualizar } from '../almacen.js';
import {
  pintarCargando,
  pintarVacio,
  pintarError,
  mensajeDeError,
  pintarListado,
  pintarProgreso,
  rellenarCategorias,
  rellenarPersonas
} from '../ui.js';

let peticiones = 0;
let temporizadorBusqueda = null;

export default {
  titulo: 'Tareas',
  montar(contenedor) {
    contenedor.innerHTML = `
      <header class="stack stack--apretada">
        <h1>Tareas de esta semana</h1>
        <p class="nota" id="resumen"></p>
      </header>
      <p class="cluster">
        <progress class="progreso progreso--corta" id="progreso" max="1" value="0" aria-label="Progreso de la semana">0 de 0</progress>
        <small class="nota" id="progreso-texto">0 de 0 completadas</small>
      </p>
      <form class="cluster" id="filtros" role="search">
        <figure class="campo">
          <label class="campo__etiqueta" for="filtro-texto">Buscar</label>
          <input class="campo__control" type="search" id="filtro-texto" name="texto">
        </figure>
        <figure class="desplegable">
          <label class="desplegable__etiqueta" for="filtro-categoria">Categoría</label>
          <select class="desplegable__control" id="filtro-categoria" name="categoria"><option value="">Todas</option></select>
        </figure>
        <figure class="desplegable">
          <label class="desplegable__etiqueta" for="filtro-persona">Persona</label>
          <select class="desplegable__control" id="filtro-persona" name="persona"><option value="">Todas</option></select>
        </figure>
        <figure class="desplegable">
          <label class="desplegable__etiqueta" for="filtro-orden">Orden</label>
          <select class="desplegable__control" id="filtro-orden" name="orden">
            <option value="">Por defecto</option>
            <option value="titulo:asc">Título (A-Z)</option>
            <option value="titulo:desc">Título (Z-A)</option>
            <option value="hora:asc">Hora (asc)</option>
            <option value="hora:desc">Hora (desc)</option>
          </select>
        </figure>
        <button class="boton boton--secundario" type="submit">Buscar</button>
        <button class="boton boton--secundario" type="button" id="filtro-limpiar">Limpiar</button>
      </form>
      <p class="aviso" id="aviso-panel" hidden></p>
      <ul class="grid grid--tareas" role="list" id="listado"></ul>
      <a class="boton boton--adaptable" href="#/tarea/nueva"><svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>Nueva tarea</a>
      <section class="stack stack--corta">
        <h2>Ayuda rápida</h2>
        <pre class="nota" id="ayuda-contenido"></pre>
      </section>
    `;

    engancharEventos();
    iniciarPanel();
  },

  desmontar() {
    peticiones++;
    clearTimeout(temporizadorBusqueda);
    temporizadorBusqueda = null;
  }
};

function engancharEventos() {
  const formulario = document.getElementById('filtros');
  const listado = document.getElementById('listado');

  formulario.addEventListener('submit', function (event) {
    event.preventDefault();
    ocultarAviso();
    cargarTareas();
  });

  document.getElementById('filtro-texto').addEventListener('input', function () {
    ocultarAviso();
    clearTimeout(temporizadorBusqueda);
    temporizadorBusqueda = setTimeout(cargarTareas, 200);
  });

  for (const id of ['filtro-categoria', 'filtro-persona', 'filtro-orden']) {
    document.getElementById(id).addEventListener('change', function () {
      ocultarAviso();
      cargarTareas();
    });
  }

  document.getElementById('filtro-limpiar').addEventListener('click', function () {
    formulario.reset();
    ocultarAviso();
    cargarTareas();
  });

  listado.addEventListener('change', function (event) {
    const casilla = event.target.closest('input.casilla[data-tarea]');
    if (!casilla) {
      return;
    }
    marcarTarea(Number(casilla.dataset.tarea), casilla.checked, casilla);
  });
}

async function iniciarPanel() {
  const listado = document.getElementById('listado');
  if (!listado) {
    return;
  }

  pintarCargando(listado, 'Cargando tareas…');

  try {
    const datos = await Promise.all([
      obtenerTodos('categorias'),
      obtenerTodos('tareas')
    ]);
    rellenarCategorias(datos[0]);
    rellenarPersonas(datos[1]);
    await cargarTareas();
    cargarAyuda();
  } catch (error) {
    pintarError(listado, mensajeDeError(error, 'cargar el panel'), iniciarPanel);
  }
}

function montarParametros() {
  const parametros = new URLSearchParams();

  const texto = document.getElementById('filtro-texto').value.trim();
  const categoria = document.getElementById('filtro-categoria').value;
  const persona = document.getElementById('filtro-persona').value;
  const orden = document.getElementById('filtro-orden').value;

  if (texto) {
    parametros.set('q', texto);
  }
  if (categoria) {
    parametros.set('categoriaId', categoria);
  }
  if (persona) {
    parametros.set('responsable', persona);
  }
  if (orden) {
    const trozos = orden.split(':');
    parametros.set('_sort', trozos[0]);
    parametros.set('_order', trozos[1]);
  }

  return parametros;
}

async function cargarTareas() {
  clearTimeout(temporizadorBusqueda);
  const peticion = ++peticiones;
  const parametros = montarParametros();
  const listado = document.getElementById('listado');

  pintarCargando(listado, 'Cargando tareas…');

  try {
    const tareas = await obtenerTodos('tareas', parametros);

    if (peticion !== peticiones) {
      return;
    }

    if (tareas.length === 0) {
      pintarVacio(listado, 'No hay tareas que coincidan con la búsqueda.');
    } else {
      pintarListado(listado, tareas);
    }

    pintarProgreso(tareas);
  } catch (error) {
    if (peticion !== peticiones) {
      return;
    }
    pintarError(listado, mensajeDeError(error, 'cargar las tareas'), cargarTareas);
  }
}

function mostrarAviso(texto, esError) {
  const aviso = document.getElementById('aviso-panel');
  aviso.textContent = texto;
  aviso.hidden = false;
  aviso.classList.toggle('aviso--error', esError === true);
}

function ocultarAviso() {
  const aviso = document.getElementById('aviso-panel');
  aviso.textContent = '';
  aviso.hidden = true;
}

async function marcarTarea(id, hecha, casilla) {
  try {
    await actualizar('tareas', id, { estado: hecha ? 'hecha' : 'pendiente' });
    ocultarAviso();
    await cargarTareas();
  } catch (error) {
    casilla.checked = !hecha;
    mostrarAviso(mensajeDeError(error, 'actualizar la tarea'), true);
  }
}

async function cargarAyuda() {
  const contenedor = document.getElementById('ayuda-contenido');
  if (!contenedor) {
    return;
  }

  contenedor.textContent = 'Cargando ayuda…';

  try {
    const respuesta = await fetch('ayuda.txt');
    if (!respuesta.ok) {
      throw new Error('Error ' + respuesta.status + ' al leer ayuda.txt');
    }
    contenedor.textContent = await respuesta.text();
  } catch (error) {
    pintarError(contenedor, 'No se ha podido cargar ayuda.txt (' + error.message + ').', cargarAyuda);
  }
}
