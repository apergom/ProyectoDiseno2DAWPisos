// Listado de mensajes enviados desde el formulario de contacto.
// Se leen de la API con await; borrar solo con sesión iniciada.

import { obtenerTodos, borrar } from './almacen.js';
import { escapar, pintarCargando, pintarError, mensajeDeError } from './ui.js';
import { haySesion } from './sesion.js';

const lista = document.getElementById('listado-mensajes');

if (lista) {
  const resumen = document.getElementById('resumen-mensajes');
  const notaSesion = document.getElementById('nota-sesion-mensajes');
  let mensajes = [];

  function formatearFecha(iso) {
    if (!iso) {
      return 'sin fecha';
    }
    const fecha = new Date(iso);
    if (isNaN(fecha.getTime())) {
      return iso;
    }
    return fecha.toLocaleDateString('es-ES')
      + ' a las '
      + fecha.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  }

  function pintarMensajes() {
    const permisos = haySesion();
    resumen.classList.remove('vacia--error');
    if (notaSesion) {
      notaSesion.hidden = permisos;
    }

    if (mensajes.length === 0) {
      resumen.textContent = 'Todavía no has enviado ningún mensaje.';
      lista.innerHTML = '<li class="vacia">Los mensajes del formulario de contacto aparecerán aquí.</li>';
      return;
    }

    resumen.textContent = mensajes.length === 1
      ? '1 mensaje guardado'
      : mensajes.length + ' mensajes guardados';

    let html = '';

    for (const mensaje of mensajes) {
      const telefono = mensaje.telefono ? escapar(mensaje.telefono) : 'sin teléfono';
      const llamada = mensaje.preferenciaLlamada ? ' · prefiere que le llamen' : '';

      // Ocultar el botón no protege nada: el borrado se vuelve a comprobar
      // al hacer clic y, además, json-server no sabe quién eres.
      const botonBorrar = permisos
        ? `<div class="acciones">
            <button class="boton boton--peligro" type="button" data-accion="borrar" data-id="${mensaje.id}">Borrar</button>
          </div>`
        : '';

      html += `
        <li class="tarjeta tarjeta--fila tarjeta--mensaje">
          <div class="tarjeta__textos">
            <span class="tarjeta__titulo">${escapar(mensaje.motivo)}</span>
            <span class="tarjeta__meta">${escapar(mensaje.nombre)} · ${escapar(mensaje.correo)} · ${telefono}${llamada}</span>
            <span class="tarjeta__meta">Enviado el ${formatearFecha(mensaje.enviadoEl)}</span>
            <p class="mensaje__texto">${escapar(mensaje.mensaje)}</p>
          </div>
          ${botonBorrar}
        </li>`;
    }

    lista.innerHTML = html;
  }

  async function cargarMensajes() {
    pintarCargando(lista, 'Cargando mensajes…');
    resumen.textContent = '';

    try {
      mensajes = await obtenerTodos('mensajes');
    } catch (error) {
      mensajes = [];
      pintarError(lista, mensajeDeError(error, 'cargar los mensajes'), cargarMensajes);
      return;
    }

    pintarMensajes();
  }

  // Delegación de eventos: borrar con confirmación previa.
  lista.addEventListener('click', function (event) {
    const boton = event.target.closest('button[data-accion="borrar"]');
    if (!boton) {
      return;
    }
    borrarMensaje(Number(boton.dataset.id));
  });

  async function borrarMensaje(id) {
    if (!haySesion()) {
      resumen.textContent = 'Inicia sesión para borrar mensajes.';
      return;
    }

    const mensaje = mensajes.find(function (elemento) {
      return Number(elemento.id) === Number(id);
    });
    if (!mensaje) {
      return;
    }

    const seguro = confirm('¿Borrar este mensaje? No se puede deshacer.');
    if (!seguro) {
      return;
    }

    try {
      await borrar('mensajes', id);
      mensajes = mensajes.filter(function (elemento) {
        return Number(elemento.id) !== Number(id);
      });
      pintarMensajes();
    } catch (error) {
      resumen.textContent = mensajeDeError(error, 'borrar el mensaje');
      resumen.classList.add('vacia--error');
    }
  }

  cargarMensajes();
}
