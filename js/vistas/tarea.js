import { obtenerTodos, obtenerPorId, crear, reemplazar } from '../almacen.js';
import { validarTitulo, validarFechaTarea, validarCategoria } from '../validacion.js';
import { prepararFormulario } from '../formulario.js';
import { etiquetaDeFecha, mensajeDeError, pintarCargando, pintarError } from '../ui.js';
import { enrutador } from '../enrutador.js';

const HORAS = ['08:00', '10:00', '12:00', '16:00', '18:00', '20:00', '22:00'];

let activo = false;

export default {
  titulo: 'Tarea',
  montar(contenedor, parametros) {
    activo = true;
    const id = parametros.id === undefined ? null : Number(parametros.id);
    document.title = (id === null ? 'Nueva tarea' : 'Editar tarea') + ' · Planificador';
    pintarFormulario(contenedor, id);
  },

  desmontar() {
    activo = false;
  }
};

async function pintarFormulario(contenedor, id) {
  pintarCargando(contenedor, 'Cargando el formulario…');

  try {
    const resultados = await Promise.all([
      id === null ? Promise.resolve(null) : obtenerPorId('tareas', id),
      cargarPersonas(),
      obtenerTodos('categorias')
    ]);

    if (!activo) {
      return;
    }

    const tarea = resultados[0];
    if (id !== null && !tarea) {
      pintarTareaNoEncontrada(contenedor);
      return;
    }

    montarFormulario(contenedor, id, tarea, resultados[1], resultados[2]);
  } catch (error) {
    if (!activo) {
      return;
    }
    pintarError(contenedor, mensajeDeError(error, 'cargar el formulario'), function () {
      pintarFormulario(contenedor, id);
    });
  }
}

async function cargarPersonas() {
  const tareas = await obtenerTodos('tareas');
  const personas = [];

  for (const tarea of tareas) {
    if (!personas.includes(tarea.responsable)) {
      personas.push(tarea.responsable);
    }
  }

  if (personas.length > 0) {
    return personas;
  }

  const usuarios = await obtenerTodos('usuarios');
  return usuarios.map((usuario) => usuario.nombre || usuario.usuario);
}

function montarFormulario(contenedor, id, tarea, personas, categorias) {
  const editar = id !== null;
  const horas = HORAS.slice();

  if (tarea) {
    if (!personas.includes(tarea.responsable)) {
      personas.unshift(tarea.responsable);
    }
    if (!horas.includes(tarea.hora)) {
      horas.unshift(tarea.hora);
    }
  }

  contenedor.innerHTML = `
    <a class="icono-boton" href="${editar ? '#/tarea/' + id : '#/panel'}" aria-label="Volver"><svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg></a>
    <header class="stack stack--apretada">
      <h1>${editar ? 'Editar tarea' : 'Nueva tarea'}</h1>
      <p class="nota">${editar ? 'Semana del 13 al 19' : 'Se añadirá a la semana del 13 al 19'}</p>
    </header>
    <form class="stack" id="formulario-tarea" novalidate>
      <figure class="campo">
        <label class="campo__etiqueta" for="titulo">Título</label>
        <input class="campo__control" type="text" id="titulo" name="titulo" required maxlength="80" aria-describedby="titulo-msg">
        <p class="campo__error" id="titulo-msg" data-error-para="titulo" hidden></p>
      </figure>
      <figure class="campo">
        <label class="campo__etiqueta" for="descripcion">Descripción</label>
        <textarea class="campo__control" id="descripcion" name="descripcion" rows="3" maxlength="500"></textarea>
      </figure>
      <figure class="desplegable">
        <label class="desplegable__etiqueta" for="responsable">Responsable</label>
        <select class="desplegable__control" id="responsable" name="responsable"></select>
      </figure>
      <figure class="desplegable">
        <label class="desplegable__etiqueta" for="categoria">Categoría</label>
        <select class="desplegable__control" id="categoria" name="categoria" required aria-describedby="categoria-msg">
          <option value="">Elige una categoría</option>
        </select>
        <p class="desplegable__error" id="categoria-msg" data-error-para="categoria" hidden></p>
      </figure>
      <section class="grid grid--pareja" aria-label="Fecha y hora">
        <figure class="campo">
          <label class="campo__etiqueta" for="fecha">Fecha</label>
          <input class="campo__control" type="date" id="fecha" name="fecha" required aria-describedby="fecha-msg">
          <p class="campo__error" id="fecha-msg" data-error-para="fecha" hidden></p>
        </figure>
        <figure class="desplegable">
          <label class="desplegable__etiqueta" for="hora">Hora</label>
          <select class="desplegable__control" id="hora" name="hora"></select>
        </figure>
      </section>
      <p class="aviso" id="aviso-tarea" hidden></p>
      <button class="boton boton--adaptable" type="submit" id="boton-guardar">${editar ? 'Guardar cambios' : 'Guardar tarea'}</button>
      ${editar ? '<a class="boton boton--secundario boton--adaptable" href="#/tarea/' + id + '/eliminar">Eliminar tarea</a>' : ''}
      <a class="enlace" href="${editar ? '#/tarea/' + id : '#/panel'}">Cancelar</a>
    </form>
  `;

  const formulario = contenedor.querySelector('#formulario-tarea');
  const boton = contenedor.querySelector('#boton-guardar');
  const aviso = contenedor.querySelector('#aviso-tarea');
  const selectResponsable = contenedor.querySelector('#responsable');
  const selectCategoria = contenedor.querySelector('#categoria');
  const selectHora = contenedor.querySelector('#hora');

  for (const persona of personas) {
    selectResponsable.appendChild(new Option(persona, persona));
  }
  for (const categoria of categorias) {
    selectCategoria.appendChild(new Option(categoria.nombre, String(categoria.id)));
  }
  for (const hora of horas) {
    selectHora.appendChild(new Option(hora, hora));
  }

  if (tarea) {
    formulario.elements.titulo.value = tarea.titulo;
    formulario.elements.descripcion.value = tarea.descripcion;
    formulario.elements.fecha.value = tarea.fecha || '';
    selectResponsable.value = tarea.responsable;
    selectCategoria.value = tarea.categoriaId === undefined ? '' : String(tarea.categoriaId);
    selectHora.value = tarea.hora;
    document.title = tarea.titulo + ' · Planificador';
  }

  function mostrarAviso(texto, esError) {
    aviso.textContent = texto;
    aviso.hidden = false;
    aviso.classList.toggle('aviso--error', esError === true);
  }

  let guardando = false;

  const control = prepararFormulario(formulario, {
    titulo: validarTitulo,
    categoria: validarCategoria,
    fecha: validarFechaTarea
  }, async function (datos) {
    if (guardando) {
      return;
    }
    guardando = true;
    boton.disabled = true;
    boton.textContent = 'Guardando…';

    const cambios = {
      titulo: datos.titulo,
      descripcion: formulario.elements.descripcion.value.trim(),
      responsable: formulario.elements.responsable.value,
      categoriaId: Number(datos.categoria),
      fecha: datos.fecha,
      dia: etiquetaDeFecha(datos.fecha),
      hora: formulario.elements.hora.value,
      actualizadoEl: new Date().toISOString()
    };

    try {
      if (id === null) {
        cambios.estado = 'pendiente';
        cambios.creadoEl = cambios.actualizadoEl;
        const creada = await crear('tareas', cambios);
        control.limpiar();
        enrutador.navegar('#/panel');
        return creada;
      }

      const previa = await obtenerPorId('tareas', id);
      if (!previa) {
        mostrarAviso('Esa tarea ya no existe en el servidor.', true);
        return;
      }
      await reemplazar('tareas', id, { ...previa, ...cambios });
      enrutador.navegar('#/tarea/' + id);
    } catch (error) {
      mostrarAviso(mensajeDeError(error, 'guardar la tarea'), true);
    } finally {
      guardando = false;
      boton.disabled = false;
      boton.textContent = editar ? 'Guardar cambios' : 'Guardar tarea';
    }
  });
}

function pintarTareaNoEncontrada(contenedor) {
  contenedor.innerHTML = `
    <h1>Tarea no encontrada</h1>
    <p class="nota">No existe ninguna tarea con ese identificador.</p>
    <a class="boton" href="#/panel">Volver al panel</a>
  `;
}
