// Configuración de Metro: se agrega .glb como asset para que el modelo 3D se empaquete
// y el DOM component lo cargue con require() (sin descargar nada de internet).
const { getDefaultConfig } = require('expo/metro-config');

const base = getDefaultConfig(__dirname);

module.exports = {
  ...base,
  resolver: { ...base.resolver, assetExts: [...base.resolver.assetExts, 'glb'] },
};
