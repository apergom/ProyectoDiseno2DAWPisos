import { obtenerTodos, obtenerPorId, reemplazar } from '../almacen.js';
import { obtenerSesion, entrarAlPiso, cerrarSesion, guardarPisoEnSesion } from '../sesion.js';
import { avatarDe, tarjetaDeSemana, venceDeTareas, tareasDePersona, escapar, mensajeDeError, pintarCargando, pintarError } from '../ui.js';
import { calcularEdad } from '../validacion.js';
import { enrutador } from '../enrutador.js';

let activo = false;

export default {
  titulo: 'Grupo',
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
    if (!cuenta) {
      cerrarSesion();
      enrutador.navegar('#/login');
      return;
    }
    if (!cuenta.grupoId) {
      enrutador.navegar('#/grupo/crear');
      return;
    }

    const parametros = new URLSearchParams();
    parametros.set('grupoId', String(cuenta.grupoId));

    const resultados = await Promise.all([
      obtenerPorId('grupos', cuenta.grupoId),
      obtenerTodos('usuarios', parametros),
      obtenerTodos('tareas')
    ]);

    if (!activo) {
      return;
    }

    const grupo = resultados[0];
    if (!grupo) {
      await perderPiso(cuenta);
      enrutador.navegar('#/grupo/crear');
      return;
    }

    pintarGrupo(contenedor, cuenta, grupo, resultados[1], resultados[2]);
  } catch (error) {
    if (!activo) {
      return;
    }
    pintarError(contenedor, mensajeDeError(error, 'cargar tu piso'), function () {
      cargar(contenedor);
    });
  }
}

async function perderPiso(cuenta) {
  const sinPiso = { ...cuenta };
  delete sinPiso.grupoId;
  await reemplazar('usuarios', cuenta.id, sinPiso);
  guardarPisoEnSesion(null);
}

function pintarGrupo(contenedor, cuenta, grupo, miembros, tareas) {
  const miembrosHtml = miembros.map(function (miembro) {
    const tareasDe = tareasDePersona(tareas, miembro);
    const etiquetas = [];
    if (Number(miembro.id) === Number(cuenta.id)) {
      etiquetas.push('tú');
    }
    if (Number(miembro.id) === Number(grupo.creadoPor)) {
      etiquetas.push('creador');
    }

    return `
      <li>
        <a class="miembro" href="#miembro-${miembro.id}">
          ${avatarDe(miembro)}
          <p>${escapar(miembro.nombre || miembro.usuario)}${etiquetas.length ? ' (' + etiquetas.join(', ') + ')' : ''}<br><small class="nota">@${escapar(miembro.usuario)}</small></p>
        </a>
        ${dialogoDe(miembro, tareasDe)}
      </li>`;
  }).join('');

  contenedor.innerHTML = `
    <h1>Ver perfiles</h1>
    <p class="nota">${escapar(grupo.nombre)} · ${miembros.length === 1 ? '1 persona en el piso' : miembros.length + ' personas en el piso'} · Código de invitación: <strong>${escapar(grupo.codigo)}</strong></p>
    <p class="cluster">
      <button class="boton boton--secundario" type="button" data-modo="grupo">Tareas del piso</button>
      <button class="boton boton--secundario" type="button" data-modo="personal">Mis tareas</button>
    </p>
    <ul class="stack stack--media" role="list">
      ${miembrosHtml}
    </ul>
    <p><a class="enlace" href="#/grupo/salir">Salir del grupo</a></p>
    <p><a class="enlace" href="#/grupo/invitar">Invitaciones</a></p>
  `;

  engancharEventos(contenedor);
}

function dialogoDe(miembro, tareasDe) {
  return `
    <dialog class="dialogo" id="miembro-${miembro.id}" aria-labelledby="miembro-${miembro.id}-t">
      ${avatarDe(miembro, true)}
      <h2 id="miembro-${miembro.id}-t">${escapar(miembro.nombre || miembro.usuario)}</h2>
      <p class="suave">@${escapar(miembro.usuario)}${miembro.fechaNacimiento ? ' · ' + calcularEdad(miembro.fechaNacimiento) + ' años' : ''}</p>
      ${tarjetaDeSemana(tareasDe)}
      ${venceDeTareas(tareasDe)}
      <p class="dialogo__acciones">
        <a class="boton boton--secundario" href="#/perfil/${miembro.id}">Ver perfil completo</a>
        <a class="boton" href="#cerrar" data-cerrar>Cerrar</a>
      </p>
    </dialog>`;
}

function engancharEventos(contenedor) {
  contenedor.onclick = async function (event) {
    const miembro = event.target.closest('a.miembro');
    if (miembro) {
      event.preventDefault();
      const dialogo = document.getElementById(miembro.getAttribute('href').slice(1));
      dialogo.showModal();
      return;
    }

    const cerrar = event.target.closest('[data-cerrar]');
    if (cerrar) {
      event.preventDefault();
      cerrar.closest('dialog').close();
      return;
    }

    const modo = event.target.closest('button[data-modo]');
    if (modo) {
      entrarAlPiso(modo.dataset.modo);
      enrutador.navegar('#/panel');
    }
  };
}
