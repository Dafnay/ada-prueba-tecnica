// Iniciales para el círculo de la cabecera en móvil: la primera letra de las dos primeras
// palabras que empiezan por mayúscula, para saltarse partículas como «de» o «la»
// ("María de los Ángeles Fernández" → "MÁ"). Si ninguna empieza por mayúscula, la primera
// letra de la primera palabra. Sin nombre, "" (charAt de una palabra vacía da "").
export function getInitials(displayName) {
  const words = (displayName ?? '').trim().split(/\s+/)
  const capitalized = words.filter((word) => /^\p{Lu}/u.test(word))
  const chosen = capitalized.length > 0 ? capitalized.slice(0, 2) : words.slice(0, 1)
  return chosen.map((word) => word.charAt(0)).join('').toLocaleUpperCase('es')
}
