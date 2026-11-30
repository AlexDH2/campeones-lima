-- Inicialización de la configuración de clases modelo gratuitas por sede
-- Permite gestionar fecha, horario, disciplinas y edades por cada sede con desactivación automática al expirar la fecha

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
      "descripcion": "Ven a conocer nuestras instalaciones techadas en el Colegio Buenas Nuevas (San Miguel). Participa en los entrenamientos formativos de Básquetbol y Voleibol."
    }
  }'::jsonb
)
ON CONFLICT (clave) DO UPDATE 
SET valor = EXCLUDED.valor
WHERE configuracion_web.valor IS NULL OR configuracion_web.valor = '{}'::jsonb;
