// Solo rutas internas: así un ?redirect= manipulado no puede sacar al usuario de la app.
export function safeRedirect(value) {
  if (typeof value !== 'string') return '/'
  if (!value.startsWith('/')) return '/'
  // Caracteres de control (saltos de línea, tabuladores…): ninguna ruta de la app los usa.
  if ([...value].some(isControlCharacter)) return '/'
  if (value.startsWith('//') || value.startsWith('/\\')) return '/'
  return value
}

function isControlCharacter(char) {
  const code = char.charCodeAt(0)
  return code < 0x20 || code === 0x7f
}
