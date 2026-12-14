import { obtenerTodos } from '../almacen.js';
import {
  validarContrasena,
  validarRepeticion,
  validarFechaNacimiento,
  validarCondiciones,
  validarNombre,
  calcularEdad
} from '../validacion.js';
import { prepararFormulario } from '../formulario.js';
import { escapar, pintarCargando, pintarError, mensajeDeError } from '../ui.js';
import { haySesion, obtenerSesion, cerrarSesion } from '../sesion.js';
import { validadorUsuarioUnico, validadorEmailUnico, guardarCuenta, borrarCuenta } from '../usuarios.js';
import { enrutador } from '../enrutador.js';

let usuarios = [];

export default {
  titulo: 'Crear cuenta',
  montar(contenedor) {
    contenedor.innerHTML = `
      <form class="stack" id="formulario-usuario" novalidate>
        <header class="stack stack--apretada">
          <h1 id="titulo-registro">Crear cuenta</h1>
          <p class="suave" id="subtitulo-registro">Crea tu cuenta para tu piso. Después podrás editar estos datos desde la lista.</p>
        </header>
        <input type="hidden" name="id">
        <figure class="campo">
          <label class="campo__etiqueta" for="nombre">Nombre</label>
          <input class="campo__control" type="text" id="nombre" name="nombre" required maxlength="40" autocomplete="name" aria-describedby="nombre-msg">
          <p class="campo__error" id="nombre-msg" data-error-para="nombre" hidden></p>
        </figure>
        <figure class="campo">
          <label class="campo__etiqueta" for="usuario">Nombre de usuario</label>
          <input class="campo__control" type="text" id="usuario" name="usuario" required minlength="3" maxlength="20" autocomplete="username" aria-describedby="usuario-msg">
          <p class="campo__error" id="usuario-msg" data-error-para="usuario" hidden></p>
        </figure>
        <figure class="campo">
          <label class="campo__etiqueta" for="email">Correo electrónico</label>
          <input class="campo__control" type="email" id="email" name="email" required autocomplete="email" aria-describedby="email-msg">
          <p class="campo__error" id="email-msg" data-error-para="email" hidden></p>
        </figure>
        <figure class="campo">
          <label class="campo__etiqueta" for="contrasena">Contraseña</label>
          <input class="campo__control" type="password" id="contrasena" name="contrasena" required minlength="8" autocomplete="new-password" aria-describedby="contrasena-msg">
          <p class="campo__error" id="contrasena-msg" data-error-para="contrasena" hidden></p>
        </figure>
        <figure class="campo">
          <label class="campo__etiqueta" for="repeticion">Repite la contraseña</label>
          <input class="campo__control" type="password" id="repeticion" name="repeticion" required autocomplete="new-password" aria-describedby="repeticion-msg">
          <p class="campo__error" id="repeticion-msg" data-error-para="repeticion" hidden></p>
        </figure>
        <figure class="campo">
          <label class="campo__etiqueta" for="fechaNacimiento">Fecha de nacimiento</label>
          <input class="campo__control" type="date" id="fechaNacimiento" name="fechaNacimiento" required aria-describedby="fechaNacimiento-msg">
          <p class="campo__error" id="fechaNacimiento-msg" data-error-para="fechaNacimiento" hidden></p>
        </figure>
        <p class="cluster">
          <label class="casilla-marco"><input class="casilla" type="checkbox" name="condiciones" id="condiciones" aria-labelledby="condiciones-texto" aria-describedby="condiciones-msg"></label>
          <span id="condiciones-texto">Acepto las condiciones de uso</span>
        </p>
        <p class="campo__error" id="condiciones-msg" data-error-para="condiciones" hidden></p>
        <p class="nota" id="nota-edicion" hidden></p>
        <p class="cluster">
          <button class="boton boton--ancho" type="submit" id="boton-guardar">Crear cuenta</button>
          <button class="boton boton--secundario" type="button" id="cancelar-edicion" hidden>Cancelar</button>
        </p>
        <p class="aviso" id="aviso-usuarios" hidden></p>
      </form>
      <section class="stack">
        <h2>Cuentas</h2>
        <p class="nota" id="resumen-usuarios"></p>
        <p class="nota" id="nota-sesion-usuarios" hidden>Inicia sesión para editar o borrar cuentas: sin sesión solo se pueden consultar.</p>
        <ul class="stack stack--media" role="list" id="listado-usuarios"></ul>
      </section>
    `;

    iniciarRegistro(contenedor);
  }
};

function iniciarRegistro(contenedor) {
  const formulario = contenedor.querySelector('#formulario-usuario');
  const lista = contenedor.querySelector('#listado-usuarios');
  const resumen = contenedor.querySelector('#resumen-usuarios');
  const titulo = contenedor.querySelector('#titulo-registro');
  const subtitulo = contenedor.querySelector('#subtitulo-registro');
  const aviso = contenedor.querySelector('#aviso-usuarios');
  const notaSesion = contenedor.querySelector('#nota-sesion-usuarios');
  const botonGuardar = contenedor.querySelector('#boton-guardar');
  const botonCancelar = contenedor.querySelector('#cancelar-edicion');
  const notaEdicion = contenedor.querySelector('#nota-edicion');
  const idOculto = formulario.elements.id;
  const campoUsuario = formulario.elements.usuario;
  const campoEmail = formulario.elements.email;
  const campoContrasena = formulario.elements.contrasena;
  const campoRepeticion = formulario.elements.repeticion;
  const campoFecha = formulario.elements.fechaNacimiento;
  const campoCondiciones = formulario.elements.condiciones;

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

  function conPermisos() {
    return haySesion();
  }

  function reflejarPermisos() {
    notaSesion.hidden = conPermisos();
  }

  const control = prepararFormulario(formulario, {
    nombre: validarNombre,
    usuario: validadorUsuarioUnico(() => usuarios, () => Number(idOculto.value)),
    email: validadorEmailUnico(() => usuarios, () => Number(idOculto.value)),
    contrasena: validarContrasena,
    repeticion: validarRepeticion,
    fechaNacimiento: validarFechaNacimiento,
    condiciones: validarCondiciones
  }, guardarUsuario);

  async function guardarUsuario(datos) {
    const id = Number(idOculto.value);

    try {
      const guardada = await guardarCuenta(id, {
        nombre: datos.nombre,
        usuario: datos.usuario,
        email: datos.email,
        contrasena: datos.contrasena,
        fechaNacimiento: datos.fechaNacimiento,
        condiciones: datos.condiciones
      });

      if (!guardada) {
        mostrarAviso('Esa cuenta ya no existe en el servidor.', true);
        return;
      }

      guardarEnCopia(guardada);
      mostrarAviso(id
        ? 'Usuario actualizado. La contraseña se guarda como hash, nunca como texto.'
        : 'Usuario creado. La contraseña se guarda como hash, nunca como texto.', false);
    } catch (error) {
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

  function cargarUsuario(id) {
    const usuario = usuarios.find(function (elemento) {
      return Number(elemento.id) === Number(id);
    });

    if (!usuario) {
      mostrarAviso('No se ha encontrado la cuenta en los datos cargados.', true);
      return;
    }

    idOculto.value = usuario.id;
    formulario.elements.nombre.value = usuario.nombre || '';
    campoUsuario.value = usuario.usuario;
    campoEmail.value = usuario.email;
    campoFecha.value = usuario.fechaNacimiento;
    campoCondiciones.checked = usuario.condiciones === true;
    campoContrasena.value = '';
    campoRepeticion.value = '';

    titulo.textContent = 'Editar usuario';
    subtitulo.textContent = 'Modifica los datos de la cuenta. Puedes dejar las contraseñas vacías para no cambiarla.';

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

  function salirDeEdicion() {
    idOculto.value = '';
    titulo.textContent = 'Crear cuenta';
    subtitulo.textContent = 'Crea tu cuenta para tu piso. Después podrás editar estos datos desde la lista.';
    campoContrasena.required = true;
    campoRepeticion.required = true;

    notaEdicion.hidden = true;
    botonGuardar.textContent = 'Crear cuenta';
    botonCancelar.hidden = true;
  }

  function pintarUsuarios() {
    reflejarPermisos();

    if (usuarios.length === 0) {
      resumen.textContent = 'Todavía no hay ninguna cuenta.';
      lista.innerHTML = '<li class="nota">Crea la primera cuenta con el formulario de arriba.</li>';
      return;
    }

    resumen.textContent = usuarios.length === 1
      ? '1 usuario registrado'
      : usuarios.length + ' usuarios registrados';

    const permisos = conPermisos();
    let html = '';

    for (const usuario of usuarios) {
      const edad = usuario.fechaNacimiento ? calcularEdad(usuario.fechaNacimiento) : null;
      const lineaEdad = edad === null ? '' : ' · ' + edad + ' años';

      let acciones = '';
      if (permisos) {
        acciones = `
          <p class="cluster">
            <button class="boton boton--secundario" type="button" data-accion="editar" data-id="${usuario.id}">Editar</button>
            <button class="boton boton--secundario" type="button" data-accion="borrar" data-id="${usuario.id}">Borrar</button>
          </p>`;
      }

      html += `
        <li class="tarjeta">
          <header class="tarjeta__cuerpo">
            <h3 class="tarjeta__titulo">${escapar(usuario.nombre || usuario.usuario)}</h3>
            <p class="tarjeta__meta">${escapar(usuario.usuario)} · ${escapar(usuario.email)}</p>
            <p class="tarjeta__meta">Nacimiento: ${formatearFecha(usuario.fechaNacimiento)}${lineaEdad}</p>
          </header>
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
      await borrarCuenta(id);
      usuarios = usuarios.filter(function (elemento) {
        return Number(elemento.id) !== Number(id);
      });
      mostrarAviso('Usuario borrado.', false);

      const sesionActual = obtenerSesion();
      if (sesionActual && Number(sesionActual.usuarioId) === Number(id)) {
        cerrarSesion();
        enrutador.refrescar();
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
