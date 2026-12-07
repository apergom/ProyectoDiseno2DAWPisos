// Sesión de la persona que ha iniciado sesión.
// Se guarda en sessionStorage (no en localStorage): se borra al cerrar la
// pestaña y cada pestaña tiene la suya. Aquí solo vive la sesión; los datos
// de la app se leen siempre a través de almacen.js.
//
// Se guarda el usuario entero (id, nombre, correo y piso) para que la
// cabecera se pueda pintar sin esperar a ninguna petición.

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

// Hay sesión iniciada (lo usan las partes de la app que solo están
// disponibles para quien ha entrado).
export function haySesion() {
  return obtenerSesion() !== null;
}

export function iniciarSesion(usuario) {
  guardarSesion({
    usuarioId: usuario.id,
    usuario: usuario.usuario,
    email: usuario.email,
    grupoId: usuario.grupoId || null,
    modo: null,
    iniciadaEl: new Date().toISOString()
  });
}

// Elige cómo se entra al panel: con las tareas del piso o con las propias.
export function entrarAlPiso(modo) {
  const sesion = obtenerSesion();
  if (!sesion) {
    return;
  }
  sesion.modo = modo;
  guardarSesion(sesion);
}

// Guarda (o borra) el piso en la sesión para que el guardia de acceso
// sepa si el modo «grupo» sigue siendo válido.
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

// Copia mínima del usuario que ha entrado, leída de la propia sesión.
export function usuarioDeSesion() {
  const sesion = obtenerSesion();
  if (!sesion) {
    return null;
  }
  return {
    id: sesion.usuarioId,
    usuario: sesion.usuario,
    email: sesion.email,
    grupoId: sesion.grupoId
  };
}

// Pinta el saludo y el botón de salir en la cabecera de las páginas.
// Se vuelve a llamar al entrar y al salir para actualizarla sin recargar.
export function pintarCabecera() {
  const cabecera = document.querySelector('.cabecera');
  if (!cabecera) {
    return;
  }

  const anterior = cabecera.querySelector('.cabecera__sesion');
  if (anterior) {
    anterior.remove();
  }

  const caja = document.createElement('div');
  caja.className = 'cabecera__sesion';
  const sesion = obtenerSesion();

  if (sesion) {
    const saludo = document.createElement('span');
    saludo.className = 'cabecera__usuario';
    saludo.textContent = 'Hola, ' + sesion.usuario;

    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'cabecera__salir';
    boton.textContent = 'Salir';
    boton.addEventListener('click', function () {
      cerrarSesion();
      pintarCabecera(); // la cabecera cambia sin recargar la página
    });

    caja.append(saludo, boton);
    pintarMarcaDelPiso(sesion);
  } else {
    const enlace = document.createElement('a');
    enlace.className = 'cabecera__entrar';
    enlace.href = 'login.html';
    enlace.textContent = 'Iniciar sesión';
    caja.appendChild(enlace);
  }

  cabecera.appendChild(caja);
}

// El nombre del piso en la cabecera: se pide a la API y, si el servidor no
// responde, la cabecera se queda con el nombre fijo del encabezado.
async function pintarMarcaDelPiso(sesion) {
  if (sesion.modo !== 'grupo' || !sesion.grupoId) {
    return;
  }

  try {
    const grupo = await obtenerPorId('grupos', sesion.grupoId);
    const marca = document.querySelector('.cabecera__marca');
    if (grupo && marca) {
      marca.textContent = grupo.nombre;
    }
  } catch {
    // Sin servidor la cabecera conserva «Piso Calle Mayor».
  }
}

pintarCabecera();
