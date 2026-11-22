// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'supabase/functions/**'],
  },
  {
    // Las escenas de react-three-fiber usan props de three.js (args, attach, position, roughness…)
    // que la regla de React DOM no conoce. Se desactiva solo en los archivos 3D.
    files: ['src/components/escena3d/**/*.tsx'],
    rules: { 'react/no-unknown-property': 'off' },
  },
]);
