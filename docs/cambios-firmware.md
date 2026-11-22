# Cambios de firmware para la app (para Sebas)

Base: `SIMULADOR/2DOF_SIMULATOR_v3_interfaz.ino`. La app ya habla el **contrato MQTT v1** ([contrato-mqtt-v1.md](contrato-mqtt-v1.md)). Lo que el firmware v3 ya entiende funciona hoy; lo demás espera estos cambios. Se pueden probar uno por uno con la app o con `npm run simulador`, que ya se comporta como el firmware con estos cambios.

**Hallazgo importante:** en el v3, `swGlobal = simData.switchFisico` ("modo exclusivo: solo escucha el switch mecánico pin 15"). Eso quiere decir que **`sw: 1` / `sw: 0` (Habilitar / Standby desde la app) hoy no hacen nada**. El paro remoto (`stop`) sí funciona porque `paroGlobal = paroFisico || paroSoftware`.

| # | Cambio | Por qué | Tiempo aprox. | Prioridad |
|---|---|---|---|---|
| 0 | Habilitar exige switch físico **y** software | Que Habilitar/Standby de la app funcionen | 10 min | Debe |
| 1 | `secrets.h` fuera de git | Sacar Wi-Fi y broker del código | 15 min | Debe |
| 2 | `ack` en `proyectos/delta/ack` | La app confirma cada comando | 20 min | Debería |
| 3 | Tópico `mode` + tabla de ganancias (F4) | Modo de carrera desde la app | 45 min | Debe |
| 4 | Latido `hb` + estado seguro | Paro si la app pierde enlace (RNF-02) | 30 min | Debe |
| 5 | Efecto y velocidad de LEDs | Control de LEDs de la app | 1 h | Debe |
| 6 | Telemetría: `v`, `mode`, `stop_f`, `stop_s` | La app distingue seta física vs. paro remoto | 15 min | Debería |
| 7 | Keep alive de 5 s y rangos en `pid`/`led` | "Offline" en ~7 s en vez de ~22 s; nada fuera de rango | 15 min | Debería |

> En el callback, `msg` ya es una copia del payload (bien), pero `topic` apunta al búfer de PubSubClient: **compara el tópico antes de publicar el ack**, porque publicar reutiliza ese búfer.

## 0. Habilitar = switch físico Y permiso de la app

En `commAndPeripheralsTask`, paso 2:

```cpp
// Antes: swGlobal = simData.switchFisico;
swGlobal = simData.switchFisico && simData.switchSoftware;   // el switch del pin 15 sigue siendo el maestro
```

Decisión a tomar: `switchSoftware` arranca en `true`. Si lo dejan así, al encender con el switch físico arriba el simulador se mueve sin que nadie lo habilite desde la app. **Recomendación: arrancar en `false`** (`bool switchSoftware = false;`) para que la app tenga que habilitar (RF-15). La interfaz web y el Serial siguen pudiendo mandar `sw: 1`.

## 1. `secrets.h`

Crea `secrets.h` junto al `.ino` (no se sube) y `secrets.example.h` (sí se sube, con valores de ejemplo):

```cpp
// secrets.example.h  → copiar como secrets.h y llenar
#pragma once
#define SECRETO_WIFI_SSID     "tu-red"
#define SECRETO_WIFI_PASSWORD "tu-contraseña"
#define SECRETO_MQTT_USER     "usuario-del-esp32"
#define SECRETO_MQTT_PASS     "contraseña-del-esp32"
```

En el `.ino`, reemplaza las constantes:

```cpp
#include "secrets.h"
const char *WIFI_SSID = SECRETO_WIFI_SSID;
const char *WIFI_PASSWORD = SECRETO_WIFI_PASSWORD;
const char *MQTT_USER = SECRETO_MQTT_USER;
const char *MQTT_PASS = SECRETO_MQTT_PASS;
```

Y en `.gitignore`: `secrets.h`. Si ese `.ino` ya estuvo en algún repo o se compartió con las contraseñas, cámbienlas.

## 2. `ack`

```cpp
const char *TOPIC_ACK = "proyectos/delta/ack";

void publicarAck(long seq, bool ok, const char *motivo) {
  if (seq < 0 || !mqttClient.connected()) return;
  char buf[96];
  if (motivo) snprintf(buf, sizeof(buf), "{\"seq\":%ld,\"ok\":%s,\"reason\":\"%s\"}", seq, ok ? "true" : "false", motivo);
  else snprintf(buf, sizeof(buf), "{\"seq\":%ld,\"ok\":%s}", seq, ok ? "true" : "false");
  mqttClient.publish(TOPIC_ACK, buf);
}
```

Al final de cada rama del callback (`cmd`, `led`, `mode`, `pid`): `publicarAck(doc["seq"] | -1, true, nullptr);` o con `false` y el motivo (`"rango"`, `"no_standby"`, `"modo_desconocido"`).

## 3. Modo de carrera

```cpp
const char *TOPIC_MODE = "proyectos/delta/mode";

struct PerfilPid { const char *id; float kp, ki, kd, deadband; };
// Valores de EJEMPLO: tú tienes los afinados. Agregar modos aquí cuando estén listos (y marcarlos disponibles en Supabase).
const PerfilPid PERFILES[] = {
  {"F4", 4.50f, 0.08f, 0.30f, 0.20f},
};

const PerfilPid *buscarPerfil(const char *id) {
  for (const auto &p : PERFILES) if (strcmp(p.id, id) == 0) return &p;
  return nullptr;
}
```

En `SharedSimulatorData`: `char modo[8] = "";`. Suscripción en la conexión: `mqttClient.subscribe(TOPIC_MODE, 1);`. En el callback:

```cpp
else if (strcmp(topic, TOPIC_MODE) == 0) {
  long seq = doc["seq"] | -1;
  const PerfilPid *p = buscarPerfil(doc["mode"] | "");
  if (!p) { publicarAck(seq, false, "modo_desconocido"); return; }
  bool aplicado = false;
  if (xSemaphoreTake(xStateMutex, pdMS_TO_TICKS(10)) == pdTRUE) {
    // Las ganancias solo cambian en Standby o en paro: nunca con el simulador moviéndose.
    if (!simData.sistemaHabilitado) {
      simData.kp1 = simData.kp2 = p->kp;
      simData.ki1 = simData.ki2 = p->ki;
      simData.kd1 = simData.kd2 = p->kd;
      simData.deadband = p->deadband;
      strncpy(simData.modo, p->id, sizeof(simData.modo) - 1);
      aplicado = true;
    }
    xSemaphoreGive(xStateMutex);
  }
  publicarAck(seq, aplicado, aplicado ? nullptr : "no_standby");
}
```

Si el lazo PID guarda un integrador, conviene reiniciarlo al cambiar de modo.

## 4. Latido y estado seguro

La app publica `{"seq":n,"ts":...}` en `proyectos/delta/hb` cada **1 s** mientras está en primer plano.

```cpp
const char *TOPIC_HB = "proyectos/delta/hb";
// AJUSTAR después de medir: al menos 3-4 veces el P99 de la latencia medida. 3000 ms es el valor inicial.
const uint32_t TIMEOUT_LATIDO_MS = 3000;
volatile uint32_t ultimoLatidoMs = 0;
volatile bool latidoVisto = false;
```

Suscripción: `mqttClient.subscribe(TOPIC_HB, 0);`. En el callback: `if (strcmp(topic, TOPIC_HB) == 0) { ultimoLatidoMs = millis(); latidoVisto = true; return; }` (antes de deserializar, para que sea barato).

En el loop del núcleo 0, después de leer el estado:

```cpp
if (latidoVisto && (millis() - ultimoLatidoMs > TIMEOUT_LATIDO_MS)) {
  if (xSemaphoreTake(xStateMutex, pdMS_TO_TICKS(5)) == pdTRUE) {
    if (simData.sistemaHabilitado && !simData.paroSoftware) {
      simData.paroSoftware = true;   // mismo efecto que el paro remoto; reanudar exige stop:0 explícito
      Serial.println("[SEGURIDAD] Sin latido de la app: paro");
    }
    xSemaphoreGive(xStateMutex);
  }
  latidoVisto = false;  // se rearma con el siguiente latido
}
```

Cubre los dos casos: la app pierde la red, o el ESP32 pierde el Wi-Fi o el broker (tampoco llegan latidos). **No usen 500 ms**: con la latencia publicada del broker (P99 de 706 ms por el puerto 1883) habría paros falsos.

## 5. Efecto y velocidad de LEDs

La app manda en `led`: `mode` ("color" | "rpm"), `r`, `g`, `b`, `brightness` (como hoy) y además `effect` ("fijo" | "respirar" | "barrido" | "arcoiris") y `speed` (1 a 10).

En `SharedSimulatorData`: `uint8_t ledEffect = 0; uint8_t ledSpeed = 5;`. En el callback de `led`:

```cpp
if (doc.containsKey("r")) simData.customR = constrain((int)doc["r"], 0, 255);
if (doc.containsKey("g")) simData.customG = constrain((int)doc["g"], 0, 255);
if (doc.containsKey("b")) simData.customB = constrain((int)doc["b"], 0, 255);
if (doc.containsKey("brightness")) simData.ledBrightness = constrain((int)doc["brightness"], 0, 255);
if (doc.containsKey("effect")) {
  const char *e = doc["effect"];
  simData.ledEffect = !strcmp(e, "respirar") ? 1 : !strcmp(e, "barrido") ? 2 : !strcmp(e, "arcoiris") ? 3 : 0;
}
if (doc.containsKey("speed")) simData.ledSpeed = constrain((int)doc["speed"], 1, 10);
```

Render en el núcleo 0 (sustituye `renderLedsColorSolido` cuando `ledMode == 1` y el efecto no es fijo; refrescar cada ~30 ms, no en cada vuelta):

```cpp
void renderLedsEfecto(uint8_t efecto, uint8_t vel, uint8_t r, uint8_t g, uint8_t b, uint8_t brillo, uint32_t t) {
  FastLED.setBrightness(brillo);
  switch (efecto) {
    case 1: {  // respirar: periodo de 4 s (vel 1) a 0.4 s (vel 10)
      uint16_t periodo = 4400 - vel * 400;
      float f = 0.5f + 0.5f * sinf(2 * PI * (t % periodo) / (float)periodo);
      fill_solid(leds, NUM_LEDS, CRGB(r * f, g * f, b * f));
      break;
    }
    case 2: {  // barrido: un nodo encendido que recorre la tira
      int pos = (t / (220 - vel * 20)) % NUM_LEDS;
      fill_solid(leds, NUM_LEDS, CRGB::Black);
      leds[pos] = CRGB(r, g, b);
      break;
    }
    case 3:  // arcoíris
      fill_rainbow(leds, NUM_LEDS, (t / (60 - vel * 5)) & 0xFF, 255 / NUM_LEDS);
      break;
    default:
      fill_solid(leds, NUM_LEDS, CRGB(r, g, b));
  }
  FastLED.show();
}
```

## 6. Telemetría

Agregar al JSON que ya se publica (cabe en el búfer de 512):

```cpp
doc["v"] = 1;
doc["stop_f"] = paroFisicoLocal ? 1 : 0;   // copia local de simData.paroFisico tomada con el mutex
doc["stop_s"] = paroSoftwareLocal ? 1 : 0;
if (modoLocal[0]) doc["mode"] = modoLocal;
```

Con `mode` la app muestra "Aplicado en el simulador: F4". Con `stop_f` y `stop_s` sabe si el paro viene de la seta o del teléfono.

## 7. Keep alive y rangos

- `mqttClient.setKeepAlive(5);` antes de `connect`. Así la última voluntad (`offline`) llega en unos 7 s y no en unos 22 s (PubSubClient usa 15 s por defecto).
- En `pid`: rechazar con `publicarAck(seq, false, "rango")` fuera de `0 ≤ kp ≤ 15`, `0 ≤ ki ≤ 1`, `0 ≤ kd ≤ 2`, `0 ≤ deadband ≤ 2` (rangos de la E3, a confirmar), y solo en Standby. La app ya no manda PID; esto protege de la web y del Serial.

## Cómo probar cada cambio

1. Sin hardware: `npm run test:e2e` corre la app (sus mensajes) contra el simulador y un broker local.
2. Con el ESP32: entra al garage de **CAB-01** desde la app (reserva + QR) y revisa el monitor serie: cada comando imprime `[MQTT RX]`.
3. Latencia (con el simulador en **Standby** y nadie en la butaca):

```bash
MQTT_USUARIO=... MQTT_CONTRASENA=... npm run latencia -- --prefijo proyectos/delta --corridas 30
# con el ack ya implementado, más preciso:
MQTT_USUARIO=... MQTT_CONTRASENA=... npm run latencia -- --prefijo proyectos/delta --corridas 30 --por-ack
```

Guarda `latencia-paro.csv`: es la evidencia del RNF-01 para el reporte. Con el P99 de ahí se fija `TIMEOUT_LATIDO_MS`.
