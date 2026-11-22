# Seguridad y privacidad: cómo se configura (guía paso a paso)

Esta guía es para que la entiendas y la puedas defender frente al profesor, no solo para seguirla.

## La idea en una frase

**Todo lo que va dentro de la app es público.** Un APK se puede abrir y leer. Por eso la app solo lleva lo que puede ser público, y todo lo secreto vive en un servidor que decide a quién dárselo.

| Pieza | Qué puede ser público | Qué es secreto | Dónde vive el secreto |
|---|---|---|---|
| App Expo (`.env`) | URL de Supabase y clave `publishable`/`anon` | Nada | — |
| Supabase | — | `service_role`/`secret`, Client Secret de Google | Panel de Supabase |
| Broker MQTT | Host y puerto | Usuario y contraseña | Secretos de la Edge Function `credencial-mqtt` (app) y `secrets.h` (ESP32) |
| ESP32 | Tópicos | Wi-Fi y usuario del broker | `secrets.h`, fuera de git |
| Sesión del usuario | — | Tokens de Supabase | Cifrados en el teléfono (clave en Keystore/Keychain) |

¿Por qué la clave `anon` puede ser pública? Porque por sí sola no da acceso a nada: lo que cada quien puede leer lo deciden las políticas **RLS** de la base de datos, y esas corren en el servidor.

## 1. App: `.env`

```bash
cp .env.example .env
```

Llena solo `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_ANON_KEY`. `src/lib/env.ts` **se niega a arrancar** si alguien pega una clave secreta. Todo lo que empieza con `EXPO_PUBLIC_` queda dentro del paquete: nunca pongas ahí una contraseña del broker. `.env` está en `.gitignore`; solo se versiona `.env.example`.

## 2. Supabase: migraciones

Mismo proyecto de la optativa (Google ya está configurado ahí). En **SQL Editor**, corre en orden los archivos nuevos de `supabase/migrations/` (los que empiezan con `20261121…`) y después `supabase/seed.sql`.

Efecto secundario: la demo de la optativa queda **solo para administradores** y ya no bloquea CAB-01.

Para comprobarlo sin tocar la nube: `npm run test:db`. Corre las pruebas en PGlite, incluidas las de privacidad (`supabase/tests/pruebas_proyecto_final.sql`).

## 3. Administradores (Hernán y Sebas)

El rol **no se puede asignar desde la app**: la columna `rol` no tiene permiso de escritura para el cliente (lo prueba F2). Cada uno entra primero una vez con Google y luego, en **SQL Editor** (corre como dueño, no como cliente):

```sql
update public.profiles set rol = 'admin'
where id = (select id from auth.users where email = 'CORREO_DE_GOOGLE');
```

Qué puede hacer un admin (pruebas F7):
- **Leer** todos los perfiles (solo nombre y rol, no correos), reservas, check-ins y la bitácora de comandos. Desde la app: Perfil → **Auditoría de privacidad**.
- **No** editar ni cancelar nada ajeno, **no** borrar la bitácora, **no** asignar roles desde la app y **no** abrir garages sin su propia reserva.

Cómo verificar la privacidad: entra con una cuenta de piloto (otra cuenta de Google en la lista de usuarios de prueba) y comprueba que en "Mis reservas" solo aparecen las suyas. Después entra como admin y revisa en Auditoría que existen las de ambos.

## 4. Broker: dos usuarios

- **ESP32:** el que ya tienen.
- **App:** uno nuevo, **pendiente de pedir a Huber Girón** (`huber.giron@ibero.mx`), con permiso solo en `proyectos/delta/#`.

¿Por qué dos? Si la credencial de la app se filtra, se cambia sin reflashear el ESP32, y en la bitácora del broker se distingue quién publicó.

## 5. Edge Function `credencial-mqtt`

Es el portero: la app le pide la credencial de una cabina y la función solo la entrega si `garage_sesion` confirma que **ese usuario** hizo check-in en una reserva vigente de esa cabina. La consulta usa el JWT del propio usuario, no privilegios de servicio.

Con la CLI de Supabase (`npx supabase`):

```bash
npx supabase login
npx supabase link --project-ref TU_REF
npx supabase functions deploy credencial-mqtt
npx supabase secrets set MQTT_APP_USUARIO=usuario_de_la_app MQTT_APP_CONTRASENA='la_contraseña'
```

O desde el panel: Edge Functions → Deploy (pega `supabase/functions/credencial-mqtt/index.ts`) → Secrets.

Sin esos dos secretos, **CAB-01 responde "cabina sin credencial"** y CAB-02/CAB-03 (simuladas) funcionan igual, porque usan tópicos públicos sin usuario. Mientras llega el usuario de la app, pueden poner temporalmente el del ESP32 como secreto de la función: sigue fuera del teléfono. Cuando llegue el nuevo, lo cambian con el mismo comando.

En la app, la credencial **vive solo en memoria** mientras el garage está abierto. No se guarda en disco y se descarta al salir, al pasar a segundo plano o al terminar la reserva.

## 6. ESP32: `secrets.h`

Ver [cambios-firmware.md](cambios-firmware.md), cambio 1.

## 7. QR del simulador físico

Las claves de `supabase/seed.sql` y `docs/qrs-prueba` son de **demostración** y son públicas en el repo. Para el QR que se pegue en el simulador, genera una clave nueva de 22 caracteres (letras y números) y guarda solo su hash:

```sql
update public.cabinas
set qr_key = encode(sha256(convert_to('CLAVE_NUEVA_DE_22', 'UTF8')), 'hex')
where id = 'CAB-01';
```

El QR impreso contiene `apexmotion://cabina?v=1&id=CAB-01&k=CLAVE_NUEVA_DE_22`. La clave en claro no se guarda en ningún lado más.

## Límite que va en el reporte

Durante su horario, un usuario decidido podría sacar la credencial MQTT de la memoria de su teléfono. Como el QR es un control de acceso de la app (no una función de seguridad), es aceptable si se declara. La versión fuerte serían credenciales temporales por reserva con Dynamic Security del broker, y eso depende del administrador. La seguridad física siempre es la seta del GPIO 23.
