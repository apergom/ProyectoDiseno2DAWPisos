import { obtenerTodos } from '../almacen.js';
import { validarNombreUsuario, validarEmail } from '../validacion.js';
import { prepararFormulario } from '../formulario.js';
import { iniciarSesion, entrarAlPiso } from '../sesion.js';
import { mensajeDeError } from '../ui.js';
import { enrutador } from '../enrutador.js';

export default {
  titulo: 'Iniciar sesión',
  montar(contenedor) {
    contenedor.className = 'acceso';
    contenedor.innerHTML = `
      <form class="stack" novalidate>
        <header class="stack stack--apretada">
          <h1>Iniciar sesión</h1>
          <p class="suave">Tu cuenta de Planificador</p>
        </header>
        <figure class="campo">
          <label class="campo__etiqueta" for="usuario">Nombre de usuario</label>
          <input class="campo__control" type="text" id="usuario" name="usuario" required autocomplete="username" aria-describedby="usuario-msg">
          <p class="campo__error" id="usuario-msg" data-error-para="usuario" hidden></p>
        </figure>
        <figure class="campo">
          <label class="campo__etiqueta" for="email">Correo electrónico</label>
          <input class="campo__control" type="email" id="email" name="email" required autocomplete="email" aria-describedby="email-msg">
          <p class="campo__error" id="email-msg" data-error-para="email" hidden></p>
        </figure>
        <button class="boton boton--ancho" type="submit" id="boton-login">Entrar</button>
        <p class="aviso" id="error-login" hidden></p>
        <p class="nota" id="nota-sin-cuentas" hidden>Todavía no hay ninguna cuenta en el piso. <a class="enlace" href="#/registro">Crea la primera</a>.</p>
        <p class="nota" id="nota-entrado" hidden></p>
        <p class="cluster" id="acceso" hidden>
          <button class="boton boton--secundario" type="button" data-modo="grupo">Tareas del piso</button>
          <button class="boton boton--secundario" type="button" data-modo="personal">Mis tareas</button>
        </p>
        <a class="enlace" href="#/registro">Crear una cuenta nueva</a>
      </form>
    `;

    const formulario = contenedor.querySelector('form');
    const aviso = contenedor.querySelector('#error-login');
    const boton = contenedor.querySelector('#boton-login');
    const notaSinCuentas = contenedor.querySelector('#nota-sin-cuentas');
    const notaEntrado = contenedor.querySelector('#nota-entrado');
    const acceso = contenedor.querySelector('#acceso');

    mostrarCuentas();

    acceso.addEventListener('click', function (event) {
      const elegido = event.target.closest('button[data-modo]');
      if (!elegido) {
        return;
      }
      entrarAlPiso(elegido.dataset.modo);
      enrutador.navegar(enrutador.consumirDestino() || '#/panel');
    });

    async function mostrarCuentas() {
      try {
        const usuarios = await obtenerTodos('usuarios');
        notaSinCuentas.hidden = usuarios.length !== 0;
      } catch {
        notaSinCuentas.hidden = true;
      }
    }

    function mostrarAviso(texto, esError) {
      aviso.textContent = texto;
      aviso.hidden = false;
      aviso.classList.toggle('aviso--error', esError === true);
    }

    function ocultarAviso() {
      aviso.textContent = '';
      aviso.hidden = true;
      notaEntrado.hidden = true;
      acceso.hidden = true;
    }

    async function entrar(datos) {
      boton.disabled = true;
      boton.textContent = 'Comprobando…';

      try {
        const parametros = new URLSearchParams();
        parametros.set('usuario', datos.usuario);
        parametros.set('email', datos.email);

        const usuarios = await obtenerTodos('usuarios', parametros);

        if (usuarios.length === 0) {
          mostrarAviso('No hay ninguna cuenta con ese nombre de usuario y ese correo.', true);
          return;
        }

        const usuario = usuarios[0];
        iniciarSesion(usuario);
        enrutador.refrescar();

        mostrarAviso('Hola, ' + usuario.usuario + '. Ya tienes la sesión iniciada.', false);
        control.limpiar();
        notaEntrado.textContent = 'Elige con qué tareas quieres entrar:';
        notaEntrado.hidden = false;
        acceso.hidden = false;
      } catch (error) {
        mostrarAviso(mensajeDeError(error, 'comprobar el acceso'), true);
      } finally {
        boton.disabled = false;
        boton.textContent = 'Entrar';
      }
    }

    const control = prepararFormulario(formulario, { usuario: validarNombreUsuario, email: validarEmail }, entrar);
    formulario.addEventListener('input', ocultarAviso);
  }
};
