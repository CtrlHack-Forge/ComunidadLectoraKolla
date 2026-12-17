# K0-07 — Revisión de la configuración de login (Auth) · y N-08

> **Responsable:** Gera · **Fecha:** 2026-12-17 · **Estado:** Parte de solo lectura hecha; **falta la parte del Dashboard** (necesita entrar al Dashboard de Supabase con la cuenta dueña).
> Esta revisión **no cambia nada**. Los ajustes (N-08) se hacen después, uno por uno, anotando el valor anterior.

## 1. Lo que ya se pudo comprobar sin el Dashboard

### Usuarios (conteos agregados, sin datos personales)
| Proveedor | Usuarios | Confirmados | Confirmados en el mismo segundo del alta | Último alta |
|---|---|---|---|---|
| email | 2 | 2 | 2 | 2025-11-26 |
| google | 4 | 4 | 4 | 2025-12-01 |

- **Confirmación de correo: desactivada** (inferido). Los usuarios por correo quedaron confirmados al instante, y el código lo dice: `services/auth.ts` → "registerUser modificado para auto-login sin confirmación". → Cualquiera puede registrarse con un correo que no es suyo.
- **Sin altas en el último año** (la última es del 2025-12-01). No hay señales de registros masivos ni de abuso por esta vía.
- Los perfiles: el rol se toma del valor por defecto (`reader`); el `role` que manda el formulario de registro se ignora (trigger `handle_auth_user_insert`). Bien.

### Direcciones a las que el login redirige (código)
Estas son las URLs que deben estar en **Redirect URLs** del Dashboard (y ninguna más):

| Flujo | URL | Archivo |
|---|---|---|
| Google (botón de login) | `<origen>/<redirect>` — el destino viene de `?redirect=` | `LoginForm.tsx:56-60` |
| Google (contexto) | `<origen>/biblioteca` | `AuthContext.tsx:39-42` |
| Google (registro) | `<origen>/auth/callback` | `services/auth.ts:17` |
| Recuperar contraseña | `<origen>/auth/update-password` | `ResetForm.tsx:31-35` |

`<origen>` = `http://localhost:3000` en local y el dominio de Vercel en producción.
⚠️ **Redirección abierta (hallazgo nuevo, análisis estático, no ejecutado):** `logIn.tsx:13` toma `?redirect=` de la URL sin validarlo, y `LoginForm` lo usa en dos sitios:
- `router.replace(redirectParam)` tras el login con correo (`LoginForm.tsx:41`): con `?redirect=//otro-sitio.com` el navegador sale de Kolla.
- `` `${window.location.origin}${redirectParam}` `` para Google (`LoginForm.tsx:59`): con `?redirect=@otro-sitio.com` queda `https://<dominio>@otro-sitio.com`, que apunta a `otro-sitio.com`. Supabase solo lo bloquea si no coincide con las *Redirect URLs* (otra razón para no tener comodines).

Arreglo propuesto (tarea nueva para la app, junto a K3-09): aceptar `redirect` solo si empieza por `/` y no por `//` ni contiene `@` o `\`; si no, usar `/biblioteca`.

### Asesor de seguridad
Pendiente de la parte Dashboard: "Leaked password protection" estaba **desactivada** el 2026-11-18 (S-14). Se activa en N-08.

## 2. Lista para revisar en el Dashboard (anotar el valor que hay hoy)

**Authentication → URL Configuration**
- [ ] *Site URL* = dominio de producción (no `localhost`). Valor hoy: ___
- [ ] *Redirect URLs*: solo los de la tabla de arriba, para `localhost:3000` y el dominio de producción. **Sin comodines** amplios. Valor hoy: ___

**Authentication → Providers → Email**
- [ ] *Confirm email*: hoy (inferido) **apagado**. Recomendación: **encender** (decidir en reunión: afecta a K3-05 y al flujo de registro). Valor hoy: ___
- [ ] *Secure email change* encendido. Valor hoy: ___
- [ ] Largo mínimo de contraseña ≥ 8 y requisitos. Valor hoy: ___
- [ ] *Leaked password protection* (N-08): **encender**. Valor hoy: ___ (puede requerir plan Pro; si no está disponible, anotarlo)

**Authentication → Providers → Google**
- [ ] Activado, con *Client ID* del proyecto correcto. En Google Cloud Console, los *Authorized redirect URIs* deben ser solo `https://qiolmvlqilnxqrbrkzux.supabase.co/auth/v1/callback`.
- [ ] *Skip nonce check*: apagado.

**Authentication → Rate Limits / Attack Protection**
- [ ] Límites de envío de correos y de registros por IP en valores por defecto o más estrictos. Valor hoy: ___
- [ ] CAPTCHA (opcional; decidir si se usa).

**Authentication → Sessions**
- [ ] Duración de sesión y "single session per user": anotar. Valor hoy: ___

**Authentication → Users** (solo mirar, no borrar)
- [ ] Los 2 perfiles de prueba sin usuario Auth (ver `docs/db/01_schema.md`) y la cuenta de `/test-signup` (`a@a.com`): ¿existen? Anotar; se borran en K3-06 con respaldo previo.

**Logs → Auth / API** (registros de uso indebido; retención corta en plan gratuito)
- [ ] Buscar llamadas a `/rest/v1/rpc/soft_delete_story_and_chapters`, `/rpc/create_chapter` y `PATCH /rest/v1/profiles` hechas **sin sesión** o con `role` en el cuerpo. Anotar si hay.
- [ ] Buscar picos de `signup` o de `token?grant_type=password` fallidos.

## 3. Resultado
- [ ] Valores anotados arriba · fecha ___ · quién ___
- [ ] Cambios propuestos para N-08 (lista): ___
