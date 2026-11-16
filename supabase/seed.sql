-- ApexMotion Paddock · Datos iniciales (idempotente: se puede correr varias veces)

-- Longitud y vueltas: formula1.com, páginas de carrera 2026 (consultadas el 16-nov-2026).
-- Curvas: guía de circuito de formula1.com (Monza) y guías públicas de circuitos para el resto.
insert into public.pistas (id, nombre, nombre_corto, ciudad, pais, codigo_pais, region, longitud_km, vueltas, curvas) values
  ('hermanos-rodriguez', 'Autódromo Hermanos Rodríguez', 'Hnos. Rodríguez', 'Ciudad de México', 'México', 'MX', 'america', 4.304, 71, 17),
  ('monza', 'Monza', 'Monza', 'Monza', 'Italia', 'IT', 'europa', 5.793, 53, 11),
  ('silverstone', 'Silverstone', 'Silverstone', 'Silverstone', 'Reino Unido', 'GB', 'europa', 5.891, 52, 18),
  ('suzuka', 'Suzuka', 'Suzuka', 'Suzuka', 'Japón', 'JP', 'asia', 5.807, 53, 18),
  ('interlagos', 'Interlagos', 'Interlagos', 'São Paulo', 'Brasil', 'BR', 'america', 4.309, 71, 15),
  ('monaco', 'Circuito de Mónaco', 'Mónaco', 'Montecarlo', 'Mónaco', 'MC', 'europa', 3.337, 78, 19)
on conflict (id) do update set
  nombre = excluded.nombre, nombre_corto = excluded.nombre_corto, ciudad = excluded.ciudad,
  pais = excluded.pais, codigo_pais = excluded.codigo_pais, region = excluded.region,
  longitud_km = excluded.longitud_km, vueltas = excluded.vueltas, curvas = excluded.curvas;

-- Claves de DEMOSTRACIÓN (las mismas de docs/qrs-prueba). Se guarda solo su SHA-256.
insert into public.cabinas (id, estado, qr_key) values
  ('CAB-01', 'disponible',    encode(sha256(convert_to('r7Qm2xV9pLk4TzW8nB3sHd', 'UTF8')), 'hex')),
  ('CAB-02', 'disponible',    encode(sha256(convert_to('F5yUc8JqN1eXa6RtG0wMvP', 'UTF8')), 'hex')),
  ('CAB-03', 'mantenimiento', encode(sha256(convert_to('Lb9Ze4Ks7Dh2Wq5Yj8Cn3T', 'UTF8')), 'hex'))
on conflict (id) do update set estado = excluded.estado, qr_key = excluded.qr_key;
