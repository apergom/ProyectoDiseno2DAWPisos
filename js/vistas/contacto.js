import { crear } from '../almacen.js';
import { mensajeDeError } from '../ui.js';
import {
  MOTIVOS,
  validarNombre,
  validarEmail,
  validarTelefono,
  validarMotivo,
  validarMensaje
} from '../validacion.js';
import { prepararFormulario, enlazarContador } from '../formulario.js';

const NOMBRE_COOKIE = 'planificador_contacto';
const DIAS_COOKIE = 30;

let activo = false;

export default {
  titulo: 'Contacto',
  montar(contenedor) {
    activo = true;
    pintarFormulario(contenedor);
    iniciarContacto(contenedor);
  },

  desmontar() {
    activo = false;
  }
};

function pintarFormulario(contenedor) {
  const motivos = MOTIVOS.map((motivo) => '<option value="' + motivo + '">' + motivo + '</option>').join('');

  contenedor.innerHTML = `
    <h1>Contacto</h1>
    <p class="suave">Cuéntanos qué necesitas y te responderemos por correo.</p>
    <form class="stack" id="formulario-contacto" novalidate>
      <figure class="campo">
        <label class="campo__etiqueta" for="nombre">Nombre</label>
        <input class="campo__control" type="text" id="nombre" name="nombre" required maxlength="40" autocomplete="name" aria-describedby="nombre-msg">
        <p class="campo__error" id="nombre-msg" data-error-para="nombre" hidden></p>
      </figure>
      <figure class="campo">
        <label class="campo__etiqueta" for="correo">Correo electrónico</label>
        <input class="campo__control" type="email" id="correo" name="correo" required autocomplete="email" aria-describedby="correo-msg">
        <p class="campo__error" id="correo-msg" data-error-para="correo" hidden></p>
      </figure>
      <figure class="campo">
        <label class="campo__etiqueta" for="telefono">Teléfono</label>
        <input class="campo__control" type="tel" id="telefono" name="telefono" autocomplete="tel" aria-describedby="telefono-msg">
        <p class="campo__error" id="telefono-msg" data-error-para="telefono" hidden></p>
      </figure>
      <p class="cluster">
        <label class="casilla-marco"><input class="casilla" type="checkbox" name="preferenciaLlamada" id="preferenciaLlamada" aria-labelledby="preferencia-texto"></label>
        <span id="preferencia-texto">Prefiero que me llamen</span>
      </p>
      <figure class="desplegable">
        <label class="desplegable__etiqueta" for="motivo">Motivo</label>
        <select class="desplegable__control" id="motivo" name="motivo" required aria-describedby="motivo-msg">
          <option value="">Elige el motivo del mensaje</option>
          ${motivos}
        </select>
        <p class="desplegable__error" id="motivo-msg" data-error-para="motivo" hidden></p>
      </figure>
      <figure class="campo">
        <label class="campo__etiqueta" for="mensaje">Mensaje</label>
        <textarea class="campo__control" id="mensaje" name="mensaje" rows="5" required minlength="20" maxlength="500" aria-describedby="mensaje-msg"></textarea>
        <p class="campo__ayuda" data-contador-para="mensaje"></p>
        <p class="campo__error" id="mensaje-msg" data-error-para="mensaje" hidden></p>
      </figure>
      <p class="nota" id="nota-cookie" hidden>Hemos recordado tu nombre y tu correo de la última vez.</p>
      <p class="aviso" id="aviso-contacto" hidden></p>
      <button class="boton boton--adaptable" type="submit" id="boton-contacto">Enviar mensaje</button>
    </form>
  `;
}

function iniciarContacto(contenedor) {
  const formulario = contenedor.querySelector('#formulario-contacto');
  const campoNombre = formulario.elements.nombre;
  const campoCorreo = formulario.elements.correo;
  const campoTelefono = formulario.elements.telefono;
  const preferencia = formulario.elements.preferenciaLlamada;
  const campoMensaje = formulario.elements.mensaje;
  const aviso = contenedor.querySelector('#aviso-contacto');
  const notaCookie = contenedor.querySelector('#nota-cookie');
  const boton = contenedor.querySelector('#boton-contacto');
  const actualizarContador = enlazarContador(campoMensaje);

  const recuerdo = leerCookie();
  if (recuerdo) {
    campoNombre.value = recuerdo.nombre;
    campoCorreo.value = recuerdo.correo;
    notaCookie.hidden = false;
  }

  preferencia.addEventListener('change', function () {
    campoTelefono.required = preferencia.checked;
  });

  let enviando = false;

  const control = prepararFormulario(formulario, {
    nombre: validarNombre,
    correo: validarEmail,
    telefono: validarTelefono,
    preferenciaLlamada: function () {
      return null;
    },
    motivo: validarMotivo,
    mensaje: validarMensaje
  }, async function (datos) {
    if (enviando) {
      return;
    }
    enviando = true;
    boton.disabled = true;
    boton.textContent = 'Enviando…';

    try {
      await crear('mensajes', {
        nombre: datos.nombre,
        correo: datos.correo,
        telefono: datos.telefono,
        preferenciaLlamada: datos.preferenciaLlamada === true,
        motivo: datos.motivo,
        mensaje: datos.mensaje,
        enviadoEl: new Date().toISOString()
      });
    } catch (error) {
      aviso.textContent = mensajeDeError(error, 'enviar el mensaje');
      aviso.hidden = false;
      aviso.classList.add('aviso--error');
      return;
    } finally {
      enviando = false;
      boton.disabled = false;
      boton.textContent = 'Enviar mensaje';
    }

    guardarCookie(datos.nombre, datos.correo);

    if (!activo) {
      return;
    }

    control.limpiar();
    actualizarContador();
    campoTelefono.required = false;

    aviso.textContent = 'Mensaje enviado. Puedes verlo en «Mensajes enviados».';
    aviso.hidden = false;
    aviso.classList.remove('aviso--error');
    campoNombre.focus();
  });

  control.limpiarErrores();
}

function guardarCookie(nombre, correo) {
  const datos = JSON.stringify({ nombre: nombre, correo: correo });
  const caducidad = new Date();
  caducidad.setDate(caducidad.getDate() + DIAS_COOKIE);

  document.cookie = NOMBRE_COOKIE + '=' + encodeURIComponent(datos)
    + '; expires=' + caducidad.toUTCString()
    + '; path=/; SameSite=Lax';
}

function leerCookie() {
  const trozos = document.cookie.split('; ');

  for (const trozo of trozos) {
    if (trozo.indexOf(NOMBRE_COOKIE + '=') !== 0) {
      continue;
    }

    try {
      const datos = JSON.parse(decodeURIComponent(trozo.slice(NOMBRE_COOKIE.length + 1)));
      if (typeof datos.nombre !== 'string' || datos.nombre === '' || typeof datos.correo !== 'string' || datos.correo === '') {
        return null;
      }
      return { nombre: datos.nombre, correo: datos.correo };
    } catch {
      return null;
    }
  }

  return null;
}
