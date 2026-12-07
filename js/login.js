// Inicio de sesión simulado.
// No se pide contraseña: se pide al servidor solo ese usuario, filtrando por
// nombre de usuario y correo. Si la lista que vuelve está vacía, el acceso
// falla. En una app real la contraseña se comprueba en el servidor.

import { obtenerTodos } from './almacen.js';
import { validarNombreUsuario, validarEmail } from './validacion.js';
import { prepararFormulario } from './formulario.js';
import { iniciarSesion, pintarCabecera } from './sesion.js';
import { mensajeDeError } from './ui.js';

const formulario = document.getElementById('formulario-login');

if (formulario) {
  const aviso = document.getElementById('error-login');
  const boton = document.getElementById('boton-login');
  const notaSinCuentas = document.getElementById('nota-sin-cuentas');
  const notaEntrado = document.getElementById('nota-entrado');

  mostrarCuentas();

  // Comprueba si hay cuentas dadas de alta para avisar de que, si no,
  // hay que crear la primera desde Registro.
  async function mostrarCuentas() {
    if (!notaSinCuentas) {
      return;
    }
    try {
      const usuarios = await obtenerTodos('usuarios');
      notaSinCuentas.hidden = usuarios.length !== 0;
    } catch {
      // Sin servidor no se puede saber; el aviso sigue oculto.
    }
  }

  const validadores = {
    usuario: validarNombreUsuario,
    email: validarEmail
  };

  function mostrarAviso(texto, esError) {
    aviso.textContent = texto;
    aviso.hidden = false;
    aviso.classList.toggle('aviso--error', esError === true);
  }

  function ocultarAviso() {
    aviso.textContent = '';
    aviso.hidden = true;
    notaEntrado.hidden = true;
  }

  async function entrar(datos) {
    boton.disabled = true;
    boton.textContent = 'Comprobando…';

    try {
      // Los criterios viajan en la URL: /usuarios?usuario=ana&email=ana@ejemplo.com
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
      pintarCabecera(); // la cabecera cambia aquí mismo, sin recargar

      mostrarAviso('Hola, ' + usuario.usuario + '. Ya tienes la sesión iniciada.', false);
      control.limpiar();
      notaEntrado.innerHTML = 'Continúa en <a class="enlace" href="grupo.html">Acceso al piso</a> o vuelve al <a class="enlace" href="index.html">panel de tareas</a>.';
      notaEntrado.hidden = false;
    } catch (error) {
      mostrarAviso(mensajeDeError(error, 'comprobar el acceso'), true);
    } finally {
      boton.disabled = false;
      boton.textContent = 'Entrar';
    }
  }

  const control = prepararFormulario(formulario, validadores, entrar);
  formulario.addEventListener('input', ocultarAviso);
}
