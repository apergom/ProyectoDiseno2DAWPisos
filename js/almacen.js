// Capa de datos del Planificador.
// Único punto de acceso a la API: el resto de la app no hace fetch por su cuenta.
//
// Colecciones (una ruta por clave de db.json): categorias, tareas, usuarios,
// grupos y mensajes. Todo llega y se envía en JSON.
//
// Todas las funciones son async: devuelven una promesa y LANZAN el error si
// el servidor falla (fetch no falla con un 404 ni con un 500, así que lo
// comprobamos aquí). Esta capa no captura nada: quien llama decide qué mostrar
// con await dentro de una función async y su try/catch.

const URL_API = 'http://localhost:3000';

// fetch no lanza error con respuestas HTTP fallidas: lo construimos nosotros
// y le añadimos el código para que quien capture pueda distinguirlo.
function errorDeRespuesta(respuesta, accion, coleccion) {
  const error = new Error('Error ' + respuesta.status + ' al ' + accion + ' ' + coleccion);
  error.status = respuesta.status;
  return error;
}

// Devuelve todos los elementos de una colección.
// parametros es opcional: un URLSearchParams con filtros, búsqueda y orden
// (por ejemplo ?q=platos&categoriaId=2&_sort=titulo&_order=asc).
export async function obtenerTodos(coleccion, parametros) {
  let url = URL_API + '/' + coleccion;

  if (parametros) {
    const consulta = parametros.toString();
    if (consulta !== '') {
      url += '?' + consulta;
    }
  }

  const respuesta = await fetch(url);
  if (!respuesta.ok) {
    throw errorDeRespuesta(respuesta, 'leer', coleccion);
  }
  return respuesta.json();
}

// Devuelve un elemento por su id (o null si no existe: ese 404 es una
// respuesta normal, no un fallo del servidor).
export async function obtenerPorId(coleccion, id) {
  const respuesta = await fetch(URL_API + '/' + coleccion + '/' + encodeURIComponent(id));

  if (respuesta.status === 404) {
    return null;
  }
  if (!respuesta.ok) {
    throw errorDeRespuesta(respuesta, 'leer', coleccion);
  }
  return respuesta.json();
}

// Crea un elemento (POST). No se envía id: json-server lo genera.
export async function crear(coleccion, dato) {
  const respuesta = await fetch(URL_API + '/' + coleccion, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dato),
  });

  if (!respuesta.ok) {
    throw errorDeRespuesta(respuesta, 'crear en', coleccion);
  }
  return respuesta.json();
}

// Cambia solo los campos que se envían (PATCH): el resto se queda como estaba.
export async function actualizar(coleccion, id, datos) {
  const respuesta = await fetch(URL_API + '/' + coleccion + '/' + encodeURIComponent(id), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
  });

  if (!respuesta.ok) {
    throw errorDeRespuesta(respuesta, 'actualizar en', coleccion);
  }
  return respuesta.json();
}

// Sustituye el registro entero (PUT): hay que enviar todos sus campos,
// incluidos los que no cambian, porque desaparece lo que no se mande.
export async function reemplazar(coleccion, id, registro) {
  const respuesta = await fetch(URL_API + '/' + coleccion + '/' + encodeURIComponent(id), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...registro, id }),
  });

  if (!respuesta.ok) {
    throw errorDeRespuesta(respuesta, 'reemplazar en', coleccion);
  }
  return respuesta.json();
}

// Borra un elemento por id. Devuelve true si el servidor lo ha borrado.
export async function borrar(coleccion, id) {
  const respuesta = await fetch(URL_API + '/' + coleccion + '/' + encodeURIComponent(id), {
    method: 'DELETE',
  });

  if (!respuesta.ok) {
    throw errorDeRespuesta(respuesta, 'borrar en', coleccion);
  }
  return true;
}
