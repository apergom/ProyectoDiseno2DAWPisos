import { obtenerPorId, reemplazar } from '../almacen.js';
import { mensajeDeError, pintarCargando, pintarError, escapar } from '../ui.js';
import { obtenerSesion, guardarPisoEnSesion } from '../sesion.js';
import { enrutador } from '../enrutador.js';

let activo = false;

export default {
  titulo: 'Salir del grupo',
  montar(contenedor) {
    activo = true;
    cargar(contenedor);
  },

  desmontar() {
    activo = false;
  }
};

async function cargar(contenedor) {
  pintarCargando(contenedor, 'Cargando el piso…');

  try {
    const sesion = obtenerSesion();
    const cuenta = await obtenerPorId('usuarios', sesion.usuarioId);

    if (!activo) {
      return;
    }
    if (!cuenta || !cuenta.grupoId) {
      enrutador.navegar('#/grupo/crear');
      return;
    }

    const grupo = await obtenerPorId('grupos', cuenta.grupoId);

    if (!activo) {
      return;
    }

    montarConfirmacion(contenedor, cuenta, grupo);
  } catch (error) {
    if (!activo) {
      return;
    }
    pintarError(contenedor, mensajeDeError(error, 'cargar tu piso'), function () {
      cargar(contenedor);
    });
  }
}

function montarConfirmacion(contenedor, cuenta, grupo) {
  contenedor.innerHTML = `
    <a class="icono-boton" href="#/grupo" aria-label="Volver"><svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg></a>
    <header class="stack stack--apretada">
      <h1>Salir del grupo</h1>
      <p class="suave">${grupo ? escapar(grupo.nombre) : ''}</p>
    </header>
    <p class="aviso aviso--error" role="alert"><strong>Esta acción no se puede deshacer.</strong> Perderás las tareas, el calendario y el chat del piso.</p>
    <form class="stack" id="formulario-salir">
      <p class="aviso" id="aviso-salir" hidden></p>
      <button class="boton boton--adaptable" type="submit" id="boton-salir">Salir del grupo</button>
      <a class="enlace" href="#/grupo">Cancelar</a>
    </form>
  `;

  const formulario = contenedor.querySelector('#formulario-salir');
  const boton = contenedor.querySelector('#boton-salir');
  const aviso = contenedor.querySelector('#aviso-salir');
  let saliendo = false;

  formulario.addEventListener('submit', async function (event) {
    event.preventDefault();

    if (saliendo) {
      return;
    }
    saliendo = true;
    boton.disabled = true;
    boton.textContent = 'Saliendo…';

    try {
      const sinPiso = { ...cuenta };
      delete sinPiso.grupoId;

      await reemplazar('usuarios', cuenta.id, sinPiso);
      guardarPisoEnSesion(null);
      enrutador.navegar('#/grupo/invitar');
    } catch (error) {
      aviso.textContent = mensajeDeError(error, 'salir del piso');
      aviso.hidden = false;
      aviso.classList.add('aviso--error');
    } finally {
      saliendo = false;
      boton.disabled = false;
      boton.textContent = 'Salir del grupo';
    }
  });
}
