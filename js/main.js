// Punto de entrada: mira qué página hemos abierto y dibuja su contenido.
// Todas las lecturas son asíncronas: se espera (await) a la API y se
// reacciona con try/catch si el servidor no responde.

import { obtenerTodos, obtenerPorId } from './almacen.js';
import {
  pintarListado,
  pintarFicha,
  pintarProgreso,
  pintarCargando,
  pintarError,
  pintarVacio,
  rellenarCategorias,
  rellenarPersonas,
  mensajeDeError
} from './ui.js';

// ---------------------------------------------------------------------------
// Página del panel: listado + progreso + búsqueda, filtro y orden.
// ---------------------------------------------------------------------------
const listado = document.getElementById('listado');

if (listado) {
  iniciarPanel();
}

// Cuenta las peticiones en vuelo: si una respuesta llega tarde, se descarta.
let peticiones = 0;
let rellenosHechos = false;
let temporizadorBusqueda = null;

async function iniciarPanel() {
  pintarCargando(listado, 'Cargando tareas…');

  try {
    const categorias = await obtenerTodos('categorias');
    rellenarCategorias(categorias);
    await cargarTareas();
    cargarAyuda();
  } catch (error) {
    pintarError(listado, mensajeDeError(error, 'cargar el panel'), reiniciarPanel);
  }
}

// Vuelve a arrancar el panel desde cero (botón «Reintentar» del error inicial).
function reiniciarPanel() {
  rellenosHechos = false;
  iniciarPanel();
}

// Monta los criterios de la petición: lo que se busca, se filtra y se ordena
// viajan en la URL, nunca en el cuerpo (el cuerpo es solo para guardar datos).
function montarParametros() {
  const parametros = new URLSearchParams();

  const texto = document.getElementById('filtro-texto').value.trim();
  const categoria = document.getElementById('filtro-categoria').value;
  const persona = document.getElementById('filtro-persona').value;
  const orden = document.getElementById('filtro-orden').value;

  if (texto) {
    parametros.set('q', texto); // q busca en todos los campos del registro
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
  const peticion = ++peticiones;
  const parametros = montarParametros();

  pintarCargando(listado, 'Cargando tareas…');

  try {
    const tareas = await obtenerTodos('tareas', parametros);

    // Otra petición más nueva ya está en camino: esta respuesta llega tarde.
    if (peticion !== peticiones) {
      return;
    }

    // La primera carga va sin criterios: sirve para rellenar el desplegable
    // de personas con todas las que aparecen en los datos.
    if (!rellenosHechos && parametros.toString() === '') {
      rellenarPersonas(tareas);
      rellenosHechos = true;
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

const formulario = document.getElementById('filtros');

if (formulario) {
  // Al enviar (o al pulsar Intro) se lanza la petición con los criterios actuales.
  formulario.addEventListener('submit', function (event) {
    event.preventDefault();
    cargarTareas();
  });

  // El listado se actualiza mientras se escribe.
  document.getElementById('filtro-texto').addEventListener('input', function () {
    clearTimeout(temporizadorBusqueda);
    temporizadorBusqueda = setTimeout(cargarTareas, 200);
  });

  // Categoría, persona y orden se aplican en cuanto cambian.
  for (const id of ['filtro-categoria', 'filtro-persona', 'filtro-orden']) {
    document.getElementById(id).addEventListener('change', cargarTareas);
  }

  // Botón Limpiar: se vacían los criterios y se vuelve a pedir todo.
  document.getElementById('filtro-limpiar').addEventListener('click', function () {
    formulario.reset();
    cargarTareas();
  });
}

// Carga la ayuda con response.text(): este fichero llega como texto plano,
// a diferencia de los datos de la API, que llegan en JSON.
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

// ---------------------------------------------------------------------------
// Página de detalle: buscamos la tarea por el ?id= de la URL.
// ---------------------------------------------------------------------------
const ficha = document.getElementById('ficha');

if (ficha) {
  pintarCargando(ficha, 'Cargando la tarea…');
  cargarFicha();
}

async function cargarFicha() {
  const parametros = new URLSearchParams(window.location.search);
  const id = Number(parametros.get('id'));

  if (!Number.isInteger(id) || id <= 0) {
    pintarFichaNoEncontrada();
    return;
  }

  try {
    const resultados = await Promise.all([
      obtenerPorId('tareas', id),
      obtenerTodos('categorias')
    ]);
    const tareaEncontrada = resultados[0];
    const categorias = resultados[1];

    if (!tareaEncontrada) {
      pintarFichaNoEncontrada();
      return;
    }

    pintarFicha(ficha, tareaEncontrada, categorias);
    document.title = tareaEncontrada.titulo + ' · Planificador';
  } catch (error) {
    pintarError(ficha, mensajeDeError(error, 'cargar la tarea'), cargarFicha);
  }
}

function pintarFichaNoEncontrada() {
  ficha.innerHTML = `
    <h1>Tarea no encontrada</h1>
    <p class="vacia">No existe ninguna tarea con ese identificador.</p>
    <a class="boton" href="index.html">← Volver al panel</a>`;
}
