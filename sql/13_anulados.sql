-- sql/13_anulados.sql
-- Fase 3: anulación de comprobantes.
--   - BoletoEstado gana 'ANULADO' (ALTER TYPE no puede ir dentro de transacción:
--     ejecutar esta sentencia PRIMERO y por separado).
--   - Encomienda gana anulado boolean not null default false.
--   - Índice parcial de asiento activo (solo boletos no anulados).

-- Paso 1: nuevo valor de enum (fuera de transacción).
alter type public."BoletoEstado" add value 'ANULADO';

begin;

-- Paso 2: Encomienda.anulado
alter table "Encomienda" add column anulado boolean not null default false;

-- Paso 3: índice parcial de asiento activo (el anulado libera el asiento).
drop index if exists "Boleto_viajeId_asiento_key";
create unique index "Boleto_viajeId_asiento_activo_key"
  on "Boleto" ("viajeId", asiento) where estado <> 'ANULADO';

commit;
