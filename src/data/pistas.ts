import trazadosJson from './trazados.json';

export type CodigoPais = 'MX' | 'IT' | 'GB' | 'JP' | 'BR' | 'MC';
export type Region = 'america' | 'europa' | 'asia';

export type Trazado = {
  fuente: string;
  viewBox: string;
  path: string;
  sectores: [string, string, string];
  meta: [number, number];
  puntos: [number, number][];
};

export type Pista = {
  id: string;
  nombre: string;
  nombreCorto: string;
  ciudad: string;
  pais: string;
  codigoPais: CodigoPais;
  region: Region;
  longitudKm: number;
  vueltas: number;
  curvas: number;
};

// Datos simulados de la fase 1. En la fase 2 pasan a la tabla `pistas`, verificados en formula1.com.
export const PISTAS: readonly Pista[] = [
  { id: 'hermanos-rodriguez', nombre: 'Autódromo Hermanos Rodríguez', nombreCorto: 'Hnos. Rodríguez', ciudad: 'Ciudad de México', pais: 'México', codigoPais: 'MX', region: 'america', longitudKm: 4.304, vueltas: 71, curvas: 17 },
  { id: 'monza', nombre: 'Monza', nombreCorto: 'Monza', ciudad: 'Monza', pais: 'Italia', codigoPais: 'IT', region: 'europa', longitudKm: 5.793, vueltas: 53, curvas: 11 },
  { id: 'silverstone', nombre: 'Silverstone', nombreCorto: 'Silverstone', ciudad: 'Silverstone', pais: 'Reino Unido', codigoPais: 'GB', region: 'europa', longitudKm: 5.891, vueltas: 52, curvas: 18 },
  { id: 'suzuka', nombre: 'Suzuka', nombreCorto: 'Suzuka', ciudad: 'Suzuka', pais: 'Japón', codigoPais: 'JP', region: 'asia', longitudKm: 5.807, vueltas: 53, curvas: 18 },
  { id: 'interlagos', nombre: 'Interlagos', nombreCorto: 'Interlagos', ciudad: 'São Paulo', pais: 'Brasil', codigoPais: 'BR', region: 'america', longitudKm: 4.309, vueltas: 71, curvas: 15 },
  { id: 'monaco', nombre: 'Circuito de Mónaco', nombreCorto: 'Mónaco', ciudad: 'Montecarlo', pais: 'Mónaco', codigoPais: 'MC', region: 'europa', longitudKm: 3.337, vueltas: 78, curvas: 19 },
];

const TRAZADOS = trazadosJson as unknown as Record<string, Trazado>;

export function buscarPista(id: string | undefined): Pista | undefined {
  return PISTAS.find((p) => p.id === id);
}

export function trazadoDe(id: string): Trazado | undefined {
  return TRAZADOS[id];
}

export function formatoKm(km: number): string {
  return `${km.toFixed(3)} km`;
}
