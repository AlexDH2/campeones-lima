-- ==============================================================================
-- Migración: Precios Verano 2027 — "Hasta el 26/28 alum nuevo"
-- Fuente: PROMOS_VERANO_2027-_DÍAS_Y_CÁLCULOS.xlsx (13 hojas con datos)
-- Proyecto Supabase destino: dntpwoieombsgsfhvkxy
-- Estado: PENDIENTE DE EJECUCIÓN en Supabase SQL Editor
--
-- Qué actualiza (transaccional e idempotente):
--   1. public.configuracion_web (clave = 'promociones_vigentes'):
--      - Conserva las 8 promos permanentes "PROMO X3 (3 MESES) - CRISTO REY"
--        (asignándoles sede = 'CRISTO REY' si aún no la tienen).
--      - Conserva cualquier otra promo personalizada que no sea del lote vencido
--        "Pack Verano - ..." con fecha "11 de Diciembre" / "2026-12-11".
--      - Reemplaza el lote vencido de diciembre por 112 tarjetas activas
--        (todas las sedes y talleres) con UUIDs determinísticos y vigencia
--        ISO '2026-12-26' o '2026-12-28'. Total esperado: 120 tarjetas.
--   2. public.sedes (horarios + campos promocion_*):
--      - Actualiza únicamente precio_x2 (= Mes 2) y precio_x2_u (= TOTAL) en los
--        87 horarios con coincidencia exacta. Preserva precio_mes, precio_clase,
--        precio_x3, precio_x3_u, activo, días y horas sin modificar.
--      - Actualiza promocion_activa, promocion_titulo y promocion_texto por sede.
--
-- Notas verificadas del Excel (sin inventar datos):
--   - BUENAS NUEVAS "BÁSQUET 6 A 9 L-M-V": usa POLO (S/ 315, sin chaleco).
--     No existe aún ese horario en sedes.horarios; solo se publica su tarjeta.
--   - DANZA FÁTIMA (3 talleres), CRISTO REY (Iniciación deportiva, Artes
--     escénicas), SIMÓN BOLÍVAR (turnos M-J y Lunes): se publican en
--     promociones_vigentes; no se agregan filas nuevas a sedes.horarios.
--   - ELIO: el Excel no incluye KARATE ni TAEKWONDO (se dejan sin tocar).
--   - CRISTO REY: el Excel no incluye Pre-Selección Básquet, 6 a 9 M-J,
--     Baby Fútbol ni Inglés con Canciones (se dejan sin tocar en horarios).
--   - SANTÍSIMA TRINIDAD: no incluye hoja de danza (se deja sin tocar).
--   - Ninguna hoja de danza ni ELIO incluye chaleco (Chaleco = 0).
-- ==============================================================================

BEGIN;

-- 1. Reemplazar lote vencido "Pack Verano" (11 dic) por las 112 promos 26/28 dic
--    conservando las 8 permanentes de Cristo Rey y cualquier otra promo propia.
WITH existentes AS (
  SELECT COALESCE(
    jsonb_agg(
      CASE
        WHEN COALESCE(btrim(elem->>'sede'), '') = ''
             AND (elem->>'titulo') ILIKE '%CRISTO REY%'
          THEN jsonb_set(elem, '{sede}', '"CRISTO REY"'::jsonb, true)
        ELSE elem
      END
    ),
    '[]'::jsonb
  ) AS conservadas
  FROM public.configuracion_web cw,
       jsonb_array_elements(cw.valor) AS elem
  WHERE cw.clave = 'promociones_vigentes'
    AND jsonb_typeof(cw.valor) = 'array'
    AND NOT (
      COALESCE((elem->>'es_permanente')::boolean, false) = false
      AND elem->>'titulo' LIKE 'Pack Verano - %'
      AND (
        elem->>'valido_hasta' IN ('11 de Diciembre', '2026-12-11')
        OR elem->>'id' IN (
      '76d3ea94-170a-4687-a27e-85d0c1cd6925',
      '6e00ab56-770d-48e2-a00e-7fe3965fd77b',
      '519735c3-ac0f-45de-ac36-7e03e544e4b8',
      'e41e6f61-604d-418e-a418-053a5237fe41',
      'ba26e47c-18cf-42cb-a339-a76f701ed348',
      '4827fc78-b5be-45c7-a579-8787c93fad89',
      '1a80718e-c8e3-4513-a978-408be71498ed',
      '00ad1c80-30a5-400e-ae62-b1b782a7c11f',
      'b75d8088-71e1-4677-a661-9b78303f831e',
      '93964732-ded3-42c8-a77a-707e139f5f38',
      '1cb62360-3c40-4b79-a388-14166665d7be',
      '22ed1363-cf27-4673-a6e3-47b121e299e0',
      '5e8f93c3-564e-4af8-a785-704b6e787841',
      '6d6e7a22-077f-4842-aab4-717fe42edcaa',
      '1c6e59a1-807d-405b-aad2-9913e5704afd',
      'f869533b-619f-4391-a02a-06af5e3d5ee5',
      'ac6fcd31-8e56-4db4-ad5c-0b4facf2974b',
      '5e85358b-aff8-4a81-a382-7b322dd867b7',
      '298ba128-ed0e-4b51-a040-d68d1d374f8a',
      'c8a2666f-4a23-4171-a20a-0b50ec6230dc',
      '3758be2f-eee7-4bf2-a3dc-141466f7747a',
      '93850614-323e-4938-a48f-a37e003540ce',
      '2511966e-f206-4fdc-a5f7-68322e81683c',
      'ccaff582-e3fa-4cbf-a311-d64291abac4e',
      'a217c395-6c19-4b5a-a0fc-ec038647e950',
      'd8dd614b-837a-41e7-aedb-278dad2f13bd',
      '57fab7e5-dfa0-4a64-a1da-cb450d3c7e45',
      'c8191eeb-9d18-4a99-a4c8-b539b5771853',
      '296889be-fb95-4b71-a9fb-954985ea8934',
      '67d4cbab-30af-43bc-a29f-ef4d0e746c79',
      'f4b86c91-cc00-4652-a923-6a6acb7a8779',
      '7f159652-ba00-4815-ac69-ccd662a56c31',
      'cc1f1206-f9e6-4ea1-a2cd-1ffc65dba10a',
      'b00560a2-3354-4daa-ab2d-aa8bdf9ca04b',
      'd5af5f46-4464-4341-a4d4-4ea593bbdc34',
      '68c9911c-d0b2-4477-a458-fbfdd0ec85b8',
      '90bf1e4d-df67-40d4-ad9f-4f581a30a1c1',
      '48e4cc2b-1366-4817-a3e4-e396113188a5',
      'e51fe0a6-8da7-48e5-ad57-2124318f20d8',
      '57c8ce99-97c3-4263-a3a1-f89bcc1eecef',
      'e4c80299-de68-47b3-a626-0ea12d0d6e48',
      '3f985d19-9250-465f-aba9-361582955e23',
      '7829e8c3-2de8-4ff5-ab26-d747eca0b743',
      'a7c51f68-d314-466a-ae27-22353289b2eb',
      'd637a480-f5b9-4148-ae78-653a49c07624',
      '6d4a4ee3-d430-47cb-a3b0-d4650f63c906',
      '197357fa-f833-447b-ab49-ba5bfcda3036',
      '674264dd-7a43-4252-aaa9-e3a765c76eba',
      '8acb2ca5-1a0a-480c-a8b6-1aaaa75d414e',
      'b1dc381a-c335-4a24-ad57-a65c73059f41',
      '3be7c84e-c8e1-4bb0-a230-7163be90dac3',
      '457c1347-8965-4589-ac5d-46aca3653815',
      '7d0b8895-05f3-4b5d-af3b-1b71d8c0b2ae',
      'e457d224-efc8-4d08-aabd-3a0bc0b20b95',
      '457613a9-fa13-43e4-a745-1483fc287b03',
      '22332902-dfaf-4ff2-a5b9-4656f4034b96',
      '38c19f57-1b3a-40c9-a48f-0e51a42e16d3',
      'ae139845-2e73-4ecc-adec-6a4044f80728',
      '1f997441-af35-4aa9-ae29-32bb91b39b11',
      'c109439a-6f1b-4af4-a195-3b3873892c2f',
      '874403c1-de54-4de4-a652-697d0361ad34',
      '74637ed3-61fc-49e1-a381-4ebc01d850d3',
      'e68daebf-36fb-48db-a75f-2d21e6079b9e',
      '58be48b0-2314-41e8-a467-92ac135a8436',
      '852ff864-6372-4310-ab21-16d44a9a34c7',
      '6a102fca-0a63-452a-a84b-829dc8668fc7',
      '22d40a92-1da3-4019-a84d-2f8d6e973622',
      'd8b7e60c-98ad-4b57-aacf-201199a37a3c',
      '3d21dfcf-292f-4a35-ae42-a28f4a226ba8',
      'f2390809-56fd-4c7b-a39d-af20ee10ab5b',
      'ca7a85c2-5df2-4be2-a08b-4b0aedb25a03',
      '66081abb-e6c7-4fce-acb0-81599ae4c469',
      'e886250e-ee88-4330-a8b2-bef8f9d8a4c1',
      'cbe80fed-89b0-4346-a5d9-e4621ad54b2a',
      '4c0f8ea2-616c-440e-a7f3-bf5b5fc23ce5',
      '386f7236-8838-42e1-afed-ec1d594edf31',
      '0891e5fb-2a79-4d4a-ae9e-7b622aed87df',
      '868026eb-30e6-40a3-a5ac-80f03378fe67',
      '144fba46-01ea-4ec4-adbf-1ce6233b221d',
      '1b3c29f3-1f65-4556-aea2-36c8ae71a1a7',
      'eb3b6c6b-c74e-41ef-ae6b-786090d377d1',
      '7b81666c-a11e-40d5-a73d-ad91a40d5b22',
      '586ae23b-c1c7-456e-ab70-4fc4a2e6c730',
      '8ce5f488-0e0e-40f7-a63e-3c6bf0f1e441',
      'da9f125d-fa22-4dfc-a8b6-910a329928b7',
      'ee5bcb70-8442-4603-a56a-f17511a88931',
      '3fc0cbfa-373f-4de4-a7dd-c7fea95ed78f',
      '10fd8fe1-e267-4474-ab16-ae563525f804',
      '0dcb2b70-120f-4c55-a4f4-ec5b72e4ce92',
      '5158c299-3cea-4587-a43f-0fb2090b78f5',
      'cd741359-abd3-45e3-a0db-3d15b524254c',
      'ae449b36-9e0c-4dd5-aa7b-84e27f5ccc8a',
      '9c7f5283-64fb-4472-aa0b-8ef7c3fd8eef',
      'cd9982c2-f75e-4913-a338-fb03e77cfaec',
      '2e2402c5-d914-46c2-a346-8623a3dbbf2e',
      '66ade9b7-692b-4a43-ae3d-c06c28865fd8',
      '780f9a75-c03f-43d8-ad5e-75004d5582d5',
      'e50bc6d2-f705-417d-aefe-e5b1b482bec9',
      '807da6ef-aa41-4e07-a35b-536381ab3c33',
      '0680b10a-db89-44d1-a3cc-5923f6614ccd',
      'f197f4c8-ba77-419e-ad56-fdcf98782167',
      '503b415b-8059-4355-aa07-765096c9f7c4',
      '4ea260da-728f-498a-ab52-363abd5dc8ca',
      'c452c004-8027-4f7f-a433-1e64ad6a36fb',
      'da8d7f6c-7141-43e0-a91a-e1049d78d9e3',
      '23b05501-ae15-494d-a578-64d1b584bc9c',
      '3035ccdc-4128-45e3-a55d-0616e70b0beb',
      'ab6bae03-c0d4-44c1-aca4-b10d5ad06143',
      '37d45c68-87e0-4818-aa68-02424d8a3ad6',
      'c78165fb-88af-4e59-a8bf-bfcc3a270e63',
      '1ace8952-db60-4d38-a6fd-52b50db110eb',
      '6da7350b-9395-4dc8-a3d2-60d19506f1da'
        )
      )
    )
), nuevas AS (
  SELECT $promos_verano$
[
  {
    "id": "76d3ea94-170a-4687-a27e-85d0c1cd6925",
    "sede": "LICEO NAVAL",
    "titulo": "Pack Verano - VÓLEY 10 A 13 L-M-V 5pm-6:15 - LICEO NAVAL",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 360 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 480",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "6e00ab56-770d-48e2-a00e-7fe3965fd77b",
    "sede": "LICEO NAVAL",
    "titulo": "Pack Verano - BÁSQUET 10 A 13 L-M-V 6:30 A 7:45pm - LICEO NAVAL",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 380 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 500",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "519735c3-ac0f-45de-ac36-7e03e544e4b8",
    "sede": "LICEO NAVAL",
    "titulo": "Pack Verano - VÓLEY 14+ L-M-V 5pm-6:15pm - LICEO NAVAL",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 360 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 480",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "e41e6f61-604d-418e-a418-053a5237fe41",
    "sede": "LICEO NAVAL",
    "titulo": "Pack Verano - BÁSQUET 14+ L-M-V 7:45-9pm - LICEO NAVAL",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 380 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 500",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "ba26e47c-18cf-42cb-a339-a76f701ed348",
    "sede": "LICEO NAVAL",
    "titulo": "Pack Verano - VÓLEY 6 A 9 M-J 5:00-6:15pm - LICEO NAVAL",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 280 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 400",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "4827fc78-b5be-45c7-a579-8787c93fad89",
    "sede": "LICEO NAVAL",
    "titulo": "Pack Verano - BÁSQUET 6 A 9 M-J 5-6:15 - LICEO NAVAL",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 280 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 400",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "1a80718e-c8e3-4513-a978-408be71498ed",
    "sede": "LICEO NAVAL",
    "titulo": "Pack Verano - VÓLEY U11 Y U13 M-J 7:45pm-9:15pm - LICEO NAVAL",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 260 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 380",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "00ad1c80-30a5-400e-ae62-b1b782a7c11f",
    "sede": "LICEO NAVAL",
    "titulo": "Pack Verano - BÁSQUET FEM M-J 6:15-7:45pm - LICEO NAVAL",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 300 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 420",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "b75d8088-71e1-4677-a661-9b78303f831e",
    "sede": "LICEO NAVAL",
    "titulo": "Pack Verano - VÓLEY U15 Y LIBRE M-J 7:45pm-9:15 - LICEO NAVAL",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 260 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 380",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "93964732-ded3-42c8-a77a-707e139f5f38",
    "sede": "LICEO NAVAL",
    "titulo": "Pack Verano - MARINERA 6 A 12 / 13+ MIÉ-VIE 5:00-6:15pm - LICEO NAVAL",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 260 · Matrícula: S/ 15 · Polo oficial: S/ 20.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 295",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "1cb62360-3c40-4b79-a388-14166665d7be",
    "sede": "LICEO NAVAL",
    "titulo": "Pack Verano - ZUMBAFIT M-J 12 A 17 / 18+ 7:40-8:40pm - LICEO NAVAL",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 230 · Matrícula: S/ 20 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 275",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "22ed1363-cf27-4673-a6e3-47b121e299e0",
    "sede": "LICEO NAVAL",
    "titulo": "Pack Verano - K-POP 10+ MIÉ-VIE 6:20-7:35pm - LICEO NAVAL",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 240 · Matrícula: S/ 30 · Polo oficial: S/ 20.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 290",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "5e8f93c3-564e-4af8-a785-704b6e787841",
    "sede": "LICEO NAVAL",
    "titulo": "Pack Verano - BABY DANCE 4 A 6 AÑOS LUNES 5-6pm - LICEO NAVAL",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 150 · Matrícula: S/ 30 · Polo oficial: S/ 30.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 210",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "6d6e7a22-077f-4842-aab4-717fe42edcaa",
    "sede": "LICEO NAVAL",
    "titulo": "Pack Verano - SALSA Y MERENGUE 12 A 17 / 18+ MIÉ-VIE 7:40-8:55pm - LICEO NAVAL",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 240 · Matrícula: S/ 30 · Polo oficial: S/ 20.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 290",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "1c6e59a1-807d-405b-aad2-9913e5704afd",
    "sede": "LICEO NAVAL",
    "titulo": "Pack Verano - KIDS DANCE 7 a 10 años LUNES 6:05-7:05pm - LICEO NAVAL",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 150 · Matrícula: S/ 20 · Polo oficial: S/ 20.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 190",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "f869533b-619f-4391-a02a-06af5e3d5ee5",
    "sede": "LICEO NAVAL",
    "titulo": "Pack Verano - KARATE 7 A 12 / 13 A 17 M-J 5:00-6:15pm - LICEO NAVAL",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 260 · Matrícula: S/ 15 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 300",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "ac6fcd31-8e56-4db4-ad5c-0b4facf2974b",
    "sede": "LICEO NAVAL",
    "titulo": "Pack Verano - BACHATA ADULTOS LUNES 7:15pm-8:15pm - LICEO NAVAL",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 150 · Matrícula: S/ 20 · Polo oficial: S/ 20.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 190",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "5e85358b-aff8-4a81-a382-7b322dd867b7",
    "sede": "LICEO NAVAL",
    "titulo": "Pack Verano - CAPOEIRA 7 A 12 / 13 A 17 M-J 6:20-7:35pm - LICEO NAVAL",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula y uniforme completo.\nMes 2: S/ 240 · Matrícula: S/ 30 · Uniforme completo: S/ 20.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 290",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "298ba128-ed0e-4b51-a040-d68d1d374f8a",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - VÓLEY 10 A 13 L-M-V MAÑANA 11am a 12pm - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 245 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 365",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "c8a2666f-4a23-4171-a20a-0b50ec6230dc",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - BÁSQUET 10 A 13 L-M-V MAÑANA 11am a 12pm - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 245 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 365",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "3758be2f-eee7-4bf2-a3dc-141466f7747a",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - VÓLEY 14+ L-M-V MAÑANA 12pm a 1:00pm - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 245 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 365",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "93850614-323e-4938-a48f-a37e003540ce",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - BÁSQUET 14+ L-M-V MAÑANA - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 245 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 365",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "2511966e-f206-4fdc-a5f7-68322e81683c",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - VÓLEY 6 A 9 L-M-V mañana 10am a 11am - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 245 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 365",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "ccaff582-e3fa-4cbf-a311-d64291abac4e",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - BÁSQUET 6 A 9 mañana - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 245 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 365",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "a217c395-6c19-4b5a-a0fc-ec038647e950",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - VÓLEY U11 Y U13 M-J 5:15 a 6:45pm - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 225 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 345",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "d8dd614b-837a-41e7-aedb-278dad2f13bd",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - BÁSQUET MIXTO u11 y u13 - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 225 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 345",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "57fab7e5-dfa0-4a64-a1da-cb450d3c7e45",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - VÓLEY U15 Y libre M-J 6:45pm a 8:15pm - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 225 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 345",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "c8191eeb-9d18-4a99-a4c8-b539b5771853",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - BÁSQUET U15 Y L - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 225 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 345",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "296889be-fb95-4b71-a9fb-954985ea8934",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - BÁSQUET 10 A 13 L-M-V TARDE 6:15pm A 7:15pm - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 245 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 365",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "67d4cbab-30af-43bc-a29f-ef4d0e746c79",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - VÓLEY 10 A 13 L-M-V TARDE 6:15pm a 7:15 - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 245 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 365",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "f4b86c91-cc00-4652-a923-6a6acb7a8779",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - BÁSQUET 14+ L-M-V TARDE 7:15pm A 8:30pm - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 260 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 380",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "7f159652-ba00-4815-ac69-ccd662a56c31",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - VÓLEY 14+ L-M-V TARDE 7:15 a 8:30 - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 260 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 380",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "cc1f1206-f9e6-4ea1-a2cd-1ffc65dba10a",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - VÓLEY 6 A 9 L-M-V TARDE 5:15pm A 6:15pm - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 245 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 365",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "b00560a2-3354-4daa-ab2d-aa8bdf9ca04b",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - MARINERA NORTEÑA M-J 6 A 12 / 13+ 5 a 6:15pm - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 270 · Matrícula: S/ 30 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 325",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "d5af5f46-4464-4341-a4d4-4ea593bbdc34",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - AJEDREZ M-J 7 a 11 / 12 a 17 9 a 10:25am - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 270 · Matrícula: S/ 30 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 325",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "68c9911c-d0b2-4477-a458-fbfdd0ec85b8",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - K-POP M-J 10+ 6:20pm a 7:35 pm - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 270 · Matrícula: S/ 30 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 325",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "90bf1e4d-df67-40d4-ad9f-4f581a30a1c1",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - TENIS DE MESA M-J 6 a 11 / 12 a 17 11 am a 12:25pm - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 270 · Matrícula: S/ 30 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 325",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "48e4cc2b-1366-4817-a3e4-e396113188a5",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - SALSA Y MERENGUE M-J 12 a 17 / 18+ 7:40 a 8:55pm - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 260 · Matrícula: S/ 30 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 315",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "e51fe0a6-8da7-48e5-ad57-2124318f20d8",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - Iniciación deportiva M-J 3 a 5 años 10am a 10:55am - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 260 · Matrícula: S/ 30 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 315",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "57c8ce99-97c3-4263-a3a1-f89bcc1eecef",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - KARATE M-V 7 a 11 / 12 a 17 5 a 6:15 pm - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 260 · Matrícula: S/ 30 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 315",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "e4c80299-de68-47b3-a626-0ea12d0d6e48",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - BABY KARATE M-J 3 a 5 años 11:05 a 12pm - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 260 · Matrícula: S/ 30 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 315",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "3f985d19-9250-465f-aba9-361582955e23",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - CAPOEIRA M-V 7 a 11 / 12 a 17 6:20 a 7:35pm - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 260 · Matrícula: S/ 30 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 315",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "7829e8c3-2de8-4ff5-ab26-d747eca0b743",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - ARTE SENSORIAL M-V 3 a 5 AÑOS 10 am a 10:55am - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 260 · Matrícula: S/ 30 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 315",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "a7c51f68-d314-466a-ae27-22353289b2eb",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - ZUMBAFIT M-V 13 a 17 / 18+ 7:40 pm a 8:40pm - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 240 · Matrícula: S/ 30 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 295",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "d637a480-f5b9-4148-ae78-653a49c07624",
    "sede": "CRISTO REY",
    "titulo": "Pack Verano - ARTES ESCÉNICAS M-V 3 a 5 AÑOS 11:05 a 12pm - CRISTO REY",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 260 · Matrícula: S/ 30 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 315",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "6d4a4ee3-d430-47cb-a3b0-d4650f63c906",
    "sede": "ELVIRA GARCÍA Y GARCÍA",
    "titulo": "Pack Verano - VÓLEY 10 A 13 L-M-V 6:20-7:35pm - ELVIRA GARCÍA Y GARCÍA",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 300 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 420",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "197357fa-f833-447b-ab49-ba5bfcda3036",
    "sede": "ELVIRA GARCÍA Y GARCÍA",
    "titulo": "Pack Verano - BÁSQUET 10 A 13 L-M-V 6:20-7:35pm - ELVIRA GARCÍA Y GARCÍA",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 300 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 420",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "674264dd-7a43-4252-aaa9-e3a765c76eba",
    "sede": "ELVIRA GARCÍA Y GARCÍA",
    "titulo": "Pack Verano - VÓLEY 10 A 13 M-J 6:20-7:50 - ELVIRA GARCÍA Y GARCÍA",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 260 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 380",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "8acb2ca5-1a0a-480c-a8b6-1aaaa75d414e",
    "sede": "ELVIRA GARCÍA Y GARCÍA",
    "titulo": "Pack Verano - BÁSQUET 14+ L-M-V 7:40-8:55pm - ELVIRA GARCÍA Y GARCÍA",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 300 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 420",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "b1dc381a-c335-4a24-ad57-a65c73059f41",
    "sede": "ELVIRA GARCÍA Y GARCÍA",
    "titulo": "Pack Verano - VÓLEY 14+ L-M-V 7:40-8:55pm - ELVIRA GARCÍA Y GARCÍA",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 300 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 420",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "3be7c84e-c8e1-4bb0-a230-7163be90dac3",
    "sede": "ELVIRA GARCÍA Y GARCÍA",
    "titulo": "Pack Verano - BÁSQUET 6 A 9 L-M 6:20-7:35pm - ELVIRA GARCÍA Y GARCÍA",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 240 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 360",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "457c1347-8965-4589-ac5d-46aca3653815",
    "sede": "ELVIRA GARCÍA Y GARCÍA",
    "titulo": "Pack Verano - VÓLEY 14+ M-J 7:40-9:10pm - ELVIRA GARCÍA Y GARCÍA",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 260 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 380",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "7d0b8895-05f3-4b5d-af3b-1b71d8c0b2ae",
    "sede": "ELVIRA GARCÍA Y GARCÍA",
    "titulo": "Pack Verano - BÁSQUET 10 A 13 M-J 6:20-7:50pm - ELVIRA GARCÍA Y GARCÍA",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 260 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 380",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "e457d224-efc8-4d08-aabd-3a0bc0b20b95",
    "sede": "ELVIRA GARCÍA Y GARCÍA",
    "titulo": "Pack Verano - VÓLEY 6 A 9 M-J 6:20-7:35pm - ELVIRA GARCÍA Y GARCÍA",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 240 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 360",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "457613a9-fa13-43e4-a745-1483fc287b03",
    "sede": "ELVIRA GARCÍA Y GARCÍA",
    "titulo": "Pack Verano - BÁSQUET 14+ M-J 7:50-9:20pm - ELVIRA GARCÍA Y GARCÍA",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 260 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 380",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "22332902-dfaf-4ff2-a5b9-4656f4034b96",
    "sede": "ELVIRA GARCÍA Y GARCÍA",
    "titulo": "Pack Verano - VÓLEY M-J 18+ 7:50-9:20pm - ELVIRA GARCÍA Y GARCÍA",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 260 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 380",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "38c19f57-1b3a-40c9-a48f-0e51a42e16d3",
    "sede": "ELVIRA GARCÍA Y GARCÍA",
    "titulo": "Pack Verano - BÁSQUET FEM Lu-Mie 7:40-9:10pm - ELVIRA GARCÍA Y GARCÍA",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 240 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 360",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "ae139845-2e73-4ecc-adec-6a4044f80728",
    "sede": "SANTÍSIMA TRINIDAD",
    "titulo": "Pack Verano - VÓLEY 10 A 13 M-J 6:00pm a 7:30pm - SANTÍSIMA TRINIDAD",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 260 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 380",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "1f997441-af35-4aa9-ae29-32bb91b39b11",
    "sede": "SANTÍSIMA TRINIDAD",
    "titulo": "Pack Verano - BÁSQUET 10 A 13 M-J - SANTÍSIMA TRINIDAD",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 260 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 380",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "c109439a-6f1b-4af4-a195-3b3873892c2f",
    "sede": "SANTÍSIMA TRINIDAD",
    "titulo": "Pack Verano - VÓLEY 14+ M-J 7:30pm a 9:00pm - SANTÍSIMA TRINIDAD",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 260 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 380",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "874403c1-de54-4de4-a652-697d0361ad34",
    "sede": "SANTÍSIMA TRINIDAD",
    "titulo": "Pack Verano - BÁSQUET 14+ M-J - SANTÍSIMA TRINIDAD",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 260 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 380",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "74637ed3-61fc-49e1-a381-4ebc01d850d3",
    "sede": "SANTÍSIMA TRINIDAD",
    "titulo": "Pack Verano - VÓLEY 6 A 9 M-J 5:00 a 6:00pm - SANTÍSIMA TRINIDAD",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 240 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 360",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "e68daebf-36fb-48db-a75f-2d21e6079b9e",
    "sede": "SANTÍSIMA TRINIDAD",
    "titulo": "Pack Verano - BÁSQUET 6 A 9 M-J - SANTÍSIMA TRINIDAD",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 240 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 360",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "58be48b0-2314-41e8-a467-92ac135a8436",
    "sede": "SANTÍSIMA TRINIDAD",
    "titulo": "Pack Verano - BÁSQUET 10 A 13 M-J-V (M-J 6 a 7:30pm Y VIERNES EN ELIO:VIE 8 A 9:15AM) - SANTÍSIMA TRINIDAD",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 340 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 460",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "852ff864-6372-4310-ab21-16d44a9a34c7",
    "sede": "SANTÍSIMA TRINIDAD",
    "titulo": "Pack Verano - VÓLEY 10 A 13 M-J-V (M-J 6 a 7:30pm Y VIERNES EN ELIO:VIE 8 A 9:15AM) - SANTÍSIMA TRINIDAD",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 340 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 460",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "6a102fca-0a63-452a-a84b-829dc8668fc7",
    "sede": "SANTÍSIMA TRINIDAD",
    "titulo": "Pack Verano - BÁSQUET 14+ M-J-V (M-J 7:30pm a 9:00pm y viernes Elio: VIE 8 A 9:15AM) - SANTÍSIMA TRINIDAD",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 340 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 460",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "22d40a92-1da3-4019-a84d-2f8d6e973622",
    "sede": "SANTÍSIMA TRINIDAD",
    "titulo": "Pack Verano - VÓLEY 14+ M-J-V (M-J 7:30pm a 9:00pm y viernes Elio: VIE 8 A 9:15AM) - SANTÍSIMA TRINIDAD",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 340 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 460",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "d8b7e60c-98ad-4b57-aacf-201199a37a3c",
    "sede": "Colegio Libertador Simón Bolívar",
    "titulo": "Pack Verano - VÓLEY 10 A 13 L-M-V 5:30pm- 6:45pm - Colegio Libertador Simón Bolívar",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 280 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 400",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "3d21dfcf-292f-4a35-ae42-a28f4a226ba8",
    "sede": "Colegio Libertador Simón Bolívar",
    "titulo": "Pack Verano - BÁSQUET 10 A 13 L-M-V 5:30 a 6:45pm - Colegio Libertador Simón Bolívar",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 280 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 400",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "f2390809-56fd-4c7b-a39d-af20ee10ab5b",
    "sede": "Colegio Libertador Simón Bolívar",
    "titulo": "Pack Verano - VÓLEY 14+ L-M-V 6:45pm a 8:00pm - Colegio Libertador Simón Bolívar",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 280 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 400",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "ca7a85c2-5df2-4be2-a08b-4b0aedb25a03",
    "sede": "Colegio Libertador Simón Bolívar",
    "titulo": "Pack Verano - BÁSQUET 14+ L-M-V 6:45 a 8:00pm - Colegio Libertador Simón Bolívar",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 280 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 400",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "66081abb-e6c7-4fce-acb0-81599ae4c469",
    "sede": "Colegio Libertador Simón Bolívar",
    "titulo": "Pack Verano - VÓLEY 6 A 9 L-M-V 4:30 A 5:30 - Colegio Libertador Simón Bolívar",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 280 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 400",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "e886250e-ee88-4330-a8b2-bef8f9d8a4c1",
    "sede": "Colegio Libertador Simón Bolívar",
    "titulo": "Pack Verano - BÁSQUET 6 A 9 L-M-V 4:30 a 5:30pm - Colegio Libertador Simón Bolívar",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 280 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 400",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "cbe80fed-89b0-4346-a5d9-e4621ad54b2a",
    "sede": "Colegio Libertador Simón Bolívar",
    "titulo": "Pack Verano - VÓLEY 10 A 13 M-J 4:30 a 6:00pm - Colegio Libertador Simón Bolívar",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 240 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 360",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "4c0f8ea2-616c-440e-a7f3-bf5b5fc23ce5",
    "sede": "Colegio Libertador Simón Bolívar",
    "titulo": "Pack Verano - BÁSQUET 10 A 13 M-J 4:30 a 6 PM - Colegio Libertador Simón Bolívar",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 240 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 360",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "386f7236-8838-42e1-afed-ec1d594edf31",
    "sede": "Colegio Libertador Simón Bolívar",
    "titulo": "Pack Verano - VÓLEY 14+ M-J 6 a 7:30pm - Colegio Libertador Simón Bolívar",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 240 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 360",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "0891e5fb-2a79-4d4a-ae9e-7b622aed87df",
    "sede": "Colegio Libertador Simón Bolívar",
    "titulo": "Pack Verano - BÁSQUET 14+ M-J 6 A 7:30pm - Colegio Libertador Simón Bolívar",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 240 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 360",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "868026eb-30e6-40a3-a5ac-80f03378fe67",
    "sede": "Colegio Libertador Simón Bolívar",
    "titulo": "Pack Verano - MARINERA NORTEÑA M-J 6 a 12 / 13+ 4:30pm A 5:45 - Colegio Libertador Simón Bolívar",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 240 · Matrícula: S/ 30 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 295",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "144fba46-01ea-4ec4-adbf-1ce6233b221d",
    "sede": "Colegio Libertador Simón Bolívar",
    "titulo": "Pack Verano - KARATE MIÉ-VIE 7 a 11 / 12 a 17 4:30pm a 5:45pm - Colegio Libertador Simón Bolívar",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 240 · Matrícula: S/ 30 · Polo oficial: S/ 20.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 290",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "1b3c29f3-1f65-4556-aea2-36c8ae71a1a7",
    "sede": "Colegio Libertador Simón Bolívar",
    "titulo": "Pack Verano - K-POP M-J 10+ 5:45pm a 7:00pm - Colegio Libertador Simón Bolívar",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 230 · Matrícula: S/ 15 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 270",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "eb3b6c6b-c74e-41ef-ae6b-786090d377d1",
    "sede": "Colegio Libertador Simón Bolívar",
    "titulo": "Pack Verano - CAPOEIRA MIÉ-VIE 7 a 11 / 12 a 17 5:45pm a 7:00pm - Colegio Libertador Simón Bolívar",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 230 · Matrícula: S/ 20 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 275",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "7b81666c-a11e-40d5-a73d-ad91a40d5b22",
    "sede": "Colegio Libertador Simón Bolívar",
    "titulo": "Pack Verano - SALSA y merengue M-J 12 a 17 / 18+ 7:00 a 8:15pm - Colegio Libertador Simón Bolívar",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 230 · Matrícula: S/ 15 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 270",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "586ae23b-c1c7-456e-ab70-4fc4a2e6c730",
    "sede": "Colegio Libertador Simón Bolívar",
    "titulo": "Pack Verano - ZUMBA FIT MIÉ-VIE 7:15pm a 8:15pm - Colegio Libertador Simón Bolívar",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 230 · Matrícula: S/ 20 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 275",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "8ce5f488-0e0e-40f7-a63e-3c6bf0f1e441",
    "sede": "Colegio Libertador Simón Bolívar",
    "titulo": "Pack Verano - BABY DANCE LUNES 3 a 6 años 4:30 a 5:25pm - Colegio Libertador Simón Bolívar",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 130 · Matrícula: S/ 15 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 170",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "da9f125d-fa22-4dfc-a8b6-910a329928b7",
    "sede": "Colegio Libertador Simón Bolívar",
    "titulo": "Pack Verano - KIDS DANCE LUNES 7 A 10 - 5:30pm a 6:30pm - Colegio Libertador Simón Bolívar",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 150 · Matrícula: S/ 20 · Polo oficial: S/ 20.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 190",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "ee5bcb70-8442-4603-a56a-f17511a88931",
    "sede": "Colegio Libertador Simón Bolívar",
    "titulo": "Pack Verano - BACHATA LUNES 14+ LIBRE 6:45pm a 8:00pm - Colegio Libertador Simón Bolívar",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 130 · Matrícula: S/ 15 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 170",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "3fc0cbfa-373f-4de4-a7dd-c7fea95ed78f",
    "sede": "Colegio Nuestra Señora de Fátima",
    "titulo": "Pack Verano - VÓLEY 6 A 9 L-M-V 4:30 a 5:30 - Colegio Nuestra Señora de Fátima",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 340 · Matrícula: S/ 30 · Chaleco: S/ 10 · Uniforme completo: S/ 60.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 440",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "10fd8fe1-e267-4474-ab16-ae563525f804",
    "sede": "Colegio Nuestra Señora de Fátima",
    "titulo": "Pack Verano - BÁSQUET 6 A 9 L-M-V - Colegio Nuestra Señora de Fátima",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 340 · Matrícula: S/ 30 · Chaleco: S/ 10 · Uniforme completo: S/ 60.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 440",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "0dcb2b70-120f-4c55-a4f4-ec5b72e4ce92",
    "sede": "Colegio Nuestra Señora de Fátima",
    "titulo": "Pack Verano - VÓLEY 10 A 13 L-M-V - Colegio Nuestra Señora de Fátima",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 380 · Matrícula: S/ 30 · Chaleco: S/ 10 · Uniforme completo: S/ 60.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 480",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "5158c299-3cea-4587-a43f-0fb2090b78f5",
    "sede": "Colegio Nuestra Señora de Fátima",
    "titulo": "Pack Verano - BÁSQUET 10 A 13 L-M-V - Colegio Nuestra Señora de Fátima",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 380 · Matrícula: S/ 30 · Chaleco: S/ 10 · Uniforme completo: S/ 60.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 480",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "cd741359-abd3-45e3-a0db-3d15b524254c",
    "sede": "Colegio Nuestra Señora de Fátima",
    "titulo": "Pack Verano - VÓLEY 14+ L-M-V - Colegio Nuestra Señora de Fátima",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 26 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 380 · Matrícula: S/ 30 · Chaleco: S/ 10 · Uniforme completo: S/ 60.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 480",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-26",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "ae449b36-9e0c-4dd5-aa7b-84e27f5ccc8a",
    "sede": "Colegio Nuestra Señora de Fátima",
    "titulo": "Pack Verano - BÁSQUET 14+ L-M-V - Colegio Nuestra Señora de Fátima",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 380 · Matrícula: S/ 30 · Chaleco: S/ 10 · Uniforme completo: S/ 60.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 480",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "9c7f5283-64fb-4472-aa0b-8ef7c3fd8eef",
    "sede": "Colegio Nuestra Señora de Fátima",
    "titulo": "Pack Verano - MARINERA MIÉ-VIE (6 A 11 Y DE 12+) 5pm- 6:15pm - Colegio Nuestra Señora de Fátima",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 270 · Matrícula: S/ 30 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 325",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "cd9982c2-f75e-4913-a338-fb03e77cfaec",
    "sede": "Colegio Nuestra Señora de Fátima",
    "titulo": "Pack Verano - K-POP MIÉ-VIE (10+) 6:20 a 7:35pm - Colegio Nuestra Señora de Fátima",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 270 · Matrícula: S/ 30 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 325",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "2e2402c5-d914-46c2-a346-8623a3dbbf2e",
    "sede": "Colegio Nuestra Señora de Fátima",
    "titulo": "Pack Verano - SALSA Y MERENGUE MIÉ-VIE (13 a 17 y 18+) 7:40 a 8:55pm - Colegio Nuestra Señora de Fátima",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 260 · Matrícula: S/ 30 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 315",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "66ade9b7-692b-4a43-ae3d-c06c28865fd8",
    "sede": "Colegio Buenas Nuevas",
    "titulo": "Pack Verano - VÓLEY 10 A 13 L-M-V 5:20 a 6:35pm - Colegio Buenas Nuevas",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 340 · Matrícula: S/ 30 · Chaleco: S/ 10 · Uniforme completo: S/ 60.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 440",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "780f9a75-c03f-43d8-ad5e-75004d5582d5",
    "sede": "Colegio Buenas Nuevas",
    "titulo": "Pack Verano - BÁSQUET 10 A 13 L-M-V 5:20 a 6:35pm - Colegio Buenas Nuevas",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 340 · Matrícula: S/ 30 · Chaleco: S/ 10 · Uniforme completo: S/ 60.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 440",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "e50bc6d2-f705-417d-aefe-e5b1b482bec9",
    "sede": "Colegio Buenas Nuevas",
    "titulo": "Pack Verano - BÁSQUET 14+ L-M-V 6:35 a 7:50pm - Colegio Buenas Nuevas",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 340 · Matrícula: S/ 30 · Chaleco: S/ 10 · Uniforme completo: S/ 60.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 440",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "807da6ef-aa41-4e07-a35b-536381ab3c33",
    "sede": "Colegio Buenas Nuevas",
    "titulo": "Pack Verano - VÓLEY 14+ L-M-V 6:35 a 7:50pm - Colegio Buenas Nuevas",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 340 · Matrícula: S/ 30 · Chaleco: S/ 10 · Uniforme completo: S/ 60.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 440",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "0680b10a-db89-44d1-a3cc-5923f6614ccd",
    "sede": "Colegio Buenas Nuevas",
    "titulo": "Pack Verano - BÁSQUET 6 A 9 L-M-V 4:20 a 5:20pm - Colegio Buenas Nuevas",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y polo oficial.\nMes 2: S/ 260 · Matrícula: S/ 30 · Polo oficial: S/ 25.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 315",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "f197f4c8-ba77-419e-ad56-fdcf98782167",
    "sede": "Colegio Buenas Nuevas",
    "titulo": "Pack Verano - VÓLEY 6 A 9 L-M-V 4:20 a 5:20pm - Colegio Buenas Nuevas",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula, chaleco y uniforme completo.\nMes 2: S/ 340 · Matrícula: S/ 30 · Chaleco: S/ 20 · Uniforme completo: S/ 70.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 460",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "503b415b-8059-4355-aa07-765096c9f7c4",
    "sede": "Complejo Deportivo Elio",
    "titulo": "Pack Verano - FÚTBOL 6 A 9 M-J - Complejo Deportivo Elio",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y uniforme.\nMes 2: S/ 120 · Matrícula: S/ 10 · Uniforme: S/ 30.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 160",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "4ea260da-728f-498a-ab52-363abd5dc8ca",
    "sede": "Complejo Deportivo Elio",
    "titulo": "Pack Verano - BÁSQUET 6 A 9 M-J - Complejo Deportivo Elio",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y uniforme completo.\nMes 2: S/ 130 · Matrícula: S/ 10 · Uniforme completo: S/ 30.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 170",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "c452c004-8027-4f7f-a433-1e64ad6a36fb",
    "sede": "Complejo Deportivo Elio",
    "titulo": "Pack Verano - VÓLEY 10 A 13 L-M-V - Complejo Deportivo Elio",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y uniforme completo.\nMes 2: S/ 160 · Matrícula: S/ 10 · Uniforme completo: S/ 30.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 200",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "da8d7f6c-7141-43e0-a91a-e1049d78d9e3",
    "sede": "Complejo Deportivo Elio",
    "titulo": "Pack Verano - FÚTBOL 10 A 13 L-M-V - Complejo Deportivo Elio",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y uniforme completo.\nMes 2: S/ 160 · Matrícula: S/ 10 · Uniforme completo: S/ 30.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 200",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "23b05501-ae15-494d-a578-64d1b584bc9c",
    "sede": "Complejo Deportivo Elio",
    "titulo": "Pack Verano - BÁSQUET 10 A 13 L-M-V - Complejo Deportivo Elio",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y uniforme completo.\nMes 2: S/ 160 · Matrícula: S/ 10 · Uniforme completo: S/ 30.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 200",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "3035ccdc-4128-45e3-a55d-0616e70b0beb",
    "sede": "Complejo Deportivo Elio",
    "titulo": "Pack Verano - VÓLEY 14+ L-M-V - Complejo Deportivo Elio",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y uniforme completo.\nMes 2: S/ 160 · Matrícula: S/ 10 · Uniforme completo: S/ 30.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 200",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "ab6bae03-c0d4-44c1-aca4-b10d5ad06143",
    "sede": "Complejo Deportivo Elio",
    "titulo": "Pack Verano - FÚTBOL 14+ L-M-V - Complejo Deportivo Elio",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y uniforme completo.\nMes 2: S/ 160 · Matrícula: S/ 10 · Uniforme completo: S/ 30.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 200",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "37d45c68-87e0-4818-aa68-02424d8a3ad6",
    "sede": "Complejo Deportivo Elio",
    "titulo": "Pack Verano - BÁSQUET 14+ L-M-V - Complejo Deportivo Elio",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y uniforme completo.\nMes 2: S/ 160 · Matrícula: S/ 10 · Uniforme completo: S/ 30.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 200",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "c78165fb-88af-4e59-a8bf-bfcc3a270e63",
    "sede": "Complejo Deportivo Elio",
    "titulo": "Pack Verano - VÓLEY 6 A 9 M-J - Complejo Deportivo Elio",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y uniforme completo.\nMes 2: S/ 130 · Matrícula: S/ 10 · Uniforme completo: S/ 30.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 170",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "1ace8952-db60-4d38-a6fd-52b50db110eb",
    "sede": "Complejo Deportivo Elio",
    "titulo": "Pack Verano - K-POP 10+ M-J - Complejo Deportivo Elio",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y uniforme completo.\nMes 2: S/ 160 · Matrícula: S/ 10 · Uniforme completo: S/ 30.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 200",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  },
  {
    "id": "6da7350b-9395-4dc8-a3d2-60d19506f1da",
    "sede": "Complejo Deportivo Elio",
    "titulo": "Pack Verano - MARINERA M-V 6 A 12 / 13 A 17 - Complejo Deportivo Elio",
    "descripcion": "Promoción Verano 2027 (Alumno nuevo) válida hasta el 28 de Diciembre.\nIncluye 2 meses, matrícula y uniforme completo.\nMes 2: S/ 140 · Matrícula: S/ 30 · Uniforme completo: S/ 30.",
    "tipo_beneficio": "precio",
    "valor_beneficio": "S/ 200",
    "es_permanente": false,
    "fecha_inicio": "2026-12-21",
    "valido_hasta": "2026-12-28",
    "visible_en_web": true,
    "flyer_url": ""
  }
]
$promos_verano$::jsonb AS items
)
UPDATE public.configuracion_web cw
SET valor = e.conservadas || n.items
FROM existentes e, nuevas n
WHERE cw.clave = 'promociones_vigentes';

-- 2. Actualizar precio_x2 y precio_x2_u en horarios coincidentes y cabecera promo por sede

-- Sede: Colegio Buenas Nuevas (5 horarios coincidentes)
UPDATE public.sedes
SET
  promocion_activa = true,
  promocion_titulo = 'Promoción Verano 2027',
  promocion_texto = 'Alumno nuevo hasta el 28 de Diciembre. Revisa el detalle incluido en cada tarjeta y taller.',
  horarios = COALESCE((
    SELECT jsonb_agg(
      CASE h->>'id'
        -- Voleibol | 6 a 9 años <- VÓLEY 6 A 9 L-M-V 4:20 a 5:20pm (x2=340, total=460)
        WHEN '1' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '340'::jsonb, true), '{precio_x2_u}', '460'::jsonb, true)
        -- Voleibol | 10 a 13 años <- VÓLEY 10 A 13 L-M-V 5:20 a 6:35pm (x2=340, total=440)
        WHEN '2' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '340'::jsonb, true), '{precio_x2_u}', '440'::jsonb, true)
        -- Básquetbol | 10 a 13 años <- BÁSQUET 10 A 13 L-M-V 5:20 a 6:35pm (x2=340, total=440)
        WHEN '3' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '340'::jsonb, true), '{precio_x2_u}', '440'::jsonb, true)
        -- Voleibol | 14 a + años <- VÓLEY 14+ L-M-V 6:35 a 7:50pm (x2=340, total=440)
        WHEN '4' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '340'::jsonb, true), '{precio_x2_u}', '440'::jsonb, true)
        -- Básquetbol | 14 a + años <- BÁSQUET 14+ L-M-V 6:35 a 7:50pm (x2=340, total=440)
        WHEN '5' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '340'::jsonb, true), '{precio_x2_u}', '440'::jsonb, true)
        ELSE h
      END
    )
    FROM jsonb_array_elements(horarios) AS h
  ), horarios)
WHERE id = '76d241b6-368e-4bc5-8c5e-19a61d7368bc';

-- Sede: Colegio Libertador Simón Bolívar (12 horarios coincidentes)
UPDATE public.sedes
SET
  promocion_activa = true,
  promocion_titulo = 'Promoción Verano 2027',
  promocion_texto = 'Alumno nuevo hasta el 26 y 28 de Diciembre según disciplina. Revisa el detalle incluido en cada tarjeta y taller.',
  horarios = COALESCE((
    SELECT jsonb_agg(
      CASE h->>'id'
        -- Voleibol | 6 a 9 años <- VÓLEY 6 A 9 L-M-V 4:30 A 5:30 (x2=280, total=400)
        WHEN '1' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '280'::jsonb, true), '{precio_x2_u}', '400'::jsonb, true)
        -- Voleibol | 10 a 13 años <- VÓLEY 10 A 13 L-M-V 5:30pm- 6:45pm (x2=280, total=400)
        WHEN '2' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '280'::jsonb, true), '{precio_x2_u}', '400'::jsonb, true)
        -- Voleibol | 14 años a más <- VÓLEY 14+ L-M-V 6:45pm a 8:00pm (x2=280, total=400)
        WHEN '3' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '280'::jsonb, true), '{precio_x2_u}', '400'::jsonb, true)
        -- Básquetbol | 6 a 9 años <- BÁSQUET 6 A 9 L-M-V 4:30 a 5:30pm (x2=280, total=400)
        WHEN '6' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '280'::jsonb, true), '{precio_x2_u}', '400'::jsonb, true)
        -- Básquetbol | 10 a 13 años <- BÁSQUET 10 A 13 L-M-V 5:30 a 6:45pm (x2=280, total=400)
        WHEN '7' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '280'::jsonb, true), '{precio_x2_u}', '400'::jsonb, true)
        -- Básquetbol | 14 a 17 años <- BÁSQUET 14+ L-M-V 6:45 a 8:00pm (x2=280, total=400)
        WHEN '8' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '280'::jsonb, true), '{precio_x2_u}', '400'::jsonb, true)
        -- Marinera Norteña | 6 a 12 / 13 a + <- MARINERA NORTEÑA M-J 6 a 12 / 13+ 4:30pm A 5:45 (x2=240, total=295)
        WHEN '1760000005' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '240'::jsonb, true), '{precio_x2_u}', '295'::jsonb, true)
        -- K-pop | 10 a + <- K-POP M-J 10+ 5:45pm a 7:00pm (x2=230, total=270)
        WHEN '1760000006' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '230'::jsonb, true), '{precio_x2_u}', '270'::jsonb, true)
        -- Salsa y Merengue | 12 a 17 y 18 a + <- SALSA y merengue M-J 12 a 17 / 18+ 7:00 a 8:15pm (x2=230, total=270)
        WHEN '1760000007' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '230'::jsonb, true), '{precio_x2_u}', '270'::jsonb, true)
        -- Karate | 6 a 12 / 13 a + <- KARATE MIÉ-VIE 7 a 11 / 12 a 17 4:30pm a 5:45pm (x2=240, total=290)
        WHEN '1760000008' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '240'::jsonb, true), '{precio_x2_u}', '290'::jsonb, true)
        -- Capoeira | 7 a 11 / 12 a 17 <- CAPOEIRA MIÉ-VIE 7 a 11 / 12 a 17 5:45pm a 7:00pm (x2=230, total=275)
        WHEN '1760000009' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '230'::jsonb, true), '{precio_x2_u}', '275'::jsonb, true)
        -- Zumbafit | 12 a 17 y 18 a + <- ZUMBA FIT MIÉ-VIE 7:15pm a 8:15pm (x2=230, total=275)
        WHEN '1760000010' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '230'::jsonb, true), '{precio_x2_u}', '275'::jsonb, true)
        ELSE h
      END
    )
    FROM jsonb_array_elements(horarios) AS h
  ), horarios)
WHERE id = '124b834d-89e5-49b4-a908-8391d6512fa0';

-- Sede: Colegio Nuestra Señora de Fátima (6 horarios coincidentes)
UPDATE public.sedes
SET
  promocion_activa = true,
  promocion_titulo = 'Promoción Verano 2027',
  promocion_texto = 'Alumno nuevo hasta el 26 y 28 de Diciembre según disciplina. Revisa el detalle incluido en cada tarjeta y taller.',
  horarios = COALESCE((
    SELECT jsonb_agg(
      CASE h->>'id'
        -- Voleibol | 6 a 9 años <- VÓLEY 6 A 9 L-M-V 4:30 a 5:30 (x2=340, total=440)
        WHEN '1' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '340'::jsonb, true), '{precio_x2_u}', '440'::jsonb, true)
        -- Básquetbol | 6 a 9 años <- BÁSQUET 6 A 9 L-M-V (x2=340, total=440)
        WHEN '2' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '340'::jsonb, true), '{precio_x2_u}', '440'::jsonb, true)
        -- Voleibol | 10 a 13 años <- VÓLEY 10 A 13 L-M-V (x2=380, total=480)
        WHEN '3' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '380'::jsonb, true), '{precio_x2_u}', '480'::jsonb, true)
        -- Básquetbol | 10 a 13 años <- BÁSQUET 10 A 13 L-M-V (x2=380, total=480)
        WHEN '4' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '380'::jsonb, true), '{precio_x2_u}', '480'::jsonb, true)
        -- Voleibol | 14 a + años <- VÓLEY 14+ L-M-V (x2=380, total=480)
        WHEN '5' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '380'::jsonb, true), '{precio_x2_u}', '480'::jsonb, true)
        -- Básquetbol | 14 a + años <- BÁSQUET 14+ L-M-V (x2=380, total=480)
        WHEN '6' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '380'::jsonb, true), '{precio_x2_u}', '480'::jsonb, true)
        ELSE h
      END
    )
    FROM jsonb_array_elements(horarios) AS h
  ), horarios)
WHERE id = '6a9c37a1-cf40-4bee-a2a4-24df6c3b5b5f';

-- Sede: Complejo Deportivo Elio (14 horarios coincidentes)
UPDATE public.sedes
SET
  promocion_activa = true,
  promocion_titulo = 'Promoción Verano 2027',
  promocion_texto = 'Alumno nuevo hasta el 28 de Diciembre. Revisa el detalle incluido en cada tarjeta y taller.',
  horarios = COALESCE((
    SELECT jsonb_agg(
      CASE h->>'id'
        -- Voleibol | 10 a 13 años <- VÓLEY 10 A 13 L-M-V (x2=160, total=200)
        WHEN '1' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '160'::jsonb, true), '{precio_x2_u}', '200'::jsonb, true)
        -- Voleibol | 14 a más <- VÓLEY 14+ L-M-V (x2=160, total=200)
        WHEN '2' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '160'::jsonb, true), '{precio_x2_u}', '200'::jsonb, true)
        -- Voleibol | 6 a 9 años <- VÓLEY 6 A 9 M-J (x2=130, total=170)
        WHEN '3' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '130'::jsonb, true), '{precio_x2_u}', '170'::jsonb, true)
        -- Básquetbol | 10 a 13 años <- BÁSQUET 10 A 13 L-M-V (x2=160, total=200)
        WHEN '4' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '160'::jsonb, true), '{precio_x2_u}', '200'::jsonb, true)
        -- Básquetbol | 14 a más <- BÁSQUET 14+ L-M-V (x2=160, total=200)
        WHEN '5' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '160'::jsonb, true), '{precio_x2_u}', '200'::jsonb, true)
        -- Básquetbol | 6 a 9 años <- BÁSQUET 6 A 9 M-J (x2=130, total=170)
        WHEN '6' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '130'::jsonb, true), '{precio_x2_u}', '170'::jsonb, true)
        -- Voleibol | 11 a 17 años <- VÓLEY 10 A 13 L-M-V (x2=160, total=200)
        WHEN '1760000021' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '160'::jsonb, true), '{precio_x2_u}', '200'::jsonb, true)
        -- Voleibol | 6 a 10 años <- VÓLEY 6 A 9 M-J (x2=130, total=170)
        WHEN '1760000022' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '130'::jsonb, true), '{precio_x2_u}', '170'::jsonb, true)
        -- Básquetbol | 11 a 17 años <- BÁSQUET 10 A 13 L-M-V (x2=160, total=200)
        WHEN '1760000023' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '160'::jsonb, true), '{precio_x2_u}', '200'::jsonb, true)
        -- Básquetbol | 6 a 10 años <- BÁSQUET 6 A 9 M-J (x2=130, total=170)
        WHEN '1760000024' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '130'::jsonb, true), '{precio_x2_u}', '170'::jsonb, true)
        -- Fútbol | 11 a 17 años <- FÚTBOL 10 A 13 L-M-V (x2=160, total=200)
        WHEN '1760000025' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '160'::jsonb, true), '{precio_x2_u}', '200'::jsonb, true)
        -- Fútbol | 6 a 10 años <- FÚTBOL 6 A 9 M-J (x2=120, total=160)
        WHEN '1760000026' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '120'::jsonb, true), '{precio_x2_u}', '160'::jsonb, true)
        -- K-pop | 10 a + <- K-POP 10+ M-J (x2=160, total=200)
        WHEN '1760000028' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '160'::jsonb, true), '{precio_x2_u}', '200'::jsonb, true)
        -- Marinera Norteña | 10 a + <- MARINERA M-V 6 A 12 / 13 A 17 (x2=140, total=200)
        WHEN '1760000030' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '140'::jsonb, true), '{precio_x2_u}', '200'::jsonb, true)
        ELSE h
      END
    )
    FROM jsonb_array_elements(horarios) AS h
  ), horarios)
WHERE id = '7e384263-dad0-4751-8862-fa44746070b8';

-- Sede: CRISTO REY (14 horarios coincidentes)
UPDATE public.sedes
SET
  promocion_activa = true,
  promocion_titulo = 'Promoción Verano 2027',
  promocion_texto = 'Alumno nuevo hasta el 26 y 28 de Diciembre según disciplina. Revisa el detalle incluido en cada tarjeta y taller.',
  horarios = COALESCE((
    SELECT jsonb_agg(
      CASE h->>'id'
        -- Voleibol | 10 a 13 años <- VÓLEY 10 A 13 L-M-V TARDE 6:15pm a 7:15 (x2=245, total=365)
        WHEN '1' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '245'::jsonb, true), '{precio_x2_u}', '365'::jsonb, true)
        -- Básquetbol | 10 a 13 años <- BÁSQUET 10 A 13 L-M-V TARDE 6:15pm A 7:15pm (x2=245, total=365)
        WHEN '32dc4f6d-3517-4582-9754-7bc34103a998' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '245'::jsonb, true), '{precio_x2_u}', '365'::jsonb, true)
        -- Voleibol | 14 años a más <- VÓLEY 14+ L-M-V TARDE 7:15 a 8:30 (x2=260, total=380)
        WHEN '2' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '260'::jsonb, true), '{precio_x2_u}', '380'::jsonb, true)
        -- Básquetbol | 14 años a más <- BÁSQUET 14+ L-M-V TARDE 7:15pm A 8:30pm (x2=260, total=380)
        WHEN '6' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '260'::jsonb, true), '{precio_x2_u}', '380'::jsonb, true)
        -- Marinera Norteña | Todas las edades <- MARINERA NORTEÑA M-J 6 A 12 / 13+ 5 a 6:15pm (x2=270, total=325)
        WHEN '1720000007' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '270'::jsonb, true), '{precio_x2_u}', '325'::jsonb, true)
        -- K-pop | 10 a + <- K-POP M-J 10+ 6:20pm a 7:35 pm (x2=270, total=325)
        WHEN '1720000008' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '270'::jsonb, true), '{precio_x2_u}', '325'::jsonb, true)
        -- Karate | 7 a 11 / 12 a 17 <- KARATE M-V 7 a 11 / 12 a 17 5 a 6:15 pm (x2=260, total=315)
        WHEN '1720000009' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '260'::jsonb, true), '{precio_x2_u}', '315'::jsonb, true)
        -- Salsa y Merengue | 12 a 17 y 18 a + <- SALSA Y MERENGUE M-J 12 a 17 / 18+ 7:40 a 8:55pm (x2=260, total=315)
        WHEN '1730000003' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '260'::jsonb, true), '{precio_x2_u}', '315'::jsonb, true)
        -- Capoeira | 7 a 11 / 12 a 17 <- CAPOEIRA M-V 7 a 11 / 12 a 17 6:20 a 7:35pm (x2=260, total=315)
        WHEN '1730000005' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '260'::jsonb, true), '{precio_x2_u}', '315'::jsonb, true)
        -- Zumbafit | 12 a 17 y 18 a + <- ZUMBAFIT M-V 13 a 17 / 18+ 7:40 pm a 8:40pm (x2=240, total=295)
        WHEN '1730000006' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '240'::jsonb, true), '{precio_x2_u}', '295'::jsonb, true)
        -- Ajedrez | 6 a 11 / 12 a 17 <- AJEDREZ M-J 7 a 11 / 12 a 17 9 a 10:25am (x2=270, total=325)
        WHEN '1730000007' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '270'::jsonb, true), '{precio_x2_u}', '325'::jsonb, true)
        -- Ping Pong | 6 a 11 / 12 a 17 <- TENIS DE MESA M-J 6 a 11 / 12 a 17 11 am a 12:25pm (x2=270, total=325)
        WHEN '1730000008' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '270'::jsonb, true), '{precio_x2_u}', '325'::jsonb, true)
        -- Baby Karate | 3 a 5 años <- BABY KARATE M-J 3 a 5 años 11:05 a 12pm (x2=260, total=315)
        WHEN '1730000010' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '260'::jsonb, true), '{precio_x2_u}', '315'::jsonb, true)
        -- Arte Sensorial | 3 a 5 años <- ARTE SENSORIAL M-V 3 a 5 AÑOS 10 am a 10:55am (x2=260, total=315)
        WHEN '1730000012' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '260'::jsonb, true), '{precio_x2_u}', '315'::jsonb, true)
        ELSE h
      END
    )
    FROM jsonb_array_elements(horarios) AS h
  ), horarios)
WHERE id = '6d55a823-aa83-4bb4-be87-bb30a3dd600d';

-- Sede: ELVIRA GARCÍA Y GARCÍA (12 horarios coincidentes)
UPDATE public.sedes
SET
  promocion_activa = true,
  promocion_titulo = 'Promoción Verano 2027',
  promocion_texto = 'Alumno nuevo hasta el 26 de Diciembre. Revisa el detalle incluido en cada tarjeta y taller.',
  horarios = COALESCE((
    SELECT jsonb_agg(
      CASE h->>'id'
        -- Voleibol | 10 a 13 años <- VÓLEY 10 A 13 L-M-V 6:20-7:35pm (x2=300, total=420)
        WHEN '1' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '300'::jsonb, true), '{precio_x2_u}', '420'::jsonb, true)
        -- Voleibol | 10 a 13 años <- VÓLEY 10 A 13 M-J 6:20-7:50 (x2=260, total=380)
        WHEN '017870e6-1f8a-4cb4-9cea-183e887c3809' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '260'::jsonb, true), '{precio_x2_u}', '380'::jsonb, true)
        -- Voleibol | 14 a 17 años <- VÓLEY 14+ L-M-V 7:40-8:55pm (x2=300, total=420)
        WHEN '2' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '300'::jsonb, true), '{precio_x2_u}', '420'::jsonb, true)
        -- Voleibol | 14 a 18 años <- VÓLEY 14+ M-J 7:40-9:10pm (x2=260, total=380)
        WHEN '4' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '260'::jsonb, true), '{precio_x2_u}', '380'::jsonb, true)
        -- Voleibol | 6 a 9 años (Mini) <- VÓLEY 6 A 9 M-J 6:20-7:35pm (x2=240, total=360)
        WHEN '5' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '240'::jsonb, true), '{precio_x2_u}', '360'::jsonb, true)
        -- Voleibol | 18 años a más / Adultos <- VÓLEY M-J 18+ 7:50-9:20pm (x2=260, total=380)
        WHEN '6' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '260'::jsonb, true), '{precio_x2_u}', '380'::jsonb, true)
        -- Básquetbol | 10 a 13 años <- BÁSQUET 10 A 13 L-M-V 6:20-7:35pm (x2=300, total=420)
        WHEN '7' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '300'::jsonb, true), '{precio_x2_u}', '420'::jsonb, true)
        -- Básquetbol | 14 a más <- BÁSQUET 14+ L-M-V 7:40-8:55pm (x2=300, total=420)
        WHEN '8' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '300'::jsonb, true), '{precio_x2_u}', '420'::jsonb, true)
        -- Básquetbol | 10 a 13 años <- BÁSQUET 10 A 13 M-J 6:20-7:50pm (x2=260, total=380)
        WHEN '9' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '260'::jsonb, true), '{precio_x2_u}', '380'::jsonb, true)
        -- Básquetbol | 14 a más <- BÁSQUET 14+ M-J 7:50-9:20pm (x2=260, total=380)
        WHEN '10' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '260'::jsonb, true), '{precio_x2_u}', '380'::jsonb, true)
        -- Básquetbol | 6 a 9 años (Mini) <- BÁSQUET 6 A 9 L-M 6:20-7:35pm (x2=240, total=360)
        WHEN '11' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '240'::jsonb, true), '{precio_x2_u}', '360'::jsonb, true)
        -- Básquetbol Femenino | 12 años a más (Fem) <- BÁSQUET FEM Lu-Mie 7:40-9:10pm (x2=240, total=360)
        WHEN '12' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '240'::jsonb, true), '{precio_x2_u}', '360'::jsonb, true)
        ELSE h
      END
    )
    FROM jsonb_array_elements(horarios) AS h
  ), horarios)
WHERE id = '2c9072ac-974e-4f83-b647-26cfd97ad9ce';

-- Sede: LICEO NAVAL (18 horarios coincidentes)
UPDATE public.sedes
SET
  promocion_activa = true,
  promocion_titulo = 'Promoción Verano 2027',
  promocion_texto = 'Alumno nuevo hasta el 26 de Diciembre. Revisa el detalle incluido en cada tarjeta y taller.',
  horarios = COALESCE((
    SELECT jsonb_agg(
      CASE h->>'id'
        -- Voleibol | 10 a 13 años <- VÓLEY 10 A 13 L-M-V 5pm-6:15 (x2=360, total=480)
        WHEN '1' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '360'::jsonb, true), '{precio_x2_u}', '480'::jsonb, true)
        -- Voleibol | 14 años a más <- VÓLEY 14+ L-M-V 5pm-6:15pm (x2=360, total=480)
        WHEN '2' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '360'::jsonb, true), '{precio_x2_u}', '480'::jsonb, true)
        -- Básquetbol | 10 a 13 años <- BÁSQUET 10 A 13 L-M-V 6:30 A 7:45pm (x2=380, total=500)
        WHEN '3' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '380'::jsonb, true), '{precio_x2_u}', '500'::jsonb, true)
        -- Básquetbol | 14 años a más <- BÁSQUET 14+ L-M-V 7:45-9pm (x2=380, total=500)
        WHEN '4' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '380'::jsonb, true), '{precio_x2_u}', '500'::jsonb, true)
        -- Básquetbol | 6 a 9 años (Mini Básquet) <- BÁSQUET 6 A 9 M-J 5-6:15 (x2=280, total=400)
        WHEN '5' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '280'::jsonb, true), '{precio_x2_u}', '400'::jsonb, true)
        -- Voleibol | 6 a 9 años (Mini Vóley) <- VÓLEY 6 A 9 M-J 5:00-6:15pm (x2=280, total=400)
        WHEN '6' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '280'::jsonb, true), '{precio_x2_u}', '400'::jsonb, true)
        -- Básquetbol Femenino | 12 años a más (Femenino) <- BÁSQUET FEM M-J 6:15-7:45pm (x2=300, total=420)
        WHEN '7' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '300'::jsonb, true), '{precio_x2_u}', '420'::jsonb, true)
        -- Pre-Selección Vóley | Sub-13 y Sub-15 <- VÓLEY U11 Y U13 M-J 7:45pm-9:15pm (x2=260, total=380)
        WHEN '8' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '260'::jsonb, true), '{precio_x2_u}', '380'::jsonb, true)
        -- Pre-Selección Vóley | Sub-17 y Libre <- VÓLEY U15 Y LIBRE M-J 7:45pm-9:15 (x2=260, total=380)
        WHEN '9' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '260'::jsonb, true), '{precio_x2_u}', '380'::jsonb, true)
        -- Marinera Norteña | 6 a 12 / 13 a + <- MARINERA 6 A 12 / 13+ MIÉ-VIE 5:00-6:15pm (x2=260, total=295)
        WHEN '1740000001' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '260'::jsonb, true), '{precio_x2_u}', '295'::jsonb, true)
        -- K-pop | 10 a + <- K-POP 10+ MIÉ-VIE 6:20-7:35pm (x2=240, total=290)
        WHEN '1740000002' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '240'::jsonb, true), '{precio_x2_u}', '290'::jsonb, true)
        -- Salsa y Merengue | 12 a 17 y 18 a + <- SALSA Y MERENGUE 12 A 17 / 18+ MIÉ-VIE 7:40-8:55pm (x2=240, total=290)
        WHEN '1740000003' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '240'::jsonb, true), '{precio_x2_u}', '290'::jsonb, true)
        -- Karate | 7 a 12 / 13 a 17 <- KARATE 7 A 12 / 13 A 17 M-J 5:00-6:15pm (x2=260, total=300)
        WHEN '1740000004' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '260'::jsonb, true), '{precio_x2_u}', '300'::jsonb, true)
        -- Capoeira | 7 a 12 / 13 a 17 <- CAPOEIRA 7 A 12 / 13 A 17 M-J 6:20-7:35pm (x2=240, total=290)
        WHEN '1740000005' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '240'::jsonb, true), '{precio_x2_u}', '290'::jsonb, true)
        -- Zumbafit | 12 a 17 y 18 a + <- ZUMBAFIT M-J 12 A 17 / 18+ 7:40-8:40pm (x2=230, total=275)
        WHEN '1740000006' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '230'::jsonb, true), '{precio_x2_u}', '275'::jsonb, true)
        -- Baby Dance | 4 a 6 años <- BABY DANCE 4 A 6 AÑOS LUNES 5-6pm (x2=150, total=210)
        WHEN '1740000007' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '150'::jsonb, true), '{precio_x2_u}', '210'::jsonb, true)
        -- Urban Dance | 7 a 9 años <- KIDS DANCE 7 a 10 años LUNES 6:05-7:05pm (x2=150, total=190)
        WHEN '1740000008' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '150'::jsonb, true), '{precio_x2_u}', '190'::jsonb, true)
        -- Bachata | Adultos <- BACHATA ADULTOS LUNES 7:15pm-8:15pm (x2=150, total=190)
        WHEN '1740000009' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '150'::jsonb, true), '{precio_x2_u}', '190'::jsonb, true)
        ELSE h
      END
    )
    FROM jsonb_array_elements(horarios) AS h
  ), horarios)
WHERE id = 'fe189972-1344-499b-b8fe-4e583294e81a';

-- Sede: SANTÍSIMA TRINIDAD (6 horarios coincidentes)
UPDATE public.sedes
SET
  promocion_activa = true,
  promocion_titulo = 'Promoción Verano 2027',
  promocion_texto = 'Alumno nuevo hasta el 26 de Diciembre. Revisa el detalle incluido en cada tarjeta y taller.',
  horarios = COALESCE((
    SELECT jsonb_agg(
      CASE h->>'id'
        -- Voleibol | 6 a 9 años <- VÓLEY 6 A 9 M-J 5:00 a 6:00pm (x2=240, total=360)
        WHEN '1' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '240'::jsonb, true), '{precio_x2_u}', '360'::jsonb, true)
        -- Voleibol | 10 a 13 años <- VÓLEY 10 A 13 M-J 6:00pm a 7:30pm (x2=260, total=380)
        WHEN '2' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '260'::jsonb, true), '{precio_x2_u}', '380'::jsonb, true)
        -- Voleibol | 14 años a más / Libre <- VÓLEY 14+ M-J 7:30pm a 9:00pm (x2=260, total=380)
        WHEN '3' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '260'::jsonb, true), '{precio_x2_u}', '380'::jsonb, true)
        -- Básquetbol | 6 a 9 años <- BÁSQUET 6 A 9 M-J (x2=240, total=360)
        WHEN '4' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '240'::jsonb, true), '{precio_x2_u}', '360'::jsonb, true)
        -- Básquetbol | 10 a 13 años <- BÁSQUET 10 A 13 M-J-V (M-J 6 a 7:30pm Y VIERNES EN ELIO:VIE 8 A 9:15AM) (x2=340, total=460)
        WHEN '5' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '340'::jsonb, true), '{precio_x2_u}', '460'::jsonb, true)
        -- Básquetbol | 14 años a más / Libre <- BÁSQUET 14+ M-J-V (M-J 7:30pm a 9:00pm y viernes Elio: VIE 8 A 9:15AM) (x2=340, total=460)
        WHEN '6' THEN jsonb_set(jsonb_set(h, '{precio_x2}', '340'::jsonb, true), '{precio_x2_u}', '460'::jsonb, true)
        ELSE h
      END
    )
    FROM jsonb_array_elements(horarios) AS h
  ), horarios)
WHERE id = 'bace8021-d7d9-4af9-aa0f-98e8827c30b5';

COMMIT;

-- ==============================================================================
-- Consultas de verificación (opcionales, ejecutar después del COMMIT):
-- SELECT jsonb_array_length(valor) AS total_tarjetas
-- FROM public.configuracion_web WHERE clave = 'promociones_vigentes';
--
-- SELECT elem->>'sede' AS sede, elem->>'valido_hasta' AS vence, count(*)
-- FROM public.configuracion_web, jsonb_array_elements(valor) AS elem
-- WHERE clave = 'promociones_vigentes'
-- GROUP BY 1, 2 ORDER BY 1, 2;
-- ==============================================================================
