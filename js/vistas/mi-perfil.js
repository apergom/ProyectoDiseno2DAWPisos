import { obtenerTodos, obtenerPorId } from '../almacen.js';
import { prepararFormulario } from '../formulario.js';
import { avatarDe, tarjetaDeSemana, venceDeTareas, tareasDePersona, escapar, mensajeDeError, pintarCargando, pintarError } from '../ui.js';
import { validarNombre, validarContrasena, validarRepeticion, validarFechaNacimiento, calcularEdad } from '../validacion.js';
import { validadorUsuarioUnico, validadorEmailUnico, guardarCuenta, borrarCuenta } from '../usuarios.js';
import { obtenerSesion, iniciarSesion, entrarAlPiso, cerrarSesion } from '../sesion.js';
import { enrutador } from '../enrutador.js';

let activo = false;

function vistaDe(editar) {
  return {
    titulo: editar ? 'Editar perfil' : 'Mi perfil',
    montar(contenedor) {
      activo = true;
      cargar(contenedor, editar);
    },
    desmontar() {
      activo = false;
    }
  };
}

export default vistaDe(false);
export const editarPerfil = vistaDe(true);

async function cargar(contenedor, editar) {
  pintarCargando(contenedor, 'Cargando tu perfil…');

  try {
    const sesion = obtenerSesion();
    const resultados = await Promise.all([
      obtenerPorId('usuarios', sesion.usuarioId),
      obtenerTodos('usuarios'),
      obtenerTodos('tareas')
    ]);

    if (!activo) {
      return;
    }

    const cuenta = resultados[0];
    if (!cuenta) {
      cerrarSesion();
      enrutador.navegar('#/login');
      return;
    }

    if (editar) {
      montarEdicion(contenedor, cuenta, resultados[1]);
      return;
    }

    pintarPerfil(contenedor, cuenta, tareasDePersona(resultados[2], cuenta));
  } catch (error) {
    if (!activo) {
      return;
    }
    pintarError(contenedor, mensajeDeError(error, 'cargar tu perfil'), function () {
      cargar(contenedor, editar);
    });
  }
}

function pintarPerfil(contenedor, cuenta, tareas) {
  contenedor.innerHTML = `
    <a class="icono-boton" href="#/grupo" aria-label="Volver"><svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg></a>
    ${avatarDe(cuenta, true)}
    <header class="stack stack--apretada">
      <h1>${escapar(cuenta.nombre || cuenta.usuario)}</h1>
      <p class="suave">@${escapar(cuenta.usuario)}${cuenta.fechaNacimiento ? ' · ' + calcularEdad(cuenta.fechaNacimiento) + ' años' : ''}</p>
    </header>
    ${tarjetaDeSemana(tareas)}
    ${venceDeTareas(tareas)}
    <p class="cluster">
      <a class="boton boton--adaptable" href="#/mi-perfil/editar">Editar perfil</a>
      <a class="enlace" href="#/" data-accion="cerrar-sesion">Cerrar sesión</a>
    </p>
  `;

  contenedor.onclick = function (event) {
    const enlaceSalir = event.target.closest('[data-accion="cerrar-sesion"]');
    if (!enlaceSalir) {
      return;
    }
    event.preventDefault();
    cerrarSesion();
    enrutador.refrescar();
    enrutador.navegar('#/');
  };
}

function montarEdicion(contenedor, cuenta, usuarios) {
  contenedor.innerHTML = `
    <a class="icono-boton" href="#/mi-perfil" aria-label="Volver"><svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg></a>
    <header class="stack stack--apretada">
      <h1>Editar perfil</h1>
      <p class="nota">Tus datos en el piso</p>
    </header>
    <form class="stack" id="formulario-perfil" novalidate>
      <figure class="campo">
        <label class="campo__etiqueta" for="nombre">Nombre</label>
        <input class="campo__control" type="text" id="nombre" name="nombre" required maxlength="40" aria-describedby="nombre-msg">
        <p class="campo__error" id="nombre-msg" data-error-para="nombre" hidden></p>
      </figure>
      <figure class="campo">
        <label class="campo__etiqueta" for="usuario">Nombre de usuario</label>
        <input class="campo__control" type="text" id="usuario" name="usuario" required minlength="3" maxlength="20" aria-describedby="usuario-msg">
        <p class="campo__error" id="usuario-msg" data-error-para="usuario" hidden></p>
      </figure>
      <figure class="campo">
        <label class="campo__etiqueta" for="email">Correo electrónico</label>
        <input class="campo__control" type="email" id="email" name="email" required aria-describedby="email-msg">
        <p class="campo__error" id="email-msg" data-error-para="email" hidden></p>
      </figure>
      <figure class="campo">
        <label class="campo__etiqueta" for="foto">Foto de perfil</label>
        <input class="campo__control" type="file" id="foto" name="foto" accept="image/*">
      </figure>
      <figure class="campo">
        <label class="campo__etiqueta" for="fechaNacimiento">Fecha de nacimiento</label>
        <input class="campo__control" type="date" id="fechaNacimiento" name="fechaNacimiento" required aria-describedby="fechaNacimiento-msg">
        <p class="campo__error" id="fechaNacimiento-msg" data-error-para="fechaNacimiento" hidden></p>
      </figure>
      <figure class="campo">
        <label class="campo__etiqueta" for="contrasena">Contraseña</label>
        <input class="campo__control" type="password" id="contrasena" name="contrasena" minlength="8" autocomplete="new-password" aria-describedby="contrasena-msg">
        <p class="campo__error" id="contrasena-msg" data-error-para="contrasena" hidden></p>
        <p class="campo__ayuda">Déjala vacía para no cambiarla. Se guarda un hash, nunca el texto.</p>
      </figure>
      <figure class="campo">
        <label class="campo__etiqueta" for="repeticion">Repite la contraseña</label>
        <input class="campo__control" type="password" id="repeticion" name="repeticion" autocomplete="new-password" aria-describedby="repeticion-msg">
        <p class="campo__error" id="repeticion-msg" data-error-para="repeticion" hidden></p>
      </figure>
      <p class="aviso" id="aviso-perfil" hidden></p>
      <button class="boton boton--adaptable" type="submit" id="boton-guardar">Guardar perfil</button>
      <a class="enlace" href="#/mi-perfil">Cancelar</a>
      <button class="boton boton--secundario boton--adaptable" type="button" id="boton-eliminar">Eliminar cuenta</button>
    </form>
  `;

  const formulario = contenedor.querySelector('#formulario-perfil');
  const boton = contenedor.querySelector('#boton-guardar');
  const botonEliminar = contenedor.querySelector('#boton-eliminar');
  const aviso = contenedor.querySelector('#aviso-perfil');
  let fotoNueva;
  let guardando = false;

  formulario.elements.nombre.value = cuenta.nombre || '';
  formulario.elements.usuario.value = cuenta.usuario;
  formulario.elements.email.value = cuenta.email;
  formulario.elements.fechaNacimiento.value = cuenta.fechaNacimiento;

  formulario.elements.foto.addEventListener('change', function () {
    const archivo = formulario.elements.foto.files[0];
    if (!archivo) {
      fotoNueva = undefined;
      return;
    }
    const lector = new FileReader();
    lector.addEventListener('load', function () {
      fotoNueva = lector.result;
    });
    lector.readAsDataURL(archivo);
  });

  function mostrarAviso(texto, esError) {
    aviso.textContent = texto;
    aviso.hidden = false;
    aviso.classList.toggle('aviso--error', esError === true);
  }

  prepararFormulario(formulario, {
    nombre: validarNombre,
    usuario: validadorUsuarioUnico(() => usuarios, () => Number(cuenta.id)),
    email: validadorEmailUnico(() => usuarios, () => Number(cuenta.id)),
    contrasena: validarContrasena,
    repeticion: validarRepeticion,
    fechaNacimiento: validarFechaNacimiento
  }, async function (datos) {
    if (guardando) {
      return;
    }
    guardando = true;
    boton.disabled = true;
    boton.textContent = 'Guardando…';

    try {
      const guardada = await guardarCuenta(cuenta.id, {
        nombre: datos.nombre,
        usuario: datos.usuario,
        email: datos.email,
        contrasena: datos.contrasena,
        fechaNacimiento: datos.fechaNacimiento,
        foto: fotoNueva
      });

      if (!guardada) {
        mostrarAviso('Esa cuenta ya no existe en el servidor.', true);
        return;
      }

      const modo = obtenerSesion().modo;
      iniciarSesion(guardada);
      if (modo) {
        entrarAlPiso(modo);
      }
      enrutador.navegar('#/mi-perfil');
    } catch (error) {
      mostrarAviso(mensajeDeError(error, 'guardar el perfil'), true);
    } finally {
      guardando = false;
      boton.disabled = false;
      boton.textContent = 'Guardar perfil';
    }
  });

  botonEliminar.addEventListener('click', async function () {
    const seguro = confirm('¿Borrar tu cuenta? No se puede deshacer.');
    if (!seguro || botonEliminar.disabled) {
      return;
    }

    botonEliminar.disabled = true;
    botonEliminar.textContent = 'Eliminando…';

    try {
      await borrarCuenta(cuenta.id);
      cerrarSesion();
      enrutador.refrescar();
      enrutador.navegar('#/');
    } catch (error) {
      mostrarAviso(mensajeDeError(error, 'borrar la cuenta'), true);
      botonEliminar.disabled = false;
      botonEliminar.textContent = 'Eliminar cuenta';
    }
  });
}
