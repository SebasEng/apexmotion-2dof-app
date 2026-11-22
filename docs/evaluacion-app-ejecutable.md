# Evaluación: probar la app sin levantar servidores

## Qué "servidor" hace falta hoy y por qué

| Pieza | ¿Hace falta? | Por qué |
|---|---|---|
| Supabase (login, reservas, función `credencial-mqtt`) | Ya está en la nube | — |
| Broker MQTT de la Ibero | Ya está en la nube | — |
| **Metro / Expo** (`npm run start:lan`) | Solo mientras se desarrolla | Expo Go descarga el JavaScript de la laptop. Se elimina con una build o con EAS Update |
| **Simulador** (`npm run simulador`) | Solo para las cabinas simuladas (CAB-02/03) | Con el ESP32 real (CAB-01) el simulador físico publica la telemetría. No hace falta |

Conclusión: para probar con Sebas **en el simulador físico** solo sobra Metro. El simulador por software es para probar sin hardware.

## Opciones

### A. Android: APK instalable (recomendada para el A51)

Build `preview` con EAS (`npx eas-cli build -p android --profile preview`). Da un `.apk` que se instala directo, sin Metro ni laptop.

Qué falta:
1. Cuenta de Expo y `eas.json` con un perfil `preview` (`distribution: internal`, `android.buildType: apk`).
2. Las variables `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_ANON_KEY` en el entorno de EAS. El `.env` no se sube porque está en `.gitignore`.
3. En Supabase → Authentication → URL Configuration, agregar `apexpaddock://auth/callback`. En una build propia el login regresa por el esquema de la app, no por `exp://`. Es lo que ya hace `src/features/auth/redireccion.ts`.
4. Probar el login completo en la APK. Es el único punto con riesgo real.

Esfuerzo: ~1 h más la espera de la cola de builds.

### B. iPhone de Sebas: una APK no le sirve

- **B1. Expo Go + EAS Update (recomendada).** `eas update` sube el JavaScript a los servidores de Expo y se abre en Expo Go con un QR, sin laptop. Requiere configurar `expo-updates` (`eas update:configure`) y **probar que el login regrese a Expo Go** desde una actualización publicada: el redirect deja de apuntar a la laptop. Si falla, la alternativa es seguir usando `start:lan` en el iPhone.
- **B2. TestFlight o build propia de iOS.** Requiere el Apple Developer Program (cuota anual). Para 9 días no vale la pena.

### C. Cabina simulada siempre encendida

Correr `npm run simulador` en un servicio en la nube que no se duerma (los planes gratuitos suelen apagarse sin tráfico). No lo recomiendo: para la demo basta con una laptop con el simulador, y con el hardware real no hace falta.

## Recomendación

1. **A** (APK) para Android y **B1** (Expo Go + EAS Update) para el iPhone. Las dos comparten la misma configuración de EAS.
2. Mantener `npm run start:lan` solo para desarrollar.
3. Orden: primero que funcione el garage con el hardware (firmware de Sebas); después la APK. Si la APK falla en el login, la demo sigue funcionando con Expo Go.
