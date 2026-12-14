import { obtenerTodos, obtenerPorId, actualizar } from '../almacen.js';
import {
  pintarCargando,
  pintarError,
  mensajeDeError,
  pintarFicha,
  tarjetaDe
} from '../ui.js';

let activo = false;

export default {
  titulo: 'Detalle de tarea',
  montar(contenedor, parametros) {
    activo = true;
    contenedor.className = 'lienzo grid grid--lateral';
    contenedor.innerHTML = `
      <section class="stack columna" id="ficha"></section>
      <section class="lateral">
        <h2>Otras tareas</h2>
        <div id="otras-tareas"></div>
      </section>
    `;

    engancharEventos();
    cargarFicha(Number(parametros.id));
  },

  desmontar() {
    activo = false;
  }
};

function engancharEventos() {
  const ficha = document.getElementById('ficha');
  const otras = document.getElementById('otras-tareas');

  ficha.addEventListener('submit', function (event) {
    event.preventDefault();
    const datos = new FormData(event.target);
    marcarHecha(Number(datos.get('id')), datos.get('estado') !== 'hecha');
  });

  otras.addEventListener('change', function (event) {
    const casilla = event.target.closest('input.casilla[data-tarea]');
    if (!casilla) {
      return;
    }
    marcarHecha(Number(casilla.dataset.tarea), casilla.checked);
  });
}

async function cargarFicha(id) {
  const ficha = document.getElementById('ficha');

  if (!Number.isInteger(id) || id <= 0) {
    pintarFichaNoEncontrada();
    return;
  }

  pintarCargando(ficha, 'Cargando la tarea…');

  try {
    const resultados = await Promise.all([
      obtenerPorId('tareas', id),
      obtenerTodos('categorias'),
      obtenerTodos('tareas')
    ]);

    if (!activo) {
      return;
    }

    const tarea = resultados[0];
    const categorias = resultados[1];

    if (!tarea) {
      pintarFichaNoEncontrada();
      return;
    }

    pintarFicha(ficha, tarea, categorias);
    document.title = tarea.titulo + ' · Planificador';
    pintarOtrasTareas(resultados[2], id);
  } catch (error) {
    if (!activo) {
      return;
    }
    pintarError(ficha, mensajeDeError(error, 'cargar la tarea'), function () {
      cargarFicha(id);
    });
  }
}

function pintarFichaNoEncontrada() {
  const ficha = document.getElementById('ficha');
  ficha.innerHTML = `
    <h1>Tarea no encontrada</h1>
    <p class="nota">No existe ninguna tarea con ese identificador.</p>
    <a class="boton" href="#/panel">Volver al panel</a>
  `;
}

function pintarOtrasTareas(tareas, id) {
  const contenedor = document.getElementById('otras-tareas');
  const otras = tareas.filter((tarea) => Number(tarea.id) !== id).slice(0, 3);

  if (otras.length === 0) {
    contenedor.innerHTML = '<p class="nota">No hay más tareas esta semana.</p>';
    return;
  }

  contenedor.innerHTML = otras.map((tarea) => tarjetaDe(tarea, 'h3')).join('');
}

async function marcarHecha(id, hecha) {
  try {
    await actualizar('tareas', id, { estado: hecha ? 'hecha' : 'pendiente' });
  } catch (error) {
    if (!activo) {
      return;
    }
    const ficha = document.getElementById('ficha');
    pintarError(ficha, mensajeDeError(error, 'actualizar la tarea'), function () {
      cargarFicha(id);
    });
    return;
  }

  if (activo) {
    cargarFicha(id);
  }
}
