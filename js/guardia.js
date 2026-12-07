// Guardia de acceso. Se carga en el <head> para redirigir antes de pintar.
// No usa módulos a propósito: tiene que ejecutarse cuanto antes.
//
// Comprueba la sesión de sessionStorage. Lo que no puede comprobar aquí es
// si esa cuenta sigue existiendo en el servidor (eso lo hace la app con una
// petición) porque este bloque es síncrono y se ejecuta antes de pintar nada.

(function () {
  const CLAVE = 'planificador.v1.sesion';

  function leerSesion() {
    try {
      const texto = sessionStorage.getItem(CLAVE);
      if (!texto) {
        return null;
      }
      const sesion = JSON.parse(texto);
      return sesion && sesion.usuarioId ? sesion : null;
    } catch {
      return null;
    }
  }

  let pagina = window.location.pathname.split('/').pop();
  if (!pagina) {
    pagina = 'index.html';
  }

  const sesion = leerSesion();

  // Al entrar en el login con sesión abierta se va directo al siguiente paso.
  if (pagina === 'login.html') {
    if (sesion) {
      window.location.replace(sesion.modo ? 'index.html' : 'grupo.html');
    }
    return;
  }

  const conSesion = [
    'index.html',
    'detalle.html',
    'calendario.html',
    'chat.html',
    'grupo.html',
    'nueva-tarea.html'
  ];

  const conModo = [
    'index.html',
    'detalle.html',
    'calendario.html',
    'chat.html',
    'nueva-tarea.html'
  ];

  if (conSesion.indexOf(pagina) !== -1 && !sesion) {
    window.location.replace('login.html');
    return;
  }

  if (conModo.indexOf(pagina) === -1) {
    return;
  }

  if (!sesion.modo) {
    window.location.replace('grupo.html');
    return;
  }

  // El modo grupo necesita que la cuenta siga perteneciendo a un piso.
  if (sesion.modo === 'grupo' && !sesion.grupoId) {
    window.location.replace('grupo.html');
  }
})();
