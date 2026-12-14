import { obtenerPorId, crear, reemplazar, borrar } from './almacen.js';
import { validarNombreUsuario, validarEmail } from './validacion.js';
import { hashContrasena } from './contrasena.js';

export function validadorUsuarioUnico(cuentasDe, idActualDe) {
  return function (valor, campo) {
    const mensaje = validarNombreUsuario(valor, campo);
    if (mensaje) {
      return mensaje;
    }

    const texto = String(valor).trim().toLowerCase();
    for (const usuario of cuentasDe()) {
      if (Number(usuario.id) !== Number(idActualDe()) && usuario.usuario.toLowerCase() === texto) {
        return 'Ese nombre de usuario ya está en uso.';
      }
    }
    return null;
  };
}

export function validadorEmailUnico(cuentasDe, idActualDe) {
  return function (valor) {
    const mensaje = validarEmail(valor);
    if (mensaje) {
      return mensaje;
    }

    const texto = String(valor).trim().toLowerCase();
    for (const usuario of cuentasDe()) {
      if (Number(usuario.id) !== Number(idActualDe()) && usuario.email.toLowerCase() === texto) {
        return 'Ya hay una cuenta con ese correo.';
      }
    }
    return null;
  };
}

export async function guardarCuenta(id, datos) {
  const ahora = new Date().toISOString();

  const cambios = {
    nombre: datos.nombre,
    usuario: datos.usuario,
    email: datos.email,
    actualizadoEl: ahora
  };

  if (datos.fechaNacimiento !== undefined) {
    cambios.fechaNacimiento = datos.fechaNacimiento;
  }
  if (datos.condiciones !== undefined) {
    cambios.condiciones = datos.condiciones;
  }
  if (datos.foto !== undefined) {
    cambios.foto = datos.foto;
  }

  if (datos.contrasena) {
    cambios.contrasenaHash = await hashContrasena(datos.contrasena);
  }

  if (id) {
    const previo = await obtenerPorId('usuarios', id);
    if (!previo) {
      return null;
    }
    return reemplazar('usuarios', id, { ...previo, ...cambios });
  }

  cambios.creadoEl = ahora;
  return crear('usuarios', cambios);
}

export function borrarCuenta(id) {
  return borrar('usuarios', id);
}
