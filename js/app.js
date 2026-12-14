import { enrutador } from './enrutador.js';
import landing from './vistas/landing.js';
import login from './vistas/login.js';
import registro from './vistas/registro.js';
import panel from './vistas/panel.js';
import detalle from './vistas/detalle.js';
import tarea from './vistas/tarea.js';
import eliminar from './vistas/eliminar.js';
import hora from './vistas/hora.js';
import grupo from './vistas/grupo.js';
import crearGrupo from './vistas/crear-grupo.js';
import salirGrupo from './vistas/salir-grupo.js';
import invitaciones from './vistas/invitaciones.js';
import perfil from './vistas/perfil.js';
import miPerfil, { editarPerfil } from './vistas/mi-perfil.js';
import calendario from './vistas/calendario.js';
import chat from './vistas/chat.js';
import mensajes from './vistas/mensajes.js';
import contacto from './vistas/contacto.js';

enrutador
  .registrar('#/', landing)
  .registrar('#/login', login, { sinSesion: true })
  .registrar('#/registro', registro)
  .registrar('#/panel', panel, { sesion: true, modo: true })
  .registrar('#/tarea/nueva', tarea, { sesion: true, modo: true })
  .registrar('#/tarea/:id/editar', tarea, { sesion: true, modo: true })
  .registrar('#/tarea/:id/eliminar', eliminar, { sesion: true, modo: true })
  .registrar('#/tarea/:id/hora', hora, { sesion: true, modo: true })
  .registrar('#/tarea/:id', detalle, { sesion: true, modo: true })
  .registrar('#/calendario', calendario, { sesion: true, modo: true })
  .registrar('#/chat', chat, { sesion: true, modo: true })
  .registrar('#/grupo/crear', crearGrupo, { sesion: true })
  .registrar('#/grupo/salir', salirGrupo, { sesion: true })
  .registrar('#/grupo/invitar', invitaciones, { sesion: true })
  .registrar('#/grupo', grupo, { sesion: true })
  .registrar('#/perfil/:id', perfil, { sesion: true })
  .registrar('#/mi-perfil/editar', editarPerfil, { sesion: true })
  .registrar('#/mi-perfil', miPerfil, { sesion: true })
  .registrar('#/contacto', contacto)
  .registrar('#/mensajes', mensajes);

enrutador.iniciar();

const interruptor = document.getElementById('tema');
const temaGuardado = localStorage.getItem('planificador.v1.tema');

if (temaGuardado) {
  document.documentElement.style.colorScheme = temaGuardado;
  interruptor.checked = temaGuardado === 'dark';
}

interruptor.addEventListener('change', function () {
  const tema = interruptor.checked ? 'dark' : 'light';
  document.documentElement.style.colorScheme = tema;
  localStorage.setItem('planificador.v1.tema', tema);
});
