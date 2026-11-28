# Contrato MQTT v1 — app ↔ ESP32

Fuente de verdad en código: `src/features/garage/contrato.ts` (probado en `tests/contratoMqtt.test.mts` y `tests-e2e/`).

- **Broker:** `wss://mqtt.mecatronica-ibero.mx/` (WebSocket seguro, 443). La app no acepta `ws://` ni `mqtt://`.
- **Prefijo por cabina** (columna `cabinas.mqtt_prefijo`; solo lo entrega `garage_sesion`):
  - `CAB-01` (simulador físico): `proyectos/delta`, los tópicos que ya usa el firmware v3.
  - `CAB-02`, `CAB-03` (simuladas): `public/apexmotion2dof/CAB-0N` (tópicos públicos del broker, sin usuario).
- Todos los mensajes de la app llevan `v` (versión 1), `seq` y `ts` (ms). El firmware v3 los ignora sin problema.

| Tópico | Sentido | QoS | Retenido | Contenido | Firmware v3 |
|---|---|---|---|---|---|
| `telemetry` | ESP32 → app | 0 | No | JSON a 10 Hz (abajo) | Sí |
| `status` | ESP32 → app | 1 | Sí | `online` / `offline` (última voluntad) | Sí |
| `cmd` | app → ESP32 | 1 | No | `{"stop":1}` paro · `{"stop":0}` reanudar · `{"sw":1}` habilitar · `{"sw":0}` standby | `stop` sí; `sw` lo ignora (ver cambio 0) |
| `led` | app → ESP32 | 1 | Sí | `{"mode":"color"\|"rpm","r","g","b","brightness","effect","speed"}` | Sin `effect` ni `speed` |
| `mode` | app → ESP32 | 1 | No | `{"mode":"F4"}` | No (cambio 3) |
| `hb` | app → ESP32 | 0 | No | `{"seq","ts"}` cada 1 s | No (cambio 4) |
| `ack` | ESP32 → app | 1 | No | `{"seq","ok","reason"?}` | No (cambio 2) |

Nunca se retienen `cmd` ni `mode`: al reconectar, un "habilitar" viejo no se vuelve a aplicar.

## Telemetría

Formato del firmware v3 (lo que la app interpreta):

```json
{ "active": true, "sw": 1, "stop": 0, "vmot": 1, "fan": 1, "en": 1, "led": 1,
  "s1": 182.4, "s2": 179.1, "t1": 31.5, "t2": null,
  "pwm": { "m1r": 40, "m1l": 0, "m2r": 0, "m2l": 12 },
  "rpm": 3450, "tgt": { "t1": 185, "t2": 178 }, "pid": { "kp": 4, "ki": 0.05, "kd": 0.25 } }
```

- `s1`/`s2`: ángulo del encoder (centro 180°); `null` si el sensor falla → la app marca **Falla**.
- `t1`/`t2`: DS18B20; se renuevan ~1 vez por segundo (750 ms de conversión) aunque la trama llegue a 10 Hz. Alerta a 45 °C y crítico a 70 °C **solo en pantalla**: el corte térmico lo hace el firmware.
- Campos nuevos opcionales (cambio 6): `v`, `seq`, `mode`, `stop_f`, `stop_s`.
- **Nuevos (2026-11-28, `TEST_PID_AC_2M` y `TEST_APP_SIN_MOTORES`):** `seta` (1 = la seta del pin 23 está presionada
  **ahora**) y `llave` (1 = la llave de encendido / switch del pin 15 está cerrada). No confundir con `sw`, que es el
  *standby* de la app, ni con `stop_f`, que junta seta y llave y solo vale con paro. Con `llave: 0` la app bloquea el
  garage (solo informa); con `seta: 1` muestra una alarma y vibra. Sin estos campos (firmware viejo) la app se comporta
  como antes.
- Un mensaje mal formado, con números fuera de rango o con una versión futura se descarta sin detener la app.

## Reglas de la app

- El paro **no** se da por hecho al tocar el botón: queda "enviando" hasta que la telemetría trae `stop: 1`. Si en 3 s no llega, se muestra **"sin confirmar, usa la seta física"**.
- Reanudar exige mantener presionado 2 s.
- El modo solo se puede cambiar en Standby, y la app solo ofrece los modos `disponible = true` de Supabase (hoy F4).
- Sin telemetría durante 2 s, los datos dejan de mostrarse como actuales.
- En segundo plano la app se desconecta (RNF-08). Al volver pide otra vez la credencial.
- Reconexión con retroceso exponencial: 1 s, 2 s, 4 s… hasta 30 s, con hasta 20 % de variación.
