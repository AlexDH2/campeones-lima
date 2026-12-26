import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  MapPin, 
  ArrowLeft, 
  Loader2, 
  ExternalLink, 
  Tag, 
  ChevronLeft, 
  ChevronRight, 
  Send, 
  CreditCard, 
  Sparkles, 
  X, 
  Phone, 
  Clock, 
  Star, 
  Image as ImageIcon,
  AlertTriangle
} from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import ModalPago from './ModalPago';
import ModalFrame from './ModalFrame';
import { normalizarPagos, precioValido, mostrarPrecio, promocionVigente, whatsappNumero, estaSuspendida, esClaseModeloVigente, formatearFechaCorta, obtenerIconoDeporte } from './domain';
import { useSedeDetalle } from './queries';

export default function SedeDetalle() {
  const { id } = useParams();
  const { data, isLoading: cargando, isError } = useSedeDetalle(id);

  const sede = data?.sede || null;
  const precioClaseConfig = data?.preciosClaseModelo;
  const metodosPagoConfig = data?.metodosPago;
  const todasLasPromociones = data?.promociones || [];
  const bannerPromocionesSedes = data?.banners;
  const clasesModeloSedes = data?.clasesModeloSedes || {};

  const [indiceActual, setIndiceActual] = useState(0);
  const [filtroDeporte, setFiltroDeporte] = useState('TODOS');
  const [filtroTurno, setFiltroTurno] = useState('TODOS');
  const [modalPagoAbierto, setModalPagoAbierto] = useState(false);
  const [modalPromosAbierto, setModalPromosAbierto] = useState(false);

  const precioClaseModelo = useMemo(() => {
    if (!sede || !precioClaseConfig || typeof precioClaseConfig !== 'object') return null;
    return precioValido(precioClaseConfig[sede.nombre]);
  }, [sede, precioClaseConfig]);

  const datosPagoSede = useMemo(() => {
    if (!sede || !metodosPagoConfig || typeof metodosPagoConfig !== 'object') return null;
    const infoSede = metodosPagoConfig[sede.nombre];
    return infoSede ? normalizarPagos(infoSede) : null;
  }, [sede, metodosPagoConfig]);

  const bannersPromocionalesSede = useMemo(() => {
    if (!sede || !bannerPromocionesSedes || typeof bannerPromocionesSedes !== 'object') return [];
    const b = bannerPromocionesSedes[sede.nombre];
    if (!b || b.activo === false) return [];
    const flyers = [];
    if (b.flyer_basquet_url) flyers.push(b.flyer_basquet_url);
    if (b.flyer_voley_url) flyers.push(b.flyer_voley_url);
    if (b.flyer_url) flyers.push(b.flyer_url); // Fallback general
    return flyers;
  }, [sede, bannerPromocionesSedes]);

  const promocionesDeEstaSede = useMemo(() => {
    if (!sede?.nombre || !Array.isArray(todasLasPromociones)) return [];
    const nombreLimpio = sede.nombre.toLowerCase().replace(/sede\s*/gi, '').trim();

    return todasLasPromociones.filter((p) => {
      if (!promocionVigente(p)) return false;
      const campoSede = (p.sede || p.sedes || '').toLowerCase().trim();
      const titulo = (p.titulo || '').toLowerCase();
      const descripcion = (p.descripcion || '').toLowerCase();

      if (campoSede && (campoSede.includes(nombreLimpio) || nombreLimpio.includes(campoSede))) return true;
      if (titulo.includes(nombreLimpio)) return true;
      if (descripcion.includes(nombreLimpio)) return true;
      if (campoSede.includes('todas') || campoSede === 'general') {
        const tieneOtraSede = titulo.includes(' - ') && !titulo.includes(nombreLimpio);
        return !tieneOtraSede;
      }
      return false;
    });
  }, [sede?.nombre, todasLasPromociones]);

  const fotos = useMemo(() => {
    if (!sede) return [];
    let list = [];
    if (Array.isArray(sede.imagenes) && sede.imagenes.length > 0) {
      list = sede.imagenes;
    } else if (typeof sede.imagenes === 'string') {
      try {
        const parsed = JSON.parse(sede.imagenes);
        if (Array.isArray(parsed) && parsed.length > 0) list = parsed;
      } catch { /* fallback */ }
    }
    if (list.length === 0 && sede.foto_principal) {
      list = [sede.foto_principal];
    }
    return list.filter(Boolean);
  }, [sede]);

  useEffect(() => {
    if (fotos.length <= 1) return;
    const temporizador = setInterval(() => {
      setIndiceActual((prev) => (prev + 1) % fotos.length);
    }, 5500);
    return () => clearInterval(temporizador);
  }, [fotos]);

  if (cargando) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#040914]">
        <Loader2 className="w-10 h-10 text-[#00B4A7] animate-spin" />
      </div>
    );
  }

  if (!sede || isError) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#040914] text-white space-y-4 p-4">
        <h2 className="text-2xl font-black">Sede no encontrada o no disponible</h2>
        <Link to="/sedes" className="text-xs text-[#00B4A7] font-bold underline">
          Volver al listado de sedes
        </Link>
      </div>
    );
  }

  const numeroWhatsappSede = whatsappNumero(sede.telefono_contacto);
  const suspendida = estaSuspendida(sede);
  const esSedeFatima = Boolean(sede?.nombre?.toLowerCase().includes('fátima') || sede?.nombre?.toLowerCase().includes('fatima'));
  const esSedeBuenasNuevas = Boolean(sede?.nombre?.toLowerCase().includes('buenas nuevas'));
  const esSedeNueva = esSedeBuenasNuevas || esSedeFatima;
  const eventoClaseSede = (sede?.nombre && clasesModeloSedes[sede.nombre])
    || (esSedeNueva ? { fecha: '2026-11-28', activo: true, titulo: 'Gran Inauguración · Nueva Sede', disciplinas: ['Básquetbol', 'Voleibol'], edades: '6 a 17 años' } : null);
  const tieneClaseModeloVigente = esClaseModeloVigente(eventoClaseSede);
  const horariosTodos = Array.isArray(sede.horarios) ? sede.horarios : [];
  const deportesDisponibles = Array.from(new Set(horariosTodos.map(h => h.deporte).filter(Boolean)));
  
  const determinarTurno = (horaStr) => {
    if (!horaStr) return 'Tarde/Noche';
    const up = horaStr.toUpperCase();
    if (up.includes('AM')) return 'Mañana';
    if (up.includes('12:') && up.includes('PM')) return 'Mañana';
    return 'Tarde/Noche';
  };

  const horariosPorDeporte = filtroDeporte === 'TODOS'
    ? horariosTodos
    : horariosTodos.filter(h => h.deporte === filtroDeporte);

  const horariosFiltrados = filtroTurno === 'TODOS'
    ? horariosPorDeporte
    : horariosPorDeporte.filter(h => determinarTurno(h.horaInicio) === filtroTurno);

  const esGratis = precioClaseModelo === 0;

  const anteriorFoto = (e) => {
    e?.stopPropagation();
    setIndiceActual((prev) => (prev <= 0 ? fotos.length - 1 : prev - 1));
  };

  const siguienteFoto = (e) => {
    e?.stopPropagation();
    setIndiceActual((prev) => (prev + 1) % fotos.length);
  };

  const linkClasePrueba = `https://wa.me/${numeroWhatsappSede}?text=${encodeURIComponent(
    `¡Hola Campeones Lima! Deseo reservar una *Clase de Prueba* (${esGratis ? 'Gratis' : mostrarPrecio(precioClaseModelo)}) en la sede *${sede.nombre}*. ¿Cuáles son los horarios disponibles para empezar?`
  )}`;

  const crearLinkWsPromo = (turno, promoNombre) => {
    const estadoNota = turno.cupos_estado === 'agotado' ? '%0A⚠️ *Nota:* Deseo consultar si hay lista de espera para este turno.' : '';
    const texto = `¡Hola Campeones Lima! Deseo inscribirme en el *${promoNombre}* para la sede *${sede.nombre}*:%0A%0A` +
      `🏆 *Deporte:* ${encodeURIComponent(turno.deporte)} (${encodeURIComponent(turno.categoria)})%0A` +
      `📅 *Días:* ${encodeURIComponent(turno.dias)}%0A` +
      `⏰ *Horario:* ${encodeURIComponent(turno.horaInicio)} - ${encodeURIComponent(turno.horaFin)}%0A` +
      estadoNota + `%0A` +
      `¿Cuáles son las formas de pago de la matrícula/reserva?`;
    return `https://wa.me/${numeroWhatsappSede}?text=${texto}`;
  };

  const crearLinkWsTarjetaPromo = (promo) => {
    const tituloLimpio = promo.titulo.replace(new RegExp(`\\s*-\\s*${sede.nombre}`, 'i'), '').trim();
    const texto = `¡Hola Campeones Lima! Deseo reclamar la siguiente promoción en la sede *${sede.nombre}*:%0A%0A` +
      `🔥 *Promoción:* ${encodeURIComponent(tituloLimpio)}%0A` +
      (promo.valor_beneficio ? `💰 *Inversión:* ${encodeURIComponent(promo.valor_beneficio)}%0A` : '') +
      (promo.descripcion ? `📋 *Detalle:* ${encodeURIComponent(promo.descripcion)}%0A` : '') +
      `%0A¿Cuáles son los pasos para realizar la inscripción con esta promo?`;
    return `https://wa.me/${numeroWhatsappSede}?text=${texto}`;
  };

  const enlaceMapa = sede.maps || sede.mapa || sede.mapa_url || '';
  const flyersDeLaSede = bannersPromocionalesSede.length > 0 
    ? bannersPromocionalesSede 
    : (promocionesDeEstaSede.find(p => p.flyer_url)?.flyer_url ? [promocionesDeEstaSede.find(p => p.flyer_url).flyer_url] : []);

  const promosBasquet = promocionesDeEstaSede.filter(p => p.titulo.toLowerCase().includes('básquet') || p.titulo.toLowerCase().includes('basquet') || p.descripcion?.toLowerCase().includes('básquet') || p.descripcion?.toLowerCase().includes('basquet'));
  const promosVoley = promocionesDeEstaSede.filter(p => !promosBasquet.includes(p) && (p.titulo.toLowerCase().includes('vóley') || p.titulo.toLowerCase().includes('voley') || p.descripcion?.toLowerCase().includes('vóley') || p.descripcion?.toLowerCase().includes('voley') || p.descripcion?.toLowerCase().includes('voleibol')));
  const otrasPromos = promocionesDeEstaSede.filter(p => !promosBasquet.includes(p) && !promosVoley.includes(p));

  const renderTarjetaPromo = (promo) => (
    <div 
      key={promo.id} 
      className="w-full p-4 rounded-2xl bg-[#040914] border-2 border-slate-800 hover:border-[#F7B52C]/70 transition-all flex flex-row gap-3.5 justify-between items-center shadow-lg"
    >
      <div className="space-y-1.5 flex-1 pr-2 text-left">
        <div className="flex flex-wrap items-center gap-2">
          <h4 className="text-xs sm:text-sm font-black uppercase text-white tracking-wide">
            {promo.titulo.replace(new RegExp(`\\s*-\\s*${sede.nombre}`, 'i'), '').trim()}
          </h4>
          {promo.valor_beneficio && (
            <span className="text-[11px] font-mono font-black px-2 py-0.5 rounded bg-[#F7B52C] text-slate-950 shadow-sm">
              {promo.valor_beneficio}
            </span>
          )}
        </div>

        {promo.descripcion && (
          <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">{promo.descripcion}</p>
        )}

        {/chaleco/i.test(promo.descripcion || '') && !/(sin\s+chaleco|chaleco\s*:\s*s\/\s*0\b)/i.test(promo.descripcion || '') && (
          <div className="inline-flex items-center gap-1.5 text-[10px] text-amber-300 font-semibold bg-[#F7B52C]/10 border border-[#F7B52C]/20 px-2 py-0.5 rounded-md mt-0.5">
            <span>📦</span>
            <span>Incluye 2 meses, matrícula, uniforme y chaleco</span>
          </div>
        )}

        <div className="flex items-center gap-2 pt-1 text-[10px] font-mono">
          <span className="text-[#00B4A7] flex items-center gap-1 font-bold">
            <Star className="w-3 h-3 fill-current" /> Campaña Oficial
          </span>
          {promo.valido_hasta && (
            <span className="text-slate-400 flex items-center gap-1">
              <Clock className="w-3 h-3" /> Hasta: {promo.valido_hasta}
            </span>
          )}
        </div>
      </div>

      <a
        href={crearLinkWsTarjetaPromo(promo)}
        target="_blank"
        rel="noreferrer"
        title="Reclamar Promoción por WhatsApp"
        className="transition-all transform hover:scale-110 hover:-translate-y-1 shrink-0 cursor-pointer drop-shadow-lg"
      >
        <img src="/whatsapp.png" alt="Reclamar Promoción" className="w-11 h-11 sm:w-12 sm:h-12 object-contain drop-shadow-xl opacity-95 hover:opacity-100" />
      </a>
    </div>
  );

  return (
    <div className="min-h-screen font-sans bg-[#040914] text-slate-100 relative overflow-hidden">
      <Navbar />

      <ModalPago
        abierto={modalPagoAbierto}
        alCerrar={() => setModalPagoAbierto(false)}
        datosPago={datosPagoSede}
        nombreSede={sede.nombre}
        telefonoContacto={numeroWhatsappSede}
      />

      {modalPromosAbierto && (
        <ModalFrame
          onClose={() => setModalPromosAbierto(false)}
          label="Promociones Oficiales de Temporada"
          className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in select-none"
        >
          <div className="fixed inset-0" onClick={() => setModalPromosAbierto(false)} aria-hidden="true" />
          <div className="relative z-10 bg-[#071527] border-2 border-[#F7B52C] w-full max-w-7xl rounded-3xl p-5 sm:p-7 space-y-4 shadow-2xl max-h-[94vh] flex flex-col">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[#F7B52C]/15 text-[#F7B52C]">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-white uppercase italic tracking-wide">
                    PROMOCIONES OFICIALES DE TEMPORADA
                  </h3>
                  <p className="text-xs text-slate-400">
                    Packs especiales y campañas vigentes para la sede <strong className="text-[#F7B52C]">{sede.nombre}</strong>
                  </p>
                  <div className="mt-2 inline-flex flex-wrap items-center gap-1.5 px-3 py-1 rounded-xl bg-[#F7B52C]/10 border border-[#F7B52C]/25 text-[11px] text-amber-200">
                    <span className="font-bold text-[#F7B52C]">⚡ Campañas vigentes:</span>
                    <span className="text-slate-200 font-medium">Revisa lo que incluye y la vigencia en cada tarjeta.</span>
                  </div>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setModalPromosAbierto(false)} 
                aria-label="Cerrar promociones"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className={`grid grid-cols-1 gap-5 overflow-hidden flex-1 min-h-0 ${
              flyersDeLaSede.length > 0 ? 'lg:grid-cols-12' : 'lg:grid-cols-1'
            }`}>
              
              {/* COLUMNA IZQUIERDA (Imagen 1) - Oculto en móviles */}
              {flyersDeLaSede.length > 0 && (
                <div className={`hidden lg:flex flex-col items-center justify-center rounded-2xl bg-black/70 border-2 border-[#F7B52C]/40 p-2 overflow-y-auto shadow-inner order-1 ${
                  flyersDeLaSede.length >= 2 ? 'lg:col-span-4' : 'lg:col-span-5'
                }`}>
                  <img loading="lazy" src={flyersDeLaSede[0]}
                    alt={`Flyer Promocional ${sede.nombre} 1`}
                    className="w-full h-auto object-contain rounded-xl shadow-2xl"
                  />
                </div>
              )}

              {/* COLUMNA CENTRAL (Lista de Promociones) */}
              <div className={`flex flex-col overflow-y-auto pr-2 order-2 [scrollbar-color:#334155_#071527] [scrollbar-width:thin] ${
                flyersDeLaSede.length >= 2 
                  ? 'lg:col-span-4' 
                  : flyersDeLaSede.length === 1 
                    ? 'lg:col-span-7' 
                    : 'max-w-5xl mx-auto w-full'
              }`}>
                {promocionesDeEstaSede.length === 0 ? (
                  <div className="p-8 text-center bg-[#040914] rounded-2xl border border-dashed border-slate-800 text-slate-400 text-xs space-y-2 my-auto">
                    <Tag className="w-8 h-8 text-slate-600 mx-auto" />
                    <p className="font-bold text-white text-sm">No hay promociones activas para la sede {sede.nombre} en este momento.</p>
                    <p className="text-slate-500">Consulta nuestras tarifas regulares mensuales directamente con nosotros.</p>
                  </div>
                ) : (
                  <div className="space-y-6 pb-2">
                    {promosBasquet.length > 0 && (
                      <div className="space-y-3">
                        <h4 className="text-xs sm:text-sm font-black text-[#F7B52C] uppercase flex items-center justify-center gap-2 border-b border-[#F7B52C]/20 pb-2 mb-3">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#F7B52C] animate-pulse"/> Básquetbol
                        </h4>
                        <div className={`grid grid-cols-1 ${flyersDeLaSede.length === 0 ? 'md:grid-cols-2' : ''} gap-3`}>
                          {promosBasquet.map(renderTarjetaPromo)}
                        </div>
                      </div>
                    )}
                    {promosVoley.length > 0 && (
                      <div className="space-y-3">
                        <h4 className="text-xs sm:text-sm font-black text-[#00B4A7] uppercase flex items-center justify-center gap-2 border-b border-[#00B4A7]/20 pb-2 mb-3">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#00B4A7] animate-pulse"/> Voleibol
                        </h4>
                        <div className={`grid grid-cols-1 ${flyersDeLaSede.length === 0 ? 'md:grid-cols-2' : ''} gap-3`}>
                          {promosVoley.map(renderTarjetaPromo)}
                        </div>
                      </div>
                    )}
                    {otrasPromos.length > 0 && (
                      <div className="space-y-3">
                        <h4 className="text-xs sm:text-sm font-black text-slate-300 uppercase flex items-center justify-center gap-2 border-b border-slate-700/50 pb-2 mb-3">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-400"/> Más Promociones
                        </h4>
                        <div className={`grid grid-cols-1 ${flyersDeLaSede.length === 0 ? 'md:grid-cols-2' : ''} gap-3`}>
                          {otrasPromos.map(renderTarjetaPromo)}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
              
              {/* COLUMNA DERECHA (Imagen 2) - Oculto en móviles */}
              {flyersDeLaSede.length >= 2 && (
                <div className="hidden lg:flex flex-col items-center justify-center rounded-2xl bg-black/70 border-2 border-[#F7B52C]/40 p-2 overflow-y-auto shadow-inner order-3 lg:col-span-4">
                  <img loading="lazy" src={flyersDeLaSede[1]}
                    alt={`Flyer Promocional ${sede.nombre} 2`}
                    className="w-full h-auto object-contain rounded-xl shadow-2xl"
                  />
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setModalPromosAbierto(false)}
                className="px-4 py-2 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </ModalFrame>
      )}

      {/* RETORNO */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-28 pb-4 relative z-10">
        <Link to="/sedes" className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#00B4A7] hover:underline">
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al Directorio de Sedes</span>
        </Link>
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 space-y-12 relative z-10">
        {suspendida && (
          <p role="status" className="p-4 rounded-xl bg-amber-950 text-amber-200 border border-amber-800 font-bold">
            ⚠️ Clases suspendidas temporalmente en esta sede. {sede.motivo_suspension || 'Consulta con nosotros antes de reservar.'}
          </p>
        )}

        {sede.aviso_especial && !suspendida && (
          <div className="p-4 rounded-xl bg-[#040914] text-[#F7B52C] border-2 border-[#F7B52C]/40 font-bold flex items-start sm:items-center gap-3 shadow-lg shadow-[#F7B52C]/10">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 sm:mt-0" />
            <p className="text-sm">{sede.aviso_especial}</p>
          </div>
        )}

        {/* CABECERA Y CARRUSEL */}
        <section className="border-2 rounded-3xl overflow-hidden shadow-2xl p-6 sm:p-8 space-y-6 bg-gradient-to-b from-[#071527] to-[#050e1c] border-slate-800">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b pb-6 border-slate-800/80">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-[#00B4A7] bg-[#00B4A7]/10 px-3 py-1 rounded-full border border-[#00B4A7]/30 flex items-center gap-1.5 shadow-sm">
                  <MapPin className="w-3.5 h-3.5 text-[#00B4A7]" />
                  {sede.distrito || 'LIMA'} · Coliseo Techado
                </span>

                {(() => {
                  const deportesHorarios = (sede.horarios || []).map(h => h.deporte).filter(Boolean);
                  const todas = Array.from(new Set([...(sede.disciplinas || []), ...(sede.disciplinas_disponibles || []), ...deportesHorarios]));
                  const listaFinal = todas.length > 0 ? todas : ['Básquetbol', 'Voleibol'];

                  return listaFinal.map((dep, idx) => {
                    const icono = obtenerIconoDeporte(dep);
                    return (
                      <span key={idx} className="text-xs font-bold px-3 py-1 rounded-full bg-[#040914] text-[#F7B52C] border border-[#F7B52C]/30 flex items-center gap-1.5 shadow-sm">
                        <span>{icono}</span>
                        <span>{dep}</span>
                      </span>
                    );
                  });
                })()}
              </div>

              <h1 className="text-3xl sm:text-5xl font-black uppercase italic tracking-tight text-white">
                {sede.nombre}
              </h1>

              <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-300">
                <span>{sede.direccion} {sede.referencia && `(${sede.referencia})`}</span>
                
                {enlaceMapa && (
                  <a
                    href={enlaceMapa}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#040914] hover:bg-slate-800 text-[#00B4A7] border border-slate-700 text-xs font-bold transition-all"
                  >
                    <span>🗺️ Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => setModalPagoAbierto(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#071527] hover:bg-slate-800 text-[#F7B52C] border border-slate-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Ver Métodos de Pago</span>
                </button>
              </div>
            </div>

            {/* CLASE MODELO O AVISO DE APERTURA */}
            {precioClaseModelo === null ? (
              <div className="w-full lg:w-auto border rounded-2xl p-4 sm:px-6 sm:py-4 shadow-xl flex items-center justify-center sm:justify-start gap-3 bg-[#040914]/90 border-slate-800 text-left">
                <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
                <div>
                  <span className="text-[10px] font-black text-[#F7B52C] uppercase tracking-widest block">
                    Temporada Oficial de Verano
                  </span>
                  <span className="text-xs text-slate-300 font-bold block mt-0.5">
                    Tarifa de prueba por confirmar
                  </span>
                </div>
              </div>
            ) : (
              <div className="w-full lg:w-auto border rounded-2xl p-4 sm:px-6 sm:py-4 shadow-xl flex flex-col sm:flex-row lg:flex-col items-center justify-center sm:justify-between lg:justify-center gap-3 sm:gap-4 bg-[#040914]/90 border-slate-800">
                <div className="text-center sm:text-left lg:text-center flex-shrink-0">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                    Clase Modelo
                  </span>
                  <span className={`text-base sm:text-lg font-black font-mono inline-block mt-0.5 ${
                    esGratis ? 'text-emerald-400' : 'text-[#F7B52C]'
                  }`}>
                    {esGratis ? '¡TOTALMENTE GRATIS!' : mostrarPrecio(precioClaseModelo)}
                  </span>
                </div>

                <a
                  href={suspendida ? undefined : linkClasePrueba}
                  aria-disabled={suspendida}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex w-full sm:w-auto justify-center items-center gap-2 px-4 sm:px-6 py-2.5 rounded-xl text-slate-950 font-black text-[11px] sm:text-xs uppercase tracking-wider shadow-lg transition-all whitespace-nowrap ${
                    suspendida
                      ? 'bg-slate-600 cursor-not-allowed opacity-60'
                      : 'bg-gradient-to-r from-[#00B4A7] to-teal-400 hover:from-[#00c9ba] hover:to-teal-300 shadow-[#00B4A7]/25 cursor-pointer hover:-translate-y-0.5'
                  }`}
                >
                  <img src="/whatsapp.png" alt="WhatsApp" className="w-5 h-5 object-contain" />
                  <span>{suspendida ? 'Clases suspendidas' : 'Reservar Clase'}</span>
                </a>
              </div>
            )}
          </div>

          {/* CARRUSEL DE FOTOS */}
          <div className="relative w-full aspect-[16/9] max-h-[480px] rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shadow-2xl select-none">
            {fotos.length > 0 ? (
              fotos.map((url, i) => {
                const pos = sede.posiciones_fotos?.[url];
                const pX = typeof pos === 'object' && pos !== null ? (pos.x ?? 50) : 50;
                const pY = typeof pos === 'object' && pos !== null ? (pos.y ?? 50) : (Number(pos) || 50);

                const esActiva = i === indiceActual;
                const estiloTransformacion = esActiva
                  ? 'translate-x-0 opacity-100 z-10 scale-100'
                  : i < indiceActual
                    ? '-translate-x-full opacity-0 z-0 scale-95'
                    : 'translate-x-full opacity-0 z-0 scale-95';

                return (
                  <div
                    key={i}
                    className={`absolute inset-0 w-full h-full transition-all duration-700 ease-in-out transform ${estiloTransformacion}`}
                  >
                    <img loading="lazy" src={url}
                      alt={`Instalación ${i + 1} de ${sede.nombre}`}
                      className="w-full h-full object-cover"
                      style={{ objectPosition: `${pX}% ${pY}%` }}
                    />
                  </div>
                );
              })
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs font-bold">
                Foto de cancha en preparación
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-[#050e1c] via-transparent to-black/25 pointer-events-none z-20" />

            {fotos.length > 1 && (
              <div className="absolute top-4 right-4 bg-black/75 backdrop-blur-md text-white text-xs font-mono font-bold px-3 py-1 rounded-full border border-white/20 shadow-md z-30">
                📷 {indiceActual + 1} / {fotos.length}
              </div>
            )}

            {fotos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={anteriorFoto}
                  className="absolute left-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/60 hover:bg-[#00B4A7] text-white hover:text-slate-950 backdrop-blur-md border border-white/15 transition-all shadow-lg cursor-pointer z-30"
                  aria-label="Foto anterior"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={siguienteFoto}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/60 hover:bg-[#00B4A7] text-white hover:text-slate-950 backdrop-blur-md border border-white/15 transition-all shadow-lg cursor-pointer z-30"
                  aria-label="Siguiente foto"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
        </section>

        {/* ESPACIO DEDICADO: GRAN CLASE MODELO (SE DESACTIVA AUTOMÁTICAMENTE SI LA FECHA YA PASÓ) */}
        {tieneClaseModeloVigente && eventoClaseSede && (
          <section className="relative rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-[#00B4A7]/15 via-[#071527] to-[#F7B52C]/15 border-2 border-[#F7B52C] shadow-[0_0_35px_rgba(247,181,44,0.2)] overflow-hidden space-y-4">
            <div className="absolute top-0 right-0 -mr-10 -mt-10 w-48 h-48 bg-[#F7B52C]/10 rounded-full blur-3xl pointer-events-none" />
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
              <div className="space-y-2 text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F7B52C] text-slate-950 font-black text-xs uppercase tracking-wider shadow">
                  <Sparkles className="w-3.5 h-3.5 fill-slate-950" />
                  <span>{eventoClaseSede.titulo || '¡Gran Clase Modelo Gratuita!'}</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-black uppercase italic tracking-tight text-white">
                  Clase Modelo Especial · <span className="text-[#F7B52C]">{formatearFechaCorta(eventoClaseSede.fecha)}</span>
                </h3>
                <p className="text-xs sm:text-sm text-slate-200 max-w-xl leading-relaxed">
                  {eventoClaseSede.descripcion || `Ven a conocer nuestras instalaciones techadas en ${sede.nombre}. Participa en los entrenamientos formativos de ${(eventoClaseSede.disciplinas || ['Básquetbol', 'Voleibol']).join(' y ')} para ${eventoClaseSede.edades || 'todas las edades'}.`}
                </p>
                <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
                  <span className="px-3 py-1 rounded-lg bg-[#040914] border border-slate-700 text-slate-300 font-mono font-bold flex items-center gap-1.5">
                    📅 {eventoClaseSede.fecha}
                  </span>
                  {eventoClaseSede.hora && (
                    <span className="px-3 py-1 rounded-lg bg-[#040914] border border-slate-700 text-[#F7B52C] font-mono font-bold flex items-center gap-1.5">
                      ⏰ {eventoClaseSede.hora}
                    </span>
                  )}
                  {sede.distrito && (
                    <span className="px-3 py-1 rounded-lg bg-[#040914] border border-slate-700 text-[#00B4A7] font-mono font-bold flex items-center gap-1.5">
                      📍 {sede.distrito}
                    </span>
                  )}
                  <span className="px-3 py-1 rounded-lg bg-[#040914] border border-[#F7B52C]/40 text-[#F7B52C] font-mono font-black flex items-center gap-1.5 animate-pulse">
                    ⚡ Cupos Limitados
                  </span>
                </div>
              </div>

              <div className="shrink-0 flex flex-col items-center sm:items-end justify-center gap-2">
                <a
                  href={`https://wa.me/${numeroWhatsappSede}?text=${encodeURIComponent(
                    `¡Hola Campeones Lima! Deseo reservar un cupo para la *Clase Modelo del ${formatearFechaCorta(eventoClaseSede.fecha)}* en la *Sede ${sede.nombre}*. ¿Cuáles son los horarios exactos por categoría?`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#F7B52C] to-[#ffc247] hover:from-[#ffc247] hover:to-[#F7B52C] text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2.5 shadow-xl shadow-[#F7B52C]/30 hover:shadow-[#F7B52C]/50 transition-all transform hover:-translate-y-0.5 active:scale-95 cursor-pointer text-center"
                >
                  <img src="/whatsapp.png" alt="WhatsApp" className="w-5 h-5 object-contain" />
                  <span>Inscribirme a la Clase ({formatearFechaCorta(eventoClaseSede.fecha)})</span>
                </a>
                <span className="text-[10px] text-slate-400 font-medium text-center sm:text-right">
                  Reserva inmediata vía WhatsApp oficial
                </span>
              </div>
            </div>
          </section>
        )}

        {/* HORARIOS Y TARIFAS */}
        <section className="border-2 border-[#F7B52C]/50 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl bg-[#071527]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F7B52C]/15 border border-[#F7B52C]/30 text-[#F7B52C] text-xs font-black uppercase tracking-wider mb-2">
                <Tag className="w-3.5 h-3.5" /> Temporada Oficial de Verano
              </div>
              <h2 className="text-2xl sm:text-4xl font-black uppercase italic tracking-tight text-white">
                Tarifas, Planes & Horarios
              </h2>
            </div>

            <div className="flex flex-col items-end gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFiltroDeporte('TODOS')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider border transition-colors cursor-pointer ${
                    filtroDeporte === 'TODOS'
                      ? 'bg-[#00B4A7] text-slate-950 border-[#00B4A7] shadow'
                      : 'bg-[#040914] text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  Todos ({horariosTodos.length})
                </button>

                {deportesDisponibles.map((dep, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setFiltroDeporte(dep)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider border transition-colors cursor-pointer ${
                      filtroDeporte === dep
                        ? 'bg-[#F7B52C] text-slate-950 border-[#F7B52C] shadow'
                        : 'bg-[#040914] text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    {dep}
                  </button>
                ))}
              </div>

              {/* Filtro por Turno */}
              <div className="flex flex-wrap items-center gap-2">
                {['TODOS', 'Mañana', 'Tarde/Noche'].map((turno) => (
                  <button
                    key={turno}
                    type="button"
                    onClick={() => setFiltroTurno(turno)}
                    className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-colors cursor-pointer flex items-center gap-1 ${
                      filtroTurno === turno
                        ? 'bg-white text-slate-950 border-white shadow'
                        : 'bg-transparent text-slate-400 border-slate-700 hover:text-white'
                    }`}
                  >
                    {turno === 'Mañana' && '☀️ '}
                    {turno === 'Tarde/Noche' && '🌙 '}
                    {turno === 'TODOS' ? 'Ambos Turnos' : turno}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {(promocionesDeEstaSede.length > 0 || flyersDeLaSede.length > 0) && (
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#F7B52C]/15 via-[#00B4A7]/15 to-[#040914] border border-[#F7B52C]/50 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
              <div className="flex items-center gap-3 text-left">
                <div className="p-3 rounded-2xl bg-[#F7B52C] text-slate-950 font-black shrink-0">
                  <Sparkles className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black uppercase text-white tracking-wide">
                    ¡Packs y Promociones Oficiales de la Sede!
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Consulta los packs y campañas vigentes disponibles para esta sede.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setModalPromosAbierto(true)}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#F7B52C] hover:bg-[#e6a524] text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-[#F7B52C]/25 transition-all transform hover:-translate-y-0.5 active:scale-95 shrink-0 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-slate-950" />
                <span>Ver Promociones de esta Sede</span>
              </button>
            </div>
          )}

          {/* MATRIZ DE HORARIOS */}
          <div className="space-y-4">
            {horariosFiltrados.map((t, idx) => {
              const esVoley = t.deporte?.toLowerCase().includes('voley') || t.deporte?.toLowerCase().includes('volei');
              const tieneX2 = precioValido(t.precio_x2) > 0;
              const tieneX2U = precioValido(t.precio_x2_u) > 0;
              // Modo Verano (paquetes): tarifas individuales y sin uniforme ocultas en web, pero preservadas en código y base de datos
              const mostrarTarifaRegular = false;
              const mostrarTarifaClase = false;
              const mostrarPromoX2SinUniforme = false;
              const tarjetasVisibles =
                (mostrarTarifaRegular ? 1 : 0) +
                (mostrarPromoX2SinUniforme && tieneX2 ? 1 : 0) +
                (tieneX2U ? 1 : 0);
              const gridColsClass =
                tarjetasVisibles >= 3
                  ? 'sm:grid-cols-3'
                  : tarjetasVisibles === 2
                    ? 'sm:grid-cols-2'
                    : '';

              return (
                <div 
                  key={idx} 
                  className="p-5 sm:p-6 rounded-2xl border-2 transition-all space-y-4 bg-[#040914] border-slate-800"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-700/50 pb-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                          esVoley ? 'bg-[#00B4A7]/20 text-[#00B4A7]' : 'bg-[#F7B52C]/20 text-[#F7B52C]'
                        }`}>
                          {t.deporte || 'Básquetbol'}
                        </span>
                        <strong className="text-base sm:text-lg text-white">{t.categoria}</strong>

                        {t.cupos_estado === 'agotado' ? (
                          <span className="text-[9px] font-mono font-black uppercase px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/40">
                            🔴 Cupos Agotados
                          </span>
                        ) : t.cupos_estado === 'pocos' ? (
                          <span className="text-[9px] font-mono font-black uppercase px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse">
                            🟡 Pocos Cupos
                          </span>
                        ) : null}
                      </div>
                      <p className="text-slate-400 text-xs font-medium">
                        🗓️ {t.dias} · ⏰ <span className="font-mono font-bold">{t.horaInicio} - {t.horaFin}</span>
                      </p>
                    </div>

                    {mostrarTarifaClase && precioValido(t.precio_clase) !== null && (
                      <div className="self-start sm:self-auto">
                        <span className="text-[10px] text-slate-400 block uppercase font-bold text-right">Clase:</span>
                        <span className="font-mono text-sm font-black text-[#00B4A7]">{mostrarPrecio(t.precio_clase)}</span>
                      </div>
                    )}
                  </div>

                  {/* MATRIZ DE PAQUETES Y PROMOCIONES */}
                  <div className={`grid grid-cols-1 ${gridColsClass} gap-2.5`}>
                    {/* 1 MES REGULAR (OCULTA EN MODO VERANO, PRESERVADA EN CÓDIGO Y BD) */}
                    {mostrarTarifaRegular && (
                      <div className="p-3.5 rounded-xl border text-center flex flex-col justify-between bg-[#071527] border-slate-800">
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase block">1 Mes Regular</span>
                          <span className="text-xl font-black font-mono text-white">{mostrarPrecio(t.precio_mes)}</span>
                        </div>
                        <a
                          href={suspendida ? undefined : crearLinkWsPromo(t, "Plan 1 Mes", t.precio_mes)}
                          aria-disabled={suspendida}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2.5 py-1.5 px-3 rounded-lg bg-[#00B4A7] text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#00c9ba] transition-colors"
                        >
                          <img src="/whatsapp.png" alt="WhatsApp" className="w-3.5 h-3.5 object-contain" />
                          Inscribirme
                        </a>
                      </div>
                    )}

                    {/* PROMO X2 (2 MESES SIN UNIFORME - OCULTA PERO PRESERVADA EN CÓDIGO) */}
                    {mostrarPromoX2SinUniforme && tieneX2 && (
                      <div className="relative p-3.5 rounded-xl border-2 border-[#F7B52C] text-center flex flex-col justify-between bg-[#071527] shadow-[0_0_15px_rgba(247,181,44,0.15)]">
                        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-[#F7B52C] text-slate-950 font-black text-[8px] uppercase tracking-wider px-2 py-0.5 rounded-full shadow">
                          ⭐ Más Elegido
                        </span>
                        <div>
                          <span className="text-[10px] font-bold text-[#F7B52C] uppercase block pt-0.5">Promo X2 (2 Meses)</span>
                          <span className="text-xl font-black font-mono text-[#F7B52C]">{mostrarPrecio(t.precio_x2)}</span>
                        </div>
                        <a
                          href={suspendida ? undefined : crearLinkWsPromo(t, "Promo X2", t.precio_x2)}
                          aria-disabled={suspendida}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2.5 py-1.5 px-3 rounded-lg bg-[#F7B52C] text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 hover:bg-[#ffc247] transition-all shadow-[0_0_12px_rgba(247,181,44,0.3)]"
                        >
                          <img src="/whatsapp.png" alt="WhatsApp" className="w-3.5 h-3.5 object-contain" />
                          Elegir X2
                        </a>
                      </div>
                    )}

                    {/* PROMO 2 MESES + UNIFORME */}
                    {tieneX2U && (
                      <div className="relative p-3.5 rounded-xl border-2 border-[#F7B52C] text-center flex flex-col justify-between bg-[#071527] shadow-[0_0_15px_rgba(247,181,44,0.15)]">
                        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-[#F7B52C] text-slate-950 font-black text-[8px] uppercase tracking-wider px-2 py-0.5 rounded-full shadow">
                          ⭐ Más Elegido
                        </span>
                        <div>
                          <span className="text-[10px] font-bold text-[#F7B52C] uppercase block pt-0.5">Promo 2 Meses + Uniforme</span>
                          <span className="text-xl font-black font-mono text-[#F7B52C]">{mostrarPrecio(t.precio_x2_u)}</span>
                        </div>
                        <a
                          href={suspendida ? undefined : crearLinkWsPromo(t, "Promo 2 Meses + Uniforme", t.precio_x2_u)}
                          aria-disabled={suspendida}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2.5 py-1.5 px-3 rounded-lg bg-[#F7B52C] text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 hover:bg-[#ffc247] transition-all shadow-[0_0_12px_rgba(247,181,44,0.3)]"
                        >
                          <img src="/whatsapp.png" alt="WhatsApp" className="w-3.5 h-3.5 object-contain" />
                          Elegir 2 Meses + Uniforme
                        </a>
                      </div>
                    )}

                    {/* FALLBACK SI UN TURNO NO TIENE PAQUETE CONFIGURADO */}
                    {tarjetasVisibles === 0 && (
                      <div className="p-3.5 rounded-xl border text-center flex flex-col justify-between bg-[#071527] border-slate-800">
                        <div>
                          <span className="text-[10px] font-bold text-[#F7B52C] uppercase block">Paquete de Verano</span>
                          <span className="text-sm font-bold text-slate-300 block mt-1">Consultar promoción disponible</span>
                        </div>
                        <a
                          href={suspendida ? undefined : crearLinkWsPromo(t, "Paquete de Verano")}
                          aria-disabled={suspendida}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2.5 py-1.5 px-3 rounded-lg bg-[#F7B52C] text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 hover:bg-[#ffc247] transition-all shadow-[0_0_12px_rgba(247,181,44,0.3)]"
                        >
                          <img src="/whatsapp.png" alt="WhatsApp" className="w-3.5 h-3.5 object-contain" />
                          Consultar Paquete
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}