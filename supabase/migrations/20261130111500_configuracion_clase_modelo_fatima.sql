-- Configuración de Clase Modelo y Nueva Sede para Colegio Nuestra Señora de Fátima
-- Sincroniza la estructura de clases modelo dinámicas con autoexpiración para Fátima y Buenas Nuevas

INSERT INTO configuracion_web (clave, valor)
VALUES (
  'clases_modelo_sedes',
  '{
    "Colegio Buenas Nuevas": {
      "activo": true,
      "fecha": "2026-11-28",
      "hora": "4:00 PM - 7:00 PM",
      "disciplinas": ["Básquetbol", "Voleibol"],
      "edades": "De 6 a 17 años",
      "titulo": "Gran Clase Modelo Gratuita",
      "descripcion": "Ven a conocer nuestras instalaciones techadas en el Colegio Buenas Nuevas (San Miguel). Entrenamientos formativos de Básquetbol y Voleibol."
    },
    "Colegio Nuestra Señora de Fátima": {
      "activo": true,
      "fecha": "2026-11-28",
      "hora": "4:30 PM - 7:30 PM",
      "disciplinas": ["Básquetbol", "Voleibol"],
      "edades": "De 6 a 17 años",
      "titulo": "Gran Clase Modelo Gratuita",
      "descripcion": "Ven a conocer nuestras instalaciones techadas en el Colegio Nuestra Señora de Fátima (Cercado de Lima). Entrenamientos formativos de Básquetbol y Voleibol."
    }
  }'::jsonb
)
ON CONFLICT (clave) DO UPDATE 
SET valor = jsonb_set(
  jsonb_set(
    COALESCE(configuracion_web.valor, '{}'::jsonb),
    '{Colegio Nuestra Señora de Fátima}',
    '{
      "activo": true,
      "fecha": "2026-11-28",
      "hora": "4:30 PM - 7:30 PM",
      "disciplinas": ["Básquetbol", "Voleibol"],
      "edades": "De 6 a 17 años",
      "titulo": "Gran Clase Modelo Gratuita",
      "descripcion": "Ven a conocer nuestras instalaciones techadas en el Colegio Nuestra Señora de Fátima (Cercado de Lima). Entrenamientos formativos de Básquetbol y Voleibol."
    }'::jsonb,
    true
  ),
  '{Colegio Buenas Nuevas}',
  COALESCE(configuracion_web.valor->'Colegio Buenas Nuevas', '{
    "activo": true,
    "fecha": "2026-11-28",
    "hora": "4:00 PM - 7:00 PM",
    "disciplinas": ["Básquetbol", "Voleibol"],
    "edades": "De 6 a 17 años",
    "titulo": "Gran Clase Modelo Gratuita",
    "descripcion": "Ven a conocer nuestras instalaciones techadas en el Colegio Buenas Nuevas (San Miguel). Entrenamientos formativos de Básquetbol y Voleibol."
  }'::jsonb),
  true
);
