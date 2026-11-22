import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Calendar, Gauge, House, ScanLine, User, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores, fuentes, radios, TAP_MIN } from '@/theme/tokens';

type Config = { titulo: string; icono: LucideIcon; central?: boolean };

const PESTANAS: Record<string, Config> = {
  index: { titulo: 'Inicio', icono: House },
  reservas: { titulo: 'Reservas', icono: Calendar },
  escanear: { titulo: 'Escanear', icono: ScanLine, central: true },
  garage: { titulo: 'Garage', icono: Gauge },
  perfil: { titulo: 'Perfil', icono: User },
};

const LADO_CENTRAL = 76;

/** Barra inferior del diseño: 5 pestañas y botón central rojo elevado para escanear. */
export function BarraPestanas({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { bottom } = useSafeAreaInsets();

  return (
    <View style={[estilos.barra, { paddingBottom: Math.max(bottom, 10) }]}>
      {state.routes.map((ruta, i) => {
        const cfg = PESTANAS[ruta.name];
        if (!cfg) return null;
        const activa = state.index === i;
        // Mismo contrato que la barra por defecto de SDK 58: emitir tabPress y respetar preventDefault.
        const alPresionar = () => {
          const evento = emitter.emit({ type: 'tabPress', target: ruta.key, canPreventDefault: true });
          if (!activa && !evento.defaultPrevented) navigateToTab(ruta.key);
        };
        return cfg.central ? (
          <BotonCentral key={ruta.key} cfg={cfg} onPress={alPresionar} />
        ) : (
          <Pestana key={ruta.key} cfg={cfg} activa={activa} onPress={alPresionar} />
        );
      })}
    </View>
  );
}

function Pestana({ cfg, activa, onPress }: { cfg: Config; activa: boolean; onPress: () => void }) {
  const color = activa ? colores.texto : colores.textoTerciario;
  const Icono = cfg.icono;
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: activa }} onPress={onPress} style={estilos.pestana}>
      <Icono size={26} color={color} />
      <Text style={[estilos.titulo, { color }, activa && estilos.tituloActivo]}>{cfg.titulo}</Text>
    </Pressable>
  );
}

function BotonCentral({ cfg, onPress }: { cfg: Config; onPress: () => void }) {
  const Icono = cfg.icono;
  return (
    <View style={estilos.pestana}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Escanear QR de cabina"
        onPress={onPress}
        style={({ pressed }) => [estilos.central, pressed && { opacity: 0.85 }]}>
        <Icono size={32} color={colores.blanco} />
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  barra: {
    flexDirection: 'row',
    backgroundColor: colores.superficieAlta,
    borderTopWidth: 1,
    borderTopColor: colores.linea,
    paddingTop: 10,
  },
  pestana: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: TAP_MIN + 12, gap: 4 },
  titulo: { fontFamily: fuentes.cuerpoMedio, fontSize: 13 },
  tituloActivo: { fontFamily: fuentes.cuerpoBold },
  central: {
    width: LADO_CENTRAL,
    height: LADO_CENTRAL,
    marginTop: -36,
    borderRadius: radios.xl + 6,
    backgroundColor: colores.rojo,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colores.rojo,
    shadowOpacity: 0.6,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 12,
  },
});
