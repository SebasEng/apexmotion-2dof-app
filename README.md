# ApexMotion Paddock

Práctica optativa de Aplicaciones Móviles: complemento del proyecto final ApexMotion 2DOF con cuentas de usuario (Google vía Supabase) y reservas de cabinas de simulación con check-in por QR.

Expo SDK 58 · TypeScript estricto · expo-router · corre en **Expo Go**.

## Correr en desarrollo

```bash
npm install
npx expo start
```

Escanea el QR con Expo Go (Android). Si el celular y la laptop no están en la misma red, usa `npx expo start --tunnel`.

## Estado

- Fase 0: verificación de compatibilidad ([docs/fase0-compatibilidad.md](docs/fase0-compatibilidad.md)) y subagente revisor en `.claude/agents/`.
- Fase 1: esqueleto con expo-router, tema con los tokens del diseño y las 8 pantallas navegables con datos simulados (sesión simulada en memoria).
- Fase 2: base de datos en Supabase con RLS, restricción de exclusión contra traslapes y RPC de check-in (12 pruebas SQL).

## Base de datos (Supabase)

Migraciones en `supabase/migrations/` (correr en orden), datos en `supabase/seed.sql` y pruebas en `supabase/tests/pruebas_fase2.sql`.

| Tabla | Qué guarda | Quién la lee |
|---|---|---|
| `profiles` | Nombre y foto de Google (los crea un trigger al registrarse) | Solo su dueño |
| `pistas` | 6 circuitos | Cualquier usuario con sesión |
| `cabinas` | `id`, `estado` y `qr_key` (SHA-256 de la clave del QR) | `id` y `estado` sí; `qr_key` nunca |
| `reservas` | Reservas de usuario y bloqueos | Solo las propias; la disponibilidad se consulta con `horarios_ocupados()` sin datos personales |

RPC: `horarios_ocupados(desde, hasta)`, `checkin_cabina(payload)` y `demo_preparar_escenarios(modo)` (solo demo).

Reglas que impone la base de datos (no la app):

- Dos reservas activas de la misma cabina no se enciman (restricción de exclusión, error `23P01`).
- Cada usuario tiene como máximo 3 reservas activas a futuro (`AX001`) y nunca dos cabinas a la vez (`AX002`).
- Solo 30 o 60 minutos, no en el pasado, a 14 días como máximo y nunca en una cabina en mantenimiento.
- El check-in responde en este orden: `valido` (se acepta llegar 10 min antes) → `expirado` (tu reserva terminó hace menos de 2 h) → `ajena` → `sin_reserva`. Una cabina inexistente y una firma falsa dan el mismo `invalido`, para no revelar qué cabinas existen.

Pruebas: `npm run test:db` corre las migraciones y las 12 pruebas en PGlite (Postgres 17 en WASM), sin Docker ni conexión. Las mismas pruebas se pueden pegar en el SQL Editor de Supabase.

Notas de operación:

- `seed.sql` restablece el estado y la clave de las 3 cabinas cada vez que se corre.
- La demo reemplaza cualquier demo anterior (una a la vez). **Antes de un uso real**: `revoke execute on function public.demo_preparar_escenarios(text) from authenticated;`

### Fuentes de los datos de pistas

- Longitud y número de vueltas: páginas de carrera 2026 de formula1.com ([México](https://www.formula1.com/en/racing/2026/mexico), [Italia](https://www.formula1.com/en/racing/2026/italy), [Gran Bretaña](https://www.formula1.com/en/racing/2026/great-britain), [Japón](https://www.formula1.com/en/racing/2026/japan), [Brasil](https://www.formula1.com/en/racing/2026/brazil), [Mónaco](https://www.formula1.com/en/racing/2026/monaco)), consultadas el 16-nov-2026.
- Curvas: formula1.com no las publica en esas páginas. Monza (11) sale de la [guía de circuito de formula1.com](https://formula1.com/en/latest/article/circuit-guide-everything-you-need-to-know-about-the-autodromo-nazionale-monza.51PKqBRlxNs0fzLWQzsnd0); el resto (17, 18, 18, 15, 19) de guías públicas de circuitos. Son de referencia.

## Avisos

- **Claves de los QRs de prueba.** `docs/qrs-prueba/` contiene las claves de las 3 cabinas de demostración. Son desechables y solo sirven para la práctica; quien lea el repo puede generar un QR válido para esas cabinas. Nunca se reutilizan en un despliegue real.
- **Trazados.** `src/data/trazados.json` se generó a partir de [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits) (© 2019-2025 Tomislav Bacinger, licencia MIT, texto en [docs/LICENCIA_f1-circuits.txt](docs/LICENCIA_f1-circuits.txt)).

La arquitectura, la configuración de Supabase y Google, y el checklist de pruebas se documentan en la fase 6.
