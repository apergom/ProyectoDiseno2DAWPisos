import { obtenerTodos, borrar } from '../almacen.js';
import { escapar, mensajeDeError, pintarCargando, pintarError, pintarVacio } from '../ui.js';
import { haySesion } from '../sesion.js';

let activo = false;

export default {
  titulo: 'Mensajes',
  montar(contenedor) {
    activo = true;
    cargar(contenedor);
  },

  desmontar() {
    activo = false;
  }
};

async function cargar(contenedor) {
  pintarCargando(contenedor, 'Cargando mensajes…');

  try {
    const mensajes = await obtenerTodos('mensajes');

    if (!activo) {
      return;
    }

    pintarMensajes(contenedor, mensajes);
  } catch (error) {
    if (!activo) {
      return;
    }
    pintarError(contenedor, mensajeDeError(error, 'cargar los mensajes'), function () {
      cargar(contenedor);
    });
  }
}

function formatearFecha(iso) {
  const fecha = new Date(iso);
  if (!iso || isNaN(fecha.getTime())) {
    return 'sin fecha';
  }
  return fecha.toLocaleDateString('es-ES') + ' a las ' + fecha.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}

function pintarMensajes(contenedor, mensajes) {
  const conSesion = haySesion();
  const resumen = mensajes.length === 0
    ? 'Todavía no has enviado ningún mensaje.'
    : mensajes.length === 1
      ? '1 mensaje guardado'
      : mensajes.length + ' mensajes guardados';

  contenedor.innerHTML = `
    <h1>Mensajes</h1>
    <p class="suave">${resumen}</p>
    ${conSesion ? '' : '<p class="nota">Inicia sesión para borrar mensajes.</p>'}
    <ul class="stack stack--media" role="list" id="lista-mensajes"></ul>
    <p class="aviso" id="aviso-mensajes" hidden></p>
  `;

  const lista = contenedor.querySelector('#lista-mensajes');

  if (mensajes.length === 0) {
    pintarVacio(lista, 'Los mensajes del formulario de contacto aparecerán aquí.');
  } else {
    lista.innerHTML = mensajes.map((mensaje) => entradaDeMensaje(mensaje, conSesion)).join('');
  }

  engancharEventos(contenedor, mensajes);
}

function entradaDeMensaje(mensaje, conSesion) {
  const telefono = mensaje.telefono ? escapar(mensaje.telefono) : 'sin teléfono';
  const llamada = mensaje.preferenciaLlamada ? ' · prefiere que le llamen' : '';
  const accion = conSesion
    ? '<p class="cluster"><button class="boton boton--secundario" type="button" data-accion="borrar" data-id="' + mensaje.id + '">Borrar</button></p>'
    : '';

  return `
    <li class="tarjeta">
      <header class="tarjeta__cuerpo">
        <h2 class="tarjeta__titulo">${escapar(mensaje.motivo)}</h2>
        <p class="tarjeta__meta">${escapar(mensaje.nombre)} · ${escapar(mensaje.correo)} · ${telefono}${llamada}</p>
        <p class="tarjeta__meta">Enviado el ${formatearFecha(mensaje.enviadoEl)}</p>
      </header>
      <p>${escapar(mensaje.mensaje)}</p>
      ${accion}
    </li>
  `;
}

function engancharEventos(contenedor, mensajes) {
  const aviso = contenedor.querySelector('#aviso-mensajes');
  let borrando = false;

  contenedor.onclick = async function (event) {
    const boton = event.target.closest('button[data-accion="borrar"]');
    if (!boton || borrando) {
      return;
    }

    if (!haySesion()) {
      aviso.textContent = 'Inicia sesión para borrar mensajes.';
      aviso.hidden = false;
      aviso.classList.add('aviso--error');
      return;
    }

    const mensaje = mensajes.find((elemento) => Number(elemento.id) === Number(boton.dataset.id));
    if (!mensaje) {
      return;
    }

    const seguro = confirm('¿Borrar este mensaje? No se puede deshacer.');
    if (!seguro) {
      return;
    }

    borrando = true;
    boton.disabled = true;
    boton.textContent = 'Borrando…';

    try {
      await borrar('mensajes', mensaje.id);
      await cargar(contenedor);
    } catch (error) {
      aviso.textContent = mensajeDeError(error, 'borrar el mensaje');
      aviso.hidden = false;
      aviso.classList.add('aviso--error');
    } finally {
      borrando = false;
      boton.disabled = false;
      boton.textContent = 'Borrar';
    }
  };
}
