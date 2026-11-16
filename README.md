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

## Avisos

- **Claves de los QRs de prueba.** `docs/qrs-prueba/` contiene las claves de las 3 cabinas de demostración. Son desechables y solo sirven para la práctica; quien lea el repo puede generar un QR válido para esas cabinas. Nunca se reutilizan en un despliegue real.
- **Trazados.** `src/data/trazados.json` se generó a partir de [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits) (© 2019-2025 Tomislav Bacinger, licencia MIT, texto en [docs/LICENCIA_f1-circuits.txt](docs/LICENCIA_f1-circuits.txt)).

La arquitectura, la configuración de Supabase y Google, y el checklist de pruebas se documentan en la fase 6.
