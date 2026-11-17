# ApexMotion Paddock

Práctica optativa de Aplicaciones Móviles: complemento del proyecto final ApexMotion 2DOF con cuentas de usuario (Google vía Supabase) y reservas de cabinas de simulación con check-in por QR.

Expo SDK 58 · TypeScript estricto · expo-router · corre en **Expo Go**.

## Correr en desarrollo

```bash
npm install
npm run start:lan
```

Escanea el QR con Expo Go (Android). `start:lan` es `npx expo start` con el host como nombre (`192-168-1-188.nip.io`) en lugar de la IP: Supabase rechaza URLs de regreso con IP, y sin esto el login con Google termina en `localhost:3000` (ver "Problemas comunes"). Si el celular y la laptop no están en la misma red, usa `npx expo start --tunnel`.

## Estado

- Fase 0: verificación de compatibilidad ([docs/fase0-compatibilidad.md](docs/fase0-compatibilidad.md)) y subagente revisor en `.claude/agents/`.
- Fase 1: esqueleto con expo-router, tema con los tokens del diseño y las 8 pantallas navegables con datos simulados (sesión simulada en memoria).
- Fase 2: base de datos en Supabase con RLS, restricción de exclusión contra traslapes y RPC de check-in (12 pruebas SQL).
- Fase 3: acceso con Google (OAuth web de Supabase con PKCE), sesión cifrada persistente y rutas protegidas.
- Fase 4: reservas conectadas a Supabase, escáner QR con expo-camera (una lectura = una llamada), Entorno listo con datos reales y Modo demo oculto (mantén presionada tu tarjeta en Perfil).
- Fase 5: 3D con un DOM component de Expo (three + react-three-fiber + drei): plataforma giratoria, circuito isométrico, garage con 6 perspectivas y salida por el pit lane; calidad adaptativa por FPS; pantalla de Créditos.

## Login con Google (cómo funciona y cómo configurarlo)

Google nunca regresa a la app: regresa al callback HTTPS de Supabase, Supabase valida la identidad y luego abre la app con un `code` de un solo uso (PKCE). La app canjea ese `code` por una sesión con el `code_verifier` que guardó antes de abrir el navegador. Por eso funciona en Expo Go sin esquema propio.

```
App ──signInWithOAuth (PKCE)──► Supabase ──► Google (elegir cuenta)
 ▲                                  │◄──────────┘ (callback HTTPS)
 └── exp://…/--/auth/callback?code= ┘
App ──exchangeCodeForSession(code)──► Supabase ──► sesión
```

Configuración (una sola vez):

1. **Google Cloud** → selector de proyecto → *New project* (`ApexMotion Paddock`).
2. **Google Auth Platform** (☰ → *APIs & Services* → *OAuth consent screen* → *Get started*): nombre de la app, correo de soporte, audiencia **External**.
3. **Google Auth Platform → Audience**: estado **Testing**; en *Test users* → *Add users*, agrega tu cuenta y la de Sebas.
4. **Google Auth Platform → Data Access** → *Add or remove scopes*: `openid`, `userinfo.email`, `userinfo.profile`.
5. **Supabase → Authentication → Sign In / Providers → Google**: copia la *Callback URL* (`https://<ref>.supabase.co/auth/v1/callback`).
6. **Google Auth Platform → Clients → Create client** → tipo **Web application** → en *Authorized redirect URIs* pega la URL del paso 5 → *Create*. No hace falta cliente Android ni SHA-1.
7. **Supabase → Authentication → Sign In / Providers → Google**: activa el proveedor, pega el *Client ID* y el *Client Secret* del paso 6 y guarda. El Client Secret vive solo ahí: nunca en la app ni en Git.
8. **Supabase → Authentication → URL Configuration → Redirect URLs** → *Add URL*: `exp://**` y `apexpaddock://**`.
9. Copia `.env.example` como `.env`, pega la URL y la clave *publishable* (botón **Connect**) y reinicia con `npx expo start --clear`.

> **`exp://**` es SOLO para desarrollo.** Acepta cualquier dirección de Expo Go (la IP de la laptop cambia, y con `--tunnel` es `exp://…exp.direct`). Antes de cualquier uso real se quita y se deja solo la URL exacta de la build (`apexpaddock://auth/callback`).

Si el celular y la laptop no se ven en la red (Wi-Fi de la universidad con aislamiento), usa `npx expo start --tunnel`; `exp://**` también cubre esa URL.

Problemas comunes:

- **El navegador se queda en `localhost:3000` después de elegir la cuenta**: Supabase no aceptó el `redirectTo` y mandó al *Site URL*. Dos causas:
  1. Falta `exp://**` en Redirect URLs.
  2. **El host es una IP.** Supabase rechaza `exp://192.168.1.188:8081/...` aunque `exp://**` esté en la lista (comprobado el 16-nov-2026: con `exp://host:8081/...` o `exp://abc.exp.direct/...` sí regresa). Por eso existe `npm run start:lan`, que usa `192-168-1-188.nip.io`, un DNS público que resuelve a la misma IP local. Alternativa: `npx expo start --tunnel`.
- **"Inicio cancelado" sin haber cancelado**: mismas causas que el punto anterior. En desarrollo la consola muestra el `redirectTo` exacto: debe empezar con `exp://` seguido de un nombre, no de una IP.
- **Pantalla roja "Configuración de Supabase inválida"**: falta `.env` o una variable. La app valida las claves al arrancar a propósito; en una build de producción esto cerraría la app, por eso `.env` se revisa antes de compilar.

## 3D (DOM component)

`src/components/escena3d/Escena3D.tsx` lleva la directiva `'use dom'`: corre en un WebView dentro de Expo Go con three, @react-three/fiber y drei. El lado nativo (`VistaEscena3D.tsx`) le pasa props serializables (`escena`, `vista`, `autoRotar`, `calidad`) y recibe tres acciones (`onListo`, `onFps`, `onError`) que valida antes de usarlas.

- El modelo `assets/models/car.glb` (W17, CC BY 4.0, ver Créditos) viaja dentro del paquete: Metro lo trata como asset (`metro.config.js`) y se carga con `require()`. `useGLTF` usa meshopt y tiene Draco desactivado, así que no se descarga nada de internet; en el navegador se comprobó que la escena solo pide el bundle y el `.glb`.
- Calidad adaptativa: si dos reportes seguidos (≈ 4 s) bajan de 30 fps, pasa de alta a media y luego a baja (DPR 1, sin sombras de contacto ni antialiasing). Nunca vuelve a subir. El contador de FPS solo aparece en desarrollo.
- Si `metro.config.js` cambia, reinicia el servidor (`npm run start:lan -- --clear`): Metro solo lee su configuración al arrancar.
- Regla: nada de `react-native`, `react-native-svg` ni `lucide` dentro de `escena3d/web` o `Escena3D.tsx`; romperían el bundle web.
- Seguridad del túnel: `@expo/dom-webview` no admite `onShouldStartLoadWithRequest` ni `originWhitelist`, así que `web/guardiaRed.ts` solo deja pedir recursos del mismo origen, `blob:`, `data:` y `file:`, y anula `window.open`. Las URLs de CDN que trae el código de drei (Draco, presets de HDRI, textos) no se usan y, si algo las pidiera, quedarían bloqueadas (probado).
- Rendimiento: cada escena se monta solo con su pantalla enfocada (un solo contexto WebGL a la vez); la calidad estable se recuerda entre visitas; el medidor descarta pausas de más de 250 ms para no bajar la calidad por error.

## Pruebas

```bash
npm test          # lógica crítica en TypeScript: QR, candado de escaneo, disponibilidad, errores (node --test, con cobertura)
npm run test:db   # 12 pruebas SQL con dos usuarios en PGlite
```

`npm test` lee los 7 QRs de `docs/qrs-prueba/qrs_prueba.json`: 01-05 pasan el filtro del cliente (04 y 05 los rechaza el servidor) y 06-07 se rechazan sin llamar a la red. También prueba que 10 lecturas seguidas del mismo QR producen una sola llamada.

## Base de datos (Supabase)

Migraciones en `supabase/migrations/` (correr en orden; si ya corriste las 6 primeras, solo pega la nueva `20261117090000_checkin_proxima_reserva.sql`), datos en `supabase/seed.sql` y pruebas en `supabase/tests/pruebas_fase2.sql`.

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
- Si escaneas antes de tu horario, `sin_reserva` incluye `proxima` (inicio, fin y hora en que abre el check-in) de tu siguiente reserva en ESA cabina. Por prioridad, `expirado` y `ajena` ganan sobre ese aviso.
- Horarios: cualquier inicio de 07:00 a 23:45 en cuartos de hora, o "Ahora" (redondeado a 5 min); duración fija de 30 o 60 min.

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
