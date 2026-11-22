# ApexMotion 2DOF — app móvil

Proyecto final de Aplicaciones Móviles y Laboratorio (Ibero, otoño 2026) · Sebastián Enguilo y Hernán Nuño.

App en React Native (Expo SDK 58, corre en **Expo Go**) para reservar la cabina de un simulador de carreras de 2 grados de libertad y operarla desde el teléfono. Se construyó sobre la práctica optativa *ApexMotion Paddock* (login con Google, reservas y QR); su README original está en [docs/README-optativa.md](docs/README-optativa.md).

## Flujo

1. **Login con Google** (Supabase, OAuth web con PKCE).
2. **Inicio = manual** de lo que puedes controlar en el garage y cómo entrar (pestañas: Inicio, Reservas, Escanear, Garage, Perfil).
3. **Reservar** una cabina en un horario (sin pistas: cabina, día, hora y duración).
4. En tu horario, **escanear el QR** de la cabina. El check-in queda registrado.
5. Se abre el **garage (mesa de control)** de esa cabina:
   - **Estado del simulador en 3D**: el chasis con el monoplaza se inclina con la telemetría (cabeceo = M1, alabeo = M2).
   - **Paro remoto** siempre visible: un toque, confirmado por la telemetría. No sustituye la seta física.
   - **Habilitar / Standby**.
   - **Modo de carrera**: F4 disponible; F3, GT3, Rally y Karting "próximamente". La app manda el modo y el ESP32 aplica su PID.
   - **LEDs**: color, efecto, velocidad y brillo, o modo tacómetro.
   - **Telemetría por MQTT**: ángulos real y consigna, PWM, temperaturas, RPM, enclavamientos y calidad del enlace.
6. **Administradores** (Hernán y Sebas): Perfil → Auditoría de privacidad, de solo lectura.

```
App (Expo) ──HTTPS──► Supabase (Auth, RLS, RPC, Edge Function credencial-mqtt)
    │                                   │ entrega la credencial MQTT solo con check-in vigente
    └──────── WSS 443 ──► Broker MQTT Ibero ◄── 1883 ── ESP32 (CAB-01)  /  simulador (CAB-02, CAB-03)
```

## Cómo correrla

Requisitos: Node 22.13 o superior y Expo Go en el teléfono.

```bash
npm install
cp .env.example .env          # URL y clave publishable de Supabase
npm run start:lan             # o: npx expo start --tunnel
```

Configuración de Supabase, admins, broker y secretos: **[docs/seguridad-configuracion.md](docs/seguridad-configuracion.md)**.

### Probar sin el simulador físico

```bash
npm run simulador             # ESP32 simulado en CAB-02 (tópicos públicos del broker de la Ibero)
```

Después, en la app, como admin: Perfil → mantener presionada tu tarjeta → **Modo demo "válido"** (reserva tuya en CAB-02 ahora mismo) → escanea `docs/qrs-prueba/02_CAB-02_valido.png` → **Abrir garage**.

## Pruebas

| Comando | Qué prueba |
|---|---|
| `npm test` | Lógica pura: contrato MQTT, estado del garage, credencial, QR, reservas (107 pruebas) |
| `npm run test:db` | Base de datos en PGlite: reservas, check-in y **privacidad** (piloto vs. piloto vs. admin vs. anónimo) |
| `npm run test:e2e` | Mensajes de la app ↔ broker local ↔ simulador: modo, LEDs, paro, reanudar, latido y estado seguro |
| `npm run latencia -- --prefijo …` | Latencia del paro remoto en el laboratorio (RNF-01) |
| `npx tsc --noEmit` · `npx expo lint` | Tipos y lint |

## Qué hay nuevo respecto a la optativa

- `src/features/garage/`: contrato MQTT, cliente (`useGarage`), paro, LEDs, modos y telemetría.
- `src/app/control/[cabina].tsx`: mesa de control. `src/app/admin.tsx`: auditoría.
- `supabase/migrations/20261121*`: rol admin, check-ins, `garage_sesion`, modos de carrera, bitácora de comandos, demo solo para admins y reservas sin pista.
- Se quitaron las pistas (pestaña, detalle, trazados, banderas) y el 3D de inicio y acceso: el 3D vive solo en el garage.
- `supabase/functions/credencial-mqtt/`: entrega la credencial del broker.
- `scripts/simulador-esp32.mjs`, `scripts/medir-latencia.mjs`, `tests-e2e/`.
- Para el firmware: **[docs/cambios-firmware.md](docs/cambios-firmware.md)**. Contrato: **[docs/contrato-mqtt-v1.md](docs/contrato-mqtt-v1.md)**.

## Estado y pendientes

Resumen para el equipo: **[docs/para-sebas.md](docs/para-sebas.md)**. App ejecutable sin servidor: **[docs/evaluacion-app-ejecutable.md](docs/evaluacion-app-ejecutable.md)**.


- [ ] Usuario de broker para la app (Sebas, con Huber Girón) y cargarlo en los secretos de la función.
- [ ] Cambios de firmware 0 a 7 (Sebas). Sin el 0, Habilitar/Standby no hacen nada; sin el 3 y el 5, modo y efectos de LED no se aplican.
- [ ] Medir la latencia del paro en el laboratorio y fijar el tiempo límite del latido.
- [ ] Probar en iPhone (Android probado con la optativa en Samsung A51).
- [ ] QR definitivo de CAB-01 con clave nueva (no la de demostración).
- [ ] Confirmar con Sebas la relación ángulo de manivela → inclinación del chasis (`FACTOR_MANIVELA` en `estadoGarage.ts`; hoy 1:1).
