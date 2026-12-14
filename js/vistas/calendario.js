import { obtenerTodos, actualizar } from '../almacen.js';
import { tarjetaDe, mensajeDeError, pintarCargando, pintarError, pintarVacio } from '../ui.js';

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const INICIALES = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

let activo = false;
let semana = 0;
let diaElegido = null;
let tareas = [];

export default {
  titulo: 'Calendario',
  montar(contenedor) {
    activo = true;
    semana = 0;
    diaElegido = isoDe(new Date());
    cargar(contenedor);
  },

  desmontar() {
    activo = false;
  }
};

async function cargar(contenedor) {
  pintarCargando(contenedor, 'Cargando el calendario…');

  try {
    tareas = await obtenerTodos('tareas');

    if (!activo) {
      return;
    }

    pintarCalendario(contenedor);
  } catch (error) {
    if (!activo) {
      return;
    }
    pintarError(contenedor, mensajeDeError(error, 'cargar el calendario'), function () {
      cargar(contenedor);
    });
  }
}

function isoDe(fecha) {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return fecha.getFullYear() + '-' + mes + '-' + dia;
}

function lunesDe(fecha) {
  const lunes = new Date(fecha);
  lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7));
  lunes.setHours(0, 0, 0, 0);
  return lunes;
}

function diasDeLaSemana() {
  const lunes = lunesDe(new Date());
  lunes.setDate(lunes.getDate() + semana * 7);

  const dias = [];
  for (let i = 0; i < 7; i++) {
    const fecha = new Date(lunes);
    fecha.setDate(lunes.getDate() + i);
    dias.push({ iso: isoDe(fecha), numero: fecha.getDate() });
  }
  return dias;
}

function coincideDia(tarea, isoDia) {
  const origen = String(tarea.fecha || tarea.dia || '');

  if (/^\d{4}-\d{2}-\d{2}$/.test(origen)) {
    return origen === isoDia;
  }

  const fecha = new Date(isoDia + 'T00:00:00');
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const diferencia = Math.round((fecha - hoy) / 86400000);

  if (origen === 'Hoy') {
    return diferencia === 0;
  }
  if (origen === 'Mañana') {
    return diferencia === 1;
  }
  return DIAS[fecha.getDay()] === origen;
}

function tareasDe(isoDia) {
  return tareas.filter((tarea) => coincideDia(tarea, isoDia));
}

function pintarCalendario(contenedor) {
  const dias = diasDeLaSemana();
  const hoy = isoDe(new Date());

  const celdas = dias.map(function (dia) {
    const delDia = tareasDe(dia.iso);
    const clases = ['calendario__celda'];

    if (dia.iso === hoy) {
      clases.push('calendario__celda--hoy');
    }
    if (delDia.length > 0) {
      clases.push('calendario__celda--tareas');
    }
    if (dia.iso === diaElegido) {
      clases.push('calendario__celda--seleccionado');
    }

    const etiqueta = dia.iso === hoy ? '<small class="calendario__etiqueta">Hoy</small>' : '';
    const aviso = delDia.length > 0 ? ' aria-label="' + dia.numero + ', con tareas"' : '';
    const actual = dia.iso === hoy ? ' aria-current="date"' : '';

    return '<li><button class="' + clases.join(' ') + '" type="button" data-dia="' + dia.iso + '"' + aviso + actual + '>' + etiqueta + dia.numero + '</button></li>';
  }).join('');

  const diasSemana = INICIALES.map((inicial, indice) =>
    '<li class="calendario__dia-semana"><abbr title="' + DIAS[(indice + 1) % 7] + '">' + inicial + '</abbr></li>').join('');

  contenedor.innerHTML = `
    <header class="cluster cluster--separada">
      <h1>Semana del ${dias[0].numero} al ${dias[6].numero}</h1>
      <ul class="cluster" role="list">
        <li><button class="icono-boton" type="button" data-semana="-1" aria-label="Semana anterior"><svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button></li>
        <li><button class="icono-boton" type="button" data-semana="1" aria-label="Semana siguiente"><svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button></li>
      </ul>
    </header>
    <section class="calendario" aria-label="Semana del ${dias[0].numero} al ${dias[6].numero}">
      <ol class="calendario__dias-semana" role="list">${diasSemana}</ol>
      <ol class="calendario__dias" role="list">${celdas}</ol>
    </section>
    <h2>Tareas del día</h2>
    <ul class="grid grid--tareas" role="list" id="tareas-del-dia"></ul>
    <p class="aviso" id="aviso-calendario" hidden></p>
  `;

  pintarTareasDelDia(contenedor);
  engancharEventos(contenedor);
}

function pintarTareasDelDia(contenedor) {
  const lista = contenedor.querySelector('#tareas-del-dia');
  const delDia = tareasDe(diaElegido);

  if (delDia.length === 0) {
    pintarVacio(lista, 'No hay tareas este día.');
    return;
  }

  lista.innerHTML = delDia.map((tarea) => '<li>' + tarjetaDe(tarea) + '</li>').join('');
}

function engancharEventos(contenedor) {
  const aviso = contenedor.querySelector('#aviso-calendario');
  let cambiando = false;

  contenedor.onclick = async function (event) {
    const navegacion = event.target.closest('button[data-semana]');
    if (navegacion) {
      semana += Number(navegacion.dataset.semana);
      const fecha = new Date(diaElegido + 'T00:00:00');
      fecha.setDate(fecha.getDate() + Number(navegacion.dataset.semana) * 7);
      diaElegido = isoDe(fecha);
      pintarCalendario(contenedor);
      return;
    }

    const celda = event.target.closest('button[data-dia]');
    if (celda) {
      diaElegido = celda.dataset.dia;
      pintarCalendario(contenedor);
      return;
    }

    const casilla = event.target.closest('input.casilla[data-tarea]');
    if (!casilla || cambiando) {
      return;
    }

    cambiando = true;
    casilla.disabled = true;

    try {
      await actualizar('tareas', casilla.dataset.tarea, {
        estado: casilla.checked ? 'hecha' : 'pendiente'
      });
      tareas = await obtenerTodos('tareas');
      pintarCalendario(contenedor);
    } catch (error) {
      casilla.checked = !casilla.checked;
      aviso.textContent = mensajeDeError(error, 'actualizar la tarea');
      aviso.hidden = false;
      aviso.classList.add('aviso--error');
    } finally {
      cambiando = false;
      casilla.disabled = false;
    }
  };
}
