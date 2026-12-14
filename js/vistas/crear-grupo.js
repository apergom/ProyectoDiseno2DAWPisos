import { obtenerTodos, obtenerPorId, crear, actualizar } from '../almacen.js';
import { prepararFormulario } from '../formulario.js';
import { mensajeDeError, pintarCargando, pintarError } from '../ui.js';
import { obtenerSesion, entrarAlPiso, guardarPisoEnSesion } from '../sesion.js';
import { enrutador } from '../enrutador.js';

let activo = false;

export default {
  titulo: 'Crear grupo',
  montar(contenedor) {
    activo = true;
    contenedor.className = 'acceso acceso--amplia';
    cargar(contenedor);
  },

  desmontar() {
    activo = false;
  }
};

async function cargar(contenedor) {
  pintarCargando(contenedor, 'Cargando…');

  try {
    const sesion = obtenerSesion();
    const resultados = await Promise.all([
      obtenerPorId('usuarios', sesion.usuarioId),
      obtenerTodos('grupos')
    ]);

    if (!activo) {
      return;
    }

    const cuenta = resultados[0];
    if (!cuenta) {
      enrutador.navegar('#/login');
      return;
    }

    montarFormularios(contenedor, cuenta, resultados[1]);
  } catch (error) {
    if (!activo) {
      return;
    }
    pintarError(contenedor, mensajeDeError(error, 'cargar el formulario'), function () {
      cargar(contenedor);
    });
  }
}

function montarFormularios(contenedor, cuenta, grupos) {
  contenedor.innerHTML = `
    <form class="stack" id="formulario-crear-grupo" novalidate>
      <header class="stack stack--apretada">
        <h1>Crear grupo</h1>
        <p class="suave">El nombre de tu piso</p>
      </header>
      <figure class="campo">
        <label class="campo__etiqueta" for="piso">Nombre del piso</label>
        <input class="campo__control" type="text" id="piso" name="nombreGrupo" required maxlength="40" aria-describedby="piso-msg">
        <p class="campo__error" id="piso-msg" data-error-para="nombreGrupo" hidden></p>
      </figure>
      <p class="aviso" id="aviso-crear" hidden></p>
      <button class="boton boton--ancho" type="submit" id="boton-crear">Crear grupo y entrar</button>
      <a class="enlace" href="#/grupo/invitar">← Volver a Invitaciones</a>
    </form>
    <form class="stack" id="formulario-unirse" novalidate>
      <header class="stack stack--apretada">
        <h2>¿Ya tienes un código?</h2>
        <p class="suave">Únete al piso de otra persona</p>
      </header>
      <figure class="campo">
        <label class="campo__etiqueta" for="codigo-invitacion">Código de invitación</label>
        <input class="campo__control" type="text" id="codigo-invitacion" name="codigo" required maxlength="6" aria-describedby="codigo-msg">
        <p class="campo__error" id="codigo-msg" data-error-para="codigo" hidden></p>
      </figure>
      <p class="aviso" id="aviso-unirse" hidden></p>
      <button class="boton boton--ancho boton--secundario" type="submit" id="boton-unirse">Unirse al piso</button>
    </form>
  `;

  const campoCodigo = contenedor.querySelector('#codigo-invitacion');
  campoCodigo.addEventListener('input', function () {
    const posicion = campoCodigo.selectionStart;
    campoCodigo.value = campoCodigo.value.toUpperCase();
    campoCodigo.setSelectionRange(posicion, posicion);
  });

  prepararFormulario(contenedor.querySelector('#formulario-crear-grupo'), {
    nombreGrupo: validarNombreGrupo
  }, function (datos) {
    return conEnvio(contenedor, '#boton-crear', '#aviso-crear', 'Crear grupo y entrar', function (aviso) {
      return crearGrupo(datos, cuenta, grupos, aviso);
    });
  });

  prepararFormulario(contenedor.querySelector('#formulario-unirse'), {
    codigo: function (valor) {
      return validarCodigo(valor, grupos);
    }
  }, function (datos) {
    return conEnvio(contenedor, '#boton-unirse', '#aviso-unirse', 'Unirse al piso', function (aviso) {
      return unirseAlGrupo(datos, cuenta, grupos, aviso);
    });
  });
}

async function conEnvio(contenedor, selectorBoton, selectorAviso, texto, accion) {
  const boton = contenedor.querySelector(selectorBoton);
  if (boton.disabled) {
    return;
  }

  boton.disabled = true;
  boton.textContent = 'Enviando…';

  try {
    await accion(function (textoAviso, esError) {
      mostrarAviso(contenedor, selectorAviso, textoAviso, esError);
    });
  } finally {
    boton.disabled = false;
    boton.textContent = texto;
  }
}

function mostrarAviso(contenedor, selectorAviso, texto, esError) {
  const aviso = contenedor.querySelector(selectorAviso);
  aviso.textContent = texto;
  aviso.hidden = false;
  aviso.classList.toggle('aviso--error', esError === true);
}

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

function validarCodigo(valor, grupos) {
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

function normalizarCodigo(valor) {
  return String(valor).trim().toUpperCase();
}

function generarCodigo(grupos) {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const usados = grupos.map((grupo) => grupo.codigo);
  let codigo;

  do {
    codigo = '';
    for (let i = 0; i < 6; i++) {
      codigo += letras[Math.floor(Math.random() * letras.length)];
    }
  } while (usados.includes(codigo));

  return codigo;
}

async function crearGrupo(datos, cuenta, grupos, aviso) {
  const ahora = new Date().toISOString();

  try {
    const grupo = await crear('grupos', {
      nombre: datos.nombreGrupo.trim(),
      codigo: generarCodigo(grupos),
      creadoPor: cuenta.id,
      creadoEl: ahora
    });
    grupos.push(grupo);

    await actualizar('usuarios', cuenta.id, { grupoId: grupo.id, actualizadoEl: ahora });
    guardarPisoEnSesion(grupo.id);
    entrarAlPiso('grupo');

    aviso('Grupo «' + grupo.nombre + '» creado. El código de invitación es ' + grupo.codigo + '.', false);
    enrutador.navegar('#/grupo');
  } catch (error) {
    aviso(mensajeDeError(error, 'crear el piso'), true);
  }
}

async function unirseAlGrupo(datos, cuenta, grupos, aviso) {
  const codigo = normalizarCodigo(datos.codigo);
  const grupo = grupos.find((elemento) => elemento.codigo === codigo);

  if (!grupo) {
    aviso('No hay ningún piso con ese código de invitación.', true);
    return;
  }

  try {
    await actualizar('usuarios', cuenta.id, {
      grupoId: grupo.id,
      actualizadoEl: new Date().toISOString()
    });
    guardarPisoEnSesion(grupo.id);
    entrarAlPiso('grupo');

    aviso('Ya formas parte de «' + grupo.nombre + '».', false);
    enrutador.navegar('#/grupo');
  } catch (error) {
    aviso(mensajeDeError(error, 'unirte al piso'), true);
  }
}
