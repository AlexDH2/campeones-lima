-- ==============================================================================
-- Migración: Correcciones seguras de auditoría web (2026-12-21)
-- Proyecto Supabase destino: dntpwoieombsgsfhvkxy
-- Estado: PENDIENTE DE EJECUCIÓN en Supabase SQL Editor
--
-- Incluye únicamente correcciones de datos inequívocas y reversibles (sin
-- eliminar filas ni inventar direcciones, enlaces de Maps, cuentas bancarias
-- ni precios comerciales).
-- ==============================================================================

BEGIN;

-- 1. Eliminar clave duplicada con tabulaciones en precios_clase_modelo
--    (conserva "SANTÍSIMA TRINIDAD": 20; elimina "SANTÍSIMA TRINIDAD \t\t...": 25).
UPDATE public.configuracion_web
SET valor = COALESCE((
  SELECT jsonb_object_agg(kv.k, kv.v)
  FROM jsonb_each(valor) AS kv(k, v)
  WHERE NOT (kv.k <> btrim(kv.k) AND (valor ? btrim(kv.k)))
), valor)
WHERE clave = 'precios_clase_modelo'
  AND jsonb_typeof(valor) = 'object'
  AND EXISTS (
    SELECT 1
    FROM jsonb_each(valor) AS kv(k, v)
    WHERE kv.k <> btrim(kv.k) AND (valor ? btrim(kv.k))
  );

-- 2. Corregir texto duplicado en dirección de Santísima Trinidad
UPDATE public.sedes
SET direccion = 'Jr. Gualberto Guevara 200, Lima 15082'
WHERE id = 'bace8021-d7d9-4af9-aa0f-98e8827c30b5'
  AND direccion = 'Trinidad, Jr, Jr. Gualberto Guevara 200, Lima 15082';

-- 3. Limpiar aviso vencido en Complejo Deportivo Elio
UPDATE public.sedes
SET aviso_especial = ''
WHERE id = '7e384263-dad0-4751-8862-fa44746070b8'
  AND aviso_especial = 'Inscripciones abiertas el 28 de septiembre';

-- 4. Normalizar promociones_vigentes:
--    a) Asignar sede = 'CRISTO REY' a las 8 promos permanentes sin campo sede.
--    b) Pasar '11 de Diciembre' a formato ISO '2026-12-11' y ocultarlas
--       (visible_en_web = false) sin borrarlas para poder reutilizarlas luego.
UPDATE public.configuracion_web
SET valor = COALESCE((
  SELECT jsonb_agg(
    CASE
      WHEN COALESCE(btrim(elem->>'sede'), '') = ''
           AND (elem->>'titulo') ILIKE '%CRISTO REY%'
        THEN jsonb_set(elem, '{sede}', '"CRISTO REY"'::jsonb, true)
      WHEN COALESCE((elem->>'es_permanente')::boolean, false) = false
           AND elem->>'valido_hasta' = '11 de Diciembre'
        THEN jsonb_set(
               jsonb_set(elem, '{valido_hasta}', '"2026-12-11"'::jsonb, true),
               '{visible_en_web}', 'false'::jsonb, true
             )
      ELSE elem
    END
  )
  FROM jsonb_array_elements(valor) AS elem
), valor)
WHERE clave = 'promociones_vigentes'
  AND jsonb_typeof(valor) = 'array';

-- 5. Mejorar etiquetas técnicas de banner_canchas_sedes en /sedes
UPDATE public.configuracion_web
SET valor = COALESCE((
  SELECT jsonb_agg(
    CASE
      WHEN elem->>'sedeNombre' = 'SEDE LIBERTADORES-CANCHA VOLEY'
        THEN jsonb_set(
               jsonb_set(elem, '{sedeNombre}', '"Colegio Libertador Simón Bolívar · Cancha Vóley"'::jsonb, true),
               '{distrito}', '"Cercado de Lima"'::jsonb, true
             )
      WHEN elem->>'sedeNombre' = 'SEDE LIBERTADORES-CANCHA BASKET'
        THEN jsonb_set(
               jsonb_set(elem, '{sedeNombre}', '"Colegio Libertador Simón Bolívar · Cancha Básquet"'::jsonb, true),
               '{distrito}', '"Cercado de Lima"'::jsonb, true
             )
      ELSE elem
    END
  )
  FROM jsonb_array_elements(valor) AS elem
), valor)
WHERE clave = 'banner_canchas_sedes'
  AND jsonb_typeof(valor) = 'array';

COMMIT;

-- ==============================================================================
-- Verificación rápida (opcional):
-- SELECT clave, valor FROM public.configuracion_web WHERE clave IN ('precios_clase_modelo', 'banner_canchas_sedes');
-- SELECT id, nombre, direccion, aviso_especial FROM public.sedes WHERE id IN ('bace8021-d7d9-4af9-aa0f-98e8827c30b5', '7e384263-dad0-4751-8862-fa44746070b8');
-- ==============================================================================

-- ==============================================================================
-- Pendientes que requieren confirmación de datos reales del club (NO aplicados):
--
-- A) Precio oficial de Clase Modelo en Santísima Trinidad (20 vs 25):
--    Actualmente precios_clase_modelo = 20, pero sedes.horarios[].precio_clase = 25.
--    Ejemplo si el precio oficial es S/ 25:
--    -- UPDATE public.configuracion_web
--    -- SET valor = jsonb_set(valor, '{SANTÍSIMA TRINIDAD}', '25'::jsonb, true)
--    -- WHERE clave = 'precios_clase_modelo';
--
-- B) Dirección real y link de Google Maps para:
--    - Colegio Nuestra Señora de Fátima (id: '6a9c37a1-cf40-4bee-a2a4-24df6c3b5b5f')
--    - Colegio Buenas Nuevas (id: '76d241b6-368e-4bc5-8c5e-19a61d7368bc')
--    - Revisar dirección actual de Liceo Naval (id: 'fe189972-1344-499b-b8fe-4e583294e81a')
--
-- C) Confirmar si Fátima y Buenas Nuevas ya ofrecen o no clases de prueba
--    (su aviso_especial dice que no, pero tienen precios/horarios activos).
--
-- D) Reemplazar máscaras BCP ('191-XXXXXXXX-0-XX' / '002-191-XXXXXXXXXXXX-XX')
--    en configuracion_web.metodos_pago y metodos_pago_sedes con cuentas reales.
--
-- E) Alinear teléfonos de WhatsApp de sedes (941496030 / 941614559) con /terminos (963896985).
--
-- F) Migrar imágenes base64 (~6.9 MB) de banner_hero_inicio, banner_sedes,
--    banner_posiciones y nosotros_contenido a Supabase Storage desde Admin.
-- ==============================================================================
