const URL_API = 'http://localhost:3000';

function errorDeRespuesta(respuesta, accion, coleccion) {
  const error = new Error('Error ' + respuesta.status + ' al ' + accion + ' ' + coleccion);
  error.status = respuesta.status;
  return error;
}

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

export async function borrar(coleccion, id) {
  const respuesta = await fetch(URL_API + '/' + coleccion + '/' + encodeURIComponent(id), {
    method: 'DELETE',
  });

  if (!respuesta.ok) {
    throw errorDeRespuesta(respuesta, 'borrar en', coleccion);
  }
  return true;
}
