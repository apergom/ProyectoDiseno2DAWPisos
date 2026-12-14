import { obtenerPorId, borrar } from '../almacen.js';
import { mensajeDeError, pintarCargando, pintarError } from '../ui.js';
import { enrutador } from '../enrutador.js';

let activo = false;

export default {
  titulo: 'Eliminar tarea',
  montar(contenedor, parametros) {
    activo = true;
    const id = Number(parametros.id);
    cargarConfirmacion(contenedor, id);
  },

  desmontar() {
    activo = false;
  }
};

async function cargarConfirmacion(contenedor, id) {
  pintarCargando(contenedor, 'Cargando la tarea…');

  try {
    const tarea = await obtenerPorId('tareas', id);

    if (!activo) {
      return;
    }
    if (!tarea) {
      pintarTareaNoEncontrada(contenedor);
      return;
    }

    montarConfirmacion(contenedor, id, tarea);
  } catch (error) {
    if (!activo) {
      return;
    }
    pintarError(contenedor, mensajeDeError(error, 'cargar la tarea'), function () {
      cargarConfirmacion(contenedor, id);
    });
  }
}

function montarConfirmacion(contenedor, id, tarea) {
  document.title = tarea.titulo + ' · Planificador';

  contenedor.innerHTML = `
    <a class="icono-boton" href="#/tarea/${id}/editar" aria-label="Volver"><svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg></a>
    <header class="stack stack--apretada">
      <h1>Eliminar tarea</h1>
      <p class="suave"></p>
    </header>
    <p class="aviso aviso--error" role="alert"><strong>Esta acción no se puede deshacer.</strong> Se eliminará la tarea y su historial de la semana del 13 al 19.</p>
    <form class="stack" id="formulario-eliminar">
      <button class="boton boton--adaptable" type="submit" id="boton-eliminar">Eliminar tarea</button>
      <a class="enlace" href="#/tarea/${id}">Cancelar</a>
    </form>
    <p class="aviso" id="aviso-eliminar" hidden></p>
  `;

  contenedor.querySelector('header p').textContent = tarea.titulo;

  const formulario = contenedor.querySelector('#formulario-eliminar');
  const boton = contenedor.querySelector('#boton-eliminar');
  const aviso = contenedor.querySelector('#aviso-eliminar');
  let borrando = false;

  formulario.addEventListener('submit', async function (event) {
    event.preventDefault();

    if (borrando) {
      return;
    }
    borrando = true;
    boton.disabled = true;
    boton.textContent = 'Eliminando…';

    try {
      await borrar('tareas', id);
      enrutador.navegar('#/panel');
    } catch (error) {
      aviso.textContent = mensajeDeError(error, 'eliminar la tarea');
      aviso.hidden = false;
      aviso.classList.add('aviso--error');
    } finally {
      borrando = false;
      boton.disabled = false;
      boton.textContent = 'Eliminar tarea';
    }
  });
}

function pintarTareaNoEncontrada(contenedor) {
  contenedor.innerHTML = `
    <h1>Tarea no encontrada</h1>
    <p class="nota">No existe ninguna tarea con ese identificador.</p>
    <a class="boton" href="#/panel">Volver al panel</a>
  `;
}
