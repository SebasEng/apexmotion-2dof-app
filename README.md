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

La arquitectura, la configuración de Supabase y Google, y el checklist de pruebas se documentan en la fase 6.
