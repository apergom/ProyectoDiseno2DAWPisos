import { obtenerPorId } from './almacen.js';

const CLAVE = 'planificador.v1.sesion';

export function obtenerSesion() {
  try {
    const texto = sessionStorage.getItem(CLAVE);
    if (!texto) {
      return null;
    }
    const sesion = JSON.parse(texto);
    if (!sesion || !sesion.usuarioId) {
      return null;
    }
    return sesion;
  } catch {
    return null;
  }
}

function guardarSesion(sesion) {
  try {
    sessionStorage.setItem(CLAVE, JSON.stringify(sesion));
  } catch {
    // Sin almacenamiento no hay sesión persistente.
  }
}

export function haySesion() {
  return obtenerSesion() !== null;
}

export function iniciarSesion(usuario) {
  guardarSesion({
    usuarioId: usuario.id,
    nombre: usuario.nombre,
    usuario: usuario.usuario,
    email: usuario.email,
    grupoId: usuario.grupoId || null,
    modo: null,
    iniciadaEl: new Date().toISOString()
  });
}

export function entrarAlPiso(modo) {
  const sesion = obtenerSesion();
  if (!sesion) {
    return;
  }
  sesion.modo = modo;
  guardarSesion(sesion);
}

export function guardarPisoEnSesion(grupoId) {
  const sesion = obtenerSesion();
  if (!sesion) {
    return;
  }
  sesion.grupoId = grupoId || null;
  guardarSesion(sesion);
}

export function cerrarSesion() {
  try {
    sessionStorage.removeItem(CLAVE);
  } catch {
    // Nada que borrar.
  }
}

export function usuarioDeSesion() {
  const sesion = obtenerSesion();
  if (!sesion) {
    return null;
  }
  return {
    id: sesion.usuarioId,
    nombre: sesion.nombre,
    usuario: sesion.usuario,
    email: sesion.email,
    grupoId: sesion.grupoId
  };
}

export function pintarCabecera() {
  const caja = document.getElementById('sesion');
  if (!caja) {
    return;
  }

  caja.replaceChildren();
  const sesion = obtenerSesion();

  if (sesion) {
    const saludo = document.createElement('span');
    saludo.className = 'nota';
    saludo.textContent = 'Hola, ' + sesion.usuario;

    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'boton boton--secundario';
    boton.textContent = 'Salir';
    boton.addEventListener('click', function () {
      cerrarSesion();
      window.location.hash = '#/';
    });

    caja.append(saludo, boton);
    pintarMarcaDelPiso(sesion);
    return;
  }

  const enlace = document.createElement('a');
  enlace.className = 'enlace';
  enlace.href = '#/login';
  enlace.textContent = 'Iniciar sesión';
  caja.appendChild(enlace);
}

async function pintarMarcaDelPiso(sesion) {
  const marca = document.querySelector('.cabecera__titulo');

  if (!marca || sesion.modo !== 'grupo' || !sesion.grupoId) {
    return;
  }

  try {
    const grupo = await obtenerPorId('grupos', sesion.grupoId);
    if (grupo) {
      marca.textContent = grupo.nombre;
    }
  } catch {
    // Sin servidor la cabecera conserva su texto.
  }
}
