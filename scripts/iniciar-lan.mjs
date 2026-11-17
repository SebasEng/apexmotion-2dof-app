// Arranca Expo en la red local usando un NOMBRE de host en lugar de la IP.
//
// Por qué: Supabase rechaza las URLs de regreso cuyo host es una IP
// (exp://192.168.1.188:8081/... cae al Site URL aunque exp://** esté permitido),
// pero acepta nombres. nip.io es un DNS público que resuelve 192-168-1-188.nip.io → 192.168.1.188,
// así Expo Go sigue conectándose a la laptop por la red local y el login regresa a la app.
//
// Uso: npm run start:lan            (equivale a npx expo start)
//      npm run start:lan -- --clear  (cualquier opción extra pasa a expo start)
import { spawn } from 'node:child_process';
import { networkInterfaces } from 'node:os';

const PRIVADA = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;
// Adaptadores virtuales que no son la red real del celular.
const VIRTUAL = /vEthernet|VirtualBox|VMware|WSL|Hyper-V|Loopback|Docker|Bluetooth/i;

function ipLocal() {
  const candidatas = Object.entries(networkInterfaces())
    .filter(([nombre]) => !VIRTUAL.test(nombre))
    .flatMap(([nombre, direcciones]) =>
      (direcciones ?? [])
        .filter((d) => d.family === 'IPv4' && !d.internal && PRIVADA.test(d.address))
        .map((d) => ({ nombre, ip: d.address })),
    );
  // Preferir Wi-Fi si existe.
  return candidatas.find((c) => /wi-?fi|wlan|inal/i.test(c.nombre)) ?? candidatas[0];
}

const elegida = ipLocal();
if (!elegida) {
  console.error('No encontré una IP de red local. ¿Estás conectado al Wi-Fi? Alternativa: npx expo start --tunnel');
  process.exit(1);
}

const host = `${elegida.ip.replace(/\./g, '-')}.nip.io`;
console.log(`[lan] ${elegida.nombre}: ${elegida.ip} → Expo Go usará ${host}`);

// Un solo string de comando (shell: true con arreglo de argumentos está deprecado en Node 26).
const comando = ['npx expo start', ...process.argv.slice(2)].join(' ');
const hijo = spawn(comando, {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, REACT_NATIVE_PACKAGER_HOSTNAME: host },
});
hijo.on('exit', (codigo) => process.exit(codigo ?? 0));
