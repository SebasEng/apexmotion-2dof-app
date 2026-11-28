# Estado del firmware frente al contrato MQTT v1 (2026-11-28)

El firmware del simulador implementa [contrato-mqtt-v1.md](contrato-mqtt-v1.md): telemetría a 10 Hz, `status`, `ack`, `cmd`, `mode` (solo F4), `led` con efectos y `hb`.
**Todavía no está probado en hardware.**

Diferencias que la app debe conocer:

- `stop: 1` y `sw: 0` se aceptan siempre.
- `stop: 0` y `sw: 1` exigen que el operador haya activado el control remoto en el simulador y un latido de menos de 3 s.
- Rechazos posibles en `ack`: `sin_control_remoto`, `sin_latido`, `paro_del_pc`, `falla_retenida`, `en_paro`, `modo_desconocido`, `no_standby`.
- La telemetría agrega `remote` (0/1).
- La lista de [cambios-firmware.md](cambios-firmware.md) queda como historia.
