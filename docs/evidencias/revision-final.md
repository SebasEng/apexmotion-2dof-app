# Revisión final del proyecto (fase 6) — 17-nov-2026

Revisor: subagente `revisor-calidad-seguridad` (`.claude/agents/`), solo lectura, sin acceso a `.env` ni a la `service_role`.

**Veredicto: aprobada con observaciones. No quedan hallazgos críticos ni altos.**

## Hallazgos y cómo se cerraron

| # | Hallazgo | Severidad | Cierre |
|---|---|---|---|
| 1 | La fila "revisor sin críticos ni altos" del README se escribió antes de existir este informe | media | Este archivo es la evidencia; la fila lo cita |
| 2 | `demo_preparar_escenarios` la puede invocar cualquier cuenta con sesión y borra toda demo previa | media | Intencional para la práctica; documentado en Avisos junto con el `revoke` previo a uso real |
| 3 | `npm audit --omit=dev`: 3 moderadas (minimatch vía `@expo/fingerprint`) | baja | Aceptado: herramienta de Expo; el único "fix" baja a expo@52 |
| 4 | La guardia de red cubre `fetch` y `window.open`, no `<img>`/`<script>`/XHR | baja | README la describe como defensa en profundidad; la escena no inserta recursos remotos |
| 5 | `console.log` en desarrollo (`redirectTo`, estado de WebCrypto) | baja | Sin tokens ni `code`; no requiere cambio |
| 6 | `.env` ignorado, solo `.env.example` versionado | informativo | Correcto |

## Verificado por el revisor

- `npx tsc --noEmit`, `npx expo lint`: exit 0. `npx expo-doctor`: 20/20.
- `npm test`: 50/50 (cobertura 91 % de la lógica crítica). `npm run test:db`: 13/13, 0 filas tras el rollback.
- 21 dependencias nativas = versión de Expo Go (`bundledNativeModules.json`); el resto es JS puro. Sin `android/`/`ios/`.
- Ningún `.env` en ningún commit; `git log -p --all` sin claves (`service_role`, `sb_secret_`, JWT).
- RLS en las 4 tablas; `qr_key` sin privilegio de lectura; 5 funciones `SECURITY DEFINER` con `search_path = ''`, sin SQL dinámico, `revoke` a `public`/`anon`.
- PKCE S256 (`cryptoWeb.ts`), intercambio idempotente, QR validado antes y después de la red, candado de escaneo probado, túnel 3D validado.
- Listeners y timers con limpieza; estados de carga y error; sin `catch` vacíos.
- Sin imports de `react-native`, `react-native-svg` ni `lucide` en el DOM component.
- README coincide con el código (comandos, archivos, 7 migraciones, 13 + 50 pruebas, desviaciones).

## Pendiente de prueba manual en el A51

Reabrir Expo Go con sesión, 10 idas y vueltas Paddock ↔ Garage, traslape desde la interfaz con dos cuentas, y las 10 capturas `a51-*.png`.
