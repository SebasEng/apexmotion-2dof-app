# ApexMotion 2DOF: estado al 21-nov-2026 (para Sebas)

App del proyecto final, construida sobre la práctica optativa 14 (*ApexMotion Paddock*). Entrega de código y presentación: **lunes 30-nov**.

## Qué cambió respecto a la optativa 14

| Área | Optativa 14 | Proyecto final |
|---|---|---|
| Inicio | Monoplaza 3D en pista, accesos a pistas | **Manual** de lo que se controla en el garage y pasos para entrar |
| Pistas | Catálogo de 6 circuitos, detalle, trazados, banderas | **Eliminadas**. Se reserva cabina, día, hora y duración |
| Pestañas | Inicio, Pistas, Escanear, Reservas, Perfil | Inicio, Reservas, **Escanear**, **Garage**, Perfil |
| QR | Llevaba a una pantalla de bienvenida | El check-in queda registrado y abre la **mesa de control** de esa cabina |
| Garage | Ficha técnica ficticia y 3D del auto | **Chasis 3D inclinado por la telemetría** (cabeceo = M1, alabeo = M2) + controles + telemetría en vivo |
| Controles | — | **Paro remoto** (confirmado por telemetría; reanudar = mantener 2 s), **Habilitar/Standby**, **modo de carrera** (F4; el resto "próximamente"), **LEDs** (color, efecto, velocidad, brillo o tacómetro) |
| Comunicación | — | **MQTT por WSS 443** al broker de la Ibero, compatible con el firmware v3 (`proyectos/delta/*`) |
| Base de datos | Reservas, check-in sin registro, demo para todos | **Rol admin** (tú y yo), check-ins registrados, `garage_sesion`, catálogo de modos, bitácora de comandos, demo solo para admins. **Ya aplicado en Supabase** |
| Seguridad | Login Google + RLS | Además: la contraseña del broker **no va en la app**; la entrega la Edge Function `credencial-mqtt` solo con check-in vigente. Cada piloto ve solo lo suyo; los admins auditan sin poder editar |
| Herramientas | — | `npm run simulador` (ESP32 simulado), `npm run latencia` (medición del paro), `npm run test:e2e` |

Pruebas: 115 de lógica, pruebas SQL de privacidad (piloto vs. piloto vs. admin vs. anónimo) y una prueba de punta a punta app ↔ broker ↔ simulador. Todas en verde.

## Cómo correrla hoy (2 servidores)

```bash
git clone <repo apexmotion-2dof-app>
cd apexmotion-2dof-app
npm install
cp .env.example .env        # URL y clave publishable de Supabase (te las paso por privado)
```

Dos terminales:

```bash
npm run simulador           # 1) ESP32 simulado: publica telemetría MQTT de la cabina CAB-02
npm run start:lan           # 2) servidor de Expo; escanea su QR con Expo Go
```

Celular y laptop en la misma red Wi-Fi (o `npx expo start --tunnel`).

Para probar el garage sin esperar horario (solo admins): Perfil → mantén presionada tu tarjeta → demo **"válido"** → escanea `docs/qrs-prueba/02_CAB-02_valido.png` → **Abrir garage**.

Con el simulador físico (CAB-01) no hace falta `npm run simulador`: el ESP32 es quien publica. Hace falta reservar CAB-01 y escanear su QR.

## Pendientes de Sebas

1. **Pedir el usuario del broker para la app** a Huber Girón (`huber.giron@ibero.mx`), con permiso en `proyectos/delta/#`. Debe ser distinto al del ESP32. Sin él, CAB-01 responde "cabina sin credencial".
2. **Entrar una vez a la app con Google** para que te registre como **admin**.
3. **Firmware:** cambios 0 a 7 de [cambios-firmware.md](cambios-firmware.md). El **0 es urgente**: hoy el firmware ignora `sw`, así que Habilitar/Standby desde la app no hacen nada. Sin el 3 y el 5, el modo de carrera y los efectos de LED no se aplican.
4. **Medir la latencia del paro** en el laboratorio (`npm run latencia`, con el simulador en Standby y nadie en la butaca) y fijar el tiempo límite del latido.
5. **Confirmar la relación manivela → inclinación del chasis** para el 3D (hoy 1:1, `FACTOR_MANIVELA` en `src/features/garage/estadoGarage.ts`).
6. **Probar en tu iPhone** (Android ya se probó en el A51 con la optativa).

## Pendientes de Hernán

- Cargar el usuario del broker en los secretos de `credencial-mqtt` cuando llegue.
- App ejecutable sin servidor ([evaluacion-app-ejecutable.md](evaluacion-app-ejecutable.md)).
- Entregables de planeación (arquitectura, decisiones, plan de pruebas), reporte y presentación en Canva.
- QR definitivo de CAB-01 con clave nueva (la de `docs/qrs-prueba` es de demostración y es pública).
