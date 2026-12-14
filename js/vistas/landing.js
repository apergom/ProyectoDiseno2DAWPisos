export default {
  titulo: 'Inicio',
  montar(contenedor) {
    contenedor.innerHTML = `
      <header class="stack stack--apretada">
        <h1>Las tareas del piso, repartidas sin discusiones</h1>
        <p class="suave">Planificador para que las personas que comparten piso repartan y den seguimiento a las tareas del hogar sin discutir por quién toca cada cosa.</p>
      </header>
      <ul class="grid grid--tareas" role="list">
        <li>
          <article class="tarjeta tarjeta--columna">
            <h2 class="tarjeta__titulo">Reparte</h2>
            <p class="tarjeta__meta">Cada tarea tiene persona responsable, día y hora.</p>
          </article>
        </li>
        <li>
          <article class="tarjeta tarjeta--columna">
            <h2 class="tarjeta__titulo">Sigue</h2>
            <p class="tarjeta__meta">El progreso de la semana se actualiza al marcar cada tarea.</p>
          </article>
        </li>
        <li>
          <article class="tarjeta tarjeta--columna">
            <h2 class="tarjeta__titulo">Comparte</h2>
            <p class="tarjeta__meta">Todo el piso ve las mismas tareas, el calendario y el chat.</p>
          </article>
        </li>
      </ul>
      <p class="cluster">
        <a class="boton" href="#/login">Iniciar sesión</a>
        <a class="boton boton--secundario" href="#/registro">Crear una cuenta</a>
      </p>
      <p class="nota">También puedes escribirnos desde <a class="enlace" href="#/contacto">Contacto</a> o leer los <a class="enlace" href="#/mensajes">mensajes</a> del piso.</p>
    `;
  }
};
