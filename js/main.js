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
  rellenarCategorias,
  rellenarPersonas,
  mensajeDeError
} from './ui.js';

// ---------------------------------------------------------------------------
// Página del panel: listado + progreso.
// ---------------------------------------------------------------------------
const listado = document.getElementById('listado');

if (listado) {
  iniciarPanel();
}

let tareasTodas = [];

async function iniciarPanel() {
  pintarCargando(listado, 'Cargando tareas…');

  try {
    const resultados = await Promise.all([
      obtenerTodos('categorias'),
      obtenerTodos('tareas')
    ]);
    const categorias = resultados[0];
    tareasTodas = resultados[1];

    rellenarCategorias(categorias);
    rellenarPersonas(tareasTodas);
    pintarListado(listado, tareasTodas);
    pintarProgreso(tareasTodas);
    cargarAyuda();
  } catch (error) {
    pintarError(listado, mensajeDeError(error, 'cargar las tareas'), reiniciarPanel);
  }
}

function reiniciarPanel() {
  iniciarPanel();
}

const formulario = document.getElementById('filtros');

if (formulario) {
  // Al enviar el formulario se muestra solo lo que coincida con el filtro.
  formulario.addEventListener('submit', function (event) {
    event.preventDefault();

    const categoria = document.getElementById('filtro-categoria').value;
    const persona = document.getElementById('filtro-persona').value;

    const tareasFiltradas = tareasTodas.filter(function (tarea) {
      const coincideCategoria = categoria === '' || tarea.categoriaId === Number(categoria);
      const coincidePersona = persona === '' || tarea.responsable === persona;
      return coincideCategoria && coincidePersona;
    });

    pintarListado(listado, tareasFiltradas);
    pintarProgreso(tareasFiltradas);
  });

  // Botón Limpiar: vuelve a mostrar todas las tareas.
  document.getElementById('filtro-limpiar').addEventListener('click', function () {
    formulario.reset();
    pintarListado(listado, tareasTodas);
    pintarProgreso(tareasTodas);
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
