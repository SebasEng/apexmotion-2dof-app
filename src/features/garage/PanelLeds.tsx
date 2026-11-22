import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Boton } from '@/components/ui/Boton';
import { Segmentado } from '@/components/ui/Segmentado';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Cuerpo, Etiqueta } from '@/components/ui/Texto';
import { LIMITES_LED, type ConfigLed, type EfectoLed } from '@/features/garage/contrato';
import { Paso } from '@/features/garage/Paso';
import { colores, radios } from '@/theme/tokens';

export const PALETA = ['#D40000', '#FF6A00', '#FFC629', '#3DDC84', '#00C2FF', '#2D5BFF', '#A64DFF', '#FFFFFF'] as const;

export const LED_INICIAL: ConfigLed = { modo: 'color', color: '#D40000', brillo: 140, efecto: 'fijo', velocidad: 5 };

const MODOS = [
  { valor: 'color', texto: 'Color' },
  { valor: 'tacometro', texto: 'Tacómetro' },
] as const;

const EFECTOS: readonly { valor: EfectoLed; texto: string }[] = [
  { valor: 'fijo', texto: 'Fijo' },
  { valor: 'respirar', texto: 'Respirar' },
  { valor: 'barrido', texto: 'Barrido' },
  { valor: 'arcoiris', texto: 'Arcoíris' },
];

type Props = { habilitado: boolean; onAplicar: (c: ConfigLed) => void };

/**
 * Tira WS2815. Se edita localmente y se manda una sola vez con "Aplicar" para no saturar el broker.
 * Efecto y velocidad requieren el cambio de firmware (docs/cambios-firmware.md).
 */
export function PanelLeds({ habilitado, onAplicar }: Props) {
  const [config, setConfig] = useState<ConfigLed>(LED_INICIAL);
  const [aplicado, setAplicado] = useState<ConfigLed | null>(null);
  const cambiar = (parcial: Partial<ConfigLed>) => setConfig((c) => ({ ...c, ...parcial }));
  const pendiente = JSON.stringify(config) !== JSON.stringify(aplicado);
  const esColor = config.modo === 'color';

  return (
    <Tarjeta style={estilos.tarjeta}>
      <Etiqueta color={colores.textoSecundario}>Luces del cockpit · WS2815</Etiqueta>
      <Segmentado opciones={MODOS} valor={config.modo} onCambio={(modo) => cambiar({ modo })} />
      {esColor ? (
        <>
          <View style={estilos.paleta} accessibilityRole="radiogroup">
            {PALETA.map((c) => {
              const activo = c === config.color;
              return (
                <Pressable
                  key={c}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: activo }}
                  accessibilityLabel={`Color ${c}`}
                  onPress={() => cambiar({ color: c })}
                  style={[estilos.muestra, { backgroundColor: c }, activo && estilos.muestraActiva]}>
                  {activo ? <Check size={20} color={c === '#FFFFFF' || c === '#FFC629' ? colores.fondo : colores.blanco} /> : null}
                </Pressable>
              );
            })}
          </View>
          <Segmentado opciones={EFECTOS} valor={config.efecto} onCambio={(efecto) => cambiar({ efecto })} />
          <Paso
            etiqueta="Velocidad del efecto"
            valor={config.velocidad}
            min={LIMITES_LED.velocidadMin}
            max={LIMITES_LED.velocidadMax}
            paso={1}
            onCambio={(velocidad) => cambiar({ velocidad })}
          />
        </>
      ) : (
        <Cuerpo color={colores.textoSecundario}>Verde, amarillo y rojo según las RPM del simulador (shift light).</Cuerpo>
      )}
      <Paso etiqueta="Brillo" valor={config.brillo} min={LIMITES_LED.brilloMin} max={LIMITES_LED.brilloMax} paso={15} onCambio={(brillo) => cambiar({ brillo })} />
      <Boton
        texto={pendiente ? 'Aplicar luces' : 'Luces aplicadas'}
        variante={pendiente ? 'primario' : 'contorno'}
        deshabilitado={!habilitado || !pendiente}
        onPress={() => {
          onAplicar(config);
          setAplicado(config);
        }}
      />
    </Tarjeta>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { gap: 14 },
  paleta: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  muestra: { width: 44, height: 44, borderRadius: radios.sm, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
  muestraActiva: { borderColor: colores.texto },
});
