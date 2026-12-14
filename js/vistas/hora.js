import { obtenerPorId, actualizar } from '../almacen.js';
import { escapar, mensajeDeError, pintarCargando, pintarError } from '../ui.js';
import { enrutador } from '../enrutador.js';

const HORAS = ['08:00', '10:00', '12:00', '16:00', '18:00', '20:00', '22:00'];

let activo = false;

export default {
  titulo: 'Elegir hora',
  montar(contenedor, parametros) {
    activo = true;
    const id = Number(parametros.id);
    cargarSelector(contenedor, id);
  },

  desmontar() {
    activo = false;
  }
};

async function cargarSelector(contenedor, id) {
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

    montarSelector(contenedor, id, tarea);
  } catch (error) {
    if (!activo) {
      return;
    }
    pintarError(contenedor, mensajeDeError(error, 'cargar la tarea'), function () {
      cargarSelector(contenedor, id);
    });
  }
}

function montarSelector(contenedor, id, tarea) {
  const horas = HORAS.includes(tarea.hora) ? HORAS : [tarea.hora, ...HORAS];
  document.title = tarea.titulo + ' · Planificador';

  const opciones = horas.map(function (hora) {
    const marcada = hora === tarea.hora ? ' checked' : '';
    return '<label class="fila-opcion"><input class="fila-opcion__control" type="radio" name="hora" value="' + escapar(hora) + '"' + marcada + '>' + escapar(hora) + '</label>';
  }).join('');

  contenedor.innerHTML = `
    <a class="icono-boton" href="#/tarea/${id}/editar" aria-label="Volver"><svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg></a>
    <header class="stack stack--apretada">
      <h1>Elegir hora</h1>
      <p class="nota"></p>
    </header>
    <form class="stack" id="formulario-hora">
      <fieldset class="stack">
        <legend>Hora</legend>
        ${opciones}
      </fieldset>
      <p class="aviso" id="aviso-hora" hidden></p>
      <button class="boton boton--adaptable" type="submit" id="boton-hora">Guardar hora</button>
    </form>
  `;

  contenedor.querySelector('header p').textContent = 'Para «' + tarea.titulo + '»';

  const formulario = contenedor.querySelector('#formulario-hora');
  const boton = contenedor.querySelector('#boton-hora');
  const aviso = contenedor.querySelector('#aviso-hora');
  let guardando = false;

  formulario.addEventListener('submit', async function (event) {
    event.preventDefault();

    const elegida = new FormData(formulario).get('hora');
    if (!elegida) {
      return;
    }

    if (guardando) {
      return;
    }
    guardando = true;
    boton.disabled = true;
    boton.textContent = 'Guardando…';

    try {
      await actualizar('tareas', id, { hora: elegida });
      enrutador.navegar('#/tarea/' + id + '/editar');
    } catch (error) {
      aviso.textContent = mensajeDeError(error, 'guardar la hora');
      aviso.hidden = false;
      aviso.classList.add('aviso--error');
    } finally {
      guardando = false;
      boton.disabled = false;
      boton.textContent = 'Guardar hora';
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
