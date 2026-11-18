# ApexMotion Paddock

Práctica optativa de Aplicaciones Móviles (entrega: 17-nov-2026). Complementa el proyecto final **ApexMotion 2DOF** con lo que ese proyecto no resolvió: **cuentas de usuario** (Google vía Supabase) y **reservas de cabinas de simulación** con check-in por QR, más un garage 3D del monoplaza.

Expo SDK 58 · React Native 0.88 · TypeScript estricto · expo-router · Supabase · three.js en un DOM component · corre completa en **Expo Go** (probada en un Samsung A51, Android 13).

## Contenido

1. [Cómo correrla](#cómo-correrla)
2. [Instalación en Expo Go (Android e iOS)](#instalación-en-expo-go-android-e-ios)
3. [Arquitectura](#arquitectura)
4. [Estructura del proyecto](#estructura-del-proyecto)
5. [Login con Google](#login-con-google)
6. [Base de datos](#base-de-datos-supabase)
7. [Check-in por QR](#check-in-por-qr)
8. [3D](#3d-dom-component)
9. [Pruebas y checklist de aceptación](#pruebas-y-checklist-de-aceptación)
10. [Decisiones que se apartan del prompt original](#decisiones-que-se-apartan-del-prompt-original)
11. [Avisos y créditos](#avisos-y-créditos)

## Cómo correrla

Requisitos: Node 22.13 o superior (lo exige Expo SDK 58), Expo Go en el celular, un proyecto de Supabase configurado ([Login](#login-con-google) y [Base de datos](#base-de-datos-supabase)). Si es la primera vez en otra computadora, sigue la guía paso a paso de la siguiente sección.

```bash
npm install
cp .env.example .env      # pega la URL y la clave publishable de Supabase
npm run start:lan
```

Escanea el QR con Expo Go. `start:lan` es `npx expo start` con el host como **nombre** (`192-168-1-188.nip.io`) en vez de la IP, porque Supabase rechaza URLs de regreso cuyo host es una IP (ver [Problemas comunes](#problemas-comunes)). Si el celular y la laptop no están en la misma red, usa `npx expo start --tunnel`.

| Comando | Qué hace |
|---|---|
| `npm run start:lan` | Servidor de desarrollo para Expo Go |
| `npm test` | 50 pruebas de la lógica crítica (QR, candado de escaneo, disponibilidad, errores, calidad 3D, guardia de red) |
| `npm run test:db` | 13 pruebas SQL con dos usuarios en PGlite (PostgreSQL 18.6 compilado a WASM, sin Docker) |
| `npx tsc --noEmit` / `npx expo lint` / `npx expo-doctor` | Tipos, lint y salud del proyecto |

## Instalación en Expo Go (Android e iOS)

Guía para ejecutar el proyecto en otra computadora y otro teléfono (por ejemplo, para que Sebas lo pruebe). Estado de las pruebas: **Android está probado** (Samsung A51, Android 13); **iOS no se ha probado** en un iPhone y sus pasos vienen de la [documentación de Expo](https://docs.expo.dev/get-started/set-up-your-environment/) consultada el 17-nov-2026.

### 1. En la computadora (igual para Android e iOS)

1. Instala **Node.js 22.13 o superior** ([nodejs.org](https://nodejs.org)) y **Git**. Comprueba con `node --version`.
2. Acepta la invitación al repositorio (llega por correo y en [github.com/notifications](https://github.com/notifications)) y clónalo:
   ```bash
   git clone https://github.com/hp1570/ibero-apexmotion-paddock.git
   cd ibero-apexmotion-paddock
   npm install
   ```
3. Crea el archivo `.env` (no está en el repositorio a propósito):
   ```bash
   cp .env.example .env        # en Windows (cmd): copy .env.example .env
   ```
   Abre `.env` y pega la **URL** y la **clave pública** (`publishable`/`anon`) del proyecto de Supabase. Pídeselas a Hernán por mensaje privado. Nunca pegues ahí la `service_role` ni el Client Secret de Google: la app se niega a arrancar con una clave secreta.
4. Tu cuenta de Google debe estar en la lista de **usuarios de prueba** del proyecto de Google Cloud (la app está en modo *Testing*). Hernán ya agregó a Sebas; si entras con otra cuenta, pídele que la agregue.
5. Conecta la computadora y el teléfono a la **misma red Wi-Fi**. En Windows, si el firewall pregunta, permite a Node en redes **privadas**.
6. Arranca el servidor de desarrollo con el comando del proyecto (no con `npx expo start` a secas):
   ```bash
   npm run start:lan
   ```
   Si las redes no se ven entre sí (Wi-Fi de escuela o de cafetería), usa el modo túnel, que es más lento: `npx expo start --tunnel`.

> **¿Por qué `start:lan`?** Supabase rechaza direcciones de regreso cuyo host es una IP, y el inicio de sesión con Google se quedaría en `localhost:3000`. `start:lan` anuncia la computadora con un nombre `*.nip.io` en lugar de la IP (ver [Problemas comunes](#problemas-comunes)).

### 2. En un teléfono Android (probado)

1. Instala **Expo Go** desde [Google Play](https://play.google.com/store/apps/details?id=host.exp.exponent). No necesita cuenta de Expo.
2. Abre Expo Go, toca **Scan QR code** y escanea el QR que apareció en la terminal.
3. Espera a que cargue el paquete: aparece la pantalla de **Acceso**. Toca **Continuar con Google**, elige tu cuenta y regresas a la app con la sesión iniciada.
4. Al abrir el escáner, concede el permiso de cámara. Para probar el check-in usa los QR de [`docs/qrs-prueba`](docs/qrs-prueba) (la hoja `hoja_qrs_prueba.pdf`, en otra pantalla o impresa) o el modo demo (ver [Check-in por QR](#check-in-por-qr)).

### 3. En un iPhone (sin probar)

Desde SDK 58, Expo documenta que para instalar Expo Go en un iPhone físico **se necesita una suscripción activa al Apple Developer Program** (de pago) y que Expo Go se distribuye por TestFlight:

1. Ten una suscripción activa al **Apple Developer Program**.
2. En la computadora ejecuta `npx eas-cli@latest go` para construir Expo Go.
3. En el iPhone instala **TestFlight** desde la App Store.
4. En App Store Connect, abre la app Expo Go, pestaña **TestFlight**, y agrega tu correo de Apple ID como **probador interno**. Acepta la invitación que llega por correo e instala Expo Go desde TestFlight.
5. Inicia sesión con la **misma cuenta de Expo** en la computadora y en el teléfono: ejecuta `npx expo login` en la computadora y, en Expo Go, toca el ícono de cuenta (arriba a la derecha) e inicia sesión con esa cuenta. Sin esto, Expo Go no abre el proyecto en un iPhone físico.
6. Con `npm run start:lan` corriendo, escanea el QR de la terminal con la app **Cámara** del iPhone y ábrelo en Expo Go.
7. Toca **Continuar con Google** y concede el permiso de cámara cuando la app lo pida.

Alternativas si no se tiene la suscripción de Apple: probar en **Android**, o en el **simulador de iOS** (solo en macOS con Xcode): con el servidor corriendo, presiona `i` en la terminal.

### 4. Si algo falla

| Síntoma | Causa y solución |
|---|---|
| El navegador de Google se queda en `localhost:3000` | No se usó `npm run start:lan` (la dirección tiene IP) o falta `exp://**` en Supabase → Authentication → URL Configuration. Reinicia con `npm run start:lan -- --clear` |
| Pantalla roja "Configuración de Supabase inválida" | Falta `.env`, falta una variable o es una clave secreta. Corrige `.env` y reinicia con `--clear` |
| `Access blocked` o "app no verificada" de Google | La cuenta no está en *usuarios de prueba* del proyecto de Google Cloud |
| El teléfono no encuentra la computadora (tiempo de espera agotado) | Redes distintas o firewall. Misma Wi-Fi, permitir Node en red privada, o `npx expo start --tunnel` |
| Expo Go dice que el proyecto es de otra versión | Expo Go debe ser la que soporta **SDK 58**; actualízala desde la tienda |
| "Escena 3D no disponible" | El WebView no cargó; vuelve a abrir la pantalla. Si persiste, revisa que el teléfono tenga WebGL habilitado y reinicia Expo Go |

## Arquitectura

### App ↔ Supabase ↔ Google

```mermaid
flowchart LR
  subgraph Telefono["Samsung A51 · Expo Go"]
    App["App React Native<br/>expo-router"]
    Store["Sesión cifrada<br/>SecureStore + AsyncStorage"]
    App <--> Store
  end
  subgraph Supabase
    Auth["Auth<br/>(OAuth + PKCE)"]
    DB["Postgres<br/>RLS + exclusión"]
    RPC["RPC SECURITY DEFINER<br/>checkin_cabina · horarios_ocupados"]
  end
  Google["Google<br/>(cliente Web)"]
  App -- "1. signInWithOAuth (code_challenge S256)" --> Auth
  Auth -- "2. redirige" --> Google
  Google -- "3. callback HTTPS" --> Auth
  Auth -- "4. exp://…/--/auth/callback?code=" --> App
  App -- "5. exchangeCodeForSession(code + verifier)" --> Auth
  App -- "consultas con JWT del usuario" --> DB
  App -- "QR validado" --> RPC
  RPC --> DB
```

Google nunca regresa a la app: regresa a Supabase, que valida la identidad y abre la app con un `code` de un solo uso. La app lo canjea con el `code_verifier` que nunca salió del teléfono. Por eso funciona en Expo Go sin cliente Android ni SHA-1.

### App nativa ↔ DOM component 3D

```mermaid
flowchart LR
  subgraph Nativo["Lado nativo (Hermes)"]
    Pantalla["Garage · Paddock · Acceso · Pista"]
    Vista["VistaEscena3D<br/>valida acciones · calidad adaptativa"]
    Botones["Botones de perspectiva"]
    Pantalla --> Vista
    Botones -- "vista" --> Vista
  end
  subgraph WebView["DOM component 'use dom' (WebView)"]
    Escena["Escena3D<br/>three + r3f + drei"]
    Guardia["guardiaRed<br/>solo mismo origen"]
    GLB["car.glb (asset local)"]
    Escena --> GLB
    Guardia -.-> Escena
  end
  Vista -- "props: escena, vista, autoRotar, calidad" --> Escena
  Escena -- "onListo() · onFps(n) · onError(texto)" --> Vista
```

El túnel es pequeño y serializable: 4 props hacia el WebView y 3 acciones de regreso, todas validadas en el lado nativo.

## Estructura del proyecto

```
src/
  app/                    rutas (expo-router)
    (tabs)/               Inicio (Paddock), Pistas, Escanear, Reservas, Perfil
    acceso.tsx            login · auth/callback.tsx  respaldo del deep link
    garage.tsx · pista/[id].tsx · reservar.tsx · escaner.tsx · entorno.tsx
    demo.tsx (oculta) · creditos.tsx
  features/
    auth/                 PKCE, redirect, errores, sesión, usuario
    reservas/             API, disponibilidad (pura), errores (pura), hooks
    checkin/              protocolo QR (puro), candado de escaneo (puro), API, hoja de resultado
  components/
    escena3d/             Escena3D ('use dom'), VistaEscena3D (nativo), calidad y cámaras (puros)
      web/                escenas, estudio, monoplaza, guardia de red (solo web)
    ui/                   botones, texto, tarjetas, segmentado…
  lib/                    supabase, almacenamiento cifrado, env (zod), cryptoWeb
  theme/tokens.ts         colores, radios, fuentes del diseño
supabase/
  migrations/             7 migraciones SQL · seed.sql · tests/ (SQL + arnés PGlite)
tests/                    pruebas node --test (*.test.mts)
docs/                     compatibilidad (fase 0), QRs de prueba, créditos, evidencias
```

## Login con Google

Configuración (una sola vez):

1. **Google Cloud** → selector de proyecto → *New project* (`ApexMotion Paddock`).
2. **Google Auth Platform** (☰ → *APIs & Services* → *OAuth consent screen* → *Get started*): nombre de la app, correo de soporte, audiencia **External**.
3. **Google Auth Platform → Audience**: estado **Testing**; en *Test users* → *Add users*, tu cuenta y la de Sebas.
4. **Google Auth Platform → Data Access** → *Add or remove scopes*: `openid`, `userinfo.email`, `userinfo.profile`.
5. **Supabase → Authentication → Sign In / Providers → Google**: copia la *Callback URL* (`https://<ref>.supabase.co/auth/v1/callback`).
6. **Google Auth Platform → Clients → Create client** → **Web application** → en *Authorized redirect URIs* pega la URL del paso 5. No hace falta cliente Android ni SHA-1.
7. **Supabase → Authentication → Sign In / Providers → Google**: activa el proveedor, pega *Client ID* y *Client Secret* y **guarda**. El Client Secret vive solo ahí: nunca en la app ni en Git.
8. **Supabase → Authentication → URL Configuration → Redirect URLs**: `exp://**` y `apexpaddock://**`.
9. `.env` con la URL y la clave *publishable* (botón **Connect**); reinicia con `npm run start:lan -- --clear`.

> **`exp://**` es SOLO para desarrollo.** Acepta cualquier dirección de Expo Go. Antes de cualquier uso real se quita y se deja solo la URL exacta de la build (`apexpaddock://auth/callback`).

Cómo está hecho: `flowType: 'pkce'`, `detectSessionInUrl: false`, sesión cifrada (clave AES-256 en SecureStore, datos en AsyncStorage), intercambio del `code` idempotente (el resultado del navegador y el deep link comparten una sola promesa), ruta de respaldo `auth/callback` para Android, errores en español (cancelado, sin red, redirección no permitida, código vencido) y cierre de sesión que borra todo lo guardado.

### Problemas comunes

- **El navegador se queda en `localhost:3000`**: Supabase no aceptó el `redirectTo` y mandó al *Site URL*. O falta `exp://**`, o **el host es una IP**: Supabase rechaza `exp://192.168.1.188:8081/…` aunque `exp://**` esté permitido (comprobado el 16-nov-2026). Usa `npm run start:lan` o `--tunnel`.
- **"Inicio cancelado" sin haber cancelado**: mismas causas. En desarrollo la consola muestra el `redirectTo`; debe ser `exp://<nombre>…`, no una IP.
- **`validation_failed: provider is not enabled`**: el proveedor Google no está guardado en Supabase.
- **Pantalla roja "Configuración de Supabase inválida"**: falta `.env` o una variable. La app valida las claves al arrancar a propósito (y rechaza claves secretas).

## Base de datos (Supabase)

Corre en el **SQL Editor**, en orden, los archivos de `supabase/migrations/`, luego `supabase/seed.sql` y, para comprobar, `supabase/tests/pruebas_fase2.sql` (debe terminar en **TODAS LAS PRUEBAS PASARON**; todo ocurre en una transacción con `rollback`).

| Tabla | Qué guarda | Quién la lee |
|---|---|---|
| `profiles` | Nombre y foto de Google (las crea un trigger al registrarse) | Solo su dueño |
| `pistas` | 6 circuitos | Cualquier usuario con sesión |
| `cabinas` | `id`, `estado` y `qr_key` (SHA-256 de la clave del QR) | `id` y `estado` sí; `qr_key` **nunca** (sin privilegio de columna) |
| `reservas` | Reservas de usuario y bloqueos | Solo las propias; la disponibilidad se consulta con `horarios_ocupados()` sin datos personales |

Reglas que impone **la base de datos**, no la app:

- Dos reservas activas de la misma cabina no se enciman: restricción de exclusión `btree_gist` sobre `(cabina_id, tstzrange(inicia, termina, '[)'))` (error `23P01`).
- Máximo 3 reservas activas por usuario (`AX001`) y nunca dos cabinas a la vez (`AX002`).
- Solo 30 o 60 minutos, no en el pasado, a 14 días como máximo y nunca en una cabina en mantenimiento.
- El cliente no puede escribir `user_id`, `tipo` ni `origen`: no puede reservar a nombre de otro ni crear bloqueos.
- Las RPC son `SECURITY DEFINER` con `search_path` vacío, sin SQL dinámico, y solo las ejecuta `authenticated`.

Notas: `seed.sql` restablece el estado y la clave de las cabinas cada vez. **Antes de un uso real**: `revoke execute on function public.demo_preparar_escenarios(text) from authenticated;`

Fuentes de las pistas: longitud y vueltas de las páginas de carrera 2026 de formula1.com ([México](https://www.formula1.com/en/racing/2026/mexico), [Italia](https://www.formula1.com/en/racing/2026/italy), [Gran Bretaña](https://www.formula1.com/en/racing/2026/great-britain), [Japón](https://www.formula1.com/en/racing/2026/japan), [Brasil](https://www.formula1.com/en/racing/2026/brazil), [Mónaco](https://www.formula1.com/en/racing/2026/monaco)), consultadas el 16-nov-2026. Curvas: Monza (11) de la [guía de circuito de formula1.com](https://formula1.com/en/latest/article/circuit-guide-everything-you-need-to-know-about-the-autodromo-nazionale-monza.51PKqBRlxNs0fzLWQzsnd0); el resto de guías públicas (de referencia).

## Check-in por QR

Formato: `apexmotion://cabina?v=1&id=CAB-NN&k=<22 caracteres base62>`.

1. **Antes de la red** la app valida el formato; lo malformado (QRs 06 y 07) se resuelve como `invalido` sin consultar.
2. **Una lectura = una llamada**: un candado síncrono ignora los eventos repetidos de la cámara y, al reintentar, el mismo QR se ignora 3 s.
3. `checkin_cabina` compara el SHA-256 de la clave con `qr_key` y responde en este orden: `mantenimiento` · `valido` (desde 10 min antes) · `expirado` (terminó hace menos de 2 h) · `ajena` · `sin_reserva` (con la próxima reserva propia en esa cabina, si existe). Cabina inexistente y firma falsa dan el mismo `invalido`.
4. **Después de la red** la respuesta se valida con zod; en `valido` se abre *Entorno listo*, que también valida sus parámetros.

**Modo demo** (oculto): mantén presionada tu tarjeta en *Perfil* 1.2 s. "Reserva activa" deja CAB-02 `valido` y CAB-01 `ajena`; "Reserva vencida" deja CAB-02 `expirado`.

## 3D (DOM component)

`src/components/escena3d/Escena3D.tsx` lleva `'use dom'`: corre en un WebView dentro de Expo Go con three, @react-three/fiber y drei. Escenas: **plataforma** giratoria (Acceso), **circuito** isométrico con cámara ortográfica que sigue al auto (Paddock), **garage** estilo box de F1 con entrada animada y 6 perspectivas (isométrica, cenital, frontal, lateral, trasera y cabina), y **pit lane** con la salida del garage (detalle de pista).

- El W17 (`assets/models/car.glb`, 2.2 MB, meshopt + WebP) viaja dentro del paquete y se carga con `require()`; Draco y HDRI remotos desactivados. Mientras carga, o si falla, se ve un monoplaza provisional hecho con primitivas.
- Estudio sin descargas: `Environment` con `Lightformer`, `ContactShadows` y tono ACES.
- **Calidad adaptativa**: si dos reportes seguidos (~4 s) bajan de 30 fps, pasa de alta a media y luego a baja (DPR 1, sin sombras de contacto ni antialiasing). Medido en el A51: **60 fps estables** en el Garage.
- Cada escena existe solo con su pantalla enfocada (un solo contexto WebGL a la vez).
- **Guardia de red** (defensa en profundidad): `@expo/dom-webview` no admite `onShouldStartLoadWithRequest`, así que dentro de la página `fetch` solo puede pedir al mismo origen, `blob:`, `data:` y `file:`, y `window.open` está anulado (probado: una petición al CDN de drei se bloquea). No intercepta `<img>`, `<script>` ni XHR; la escena no inserta recursos remotos.
- Regla: nada de `react-native`, `react-native-svg` ni `lucide` dentro de `Escena3D.tsx` o `escena3d/web/`.
- Avisos conocidos en la consola (no son del código de la app): `THREE.Clock … deprecated` lo emite @react-three/fiber 9.8.2 (última versión) y `Download the React DevTools` es informativo de React en desarrollo.

## Pruebas y checklist de aceptación

Evidencias en [`docs/evidencias/`](docs/evidencias/): salida de todas las verificaciones (`verificaciones.txt`) y capturas de las escenas 3D.

| Criterio | Estado | Evidencia |
|---|---|---|
| Elegir cuenta de Google en el A51 y regresar con sesión; fila en `auth.users` y `profiles` | ✔ Probado en el A51 | Login funcionando; trigger probado en `test:db` (prueba 1) |
| Cerrar Expo Go y reabrir: la sesión sigue; cerrar sesión no deja nada | ☐ Confirmar en el A51 | `almacenamientoSeguro.ts`, `borrarDatosDeSesion()` |
| Cancelar el navegador muestra "Inicio cancelado" sin quedarse cargando | ✔ Visto en el A51 durante la configuración | `errores.ts`, espera máxima de 2.5 s |
| Dos reservas encimadas: la segunda falla desde SQL y desde la interfaz | ✔ SQL · ☐ interfaz con dos cuentas | `test:db` prueba 3 (23P01); mensaje traducido en `erroresReserva.ts` (probado) |
| Un segundo usuario no lee las reservas del primero ni `qr_key` | ✔ SQL con rol `authenticated` y JWT de otro usuario | `test:db` pruebas 6 y 7 |
| Los 7 QRs dan el resultado esperado; con demo, CAB-02 `valido`, CAB-01 `ajena`, CAB-03 `mantenimiento`; vencida → `expirado` | ✔ Probado en el A51 y en SQL | `test:db` pruebas 8, 9 y 9b; `tests/protocolo.test.mts` |
| Un escaneo dispara una sola llamada | ✔ | `tests/candadoEscaneo.test.mts` (10 lecturas → 1 llamada) |
| El W17 carga sin errores de extensiones; 6 perspectivas con transición; giro con el dedo | ✔ Probado en el A51 y en navegador | Capturas `3d-garage-*.jpg` |
| 30 fps o más en el A51 (o bajada automática documentada) | ✔ 60 fps | Contador de desarrollo; `calidad.ts` con pruebas |
| Ir y volver 10 veces Paddock ↔ Garage sin cierres ni lentitud | ☐ Confirmar en el A51 | Escenas montadas solo con foco |
| `tsc` y `expo-doctor` sin errores; nada requiere development build | ✔ | `verificaciones.txt` (25/25 módulos nativos = Expo Go) |
| Revisor sin hallazgos críticos ni altos abiertos | ✔ | [docs/evidencias/revision-final.md](docs/evidencias/revision-final.md) |

Capturas del teléfono que faltan en `docs/evidencias/` (tomarlas en el A51): `a51-01-acceso.png`, `a51-02-paddock.png`, `a51-03-garage-fps.png`, `a51-04-pistas.png`, `a51-05-detalle-pista.png`, `a51-06-reservar.png`, `a51-07-escaner-valido.png`, `a51-08-entorno-listo.png`, `a51-09-aun-no-es-tu-horario.png`, `a51-10-creditos.png`.

## Decisiones que se apartan del prompt original

Cada una se tomó porque la documentación o la prueba real contradecían el plan (la documentación gana):

| Prompt | Lo que se hizo | Por qué |
|---|---|---|
| `react-native-get-random-values` (guía de Supabase) | `expo-crypto` | Es nativo y no está en Expo Go |
| `app/auth/callback.tsx` | `src/app/auth/callback.tsx` | La plantilla de SDK 58 usa `src/app` |
| `makeRedirectUri` tal cual | Corrección con `isRunningInExpoGo()` + `hostUri` | En el A51 Expo Go reporta `executionEnvironment = 'bare'` y armaba `apexpaddock://` |
| `npx expo start` | `npm run start:lan` (host `*.nip.io`) | Supabase rechaza `redirectTo` con host IP |
| PKCE de supabase-js en Hermes | Polyfill `cryptoWeb.ts` | Sin WebCrypto caía a `plain` y verificador con `Math.random()` |
| `qr_key` con la clave | `qr_key` con el SHA-256 de la clave | Una filtración de la tabla no permite fabricar QRs |
| Horarios fijos del diseño | 07:00–23:45 en cuartos de hora + "Ahora" | Pedido tras probar: reservar y hacer check-in el mismo día |
| `sin_reserva` simple | `sin_reserva` con la próxima reserva propia | Pedido tras probar: el aviso confundía con una reserva para más tarde |
| Restringir navegación del WebView | Guardia de red dentro de la página | `@expo/dom-webview` no admite `onShouldStartLoadWithRequest` |

## Avisos y créditos

- **Claves de los QRs de prueba** (`docs/qrs-prueba/`): son de demostración y desechables; quien lea el repo puede generar QRs válidos para esas 3 cabinas.
- **Modo demo**: `demo_preparar_escenarios` la puede invocar cualquier cuenta con sesión y cada llamada reemplaza la demo anterior (de cualquier cuenta) y bloquea CAB-01 una hora. Solo toca filas de demo, nunca reservas reales. Antes de un uso real se revoca (ver Base de datos).
- **Secretos**: `.env` está fuera de Git; la app solo usa la clave pública y rechaza claves secretas al arrancar. El Client Secret de Google y la `service_role` nunca están en la app ni en el repo.
- **Modelo 3D**: "2026 Mercedes W17" de Dave Love (@Tyler_Dave), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), modificado (simplificado y comprimido). Atribución completa en la pantalla **Créditos** y en [docs/CREDITOS_MODELO.txt](docs/CREDITOS_MODELO.txt). Las marcas de la decoración pertenecen a sus dueños; uso académico, sin publicación en tiendas.
- **Trazados**: [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits) (© 2019-2025 Tomislav Bacinger, MIT, [texto](docs/LICENCIA_f1-circuits.txt)).
- Fuentes (OFL), íconos Lucide (ISC), three.js / @react-three/fiber / drei / camera-controls (MIT): ver **Créditos** en la app.
- Ficha técnica del Garage: valores de referencia **ficticios**, no son datos oficiales del W17.
