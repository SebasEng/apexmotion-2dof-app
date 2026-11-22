import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';

import { BarraPestanas } from '@/components/BarraPestanas';
import { colores } from '@/theme/tokens';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <BarraPestanas {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colores.fondo } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="reservas" />
      <Tabs.Screen
        name="escanear"
        listeners={{
          // El botón central abre el escáner a pantalla completa en lugar de cambiar de pestaña.
          tabPress: (e) => {
            e.preventDefault();
            router.push('/escaner');
          },
        }}
      />
      <Tabs.Screen name="garage" />
      <Tabs.Screen name="perfil" />
    </Tabs>
  );
}
