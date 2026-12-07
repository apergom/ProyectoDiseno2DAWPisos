// Pantalla de acceso al piso: crear un grupo, aceptar una invitación
// o entrar en modo personal mientras no se pertenece a ninguno.
// Todo lo que depende del servidor se espera con await y se captura con
// try/catch; si la API no responde se ofrece un botón para reintentar.

import { obtenerTodos, obtenerPorId, crear, actualizar, reemplazar } from './almacen.js';
import { prepararFormulario } from './formulario.js';
import { escapar, mensajeDeError } from './ui.js';
import { obtenerSesion, entrarAlPiso, cerrarSesion, guardarPisoEnSesion } from './sesion.js';

const vistaConGrupo = document.getElementById('vista-con-grupo');
const vistaSinGrupo = document.getElementById('vista-sin-grupo');
const aviso = document.getElementById('aviso-grupo');
const subtitulo = document.getElementById('subtitulo-grupo');
const nombreGrupo = document.getElementById('nombre-grupo');
const resumenGrupo = document.getElementById('resumen-grupo');
const codigoGrupo = document.getElementById('codigo-grupo');
const miembrosGrupo = document.getElementById('miembros-grupo');
const botonEntrarPanel = document.getElementById('entrar-panel');
const botonEntrarPersonal = document.getElementById('entrar-personal');
const botonModoPersonal = document.getElementById('modo-personal');
const sesion = obtenerSesion();

// Copia local de los piso: la usan los validadores, que son síncronos.
let grupos = [];

// Cuenta de la sesión cargada del servidor.
let cuenta = null;

function iniciar() {
  if (!sesion) {
    window.location.replace('login.html');
    return;
  }
  cargar();
}

async function cargar() {
  mostrarAviso('Cargando…', false, true);

  try {
    const usuario = await obtenerPorId('usuarios', sesion.usuarioId);
    if (!usuario) {
      // La cuenta ya no existe en el servidor.
      cerrarSesion();
      window.location.replace('login.html');
      return;
    }

    cuenta = usuario;
    grupos = await obtenerTodos('grupos');
    prepararFormularios();
    ocultarAviso();
    await pintar(cuenta);
  } catch (error) {
    mostrarFallo(error, 'cargar tu piso');
  }
}

// Muestra el aviso de la pantalla de acceso: de carga, de error o informativo.
function mostrarAviso(texto, esError, cargando) {
  aviso.textContent = texto;
  aviso.hidden = false;
  aviso.classList.toggle('aviso--error', esError === true);
  aviso.classList.toggle('aviso--carga', cargando === true);
}

function ocultarAviso() {
  aviso.textContent = '';
  aviso.hidden = true;
  aviso.classList.remove('aviso--error');
  aviso.classList.remove('aviso--carga');
}

// Error con botón «Reintentar», igual que en los listados.
function mostrarFallo(error, accion) {
  aviso.textContent = mensajeDeError(error, accion) + ' ';
  aviso.hidden = false;
  aviso.classList.remove('aviso--carga');
  aviso.classList.add('aviso--error');

  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'boton boton--secundario';
  boton.textContent = 'Reintentar';
  boton.addEventListener('click', cargar);
  aviso.appendChild(boton);
}

// Nombre del piso: obligatorio y entre 3 y 40 caracteres.
function validarNombreGrupo(valor, campo) {
  const texto = String(valor).trim();

  if (texto === '') {
    return 'Ponle un nombre al piso.';
  }
  if (texto.length < 3) {
    return 'El nombre del piso debe tener al menos 3 caracteres.';
  }
  if (campo && campo.maxLength > 0 && texto.length > campo.maxLength) {
    return 'El nombre del piso no puede pasar de ' + campo.maxLength + ' caracteres.';
  }
  return null;
}

// Código de invitación: 6 letras o números y tiene que existir.
function validarCodigo(valor) {
  const codigo = normalizarCodigo(valor);

  if (codigo === '') {
    return 'Escribe el código de invitación.';
  }
  if (!/^[A-Z0-9]{6}$/.test(codigo)) {
    return 'El código tiene 6 caracteres, entre letras y números.';
  }

  const existe = grupos.some(function (grupo) {
    return grupo.codigo === codigo;
  });

  if (!existe) {
    return 'No hay ningún piso con ese código de invitación.';
  }
  return null;
}

let formulariosPreparados = false;
let controlCrear = null;
let controlUnirse = null;

function prepararFormularios() {
  if (formulariosPreparados) {
    return;
  }
  formulariosPreparados = true;

  controlCrear = prepararFormulario(
    document.getElementById('formulario-crear-grupo'),
    { nombreGrupo: validarNombreGrupo },
    crearGrupo
  );

  controlUnirse = prepararFormulario(
    document.getElementById('formulario-unirse'),
    { codigo: validarCodigo },
    unirseAlGrupo
  );

  const campoCodigo = document.getElementById('codigo-invitacion');
  campoCodigo.addEventListener('input', function () {
    const posicion = campoCodigo.selectionStart;
    campoCodigo.value = campoCodigo.value.toUpperCase();
    campoCodigo.setSelectionRange(posicion, posicion);
  });

  botonEntrarPanel.addEventListener('click', function () {
    entrar('grupo');
  });

  botonEntrarPersonal.addEventListener('click', function () {
    entrar('personal');
  });

  botonModoPersonal.addEventListener('click', function () {
    entrar('personal');
  });
}

function entrar(modo) {
  entrarAlPiso(modo);
  window.location.href = 'index.html';
}

async function crearGrupo(datos) {
  const ahora = new Date().toISOString();

  try {
    // POST sin id: json-server le asigna uno.
    const grupo = await crear('grupos', {
      nombre: datos.nombreGrupo.trim(),
      codigo: generarCodigo(),
      creadoPor: cuenta.id,
      creadoEl: ahora
    });
    grupos.push(grupo);

    const actualizado = await actualizar('usuarios', cuenta.id, {
      grupoId: grupo.id,
      actualizadoEl: ahora
    });

    guardarPisoEnSesion(grupo.id);
    cuenta = actualizado || { ...cuenta, grupoId: grupo.id };

    controlCrear.limpiar();
    mostrarAviso('Grupo «' + grupo.nombre + '» creado. El código de invitación es ' + grupo.codigo + '.', false);
    await pintar(cuenta);
  } catch (error) {
    mostrarFallo(error, 'crear el piso');
  }
}

async function unirseAlGrupo(datos) {
  const codigo = normalizarCodigo(datos.codigo);
  const grupo = grupos.find(function (elemento) {
    return elemento.codigo === codigo;
  });

  if (!grupo) {
    mostrarAviso('No hay ningún piso con ese código de invitación.', true);
    return;
  }

  try {
    const actualizado = await actualizar('usuarios', cuenta.id, {
      grupoId: grupo.id,
      actualizadoEl: new Date().toISOString()
    });

    guardarPisoEnSesion(grupo.id);
    cuenta = actualizado || { ...cuenta, grupoId: grupo.id };

    controlUnirse.limpiar();
    mostrarAviso('Ya formas parte de «' + grupo.nombre + '».', false);
    await pintar(cuenta);
  } catch (error) {
    mostrarFallo(error, 'unirte al piso');
  }
}

function generarCodigo() {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const usados = grupos.map(function (grupo) {
    return grupo.codigo;
  });
  let codigo;

  do {
    codigo = '';
    for (let i = 0; i < 6; i++) {
      codigo += letras[Math.floor(Math.random() * letras.length)];
    }
  } while (usados.includes(codigo));

  return codigo;
}

async function pintar(datosDeCuenta) {
  let grupo = null;
  let miembros = [];

  if (datosDeCuenta.grupoId) {
    // Los miembros los filtra el servidor: /usuarios?grupoId=1
    const parametros = new URLSearchParams();
    parametros.set('grupoId', String(datosDeCuenta.grupoId));

    const resultados = await Promise.all([
      obtenerPorId('grupos', datosDeCuenta.grupoId),
      obtenerTodos('usuarios', parametros)
    ]);
    grupo = resultados[0];
    miembros = resultados[1];
  }

  // Si el piso ya no existe, se deja la cuenta sin piso. Se manda el registro
  // completo sin el campo grupoId (PUT): json-server no admite relaciones a
  // null en un campo que termina en «Id» y borraría o daría error al borrar.
  if (!grupo && datosDeCuenta.grupoId) {
    const sinPiso = { ...datosDeCuenta };
    delete sinPiso.grupoId;

    const actualizado = await reemplazar('usuarios', datosDeCuenta.id, sinPiso);
    guardarPisoEnSesion(null);
    datosDeCuenta = actualizado || sinPiso;
    cuenta = datosDeCuenta;
  }

  if (grupo) {
    pintarGrupo(grupo, datosDeCuenta, miembros);
    return;
  }

  vistaConGrupo.hidden = true;
  vistaSinGrupo.hidden = false;
  subtitulo.textContent = 'Hola, ' + datosDeCuenta.usuario + '. Todavía no formas parte de ningún piso.';
}

function pintarGrupo(grupo, datosDeCuenta, miembros) {
  vistaSinGrupo.hidden = true;
  vistaConGrupo.hidden = false;

  subtitulo.textContent = 'Hola, ' + datosDeCuenta.usuario + '. Este es el piso con el que vas a trabajar.';
  nombreGrupo.textContent = grupo.nombre;
  resumenGrupo.textContent = miembros.length === 1
    ? '1 persona en el piso'
    : miembros.length + ' personas en el piso';
  codigoGrupo.textContent = grupo.codigo;

  let html = '';
  for (const persona of miembros) {
    const eresTu = Number(persona.id) === Number(datosDeCuenta.id);
    const esCreador = Number(persona.id) === Number(grupo.creadoPor);
    const etiquetas = [];

    if (eresTu) {
      etiquetas.push('tú');
    }
    if (esCreador) {
      etiquetas.push('creador');
    }

    html += '<li><span>' + escapar(persona.usuario) + '</span><span class="lista-miembros__etiqueta">' + etiquetas.join(' · ') + '</span></li>';
  }
  miembrosGrupo.innerHTML = html;

  botonEntrarPanel.textContent = sesion.modo === 'grupo'
    ? 'Volver al panel del piso'
    : 'Entrar al panel del piso';
}

function normalizarCodigo(valor) {
  return String(valor).trim().toUpperCase();
}

// Al final, cuando ya están declaradas todas las piezas de la página.
if (vistaConGrupo) {
  iniciar();
}
