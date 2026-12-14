import { obtenerTodos, obtenerPorId, crear, actualizar, borrar } from '../almacen.js';
import { avatarDe, escapar, mensajeDeError, pintarCargando, pintarError } from '../ui.js';
import { obtenerSesion, cerrarSesion, entrarAlPiso, guardarPisoEnSesion } from '../sesion.js';
import { enrutador } from '../enrutador.js';

let activo = false;
let enviando = false;

export default {
  titulo: 'Invitaciones',
  montar(contenedor) {
    activo = true;
    contenedor.className = 'acceso';
    cargar(contenedor);
  },

  desmontar() {
    activo = false;
    enviando = false;
  }
};

async function cargar(contenedor) {
  pintarCargando(contenedor, 'Cargando invitaciones…');

  try {
    const sesion = obtenerSesion();
    const cuenta = await obtenerPorId('usuarios', sesion.usuarioId);

    if (!activo) {
      return;
    }
    if (!cuenta) {
      enrutador.navegar('#/login');
      return;
    }

    const resultados = await Promise.all([
      obtenerTodos('invitaciones'),
      obtenerTodos('usuarios'),
      cuenta.grupoId ? obtenerPorId('grupos', cuenta.grupoId) : Promise.resolve(null)
    ]);

    if (!activo) {
      return;
    }

    montarVista(contenedor, cuenta, resultados[0], resultados[1], resultados[2]);
  } catch (error) {
    if (!activo) {
      return;
    }
    pintarError(contenedor, mensajeDeError(error, 'cargar las invitaciones'), function () {
      cargar(contenedor);
    });
  }
}

function montarVista(contenedor, cuenta, invitaciones, usuarios, grupo) {
  const recibidas = invitaciones.filter((invitacion) =>
    Number(invitacion.paraUsuario) === Number(cuenta.id) && invitacion.estado === 'pendiente');
  const enviadas = invitaciones.filter((invitacion) =>
    Number(invitacion.deUsuario) === Number(cuenta.id) && invitacion.estado === 'pendiente');

  const resumen = recibidas.length === 0
    ? 'No tienes invitaciones pendientes'
    : recibidas.length === 1
      ? 'Tienes 1 invitación pendiente'
      : 'Tienes ' + recibidas.length + ' invitaciones pendientes';

  contenedor.innerHTML = `
    <header class="stack stack--apretada">
      <h1>Invitaciones</h1>
      <p class="suave">${resumen}</p>
    </header>
    <ul class="stack" role="list" id="recibidas">
      ${recibidas.map(entradaDeInvitacion).join('')}
    </ul>
    ${bloqueDeEnvio(grupo, enviadas)}
    <a class="boton boton--ancho" href="#/grupo/crear">Crear un grupo</a>
    <a class="enlace" href="#/" data-accion="cerrar-sesion">Cerrar sesión</a>
    <p class="aviso" id="aviso-invitaciones" hidden></p>
  `;

  engancharEventos(contenedor, cuenta, invitaciones, usuarios, grupo);
}

function entradaDeInvitacion(invitacion) {
  return `
    <li class="tarjeta tarjeta--columna">
      <header class="cluster">
        ${avatarDe({ nombre: invitacion.deNombre, foto: invitacion.deFoto })}
        <p>${escapar(invitacion.deNombre)}</p>
      </header>
      <p>te invita a «${escapar(invitacion.grupoNombre)}»</p>
      <footer class="grid grid--pareja">
        <button class="boton boton--ancho" type="button" data-accion="aceptar" data-id="${invitacion.id}">Aceptar</button>
        <button class="boton boton--secundario boton--ancho" type="button" data-accion="rechazar" data-id="${invitacion.id}">Rechazar</button>
      </footer>
    </li>`;
}

function bloqueDeEnvio(grupo, enviadas) {
  if (!grupo) {
    return `
      <section class="stack">
        <h2>Invitar a una persona</h2>
        <p class="nota">Crea un piso para invitar a otras personas.</p>
      </section>`;
  }

  const pendientes = enviadas.length === 0
    ? '<li class="nota">Todavía no has invitado a nadie.</li>'
    : enviadas.map((invitacion) => `
        <li class="cluster cluster--separada">${escapar(invitacion.paraNombre)}<data class="chip chip--pendiente" value="pendiente">Pendiente</data></li>`).join('');

  return `
    <section class="stack">
      <h2>Tu código de invitación</h2>
      <p class="nota"><strong>${escapar(grupo.codigo)}</strong></p>
      <section class="cluster cluster--inicio" aria-label="Invitar a una persona">
        <figure class="campo campo--crecer">
          <label class="campo__etiqueta" for="invitar">Invitar por nombre de usuario</label>
          <input class="campo__control" type="text" id="invitar" placeholder="Ej. marta_g">
        </figure>
        <button class="boton" type="button" id="boton-invitar">Invitar</button>
      </section>
      <p class="etiqueta">Pendiente de aceptar:</p>
      <ul class="stack" role="list" id="enviadas">
        ${pendientes}
      </ul>
    </section>`;
}

function engancharEventos(contenedor, cuenta, invitaciones, usuarios, grupo) {
  const aviso = contenedor.querySelector('#aviso-invitaciones');

  function mostrarAviso(texto, esError) {
    aviso.textContent = texto;
    aviso.hidden = false;
    aviso.classList.toggle('aviso--error', esError === true);
  }

  contenedor.onclick = async function (event) {
    const enlaceSalir = event.target.closest('[data-accion="cerrar-sesion"]');
    if (enlaceSalir) {
      event.preventDefault();
      cerrarSesion();
      enrutador.refrescar();
      enrutador.navegar('#/');
      return;
    }

    const boton = event.target.closest('button[data-accion]');
    if (!boton || enviando) {
      return;
    }

    const invitacion = invitaciones.find((elemento) => Number(elemento.id) === Number(boton.dataset.id));
    if (!invitacion) {
      return;
    }

    enviando = true;
    boton.disabled = true;

    try {
      if (boton.dataset.accion === 'aceptar') {
        await actualizar('usuarios', cuenta.id, {
          grupoId: invitacion.grupoId,
          actualizadoEl: new Date().toISOString()
        });
        guardarPisoEnSesion(invitacion.grupoId);
        entrarAlPiso('grupo');
        await borrar('invitaciones', invitacion.id);
        enrutador.navegar('#/grupo');
        return;
      }

      await borrar('invitaciones', invitacion.id);
      await cargar(contenedor);
    } catch (error) {
      mostrarAviso(mensajeDeError(error, 'actualizar la invitación'), true);
    } finally {
      enviando = false;
      boton.disabled = false;
    }
  };

  const botonInvitar = contenedor.querySelector('#boton-invitar');
  if (!botonInvitar) {
    return;
  }

  botonInvitar.addEventListener('click', async function () {
    if (enviando) {
      return;
    }

    const campo = contenedor.querySelector('#invitar');
    const texto = campo.value.trim().toLowerCase();
    const destino = usuarios.find((usuario) => usuario.usuario.toLowerCase() === texto);

    if (!texto) {
      mostrarAviso('Escribe el nombre de usuario de la persona.', true);
      return;
    }
    if (!destino) {
      mostrarAviso('No hay ninguna cuenta con ese nombre de usuario.', true);
      return;
    }
    if (Number(destino.id) === Number(cuenta.id)) {
      mostrarAviso('No puedes invitarte a ti mismo.', true);
      return;
    }
    if (destino.grupoId) {
      mostrarAviso('Esa persona ya forma parte de un piso.', true);
      return;
    }
    if (invitaciones.some((elemento) =>
      Number(elemento.paraUsuario) === Number(destino.id) && elemento.estado === 'pendiente')) {
      mostrarAviso('Esa persona ya tiene una invitación pendiente.', true);
      return;
    }

    enviando = true;
    botonInvitar.disabled = true;

    try {
      await crear('invitaciones', {
        deUsuario: cuenta.id,
        deNombre: cuenta.nombre || cuenta.usuario,
        deFoto: cuenta.foto || null,
        paraUsuario: destino.id,
        paraNombre: destino.nombre || destino.usuario,
        grupoId: cuenta.grupoId,
        grupoNombre: grupo.nombre,
        estado: 'pendiente',
        creadoEl: new Date().toISOString()
      });
      campo.value = '';
      await cargar(contenedor);
    } catch (error) {
      mostrarAviso(mensajeDeError(error, 'enviar la invitación'), true);
    } finally {
      enviando = false;
      botonInvitar.disabled = false;
    }
  });
}
