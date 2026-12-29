// Requisitos para contraseñas nuevas (registro y cambio de contraseña).
// No se usan al iniciar sesión: las cuentas ya creadas siguen entrando igual.
export const PASSWORD_MIN_LENGTH = 8;

export const PASSWORD_HINT = `Mínimo ${PASSWORD_MIN_LENGTH} caracteres, con mayúscula, minúscula y número.`;

/** Devuelve qué le falta a la contraseña, o null si cumple todo. */
export function getPasswordError(password: string): string | null {
  const missing: string[] = [];

  if (password.length < PASSWORD_MIN_LENGTH) missing.push(`${PASSWORD_MIN_LENGTH} caracteres o más`);
  if (!/\p{Lu}/u.test(password)) missing.push("una mayúscula");
  if (!/\p{Ll}/u.test(password)) missing.push("una minúscula");
  if (!/[0-9]/.test(password)) missing.push("un número");

  return missing.length ? `Le falta: ${missing.join(", ")}.` : null;
}
