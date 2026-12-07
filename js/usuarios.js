// Registro y listado de usuarios del piso.
// El mismo formulario crea y edita; la contraseña se guarda solo como hash.
// Los datos llegan de la API: se piden con await y se actualiza una copia
// local (usuarios) que es la que consultan los validadores de unicidad.

import { obtenerTodos, obtenerPorId, crear, reemplazar, borrar } from './almacen.js';
import {
  validarNombreUsuario,
  validarEmail,
  validarContrasena,
  validarRepeticion,
  validarFechaNacimiento,
  validarCondiciones,
  calcularEdad
} from './validacion.js';
import { prepararFormulario } from './formulario.js';
import { hashContrasena } from './contrasena.js';
import { escapar, pintarCargando, pintarError, mensajeDeError } from './ui.js';
import { haySesion, obtenerSesion, cerrarSesion, pintarCabecera } from './sesion.js';

// Copia de los usuarios leídos del servidor; la usan los validadores,
// que son funciones síncronas y no pueden esperar a un fetch.
let usuarios = [];

const formulario = document.getElementById('formulario-usuario');

if (formulario) {
  iniciarRegistro();
}

function iniciarRegistro() {
  const lista = document.getElementById('listado-usuarios');
  const resumen = document.getElementById('resumen-usuarios');
  const titulo = document.getElementById('titulo-registro');
  const subtitulo = document.getElementById('subtitulo-registro');
  const aviso = document.getElementById('aviso-usuarios');
  const notaSesion = document.getElementById('nota-sesion-usuarios');
  const botonGuardar = document.getElementById('boton-guardar');
  const botonCancelar = document.getElementById('cancelar-edicion');
  const notaEdicion = document.getElementById('nota-edicion');
  const idOculto = formulario.elements.id;
  const campoUsuario = formulario.elements.usuario;
  const campoEmail = formulario.elements.email;
  const campoContrasena = formulario.elements.contrasena;
  const campoRepeticion = formulario.elements.repeticion;
  const campoFecha = formulario.elements.fechaNacimiento;
  const campoCondiciones = formulario.elements.condiciones;

  // La fecha máxima es hoy: no se puede nacer en el futuro.
  campoFecha.max = fechaDeHoy();

  function fechaDeHoy() {
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return hoy.getFullYear() + '-' + mes + '-' + dia;
  }

  function formatearFecha(iso) {
    if (!iso) {
      return 'sin fecha';
    }
    const partes = iso.split('-');
    if (partes.length !== 3) {
      return iso;
    }
    return partes[2] + '/' + partes[1] + '/' + partes[0];
  }

  function mostrarAviso(texto, esError) {
    aviso.textContent = texto;
    aviso.hidden = false;
    aviso.classList.toggle('aviso--error', esError === true);
  }

  // Editar y borrar cuentas solo con sesión iniciada.
  function conPermisos() {
    return haySesion();
  }

  function reflejarPermisos() {
    if (!notaSesion) {
      return;
    }
    notaSesion.hidden = conPermisos();
  }

  // Nombre de usuario único (sin contar el que se está editando).
  function validarUsuarioUnico(valor, campo) {
    const mensaje = validarNombreUsuario(valor, campo);
    if (mensaje) {
      return mensaje;
    }

    const idActual = Number(idOculto.value);

    for (const usuario of usuarios) {
      if (Number(usuario.id) !== idActual && usuario.usuario.toLowerCase() === valor.trim().toLowerCase()) {
        return 'Ese nombre de usuario ya está en uso.';
      }
    }
    return null;
  }

  // Correo único (sin contar el que se está editando).
  function validarEmailUnico(valor) {
    const mensaje = validarEmail(valor);
    if (mensaje) {
      return mensaje;
    }

    const idActual = Number(idOculto.value);

    for (const usuario of usuarios) {
      if (Number(usuario.id) !== idActual && usuario.email.toLowerCase() === valor.trim().toLowerCase()) {
        return 'Ya hay una cuenta con ese correo.';
      }
    }
    return null;
  }

  const validadores = {
    usuario: validarUsuarioUnico,
    email: validarEmailUnico,
    contrasena: validarContrasena,
    repeticion: validarRepeticion,
    fechaNacimiento: validarFechaNacimiento,
    condiciones: validarCondiciones
  };

  const control = prepararFormulario(formulario, validadores, guardarUsuario);

  async function guardarUsuario(datos) {
    const id = Number(idOculto.value);
    const ahora = new Date().toISOString();

    const cambios = {
      usuario: datos.usuario,
      email: datos.email,
      fechaNacimiento: datos.fechaNacimiento,
      condiciones: datos.condiciones,
      actualizadoEl: ahora
    };

    // La contraseña nunca se guarda tal cual: solo su hash.
    if (datos.contrasena) {
      try {
        cambios.contrasenaHash = await hashContrasena(datos.contrasena);
      } catch {
        mostrarAviso('No se ha podido procesar la contraseña. Inténtalo de nuevo.', true);
        return;
      }
    }

    try {
      if (id) {
        // PUT: sustituye el registro entero, así que antes se lee el que hay
        // y se le enciman los cambios (grupoId, creadoEl, hash… no se pierden).
        const previo = await obtenerPorId('usuarios', id);
        if (!previo) {
          mostrarAviso('Esa cuenta ya no existe en el servidor.', true);
          return;
        }

        const actualizado = await reemplazar('usuarios', id, { ...previo, ...cambios });
        guardarEnCopia(actualizado);
        mostrarAviso('Usuario actualizado. La contraseña se guarda como hash, nunca como texto.', false);
      } else {
        cambios.creadoEl = ahora;
        const creado = await crear('usuarios', cambios);
        usuarios.push(creado);
        mostrarAviso('Usuario creado. La contraseña se guarda como hash, nunca como texto.', false);
      }
    } catch (error) {
      // Se conserva lo escrito en el formulario y se avisa del fallo.
      mostrarAviso(mensajeDeError(error, 'guardar el usuario'), true);
      return;
    }

    salirDeEdicion();
    control.limpiar();
    pintarUsuarios();
  }

  function guardarEnCopia(actualizado) {
    const posicion = usuarios.findIndex(function (usuario) {
      return Number(usuario.id) === Number(actualizado.id);
    });
    if (posicion === -1) {
      usuarios.push(actualizado);
    } else {
      usuarios[posicion] = actualizado;
    }
  }

  // Rellena el formulario con los datos del usuario elegido.
  function cargarUsuario(id) {
    const usuario = usuarios.find(function (elemento) {
      return Number(elemento.id) === Number(id);
    });

    if (!usuario) {
      mostrarAviso('No se ha encontrado la cuenta en los datos cargados.', true);
      return;
    }

    idOculto.value = usuario.id;
    campoUsuario.value = usuario.usuario;
    campoEmail.value = usuario.email;
    campoFecha.value = usuario.fechaNacimiento;
    campoCondiciones.checked = usuario.condiciones === true;
    campoContrasena.value = '';
    campoRepeticion.value = '';

    titulo.textContent = 'Editar usuario';
    subtitulo.textContent = 'Modifica los datos de la cuenta. Puedes dejar las contraseñas vacías para no cambiarla.';

    // Al editar, las contraseñas son opcionales: se guarda solo un hash.
    campoContrasena.required = false;
    campoRepeticion.required = false;

    notaEdicion.textContent = 'Opcional: rellena las dos contraseñas solo si quieres cambiarla. Se guarda un hash, nunca el texto.';
    notaEdicion.hidden = false;
    botonGuardar.textContent = 'Guardar cambios';
    botonCancelar.hidden = false;
    control.limpiarErrores();
    aviso.hidden = true;

    formulario.scrollIntoView({ behavior: 'smooth', block: 'start' });
    campoUsuario.focus({ preventScroll: true });
  }

  // Vuelve al modo de alta.
  function salirDeEdicion() {
    idOculto.value = '';
    titulo.textContent = 'Crear cuenta';
    subtitulo.textContent = 'Crea tu cuenta para tu piso. Después podrás editar estos datos desde la lista.';
    campoContrasena.required = true;
    campoRepeticion.required = true;

    notaEdicion.hidden = true;
    botonGuardar.textContent = 'Crear usuario';
    botonCancelar.hidden = true;
  }

  function pintarUsuarios() {
    reflejarPermisos();

    if (usuarios.length === 0) {
      resumen.textContent = 'Todavía no hay ninguna cuenta.';
      lista.innerHTML = '<li class="vacia">Crea la primera cuenta con el formulario de arriba.</li>';
      return;
    }

    resumen.textContent = usuarios.length === 1
      ? '1 usuario registrado'
      : usuarios.length + ' usuarios registrados';

    const permisos = conPermisos();
    let html = '';

    for (const usuario of usuarios) {
      const edad = calcularEdad(usuario.fechaNacimiento);

      let acciones = '';
      if (permisos) {
        acciones = `
          <div class="acciones">
            <button class="boton boton--secundario" type="button" data-accion="editar" data-id="${usuario.id}">Editar</button>
            <button class="boton boton--peligro" type="button" data-accion="borrar" data-id="${usuario.id}">Borrar</button>
          </div>`;
      }

      html += `
        <li class="tarjeta tarjeta--fila">
          <div class="tarjeta__textos">
            <span class="tarjeta__titulo">${escapar(usuario.usuario)}</span>
            <span class="tarjeta__meta">${escapar(usuario.email)}</span>
            <span class="tarjeta__meta">Nacimiento: ${formatearFecha(usuario.fechaNacimiento)} · ${edad} años</span>
          </div>
          ${acciones}
        </li>`;
    }

    lista.innerHTML = html;
  }

  async function cargarUsuarios() {
    pintarCargando(lista, 'Cargando usuarios…');
    resumen.textContent = '';

    try {
      usuarios = await obtenerTodos('usuarios');
    } catch (error) {
      usuarios = [];
      pintarError(lista, mensajeDeError(error, 'cargar los usuarios'), cargarUsuarios);
      return;
    }

    pintarUsuarios();
  }

  // Delegación de eventos: un solo listener para editar y borrar.
  lista.addEventListener('click', function (event) {
    const boton = event.target.closest('button[data-accion]');
    if (!boton) {
      return;
    }

    const id = Number(boton.dataset.id);

    if (boton.dataset.accion === 'editar') {
      if (!conPermisos()) {
        mostrarAviso('Inicia sesión para editar cuentas.', true);
        return;
      }
      cargarUsuario(id);
      return;
    }

    if (boton.dataset.accion === 'borrar') {
      borrarUsuario(id);
    }
  });

  async function borrarUsuario(id) {
    // Ocultar el botón no protege nada: aquí se vuelve a comprobar.
    if (!conPermisos()) {
      mostrarAviso('Inicia sesión para borrar cuentas.', true);
      return;
    }

    const usuario = usuarios.find(function (elemento) {
      return Number(elemento.id) === Number(id);
    });
    if (!usuario) {
      return;
    }

    const seguro = confirm('¿Borrar el usuario "' + usuario.usuario + '"? No se puede deshacer.');
    if (!seguro) {
      return;
    }

    try {
      await borrar('usuarios', id);
      usuarios = usuarios.filter(function (elemento) {
        return Number(elemento.id) !== Number(id);
      });
      mostrarAviso('Usuario borrado.', false);

      const sesionActual = obtenerSesion();
      if (sesionActual && Number(sesionActual.usuarioId) === Number(id)) {
        cerrarSesion();
        pintarCabecera();
      }

      const idActual = Number(idOculto.value);
      if (idActual === id) {
        salirDeEdicion();
        control.limpiar();
      }
      pintarUsuarios();
    } catch (error) {
      mostrarAviso(mensajeDeError(error, 'borrar el usuario'), true);
    }
  }

  botonCancelar.addEventListener('click', function () {
    salirDeEdicion();
    control.limpiar();
    campoUsuario.focus();
  });

  cargarUsuarios();
}
