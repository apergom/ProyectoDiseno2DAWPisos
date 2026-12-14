import { obtenerTodos, obtenerPorId } from '../almacen.js';
import { avatarDe, tarjetaDeSemana, venceDeTareas, tareasDePersona, escapar, mensajeDeError, pintarCargando, pintarError } from '../ui.js';
import { calcularEdad } from '../validacion.js';

let activo = false;

export default {
  titulo: 'Perfil de miembro',
  montar(contenedor, parametros) {
    activo = true;
    cargar(contenedor, Number(parametros.id));
  },

  desmontar() {
    activo = false;
  }
};

async function cargar(contenedor, id) {
  pintarCargando(contenedor, 'Cargando el perfil…');

  try {
    const resultados = await Promise.all([
      obtenerPorId('usuarios', id),
      obtenerTodos('tareas')
    ]);

    if (!activo) {
      return;
    }

    const miembro = resultados[0];
    if (!miembro) {
      pintarNoEncontrado(contenedor);
      return;
    }

    pintarPerfil(contenedor, miembro, tareasDePersona(resultados[1], miembro));
  } catch (error) {
    if (!activo) {
      return;
    }
    pintarError(contenedor, mensajeDeError(error, 'cargar el perfil'), function () {
      cargar(contenedor, id);
    });
  }
}

function pintarPerfil(contenedor, miembro, tareas) {
  document.title = (miembro.nombre || miembro.usuario) + ' · Planificador';

  contenedor.innerHTML = `
    <a class="icono-boton" href="#/grupo" aria-label="Volver"><svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg></a>
    ${avatarDe(miembro, true)}
    <header class="stack stack--apretada">
      <h1>${escapar(miembro.nombre || miembro.usuario)}</h1>
      <p class="suave">@${escapar(miembro.usuario)}${miembro.fechaNacimiento ? ' · ' + calcularEdad(miembro.fechaNacimiento) + ' años' : ''}</p>
    </header>
    ${tarjetaDeSemana(tareas)}
    ${venceDeTareas(tareas)}
  `;
}

function pintarNoEncontrado(contenedor) {
  document.title = 'Perfil no encontrado · Planificador';

  contenedor.innerHTML = `
    <h1>Perfil no encontrado</h1>
    <p class="nota">No existe ninguna cuenta con ese identificador.</p>
    <a class="boton" href="#/grupo">Volver al grupo</a>
  `;
}
