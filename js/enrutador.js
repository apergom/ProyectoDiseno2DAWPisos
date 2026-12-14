import { haySesion, obtenerSesion, pintarCabecera } from './sesion.js';

const ICONO_TAREAS = '<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/></svg>';
const ICONO_CALENDARIO = '<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/></svg>';
const ICONO_CHAT = '<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>';
const ICONO_GRUPO = '<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';

const ELEMENTOS_NAVEGACION = [
  { etiqueta: 'Inicio', destino: '#/', rutas: [], conSesion: false },
  { etiqueta: 'Mensajes', destino: '#/mensajes', rutas: [], conSesion: false },
  { etiqueta: 'Contacto', destino: '#/contacto', rutas: [], conSesion: false },
  { etiqueta: 'Tareas', destino: '#/panel', rutas: ['#/tarea'], icono: ICONO_TAREAS, conSesion: true },
  { etiqueta: 'Calendario', destino: '#/calendario', rutas: [], icono: ICONO_CALENDARIO, conSesion: true },
  { etiqueta: 'Chat', destino: '#/chat', rutas: [], icono: ICONO_CHAT, conSesion: true },
  { etiqueta: 'Grupo', destino: '#/grupo', rutas: ['#/perfil', '#/mi-perfil'], icono: ICONO_GRUPO, conSesion: true }
];

export class Enrutador {
  #contenedor;
  #rutas = [];
  #destino = null;
  #actual = null;

  constructor(contenedor) {
    this.#contenedor = contenedor;
    window.addEventListener('hashchange', () => this.#renderizar());
    document.addEventListener('click', (evento) => this.#interceptarEnlace(evento));
  }

  registrar(ruta, vista, opciones = {}) {
    this.#rutas.push({ ruta, vista, opciones, segmentos: Enrutador.#segmentos(ruta) });
    return this;
  }

  iniciar() {
    this.#renderizar();
  }

  navegar(destino, { sustituir = false } = {}) {
    if (sustituir) {
      history.replaceState(null, '', destino);
      this.#renderizar();
      return;
    }
    if ((location.hash || '#/') === destino) {
      this.#renderizar();
      return;
    }
    location.hash = destino;
  }

  consumirDestino() {
    const destino = this.#destino;
    this.#destino = null;
    return destino;
  }

  refrescar() {
    this.#pintarNavegacion();
  }

  static #segmentos(ruta) {
    return ruta.split('/').filter((trozo) => trozo !== '' && trozo !== '#');
  }

  #interceptarEnlace(evento) {
    const enlace = evento.target.closest('a[href^="#/"]');
    if (!enlace || evento.defaultPrevented || evento.button !== 0) {
      return;
    }
    if (evento.metaKey || evento.ctrlKey || evento.shiftKey || enlace.target === '_blank') {
      return;
    }
    evento.preventDefault();
    this.navegar(enlace.getAttribute('href'));
  }

  #resolver() {
    const segmentos = Enrutador.#segmentos(location.hash || '#/');

    for (const ruta of this.#rutas) {
      if (ruta.segmentos.length !== segmentos.length) {
        continue;
      }
      const parametros = {};
      let coincide = true;

      for (let i = 0; i < segmentos.length; i++) {
        const esperado = ruta.segmentos[i];
        if (esperado.startsWith(':')) {
          parametros[esperado.slice(1)] = decodeURIComponent(segmentos[i]);
        } else if (esperado !== segmentos[i]) {
          coincide = false;
          break;
        }
      }

      if (coincide) {
        return { ruta, parametros };
      }
    }

    return null;
  }

  #renderizar() {
    const coincidencia = this.#resolver();

    if (coincidencia) {
      const { opciones } = coincidencia.ruta;
      const sesion = obtenerSesion();

      if (opciones.sesion && !sesion) {
        this.#destino = location.hash || '#/';
        this.navegar('#/login', { sustituir: true });
        return;
      }

      if (opciones.sinSesion && sesion) {
        this.navegar(sesion.modo ? '#/panel' : '#/grupo', { sustituir: true });
        return;
      }

      if (opciones.modo && !sesion.modo) {
        this.#destino = this.#destino || location.hash || '#/';
        this.navegar('#/grupo', { sustituir: true });
        return;
      }

      if (opciones.modo && sesion.modo === 'grupo' && !sesion.grupoId) {
        this.#destino = this.#destino || location.hash || '#/';
        this.navegar('#/grupo/crear', { sustituir: true });
        return;
      }
    }

    this.#actual?.desmontar?.();
    this.#actual = null;
    this.#contenedor.className = 'lienzo stack columna';
    this.#contenedor.replaceChildren();

    if (coincidencia && coincidencia.ruta.vista) {
      const vista = coincidencia.ruta.vista;
      this.#actual = vista;
      document.title = vista.titulo + ' · Planificador';
      vista.montar(this.#contenedor, coincidencia.parametros);
    } else {
      this.#pintarNoEncontrada();
    }

    this.#pintarNavegacion();
    window.scrollTo(0, 0);
  }

  #pintarNoEncontrada() {
    document.title = 'Página no encontrada · Planificador';

    const titulo = document.createElement('h1');
    titulo.textContent = 'Página no encontrada';

    const texto = document.createElement('p');
    texto.className = 'suave';
    texto.textContent = 'No existe ninguna vista en ' + (location.hash || '#/') + '.';

    const enlace = document.createElement('a');
    enlace.className = 'enlace';
    enlace.href = '#/';
    enlace.textContent = 'Volver al inicio';

    this.#contenedor.append(titulo, texto, enlace);
  }

  #pintarNavegacion() {
    const lista = document.getElementById('navegacion-principal');
    const actual = location.hash || '#/';
    const conSesion = haySesion();

    lista.replaceChildren();

    for (const elemento of ELEMENTOS_NAVEGACION) {
      if (elemento.conSesion !== conSesion) {
        continue;
      }

      const item = document.createElement('li');
      item.className = 'navegacion__elemento';

      const enlace = document.createElement('a');
      enlace.className = 'navegacion__enlace';
      enlace.href = elemento.destino;

      if (actual === elemento.destino || elemento.rutas.some((ruta) => actual.startsWith(ruta + '/'))) {
        enlace.setAttribute('aria-current', 'page');
      }

      if (elemento.icono) {
        enlace.innerHTML = elemento.icono;
      }
      enlace.append(document.createTextNode(elemento.etiqueta));
      item.appendChild(enlace);
      lista.appendChild(item);
    }

    const sesion = document.createElement('li');
    sesion.className = 'navegacion__elemento empuje';
    sesion.id = 'sesion';
    lista.appendChild(sesion);

    pintarCabecera();
  }
}

export const enrutador = new Enrutador(document.getElementById('app'));
