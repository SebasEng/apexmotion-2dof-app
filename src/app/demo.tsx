import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Boton } from '@/components/ui/Boton';
import { Encabezado } from '@/components/ui/Encabezado';
import { Pantalla } from '@/components/ui/Pantalla';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Cifra, Cuerpo } from '@/components/ui/Texto';
import { prepararDemo, type ModoDemo } from '@/features/checkin/api';
import { colores } from '@/theme/tokens';

// Pantalla OCULTA, solo para admins (se abre manteniendo presionada la tarjeta del usuario en Perfil).
// Prepara reservas para probar los QRs de docs/qrs-prueba sin esperar al horario real.

const ESPERADO: Record<ModoDemo, [string, string][]> = {
  valido: [
    ['CAB-02', 'valido'],
    ['CAB-01 (simulador físico, ya no se bloquea)', 'sin_reserva'],
    ['CAB-03', 'mantenimiento'],
    ['firma falsa / CAB-99 / URL ajena / malformado', 'invalido'],
  ],
  expirado: [['CAB-02', 'expirado']],
};

export default function Demo() {
  const [ocupado, setOcupado] = useState<ModoDemo | null>(null);
  const [resultado, setResultado] = useState<{ ok: boolean; mensaje: string; modo: ModoDemo } | null>(null);

  const preparar = async (modo: ModoDemo) => {
    if (ocupado) return;
    setOcupado(modo);
    const r = await prepararDemo(modo);
    setResultado({ ...r, modo });
    setOcupado(null);
  };

  return (
    <Pantalla>
      <Encabezado etiqueta="Solo para la demostración" titulo="Modo demo" />
      <Cuerpo color={colores.textoSecundario}>
        Crea reservas de prueba a tu nombre para escanear los QRs de docs/qrs-prueba ahora mismo. Cada vez reemplaza la demo anterior y nunca toca reservas reales.
      </Cuerpo>
      <Boton texto={ocupado === 'valido' ? 'Preparando…' : 'Escenario: reserva activa'} onPress={() => preparar('valido')} deshabilitado={!!ocupado} />
      <Boton texto={ocupado === 'expirado' ? 'Preparando…' : 'Escenario: reserva vencida'} variante="contorno" onPress={() => preparar('expirado')} deshabilitado={!!ocupado} />
      {resultado ? (
        <Tarjeta style={estilos.resultado}>
          <Cuerpo color={resultado.ok ? colores.verde : colores.rojoTexto}>{resultado.mensaje}</Cuerpo>
          {resultado.ok
            ? ESPERADO[resultado.modo].map(([qr, estado]) => (
                <View key={qr} style={estilos.fila}>
                  <Cuerpo style={estilos.flex}>{qr}</Cuerpo>
                  <Cifra color={colores.amarillo}>{estado}</Cifra>
                </View>
              ))
            : null}
        </Tarjeta>
      ) : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  resultado: { gap: 10 },
  fila: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  flex: { flex: 1 },
});
