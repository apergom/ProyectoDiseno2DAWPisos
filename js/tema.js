const casilla = document.querySelector("#tema");
const guardado = localStorage.getItem("tema");

if (guardado) casilla.checked = guardado === "oscuro";
casilla.addEventListener("change", () => localStorage.setItem("tema", casilla.checked ? "oscuro" : "claro"));
