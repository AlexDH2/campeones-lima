export const MODULOS = ['dashboard', 'inicio', 'sedes', 'precios', 'categorias', 'pagos', 'eventos', 'tienda', 'nosotros', 'prospectos', 'trabaja', 'terminos'];

export function tienePermiso(usuario, modulo) {
  return Boolean(usuario && usuario.estado === 'activo' && (usuario.rol === 'Principal' || (modulo !== 'usuarios' && usuario.permisos?.includes(modulo))));
}

export function precioValido(valor) {
  if (valor === null || valor === undefined) return null;
  if (typeof valor === 'number') {
    return Number.isFinite(valor) && valor >= 0 ? valor : null;
  }
  if (typeof valor === 'string') {
    let limpio = valor.trim();
    if (!limpio) return null;

    // Remover prefijo de moneda opcional si viene incluido (S/, S/., $)
    limpio = limpio.replace(/^(?:S\/\.?|\$)\s*/i, '').trim();

    // Validar formato numérico estricto no negativo: dígitos con separador decimal opcional (. o ,)
    if (!/^\d+(?:[.,]\d+)?$/.test(limpio)) {
      return null;
    }

    // Normalizar coma a punto
    const normalizado = limpio.replace(',', '.');
    const numero = Number(normalizado);
    return Number.isFinite(numero) && numero >= 0 ? numero : null;
  }
  return null;
}

export function mostrarPrecio(valor) {
  const numero = precioValido(valor);
  return numero === null ? 'Por consultar' : `S/ ${numero.toFixed(2)}`;
}

export function fechaLima(fecha = new Date()) {
  const partes = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(fecha);
  const dato = tipo => partes.find(p => p.type === tipo).value;
  return `${dato('year')}-${dato('month')}-${dato('day')}`;
}

function normalizarFechaPromo(valor, anioRef) {
  if (!valor) return null;
  const str = String(valor).trim();
  if (!str) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const matchEs = str.match(/^(\d{1,2})\s+de\s+([a-záéíóú]+)/i);
  if (!matchEs) return null;
  const mesesEs = {
    ene: '01', enero: '01',
    feb: '02', febrero: '02',
    mar: '03', marzo: '03',
    abr: '04', abril: '04',
    may: '05', mayo: '05',
    jun: '06', junio: '06',
    jul: '07', julio: '07',
    ago: '08', agosto: '08',
    sep: '09', set: '09', septiembre: '09', setiembre: '09',
    oct: '10', octubre: '10',
    nov: '11', noviembre: '11',
    dic: '12', diciembre: '12'
  };
  const mesClave = matchEs[2].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const mes = mesesEs[mesClave];
  if (!mes) return null;
  return `${anioRef}-${mes}-${matchEs[1].padStart(2, '0')}`;
}

export function promocionVigente(promo, hoy = fechaLima()) {
  if (!promo || promo.visible_en_web === false) return false;
  const inicio = promo.fecha_inicio ? normalizarFechaPromo(promo.fecha_inicio, hoy.slice(0, 4)) : null;
  const anioRef = inicio ? inicio.slice(0, 4) : hoy.slice(0, 4);
  const finRaw = promo.valido_hasta ? String(promo.valido_hasta).trim() : '';
  const fin = finRaw ? normalizarFechaPromo(finRaw, anioRef) : null;
  if (inicio && inicio > hoy) return false;
  if (promo.es_permanente || !finRaw) return true;
  return Boolean(fin && fin >= hoy);
}

export function esClaseModeloVigente(evento, hoy = fechaLima()) {
  if (!evento || evento.activo === false || !evento.fecha) return false;
  const fechaStr = String(evento.fecha).slice(0, 10);
  return fechaStr >= hoy;
}

export function formatearFechaCorta(fechaStr) {
  if (!fechaStr) return '';
  const partes = String(fechaStr).slice(0, 10).split('-');
  if (partes.length < 3) return fechaStr;
  const [y, m, d] = partes;
  const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];
  const mesNum = parseInt(m, 10) - 1;
  const mesTexto = meses[mesNum] || m;
  return `${parseInt(d, 10)} ${mesTexto}`;
}

export function estaSuspendida(sedeOValor) {
  if (!sedeOValor) return false;
  const val = typeof sedeOValor === 'object' ? sedeOValor.clases_suspendidas : sedeOValor;
  return val === true || val === 1 || val === 'true' || val === '1' || val === 't';
}

export function whatsappNumero(valor, defecto = '51963896985') {
  const numero = String(valor || '').replace(/\D/g, '');
  if (!numero) return defecto;
  return numero.length === 9 ? `51${numero}` : numero;
}

export function validarCv(archivo) {
  if (!archivo) return;
  if (!['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(archivo.type)) throw new Error('El CV debe ser PDF, JPG, PNG o WebP.');
  if (archivo.size > 5 * 1024 * 1024) throw new Error('El CV no puede superar 5 MB.');
}

export function normalizarPagos(datos = {}) {
  const limpiarMascara = (texto) => {
    if (!texto) return '';
    const str = String(texto).trim();
    if (/X{3,}/i.test(str)) return '';
    return str;
  };

  return {
    yape_numero: datos?.yape?.numero || datos?.yape_numero || '',
    yape_titular: datos?.yape?.titular || datos?.yape_titular || '',
    plin_numero: datos?.plin?.numero || datos?.plin_numero || '',
    plin_titular: datos?.plin?.titular || datos?.plin_titular || '',
    bcp_cuenta: limpiarMascara(datos?.banco_bcp?.numero_cuenta || datos?.bcp_cuenta),
    bcp_cci: limpiarMascara(datos?.banco_bcp?.cci || datos?.bcp_cci),
    bcp_titular: datos?.banco_bcp?.titular || '',
    bbva_cuenta: limpiarMascara(datos?.banco_bbva?.numero_cuenta || datos?.bbva_cuenta),
    bbva_cci: limpiarMascara(datos?.banco_bbva?.cci || datos?.bbva_cci),
    bbva_titular: datos?.banco_bbva?.titular || '',
    indicaciones: datos?.indicaciones || '',
  };
}

export function validarCatalogoSeguro(nuevoCatalogo, catalogoPrevio = []) {
  if (!Array.isArray(nuevoCatalogo)) throw new Error('Formato de catálogo inválido.');
  if (nuevoCatalogo.length === 0 && Array.isArray(catalogoPrevio) && catalogoPrevio.length > 0) {
    throw new Error('Bloqueo de seguridad: No se permite guardar un catálogo vacío sobre datos existentes.');
  }
  return true;
}

export function obtenerIconoDeporte(deporte) {
  if (!deporte) return '🏆';
  const d = String(deporte).toLowerCase();
  if (d.includes('basquet') || d.includes('básquet')) return '🏀';
  if (d.includes('voley') || d.includes('vóley')) return '🏐';
  if (d.includes('futbol') || d.includes('fútbol')) return '⚽';
  if (d.includes('karate') || d.includes('taekwondo') || d.includes('artes marciales')) return '🥋';
  if (d.includes('marinera') || d.includes('salsa') || d.includes('bachata') || d.includes('danza')) return '💃';
  if (d.includes('k-pop') || d.includes('kpop') || d.includes('urban') || d.includes('dance') || d.includes('baile')) return '🎶';
  if (d.includes('capoeira')) return '🤸';
  if (d.includes('zumba') || d.includes('zumbafit')) return '🔥';
  if (d.includes('ajedrez')) return '♟️';
  if (d.includes('ping pong') || d.includes('tenis')) return '🏓';
  if (d.includes('ingles') || d.includes('inglés')) return '🔤';
  if (d.includes('arte')) return '🎨';
  if (d.includes('baby')) return '👶';
  return '🏆';
}

export function extraerTalleresDeSedes(sedes = []) {
  if (!Array.isArray(sedes)) return [];
  const nombres = new Set();
  sedes.forEach(s => {
    (s.horarios || []).forEach(h => {
      if (h.deporte) {
        nombres.add(String(h.deporte).trim());
      }
    });
    (s.disciplinas || []).forEach(d => {
      if (d) nombres.add(String(d).trim());
    });
    (s.disciplinas_disponibles || []).forEach(d => {
      if (d) nombres.add(String(d).trim());
    });
  });
  return Array.from(nombres).filter(Boolean);
}
