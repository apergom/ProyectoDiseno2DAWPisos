function aHexadecimal(bytes) {
  let salida = '';
  for (const byte of bytes) {
    salida += byte.toString(16).padStart(2, '0');
  }
  return salida;
}

function huellaSencilla(texto) {
  let hash = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    hash ^= texto.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return 'simple:' + (hash >>> 0).toString(16);
}

export async function hashContrasena(texto) {
  if (window.crypto && window.crypto.subtle) {
    const datos = new TextEncoder().encode(texto);
    const resumen = await window.crypto.subtle.digest('SHA-256', datos);
    return 'sha256:' + aHexadecimal(new Uint8Array(resumen));
  }
  return huellaSencilla(texto);
}
