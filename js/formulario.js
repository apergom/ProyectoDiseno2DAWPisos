export function valorDe(campo) {
  if (campo.type === 'checkbox') {
    return campo.checked;
  }
  if (campo.type === 'number') {
    return campo.value === '' ? '' : Number(campo.value);
  }
  return campo.value.trim();
}

export function leerDatos(campos) {
  const datos = {};
  for (const campo of campos) {
    datos[campo.name] = valorDe(campo);
  }
  return datos;
}

export function prepararFormulario(formulario, validadores, alGuardar) {
  const campos = [];
  const tocados = [];

  for (const elemento of formulario.elements) {
    if (elemento.name && validadores[elemento.name]) {
      campos.push(elemento);
    }
  }

  function buscarError(campo) {
    return formulario.querySelector('[data-error-para="' + campo.name + '"]');
  }

  function mostrarError(campo, mensaje) {
    const parrafo = buscarError(campo);

    if (mensaje) {
      campo.setAttribute('aria-invalid', 'true');
      if (parrafo) {
        parrafo.textContent = mensaje;
        parrafo.hidden = false;
      }
    } else {
      campo.removeAttribute('aria-invalid');
      if (parrafo) {
        parrafo.textContent = '';
        parrafo.hidden = true;
      }
    }
  }

  function validarCampo(campo) {
    const validador = validadores[campo.name];
    const mensaje = validador(valorDe(campo), campo);
    mostrarError(campo, mensaje);
    return mensaje;
  }

  function validarTocados(excepto) {
    for (const nombre of tocados) {
      const campo = formulario.elements[nombre];
      if (campo && campo !== excepto) {
        validarCampo(campo);
      }
    }
  }

  formulario.addEventListener('focusout', function (event) {
    const campo = event.target;
    if (!campos.includes(campo)) {
      return;
    }
    if (!tocados.includes(campo.name)) {
      tocados.push(campo.name);
    }
    validarCampo(campo);
  });

  function alCambiar(event) {
    const campo = event.target;
    if (!campos.includes(campo)) {
      return;
    }
    if (tocados.includes(campo.name)) {
      validarCampo(campo);
    }
    validarTocados(campo);
  }

  formulario.addEventListener('input', alCambiar);
  formulario.addEventListener('change', alCambiar);

  let guardando = false;

  formulario.addEventListener('submit', function (event) {
    event.preventDefault();

    if (guardando) {
      return;
    }

    let primerError = null;

    for (const campo of campos) {
      if (!tocados.includes(campo.name)) {
        tocados.push(campo.name);
      }
      if (validarCampo(campo) && primerError === null) {
        primerError = campo;
      }
    }

    if (primerError) {
      primerError.focus();
      return;
    }

    guardando = true;
    Promise.resolve(alGuardar(leerDatos(campos))).finally(function () {
      guardando = false;
    });
  });

  function limpiarErrores() {
    tocados.length = 0;
    for (const campo of campos) {
      mostrarError(campo, null);
    }
  }

  function limpiar() {
    formulario.reset();
    limpiarErrores();
  }

  return { campos: campos, limpiar: limpiar, limpiarErrores: limpiarErrores };
}

export function enlazarContador(campo) {
  const contador = document.querySelector('[data-contador-para="' + campo.name + '"]');

  function actualizar() {
    if (contador) {
      contador.textContent = campo.value.length + ' / ' + campo.maxLength;
    }
  }

  campo.addEventListener('input', actualizar);
  actualizar();

  return actualizar;
}
