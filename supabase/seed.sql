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

-- ApexMotion 2DOF: CAB-01 es el simulador físico y usa los tópicos del firmware v3 (proyectos/delta/*).
-- CAB-02 y CAB-03 son cabinas simuladas (scripts/simulador-esp32.mjs) en tópicos públicos del broker.
update public.cabinas set nombre = 'Simulador 2DOF', fisica = true, mqtt_prefijo = 'proyectos/delta' where id = 'CAB-01';
update public.cabinas set nombre = 'Cabina simulada 02', fisica = false, mqtt_prefijo = 'public/apexmotion2dof/CAB-02' where id = 'CAB-02';
update public.cabinas set nombre = 'Cabina simulada 03', fisica = false, mqtt_prefijo = 'public/apexmotion2dof/CAB-03' where id = 'CAB-03';

-- Modos de carrera. Solo F4 está disponible; los demás se ven como "próximamente".
insert into public.modos_carrera (id, nombre, descripcion, disponible, orden) values
  ('F4',    'Fórmula 4', 'Monoplaza de formación: suspensión rígida y respuesta rápida.', true,  1),
  ('F3',    'Fórmula 3', 'Próximamente.', false, 2),
  ('GT3',   'GT3',       'Próximamente.', false, 3),
  ('RALLY', 'Rally',     'Próximamente.', false, 4),
  ('KART',  'Karting',   'Próximamente.', false, 5)
on conflict (id) do update set
  nombre = excluded.nombre, descripcion = excluded.descripcion, disponible = excluded.disponible, orden = excluded.orden;
