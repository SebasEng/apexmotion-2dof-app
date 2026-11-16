# Fase 0. Compatibilidad con Expo SDK 58 y Expo Go

Verificado el 16-nov-2026 contra `node_modules/expo/bundledNativeModules.json` de `expo@58.0.25` (la lista de módulos nativos que trae Expo Go) y la documentación versionada `docs.expo.dev/versions/v58.0.0/`. Las versiones de paquetes JS puros salen de `npm view <paquete> version`.

| Paquete | Versión | ¿Expo Go o JS puro? | Para qué | Fuente |
|---|---|---|---|---|
| expo | 58.0.25 | Base | SDK | `npm view expo dist-tags` (latest) |
| react-native | 0.88.1 | Base | | plantilla `default@sdk-58` |
| react / react-dom | 19.3.0 | Base / JS | react-dom también lo usa el DOM component | plantilla |
| expo-router | ~58.0.31 | Expo Go | Navegación | plantilla |
| @expo/dom-webview | ~58.0.2 | Expo Go | WebView de los DOM components (por defecto desde SDK 56) | [DOM components](https://docs.expo.dev/guides/dom-components/) + `bundledNativeModules.json` |
| react-native-web | ~0.21.4 | JS | Requerido por DOM components | DOM components |
| expo-camera | ~58.0.14 | Expo Go ("Included in Expo Go") | `CameraView` + `onBarcodeScanned` | [camera v58](https://docs.expo.dev/versions/v58.0.0/sdk/camera/) |
| expo-secure-store | ~58.0.3 | Expo Go | Clave AES de la sesión | [securestore v58](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/) |
| @react-native-async-storage/async-storage | 2.2.0 | Expo Go | Sesión cifrada | [async-storage v58](https://docs.expo.dev/versions/v58.0.0/sdk/async-storage/) |
| expo-auth-session | ~58.0.18 | Expo Go | `makeRedirectUri` | [auth-session v58](https://docs.expo.dev/versions/v58.0.0/sdk/auth-session/) |
| expo-web-browser | ~58.0.8 | Expo Go | `openAuthSessionAsync` | [webbrowser v58](https://docs.expo.dev/versions/v58.0.0/sdk/webbrowser/) |
| expo-crypto | ~58.0.8 | Expo Go | `getRandomValues` para la clave AES | [crypto v58](https://docs.expo.dev/versions/v58.0.0/sdk/crypto/) |
| expo-linking | ~58.0.17 | Expo Go | Deep link de respaldo | plantilla |
| expo-font | ~58.0.12 | Expo Go | Carga de fuentes | [font v58](https://docs.expo.dev/versions/v58.0.0/sdk/font/) |
| react-native-svg | 15.16.0 | Expo Go | Trazados y banderas | [svg v58](https://docs.expo.dev/versions/v58.0.0/sdk/svg/) |
| @supabase/supabase-js | 2.119.0 | JS puro | Auth + Postgres | npm; peer `@opentelemetry/api` es opcional |
| aes-js (+ @types/aes-js) | 3.1.2 | JS puro | Cifrado AES-CTR de LargeSecureStore | npm |
| three (+ @types/three) | 0.187.0 | JS puro (corre dentro del WebView) | 3D | npm |
| @react-three/fiber | 9.8.2 | JS puro en web | Render de three en React | npm; peers nativos (`expo-gl`, `expo-asset`, `expo-file-system`) marcados opcionales |
| @react-three/drei | 10.7.9 | JS puro | `useGLTF`, `CameraControls`, `Environment`, `Lightformer`, `ContactShadows` | npm |
| @expo-google-fonts/saira-condensed | 0.4.1 | JS puro (archivos .ttf) | Títulos | npm |
| @expo-google-fonts/inter | 0.4.2 | JS puro | Cuerpo | npm |
| @expo-google-fonts/jetbrains-mono | 0.4.1 | JS puro | Etiquetas y cifras | npm |
| zod | 4.6.7 | JS puro | Validar entradas en los bordes (QR, acciones del túnel 3D, respuestas RPC) | npm |

**Nada de lo anterior requiere development build.** Los paquetes se instalarán en la fase que los use, siempre con `npx expo install` (que fija la versión compatible con el SDK).

## Desacuerdos entre el prompt o las guías y la documentación actual

1. **`react-native-get-random-values` no está en Expo Go.** El tutorial de Supabase para Expo lo importa para `crypto.getRandomValues` en LargeSecureStore, pero es un módulo nativo que no aparece en `bundledNativeModules.json`. Se reemplaza por `Crypto.getRandomValues()` de `expo-crypto`, que sí está en Expo Go. El resto del patrón LargeSecureStore queda igual.
2. **Las rutas viven en `src/app/`, no en `app/`.** La plantilla oficial de SDK 58 usa `src/app/`. La ruta de respaldo del login queda en `src/app/auth/callback.tsx`; la URL sigue siendo `…/--/auth/callback`.
3. **No hace falta `react-native-webview`.** Desde SDK 56 los DOM components usan `@expo/dom-webview`, que ya viene en Expo Go.
4. **Cómo llega `car.glb` al WebView.** La guía de DOM components dice que los assets están "unificados entre web y nativo" y recomienda `require()` para assets locales (la carpeta `public/` con `EXPO_BASE_URL` no funciona con Expo Update). Plan de la fase 5: agregar `glb` a `assetExts` de Metro y hacer `require('…/car.glb')` dentro del DOM component. Si en el A51 no carga, la alternativa es el bucket público de Supabase Storage que propone el prompt.
5. **`react-native-url-polyfill`.** El quickstart de Supabase lo instala, pero ya no lo explica. Se comprobará en la fase 3 si `supabase-js` 2.119 lo necesita en RN 0.88; si hace falta, es JS puro.
6. **Faltan los QRs.** `docs/qrs-prueba/` está vacía: el ZIP de QRs no estaba en la carpeta de la práctica. Se necesita para la fase 4.

## Avisos de `npm audit --omit=dev`

3 vulnerabilidades **moderadas** en `minimatch`, que llega por `@expo/fingerprint` (herramienta de Expo, no código de la app). La única "corrección" que ofrece npm es bajar a `expo@52`, así que se acepta y se documenta. Ninguna alta ni crítica.
