import { obtenerTodos, crear } from '../almacen.js';
import { escapar, mensajeDeError, pintarCargando, pintarError } from '../ui.js';
import { obtenerSesion } from '../sesion.js';

let activo = false;

export default {
  titulo: 'Chat',
  montar(contenedor) {
    activo = true;
    cargar(contenedor);
  },

  desmontar() {
    activo = false;
  }
};

async function cargar(contenedor) {
  pintarCargando(contenedor, 'Cargando el chat…');

  try {
    const mensajes = await obtenerTodos('chat');

    if (!activo) {
      return;
    }

    pintarChat(contenedor, mensajes);
  } catch (error) {
    if (!activo) {
      return;
    }
    pintarError(contenedor, mensajeDeError(error, 'cargar el chat'), function () {
      cargar(contenedor);
    });
  }
}

function pintarChat(contenedor, mensajes) {
  const lista = mensajes.length === 0
    ? '<p class="nota">Todavía no hay mensajes en el chat del piso.</p>'
    : '<ul class="stack stack--media" role="list" id="lista-chat">' + mensajes.map(entradaDeChat).join('') + '</ul>';

  contenedor.innerHTML = `
    <h1>Chat</h1>
    ${lista}
    <form class="cluster cluster--inicio" id="formulario-chat">
      <figure class="campo campo--crecer">
        <label class="campo__etiqueta" for="mensaje">Mensaje</label>
        <input class="campo__control" type="text" id="mensaje" name="mensaje" maxlength="280" placeholder="Escribe un mensaje" aria-describedby="chat-msg">
        <p class="campo__error" id="chat-msg" data-error-para="mensaje" hidden></p>
      </figure>
      <p class="aviso" id="aviso-chat" hidden></p>
      <button class="boton" type="submit" id="boton-chat">Enviar</button>
    </form>
  `;

  engancharEventos(contenedor);
}

function entradaDeChat(mensaje) {
  const hora = new Date(mensaje.enviadoEl).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

  return `
    <li class="stack stack--apretada">
      <p class="etiqueta">${escapar(mensaje.autor)} <time class="nota" datetime="${escapar(mensaje.enviadoEl)}">${hora}</time></p>
      <p>${escapar(mensaje.texto)}</p>
    </li>
  `;
}

function engancharEventos(contenedor) {
  const formulario = contenedor.querySelector('#formulario-chat');
  const boton = contenedor.querySelector('#boton-chat');
  const aviso = contenedor.querySelector('#aviso-chat');
  let enviando = false;

  formulario.addEventListener('submit', async function (event) {
    event.preventDefault();

    const campo = formulario.elements.mensaje;
    const texto = campo.value.trim();

    if (texto === '') {
      aviso.textContent = 'Escribe un mensaje.';
      aviso.hidden = false;
      aviso.classList.add('aviso--error');
      campo.focus();
      return;
    }

    if (enviando) {
      return;
    }
    enviando = true;
    boton.disabled = true;
    boton.textContent = 'Enviando…';

    try {
      const sesion = obtenerSesion();
      await crear('chat', {
        usuarioId: sesion.usuarioId,
        autor: sesion.nombre || sesion.usuario,
        texto: texto,
        enviadoEl: new Date().toISOString()
      });
      campo.value = '';
      aviso.hidden = true;
      await cargar(contenedor);
    } catch (error) {
      aviso.textContent = mensajeDeError(error, 'enviar el mensaje');
      aviso.hidden = false;
      aviso.classList.add('aviso--error');
    } finally {
      enviando = false;
      boton.disabled = false;
      boton.textContent = 'Enviar';
    }
  });
}
