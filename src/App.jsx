import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { InstagramEmbed, TikTokEmbed, FacebookEmbed, YouTubeEmbed } from 'react-social-media-embed';
import { 
  ShieldCheck, 
  MapPin, 
  Sparkles, 
  ArrowRight, 
  Users, 
  Award, 
  MessageCircle, 
  Check, 
  Loader2, 
  Ticket, 
  Zap, 
  Play, 
  ExternalLink, 
  RotateCcw, 
  X, 
  AlertTriangle,
  ChevronDown 
} from 'lucide-react';

import NotificacionPromo from './NotificacionPromo';
import Navbar from './Navbar';
import Footer from './Footer';
import ModalFrame from './ModalFrame';
const Sedes = lazy(() => import('./Sedes'));
const SedeDetalle = lazy(() => import('./SedeDetalle'));
const Nosotros = lazy(() => import('./Nosotros'));
const Tienda = lazy(() => import('./Tienda'));
const TrabajaConNosotros = lazy(() => import('./TrabajaConNosotros'));
const Eventos = lazy(() => import('./Eventos'));
const Admin = lazy(() => import('./Admin'));
const Terminos = lazy(() => import('./Terminos'));
const NoEncontrado = lazy(() => import('./NoEncontrado'));
import { precioValido, mostrarPrecio, promocionVigente, estaSuspendida, esClaseModeloVigente, formatearFechaCorta, fechaLima, obtenerIconoDeporte } from './domain';
import { ThemeProvider, useTheme } from './ThemeContext';
import { ToastProvider } from './ToastContext';
import { useToast } from './toast';
import { supabase } from './supabase';
import { useConfiguracionClaves, useSedes, useWhatsAppGlobal } from './queries';

const CLAVES_INICIO = [
  'banner_hero_inicio',
  'banner_sedes',
  'banner_inicio',
  'banner_posiciones',
  'inicio_disciplinas',
  'tarjetas_disciplina',
  'disciplinas_inicio',
  'disciplinas',
  'redes_sociales',
  'inicio_videos',
  'videos_testimonios',
  'videos_inicio',
  'videos_shorts',
  'videos',
  'precios_clase_modelo',
  'categorias_edades',
  'promociones_vigentes',
  'clases_modelo_sedes'
];

function obtenerIdYouTube(url) {
  if (!url || typeof url !== 'string') return '';
  if (url.includes('shorts/')) {
    const segmento = url.split('shorts/').pop().split('?').shift();
    return segmento ? segmento.substring(0, 11) : '';
  }
  if (url.includes('watch?v=')) {
    const segmento = url.split('watch?v=').pop().split('&').shift();
    return segmento ? segmento.substring(0, 11) : '';
  }
  if (url.includes('youtu.be/')) {
    const segmento = url.split('youtu.be/').pop().split('?').shift();
    return segmento ? segmento.substring(0, 11) : '';
  }
  if (url.includes('embed/')) {
    const segmento = url.split('embed/').pop().split('?').shift();
    return segmento ? segmento.substring(0, 11) : '';
  }
  return '';
}

function obtenerEmbedVideo(url) {
  if (!url || typeof url !== 'string') return null;

  const idYt = obtenerIdYouTube(url);
  if (idYt && idYt.length === 11) {
    return {
      tipo: 'youtube',
      id: idYt,
      embedUrl: `https://www.youtube.com/embed/${idYt}?autoplay=1&mute=1&loop=1&playlist=${idYt}&playsinline=1&rel=0&modestbranding=1&enablejsapi=1&wmode=transparent`
    };
  }

  if (url.match(/\.(mp4|webm|mov)(\?.*)?$/i)) {
    return {
      tipo: 'video_directo',
      embedUrl: url
    };
  }

  return null;
}

function VideoCard({ video }) {
  const [mostrarEmbed, setMostrarEmbed] = useState(false);
  
  const urlReal = typeof video === 'string' ? video : (video.enlace || video.url || video.link || "");
  const embedInfo = obtenerEmbedVideo(urlReal);
  const tituloReal = (typeof video === 'object' && (video.titulo || video.title)) || "Video Oficial";
  const redReal = (typeof video === 'object' && video.red) || "Video";
  const usuarioReal = (typeof video === 'object' && video.usuario) || "@campeoneslima_";

  const urlMin = urlReal.toLowerCase();
  const isInstagram = urlMin.includes('instagram.com');
  const isTikTok = urlMin.includes('tiktok.com');
  const isFacebook = urlMin.includes('facebook.com') || urlMin.includes('fb.watch');
  const usaEmbedLibrary = isInstagram || isTikTok || isFacebook;

  return (
    <div className={`w-full max-w-[320px] rounded-3xl overflow-hidden border-2 border-slate-800 bg-[#071527] shadow-2xl relative z-0 flex flex-col justify-between group transition-all duration-300 ${mostrarEmbed && usaEmbedLibrary ? '' : 'aspect-[9/16]'}`}>
      {embedInfo ? (
        embedInfo.tipo === 'youtube' ? (
          <div className="relative w-full h-full bg-black">
            <iframe
              src={embedInfo.embedUrl}
              title={tituloReal}
              className="w-full h-full border-0 rounded-3xl"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="relative w-full h-full bg-black">
            <video
              src={embedInfo.embedUrl}
              autoPlay
              muted
              loop
              playsInline
              controls
              className="w-full h-full object-cover rounded-3xl"
            />
          </div>
        )
      ) : mostrarEmbed && usaEmbedLibrary ? (
        <div className="w-full bg-white flex items-center justify-center p-2">
          {isInstagram && <InstagramEmbed url={urlReal} width="100%" />}
          {isTikTok && <TikTokEmbed url={urlReal} width="100%" />}
          {isFacebook && <FacebookEmbed url={urlReal} width="100%" />}
        </div>
      ) : (
        <div className="p-6 flex flex-col justify-between h-full text-center bg-gradient-to-b from-[#0A233D] via-[#071527] to-[#040914] relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#00B4A7]/10 rounded-full blur-2xl pointer-events-none" />
          
          <div className="flex justify-between items-center z-10">
            <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-[#00B4A7] text-slate-950 font-bold">
              {redReal}
            </span>
            <span className="text-[10px] font-mono text-[#F7B52C] font-bold">{usuarioReal}</span>
          </div>

          <div className="space-y-4 my-auto z-10">
            <button
              onClick={() => usaEmbedLibrary ? setMostrarEmbed(true) : window.open(urlReal, '_blank')}
              className="w-16 h-16 mx-auto rounded-full bg-gradient-to-tr from-[#F7B52C] to-[#e6a524] text-slate-950 flex items-center justify-center shadow-xl shadow-[#F7B52C]/20 hover:scale-110 transition-transform cursor-pointer"
            >
              <Play className="w-8 h-8 fill-current ml-1" />
            </button>
            <h3 className="text-base font-black text-white leading-snug px-2">
              {tituloReal}
            </h3>
          </div>

          <button
            onClick={() => usaEmbedLibrary ? setMostrarEmbed(true) : window.open(urlReal, '_blank')}
            className="w-full py-3 rounded-xl bg-[#F7B52C] hover:bg-[#ffc247] text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all z-10 cursor-pointer active:scale-95"
          >
            <span>Ver en {redReal}</span>
            <ExternalLink className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

function PaginaInicio() {
  const { esOscuro = true } = useTheme();
  const { mostrarToast } = useToast();
  const WHATSAPP_PHONE = useWhatsAppGlobal();

  const { data: sedes = [], isLoading: cargandoSedes, isError: errorSedes } = useSedes();
  const { data: configMap = {}, isLoading: cargandoConfig, isError: errorConfig } = useConfiguracionClaves(CLAVES_INICIO);

  const cargandoDatos = cargandoSedes || cargandoConfig;
  const errorConsulta = (errorSedes || errorConfig) ? "No pudimos cargar las sedes y tarifas. Recarga la página para intentar nuevamente." : '';

  const [fotoActivaIdx, setFotoActivaIdx] = useState(0);
  const [mostrarModalFlyer, setMostrarModalFlyer] = useState(false);

  // Estados del formulario
  const [errorFormulario, setErrorFormulario] = useState('');
  const [formNombre, setFormNombre] = useState('');
  const [formTelefono, setFormTelefono] = useState('');
  const [formSede, setFormSede] = useState('');
  const [formDeporte, setFormDeporte] = useState('');
  const [formEdad, setFormEdad] = useState('');
  const [enviandoForm, setEnviandoForm] = useState(false);
  const [formEnviadoExito, setFormEnviadoExito] = useState(false);

  // Derivación de datos desde la caché
  const bannerPosiciones = configMap.banner_posiciones || {};
  let heroFotos = [];
  const bannerGuardado = configMap.banner_hero_inicio || configMap.banner_sedes || configMap.banner_inicio;
  if (Array.isArray(bannerGuardado) && bannerGuardado.length > 0) {
    heroFotos = bannerGuardado;
  } else if (sedes.length > 0) {
    const todasLasCanchas = [];
    sedes.forEach(s => {
      const fotos = Array.isArray(s.imagenes) && s.imagenes.length > 0 ? s.imagenes : [s.foto_principal].filter(Boolean);
      fotos.forEach(f => todasLasCanchas.push(f));
    });
    if (todasLasCanchas.length > 0) heroFotos = todasLasCanchas;
  }

  const disciplinas = configMap.inicio_disciplinas || configMap.tarjetas_disciplina || configMap.disciplinas_inicio || configMap.disciplinas || [];
  
  let videosAdmin = [];
  const videosGuardados = configMap.inicio_videos || configMap.videos_testimonios || configMap.videos_inicio || configMap.videos_shorts || configMap.videos;
  if (videosGuardados) {
    if (Array.isArray(videosGuardados)) videosAdmin = videosGuardados;
    else if (typeof videosGuardados === 'string') videosAdmin = [{ id: 1, enlace: videosGuardados, url: videosGuardados, titulo: 'Video Oficial' }];
    else if (typeof videosGuardados === 'object') videosAdmin = [videosGuardados];
  }

  const preciosClaseModelo = (configMap.precios_clase_modelo && typeof configMap.precios_clase_modelo === 'object') ? configMap.precios_clase_modelo : {};
  const categoriasEdades = Array.isArray(configMap.categorias_edades) ? configMap.categorias_edades : [];
  const clasesModeloSedes = (configMap.clases_modelo_sedes && typeof configMap.clases_modelo_sedes === 'object') ? configMap.clases_modelo_sedes : {};
  
  // Buscar si hay alguna clase modelo vigente en alguna sede
  const eventoClaseVigenteInicio = useMemo(() => {
    const hoy = fechaLima();
    for (const [nombreSede, evento] of Object.entries(clasesModeloSedes)) {
      if (esClaseModeloVigente(evento, hoy)) {
        const sedeObj = sedes.find(s => s.nombre.toLowerCase().trim() === nombreSede.toLowerCase().trim());
        return { ...evento, nombreSede, sedeObj };
      }
    }
    return null;
  }, [clasesModeloSedes, sedes]);

  // Talleres y disciplinas adicionales extraídos directamente desde la base de datos (horarios de todas las sedes)
  const talleresAdicionalesBD = useMemo(() => {
    const mapaTalleres = new Map();
    sedes.forEach(s => {
      (s.horarios || []).forEach(h => {
        const dep = (h.deporte || '').trim();
        if (!dep) return;
        // Evitamos duplicar básquetbol y voleibol principales si ya tienen tarjeta
        const esBasquetOVoley = ['básquet', 'basquet', 'básquetbol', 'basquetbol', 'vóley', 'voley', 'voleibol'].includes(dep.toLowerCase().trim());
        if (esBasquetOVoley) return;

        if (!mapaTalleres.has(dep)) {
          mapaTalleres.set(dep, {
            nombre: dep,
            icono: obtenerIconoDeporte(dep),
            sedes: new Set([s.nombre]),
            categoria: h.categoria || '',
            dias: h.dias || ''
          });
        } else {
          mapaTalleres.get(dep).sedes.add(s.nombre);
        }
      });
    });

    return Array.from(mapaTalleres.values()).map(t => ({
      ...t,
      sedes: Array.from(t.sedes)
    })).sort((a, b) => b.sedes.length - a.sedes.length);
  }, [sedes]);
  
  let promocionActiva = null;
  if (Array.isArray(configMap.promociones_vigentes) && configMap.promociones_vigentes.length > 0) {
    promocionActiva = configMap.promociones_vigentes.find(p => promocionVigente(p)) || null;
  }

  useEffect(() => {
    if (heroFotos.length <= 1) return;
    const timer = setInterval(() => {
      setFotoActivaIdx(prev => (prev + 1) % heroFotos.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [heroFotos.length]);

  const sedeSeleccionada = sedes.find(s => s.nombre === formSede);
  const sedeSuspendida = estaSuspendida(sedeSeleccionada);
  
  const precioClaseSede = formSede ? precioValido(preciosClaseModelo[formSede]) : null;
  const tarifaClase = !formSede 
    ? null
    : precioClaseSede === null 
      ? 'Por consultar' 
      : precioClaseSede === 0 
        ? 'Gratis' 
        : mostrarPrecio(precioClaseSede);
  const esClaseGratis = precioClaseSede === 0;

  const mensajeWsPase = `¡Hola Campeones Lima! Deseo coordinar mi *Clase Modelo* desde la web oficial:%0A%0A` +
    `👤 *Alumno:* ${encodeURIComponent(formNombre)}%0A` +
    `🏆 *Deporte:* ${encodeURIComponent(formDeporte || 'Por definir')}%0A` +
    `📍 *Sede / Horario:* ${encodeURIComponent(formSede || 'Por coordinar')}%0A` +
    `🎂 *Categoría:* ${encodeURIComponent(formEdad || 'Por definir')}%0A` +
    (tarifaClase ? `💰 *Tarifa:* ${tarifaClase}%0A` : '') +
    `📱 *WhatsApp:* ${encodeURIComponent(formTelefono)}%0A%0A` +
    `¿Cuáles son las fechas y horarios disponibles?`;

  const handleEnviarPaseCancha = async (e) => {
    e.preventDefault();
    if (!formNombre.trim() || !formTelefono.trim()) {
      setErrorFormulario("Por favor ingresa tu nombre y número de WhatsApp.");
      return mostrarToast("Ingresa tu nombre y WhatsApp.", "error");
    }
    if (!formDeporte) {
      setErrorFormulario("Por favor, escoge tu deporte.");
      return mostrarToast("Por favor, escoge tu deporte.", "error");
    }
    if (!formSede) {
      setErrorFormulario("Por favor, escoge tu sede.");
      return mostrarToast("Por favor, escoge tu sede.", "error");
    }
    if (!formEdad) {
      setErrorFormulario("Por favor, escoge tu categoría de edad.");
      return mostrarToast("Por favor, escoge tu categoría.", "error");
    }

    if (cargandoDatos || errorConsulta || sedeSuspendida) return;
    if (!/^\+?[0-9 ()-]{9,20}$/.test(formTelefono.trim())) return setErrorFormulario('Ingresa un teléfono válido.');
    if (formNombre.trim().length < 2) return setErrorFormulario('Ingresa tu nombre completo.');
    setEnviandoForm(true);
    setErrorFormulario('');
    try {
      const { error } = await supabase.from('prospectos').insert([{
        nombre_alumno: formNombre.trim(),
        telefono_apoderado: formTelefono.trim(),
        sede: formSede || 'Por Coordinar',
        disciplina: formDeporte,
        edad: formEdad || '',
        estado: 'Pendiente',
        notas: 'Clase Modelo' + (tarifaClase ? ': ' + tarifaClase : ''),
      }]);
      if (error) throw error;
      setFormEnviadoExito(true);
    } catch (error) {
      console.error(error);
      setErrorFormulario('No pudimos registrar tu solicitud. Tus datos siguen aquí; vuelve a intentarlo.');
    } finally { 
      setEnviandoForm(false); 
    }
  };

  const handleOtraReserva = () => {
    setFormNombre('');
    setFormTelefono('');
    setFormDeporte('');
    setFormSede('');
    setFormEdad('');
    setFormEnviadoExito(false);
  };

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 relative overflow-hidden ${
      esOscuro ? 'bg-[#040813] text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      
      <Navbar />
      {errorConsulta && <p role="alert" className="mt-24 p-4 bg-red-950 text-red-200">{errorConsulta}</p>}

      {mostrarModalFlyer && promocionActiva && (
        <ModalFrame
          onClose={() => setMostrarModalFlyer(false)}
          label={promocionActiva.titulo || 'Promoción vigente'}
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in"
        >
          <div className="fixed inset-0" onClick={() => setMostrarModalFlyer(false)} aria-hidden="true" />
          <div className="relative z-10 max-w-lg w-full bg-[#071527] border-2 border-[#F7B52C] rounded-3xl overflow-hidden shadow-2xl p-5 sm:p-6 text-center space-y-4 max-h-[92vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setMostrarModalFlyer(false)}
              className="absolute top-4 right-4 bg-slate-900/90 hover:bg-red-600 text-white rounded-full p-2 text-xs font-bold transition-colors cursor-pointer z-20 shadow-md"
            >
              <X className="w-4 h-4" />
            </button>

            {promocionActiva.flyer_url ? (
              <div className="rounded-2xl overflow-hidden max-h-[55vh] bg-black shadow-inner flex items-center justify-center">
                <img loading="lazy" src={promocionActiva.flyer_url} 
                  alt={promocionActiva.titulo} 
                  className="w-full h-full object-contain max-h-[55vh]"
                />
              </div>
            ) : (
              <div className="p-8 bg-[#040914] rounded-2xl border border-slate-800 space-y-2">
                <Sparkles className="w-12 h-12 text-[#F7B52C] mx-auto" />
                <h3 className="text-xl font-black text-white">{promocionActiva.titulo}</h3>
                <p className="text-xs text-slate-300">{promocionActiva.descripcion}</p>
                <span className="inline-block font-mono font-black text-lg text-[#00B4A7] bg-[#00B4A7]/10 px-4 py-1.5 rounded-xl mt-2">
                  {promocionActiva.valor_beneficio}
                </span>
              </div>
            )}

            <div className="space-y-1.5 text-center">
              <h3 className="text-lg font-black text-white">{promocionActiva.titulo}</h3>
              {promocionActiva.descripcion && (
                <p className="text-xs text-slate-300 px-2 leading-relaxed">{promocionActiva.descripcion}</p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
              <a
                href={`https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
                  `¡Hola Campeones Lima! Deseo reclamar la promoción: *${promocionActiva.titulo}* (${promocionActiva.valor_beneficio}). ¿Me brindan más información?`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="w-full sm:w-auto px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 shadow-lg"
              >
                <MessageCircle className="w-4 h-4 fill-slate-950" />
                <span>Reclamar por WhatsApp</span>
              </a>

              <a
                href="#ticket-cancha"
                onClick={() => setMostrarModalFlyer(false)}
                className="w-full sm:w-auto px-6 py-3 bg-[#F7B52C] hover:bg-[#e6a524] text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 shadow-lg"
              >
                <Ticket className="w-4 h-4 text-slate-950" />
                <span>Reservar Pase Cancha</span>
              </a>
            </div>
          </div>
        </ModalFrame>
      )}

      {/* HERO */}
      <header className="relative min-h-[calc(100vh)] flex items-center overflow-hidden z-10 pt-32 sm:pt-36 lg:pt-40 pb-28">
        
        {heroFotos.length > 0 && (
          <div className="absolute inset-0 z-0 overflow-hidden select-none pointer-events-none">
            {heroFotos.map((fotoItem, idx) => {
              const fotoUrl = typeof fotoItem === 'string' 
                ? fotoItem 
                : (fotoItem?.url || fotoItem?.imagen || fotoItem?.foto || fotoItem?.src || "");

              if (!fotoUrl) return null;

              const pos = (typeof bannerPosiciones === 'object' && bannerPosiciones !== null)
                ? (bannerPosiciones[idx] ?? bannerPosiciones[String(idx)] ?? bannerPosiciones[fotoUrl])
                : null;

              const posX = typeof pos === 'object' && pos !== null 
                ? (pos.x !== undefined && pos.x !== null && Number.isFinite(Number(pos.x)) ? Number(pos.x) : 50)
                : 50;
              const posY = typeof pos === 'object' && pos !== null 
                ? (pos.y !== undefined && pos.y !== null && Number.isFinite(Number(pos.y)) ? Number(pos.y) : 50)
                : (pos !== undefined && pos !== null && Number.isFinite(Number(pos)) ? Number(pos) : 50);

              return (
                <div
                  key={idx}
                  className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                    idx === fotoActivaIdx ? 'opacity-95 lg:opacity-100 scale-100' : 'opacity-0 scale-100'
                  }`}
                  style={{
                    backgroundImage: `url("${fotoUrl}")`,
                    backgroundSize: 'cover',
                    backgroundPosition: `${posX}% ${posY}%`,
                    filter: 'contrast(1.1) saturate(1.18) brightness(0.96)',
                    transitionProperty: 'opacity, transform',
                    transitionDuration: '1400ms'
                  }}
                />
              );
            })}

            <div className="absolute inset-0 bg-gradient-to-r from-[#040813] via-[#040813]/90 lg:via-[#040813]/60 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#040813] via-transparent to-black/40" />

            {/* Resplandor focal deportivo (Efecto Reflector de Estadio) */}
            <div className="absolute -left-20 top-1/4 w-[450px] h-[450px] bg-[#F7B52C]/10 rounded-full blur-[130px] pointer-events-none" />
            <div className="absolute left-1/4 top-12 w-96 h-96 bg-[#00B4A7]/10 rounded-full blur-[110px] pointer-events-none" />
          </div>
        )}

        <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 relative z-10">
          <div className="max-w-xl sm:max-w-2xl lg:max-w-3xl xl:max-w-4xl space-y-5 text-left">

            <div className="space-y-1">
              <span className="block text-2xl sm:text-3xl lg:text-4xl font-black uppercase tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-slate-300 drop-shadow-md">
                FORMAMOS
              </span>
              <h1 className="text-4xl sm:text-6xl lg:text-7xl xl:text-8xl font-black uppercase italic tracking-tighter text-[#F7B52C] leading-none drop-shadow-[0_4px_30px_rgba(247,181,44,0.45)]">
                LÍDERES EN LA CANCHA
              </h1>
              <span className="block text-2xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-slate-300 drop-shadow-md pt-1">
                PARA TRIUNFAR EN LA VIDA
              </span>
            </div>

            <p className="text-xs sm:text-base text-slate-200 font-medium max-w-lg lg:max-w-xl leading-relaxed drop-shadow-md border-l-2 border-slate-700/80 pl-3">
              Academia deportiva de <strong className="text-[#F7B52C]">básquetbol</strong> y <strong className="text-[#00B4A7]">voleibol</strong> en coliseos techados de Lima. Formación física, técnica y valores competitivos desde los 6 años.
            </p>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 pt-1">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#071527]/90 border border-[#00B4A7]/40 text-[11px] font-bold text-white shadow-lg backdrop-blur-md hover:border-[#00B4A7] transition-all">
                <span className="w-5 h-5 rounded-lg bg-[#00B4A7]/20 flex items-center justify-center">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00B4A7]" />
                </span>
                <span>Coliseos 100% Techados</span>
              </span>
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#071527]/90 border border-[#F7B52C]/40 text-[11px] font-bold text-white shadow-lg backdrop-blur-md hover:border-[#F7B52C] transition-all">
                <span className="w-5 h-5 rounded-lg bg-[#F7B52C]/20 flex items-center justify-center">
                  <Award className="w-3.5 h-3.5 text-[#F7B52C]" />
                </span>
                <span>Entrenadores Certificados</span>
              </span>
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#071527]/90 border border-cyan-500/40 text-[11px] font-bold text-white shadow-lg backdrop-blur-md hover:border-cyan-400 transition-all">
                <span className="w-5 h-5 rounded-lg bg-cyan-500/20 flex items-center justify-center">
                  <Users className="w-3.5 h-3.5 text-cyan-400" />
                </span>
                <span>Formación por Edades</span>
              </span>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <a
                href="#ticket-cancha"
                className="px-7 py-3.5 rounded-xl bg-[#F7B52C] hover:bg-[#ffc247] text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(247,181,44,0.4)] hover:shadow-[0_0_35px_rgba(247,181,44,0.6)] transition-all transform hover:-translate-y-0.5 active:scale-95 cursor-pointer text-center"
              >
                <Ticket className="w-4 h-4 text-slate-950 shrink-0" />
                <span>Reclama tu clase de prueba</span>
              </a>

              <Link
                to="/sedes"
                className="px-6 py-3.5 rounded-xl bg-[#0a1122]/90 hover:bg-[#0e1830] border border-slate-700 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg backdrop-blur-md hover:border-[#00B4A7] text-center"
              >
                <MapPin className="w-4 h-4 text-[#00B4A7]" />
                <span>Conocer Nuestras Sedes</span>
              </Link>
            </div>

            {heroFotos.length > 1 && (
              <div className="pt-2 flex items-center gap-1.5">
                {heroFotos.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setFotoActivaIdx(i)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      i === fotoActivaIdx ? 'w-8 bg-[#F7B52C] shadow' : 'w-2.5 bg-white/40 hover:bg-white/70'
                    }`}
                    aria-label={`Ver foto ${i + 1}`}
                  />
                ))}
              </div>
            )}

          </div>
        </div>
      </header>

      {/* SCOREBOARD */}
      <section className="border-y border-slate-800/80 bg-gradient-to-b from-[#070e1c] to-[#040813] py-6 relative z-10 shadow-2xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/5 border border-white/10 text-[9px] font-mono font-black uppercase tracking-widest text-slate-300">
              ⚡ TABLERO OFICIAL · TRAYECTORIA Y RESULTADOS
            </span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 text-center">
            <div className="p-4 sm:p-5 rounded-2xl bg-[#040813]/90 border border-slate-800/90 hover:border-[#F7B52C]/50 shadow-xl transition-all group">
              <p className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#F7B52C] font-mono tracking-tight drop-shadow-[0_0_12px_rgba(247,181,44,0.55)] group-hover:scale-105 transition-transform">+11 Años</p>
              <p className="text-[10px] sm:text-[11px] text-slate-400 font-black uppercase tracking-wider mt-1">De Experiencia Oficial</p>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#040813]/90 border border-slate-800/90 hover:border-[#00B4A7]/50 shadow-xl transition-all group">
              <p className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#00B4A7] font-mono tracking-tight drop-shadow-[0_0_12px_rgba(0,180,167,0.55)] group-hover:scale-105 transition-transform">+4,000</p>
              <p className="text-[10px] sm:text-[11px] text-slate-400 font-black uppercase tracking-wider mt-1">Atletas Formados</p>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#040813]/90 border border-slate-800/90 hover:border-cyan-400/50 shadow-xl transition-all group">
              <p className="text-2xl sm:text-3xl lg:text-4xl font-black text-cyan-400 font-mono tracking-tight drop-shadow-[0_0_12px_rgba(34,211,238,0.55)] group-hover:scale-105 transition-transform">+6,766</p>
              <p className="text-[10px] sm:text-[11px] text-slate-400 font-black uppercase tracking-wider mt-1">Comunidad en Redes</p>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#040813]/90 border border-slate-800/90 hover:border-white/40 shadow-xl transition-all group">
              <p className="text-2xl sm:text-3xl lg:text-4xl font-black text-white font-mono tracking-tight drop-shadow-[0_0_10px_rgba(255,255,255,0.4)] group-hover:scale-105 transition-transform">8 Sedes</p>
              <p className="text-[10px] sm:text-[11px] text-slate-400 font-black uppercase tracking-wider mt-1">Coliseos Techados</p>
            </div>
          </div>
        </div>
      </section>

      {/* BANNER DESTACADO: CLASE MODELO O NUEVA SEDE */}
      {eventoClaseVigenteInicio ? (
        <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-4">
          <div className="relative rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-[#071527] via-[#091f38] to-[#071527] border-2 border-[#F7B52C] shadow-[0_0_40px_rgba(247,181,44,0.3)] overflow-hidden">
            <div className="absolute top-0 right-0 w-72 h-72 bg-[#F7B52C]/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-72 h-72 bg-[#00B4A7]/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
              <div className="space-y-3 text-left">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7B52C] text-slate-950 font-black text-[11px] uppercase tracking-wider shadow">
                    <Sparkles className="w-3.5 h-3.5 fill-slate-950" />
                    <span>{eventoClaseVigenteInicio.titulo || '¡Clase Modelo Gratuita!'}</span>
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#00B4A7]/15 border border-[#00B4A7]/40 text-[#00B4A7] font-bold text-[11px] uppercase tracking-wider">
                    Coliseo Techado
                  </span>
                  <span className="px-3 py-1 rounded-full bg-red-500/20 border border-red-500/40 text-red-300 font-bold text-[11px] uppercase tracking-wider animate-pulse">
                    🔥 {formatearFechaCorta(eventoClaseVigenteInicio.fecha)}
                  </span>
                </div>

                <h2 className="text-2xl sm:text-4xl font-black uppercase italic tracking-tight text-white leading-tight">
                  {eventoClaseVigenteInicio.nombreSede}
                </h2>

                <p className="text-xs sm:text-sm text-slate-200 max-w-2xl leading-relaxed">
                  {eventoClaseVigenteInicio.descripcion || `¡Participa en nuestra Clase Modelo especial de ${(eventoClaseVigenteInicio.disciplinas || ['Básquetbol', 'Voleibol']).join(' y ')} en ${eventoClaseVigenteInicio.nombreSede}! Fecha: ${eventoClaseVigenteInicio.fecha}.`}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col items-stretch lg:items-end justify-center gap-3 shrink-0">
                <a
                  href={`https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
                    `¡Hola Campeones Lima! Deseo reservar mi cupo para la *Clase Modelo del ${formatearFechaCorta(eventoClaseVigenteInicio.fecha)}* en la *${eventoClaseVigenteInicio.nombreSede}*. ¿Cuáles son los horarios disponibles?`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-6 py-3.5 rounded-xl bg-[#F7B52C] hover:bg-[#ffc247] text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(247,181,44,0.4)] transition-all transform hover:-translate-y-0.5 active:scale-95 cursor-pointer text-center"
                >
                  <img src="/whatsapp.png" alt="WhatsApp" className="w-4 h-4 object-contain" />
                  <span>Reservar Cupo ({formatearFechaCorta(eventoClaseVigenteInicio.fecha)})</span>
                </a>

                {eventoClaseVigenteInicio.sedeObj?.id && (
                  <Link
                    to={`/sedes/${eventoClaseVigenteInicio.sedeObj.id}`}
                    className="px-6 py-3 rounded-xl bg-[#040914] hover:bg-slate-800 border border-slate-700 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer text-center"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#00B4A7]" />
                    <span>Ver Sede</span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-4">
          <div className="relative rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-[#071527] via-[#091f38] to-[#071527] border-2 border-[#F7B52C] shadow-[0_0_40px_rgba(247,181,44,0.3)] overflow-hidden">
            <div className="absolute top-0 right-0 w-72 h-72 bg-[#F7B52C]/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-72 h-72 bg-[#00B4A7]/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
              <div className="space-y-3 text-left">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7B52C] text-slate-950 font-black text-[11px] uppercase tracking-wider shadow">
                    <Sparkles className="w-3.5 h-3.5 fill-slate-950" />
                    <span>¡Nueva Sede en San Miguel!</span>
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#00B4A7]/15 border border-[#00B4A7]/40 text-[#00B4A7] font-bold text-[11px] uppercase tracking-wider">
                    Coliseo Techado
                  </span>
                </div>

                <h2 className="text-2xl sm:text-4xl font-black uppercase italic tracking-tight text-white leading-tight">
                  Sede Colegio Buenas Nuevas
                </h2>

                <p className="text-xs sm:text-sm text-slate-200 max-w-2xl leading-relaxed">
                  ¡Abrimos las puertas de nuestra nueva sede en <strong>San Miguel</strong> (Prolongación Jr. Cuzco 165)! Entrenamientos formativos de Básquetbol y Voleibol para todas las edades.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col items-stretch lg:items-end justify-center gap-3 shrink-0">
                <a
                  href={`https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
                    '¡Hola Campeones Lima! Deseo información sobre horarios y tarifas en la nueva *Sede Colegio Buenas Nuevas* (San Miguel).'
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-6 py-3.5 rounded-xl bg-[#F7B52C] hover:bg-[#ffc247] text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(247,181,44,0.4)] transition-all transform hover:-translate-y-0.5 active:scale-95 cursor-pointer text-center"
                >
                  <img src="/whatsapp.png" alt="WhatsApp" className="w-4 h-4 object-contain" />
                  <span>Consultar por WhatsApp</span>
                </a>

                <Link
                  to="/sedes/76d241b6-368e-4bc5-8c5e-19a61d7368bc"
                  className="px-6 py-3 rounded-xl bg-[#040914] hover:bg-slate-800 border border-slate-700 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer text-center"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#00B4A7]" />
                  <span>Ver Sede Buenas Nuevas</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* DISCIPLINAS FORMATIVAS */}
      {disciplinas.length > 0 && (
        <section className="py-16 sm:py-24 max-w-6xl mx-auto px-4 sm:px-6 space-y-12 relative z-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-black uppercase tracking-widest text-[#00B4A7] bg-[#00B4A7]/10 px-3.5 py-1 rounded-full border border-[#00B4A7]/30">
              Disciplinas Formativas
            </span>
            <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white italic">
              Nuestras Disciplinas Oficiales
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-8 items-stretch">
            {disciplinas.map((disc, idx) => {
              const tituloReal = disc.nombre || disc.titulo || `Disciplina ${idx + 1}`;
              const descReal = disc.descripcion || "";
              const fotoReal = disc.foto || disc.imagen || "";
              const posY = Number(disc.posicionY ?? 50);
              const posX = Number(disc.posicionX ?? 50);
              const esVoley = tituloReal.toLowerCase().includes('voley');
              const inactiva = disc.activa === false;

              return (
                <div 
                  key={idx} 
                  className={`rounded-3xl bg-[#071527] border-2 ${
                    inactiva ? 'border-slate-800 opacity-90' : esVoley ? 'border-[#00B4A7]/40 hover:border-[#00B4A7]' : 'border-[#F7B52C]/40 hover:border-[#F7B52C]'
                  } overflow-hidden shadow-2xl transition-all duration-300 flex flex-col justify-between group ${inactiva ? '' : 'hover:-translate-y-1'}`}
                >
                  <div>
                    <div className="relative aspect-[16/10] overflow-hidden bg-slate-950">
                      {fotoReal ? (
                        <img loading="lazy" src={fotoReal} 
                          alt={tituloReal} 
                          className={`w-full h-full object-cover transition-transform duration-700 ${inactiva ? 'grayscale opacity-60' : 'group-hover:scale-105'}`}
                          style={{ objectPosition: `${posX}% ${posY}%` }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs text-slate-500 font-bold">
                          Foto en preparación
                        </div>
                      )}
                      <div className={`absolute inset-0 bg-gradient-to-t ${inactiva ? 'from-[#071527] via-[#071527]/80' : 'from-[#071527] via-transparent'} to-black/40`} />
                      
                      <span className={`absolute top-4 left-4 ${
                        inactiva ? 'bg-slate-800 text-slate-400' : esVoley ? 'bg-[#00B4A7]' : 'bg-[#F7B52C]'
                      } text-slate-950 font-black text-xs px-3.5 py-1 rounded-full shadow-lg uppercase`}>
                        {esVoley ? "🏐" : "🏀"} {tituloReal}
                      </span>

                      {disc.etiqueta && (
                        <span className="absolute top-4 right-4 bg-red-600 text-white font-black text-[10px] px-3 py-1 rounded-full shadow-lg uppercase animate-pulse">
                          {disc.etiqueta}
                        </span>
                      )}

                      {inactiva && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                          <span className="bg-slate-950/90 text-white border border-slate-700 px-6 py-2 rounded-xl font-black text-sm uppercase tracking-widest shadow-2xl rotate-[-5deg]">
                            🔥 PRÓXIMAMENTE
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="p-6 sm:p-8 space-y-3 relative z-10">
                      <h3 className={`text-2xl sm:text-3xl font-black uppercase italic tracking-tight ${inactiva ? 'text-slate-400' : 'text-white'}`}>
                        {tituloReal}
                      </h3>
                      {descReal && (
                        <p className={`text-xs sm:text-sm leading-relaxed ${inactiva ? 'text-slate-500' : 'text-slate-300'}`}>
                          {descReal}
                        </p>
                      )}

                      {/* Ficha técnica deportiva */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[10px] font-mono font-bold text-slate-300">
                          👶 6 a 17 años
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[10px] font-mono font-bold text-slate-300">
                          🏆 Formativo & Competitivo
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[10px] font-mono font-bold text-slate-300">
                          🏟️ Coliseo Techado
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 sm:p-8 pt-0 relative z-10">
                    {inactiva ? (
                      <div className="w-full py-4 px-4 rounded-2xl bg-slate-800/50 border border-slate-700 text-slate-400 font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center text-center shadow-inner cursor-not-allowed">
                        Apertura Próximamente
                      </div>
                    ) : (
                      <Link 
                        to="/sedes" 
                        className={`w-full py-4 px-4 rounded-2xl ${
                          esVoley ? 'bg-[#00B4A7] hover:bg-[#00c9ba]' : 'bg-[#F7B52C] hover:bg-[#e6a524]'
                        } text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center text-center gap-2 shadow-lg transition-all`}
                      >
                        <span className="text-center leading-tight">
                          Ver Sedes y Horarios · {tituloReal}
                        </span>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* NUEVOS TALLERES EXTRAÍDOS DE LA BASE DE DATOS */}
          {talleresAdicionalesBD.length > 0 && (
            <div className="pt-8 space-y-6 border-t border-slate-800/80">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <span className="text-[11px] font-black uppercase tracking-widest text-[#F7B52C] bg-[#F7B52C]/10 px-3 py-1 rounded-full border border-[#F7B52C]/30 inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#F7B52C]" />
                    <span>Nuevos Talleres & Deportes en Sedes</span>
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black uppercase text-white italic">
                    Más Disciplinas Disponibles
                  </h3>
                  <p className="text-xs text-slate-300">
                    Talleres formativos, marciales y de expresión artística dictados en nuestros coliseos.
                  </p>
                </div>

                <Link
                  to="/sedes"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-xs font-bold text-white border border-slate-700 transition-all self-start sm:self-auto cursor-pointer"
                >
                  <span>Explorar todas las sedes</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#00B4A7]" />
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {talleresAdicionalesBD.map((taller, i) => (
                  <Link
                    key={i}
                    to={`/sedes?deporte=${encodeURIComponent(taller.nombre)}`}
                    className="p-4 rounded-2xl bg-[#071527] border border-slate-800 hover:border-[#00B4A7]/60 hover:bg-[#0b1c36] transition-all group flex flex-col justify-between shadow-md"
                  >
                    <div>
                      <span className="text-2xl mb-2 block group-hover:scale-110 transition-transform">
                        {taller.icono}
                      </span>
                      <h4 className="font-bold text-white text-xs group-hover:text-[#00B4A7] transition-colors leading-tight">
                        {taller.nombre}
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">
                        {taller.sedes.length} {taller.sedes.length === 1 ? 'sede disponible' : 'sedes disponibles'}
                      </p>
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400 font-medium">
                      <span>Ver horarios</span>
                      <ArrowRight className="w-3 h-3 text-[#F7B52C] group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* VIDEOS Y HIGHLIGHTS */}
      {videosAdmin.length > 0 && (
        <section className="py-16 sm:py-24 max-w-6xl mx-auto px-4 sm:px-6 space-y-10 relative z-10 border-t border-slate-800/80">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-black uppercase tracking-widest text-[#F7B52C] bg-[#F7B52C]/10 px-3.5 py-1 rounded-full border border-[#F7B52C]/30">
              🔥 VIDEOS EN CANCHA · CAMPEONES LIMA
            </span>
            <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white italic">
              NUESTRAS JUGADAS EN VIDEO
            </h2>
          </div>

          <div className="flex flex-wrap justify-center gap-6">
            {videosAdmin.map((video, idx) => (
              <VideoCard key={idx} video={video} />
            ))}
          </div>
        </section>
      )}

      {/* TICKET VIP DE CANCHA */}
      <section id="ticket-cancha" className="py-16 sm:py-24 max-w-4xl mx-auto px-4 sm:px-6 relative z-10">
        <div className="rounded-3xl bg-[#071527] border-2 border-[#F7B52C]/60 shadow-[0_0_35px_rgba(247,181,44,0.12)] p-6 sm:p-10 relative overflow-hidden space-y-6">
          {/* Muescas laterales del Ticket */}
          <div className="hidden sm:block absolute -left-4 top-[82px] w-8 h-8 rounded-full bg-[#040914] border-r-2 border-[#F7B52C]/60 pointer-events-none" />
          <div className="hidden sm:block absolute -right-4 top-[82px] w-8 h-8 rounded-full bg-[#040914] border-l-2 border-[#F7B52C]/60 pointer-events-none" />

          <div className="border-b-2 border-dashed border-slate-800 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#F7B52C]/15 border border-[#F7B52C]/40 text-[10px] font-black text-[#F7B52C] uppercase tracking-wider">
                  <Ticket className="w-3.5 h-3.5" /> Pase Oficial de Cancha
                </div>
                <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest hidden sm:inline">
                  TICKET #CCL-2026-VIP
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white italic">
                Reserva tu Clase Modelo{formSede && tarifaClase ? ` · ${tarifaClase}` : ''}
              </h2>
            </div>

            {formSede && tarifaClase && (
              <span className={`text-[10px] sm:text-xs font-mono font-black px-3.5 py-1.5 rounded-xl border self-start sm:self-auto animate-in fade-in ${
                esClaseGratis 
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' 
                  : 'bg-[#F7B52C]/15 text-[#F7B52C] border-[#F7B52C]/40'
              }`}>
                VALOR: {tarifaClase}
              </span>
            )}
          </div>

          {formEnviadoExito ? (
            <div className="p-6 bg-[#040914] rounded-2xl border border-emerald-500/50 text-center space-y-4 animate-in fade-in">
              <div className="w-14 h-14 mx-auto rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <Check className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-xl font-black text-white">¡Solicitud recibida!</h3>
                <p className="text-xs text-slate-300 max-w-md mx-auto">
                  Coordinaremos el horario para <strong>{formNombre}</strong> en <strong>{formSede}</strong>{tarifaClase ? ` (${tarifaClase})` : ''}.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <a
                  href={`https://wa.me/${WHATSAPP_PHONE}?text=${mensajeWsPase}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center text-center gap-2 px-8 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 fill-slate-950 shrink-0" />
                  <span className="text-center">Confirmar Horario por WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={handleOtraReserva}
                  className="w-full sm:w-auto inline-flex items-center justify-center text-center gap-2 px-6 py-3.5 bg-slate-800/80 hover:bg-slate-700 text-slate-200 hover:text-white font-bold text-xs uppercase tracking-wider rounded-xl border border-slate-700 transition-all cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-center">Hacer otra reserva</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleEnviarPaseCancha} className="space-y-4 text-xs">
              {errorFormulario && <p role="alert" className="text-red-300">{errorFormulario}</p>}
              {cargandoDatos && <p role="status">Cargando tarifas…</p>}
              {sedeSuspendida && <p role="alert" className="text-amber-300 font-bold">⚠️ Las clases de esta sede están suspendidas temporalmente. Selecciona otra sede.</p>}
              
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">Nombre del Alumno / Apoderado *:</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Mateo Gómez (o papá de Mateo)"
                    value={formNombre}
                    onChange={e => setFormNombre(e.target.value)}
                    className="w-full bg-[#040914] border border-slate-800 focus:border-[#00B4A7] p-3 rounded-xl text-white font-bold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">Número de WhatsApp *:</label>
                  <input
                    type="tel"
                    required
                    placeholder="Ej. 987654321"
                    value={formTelefono}
                    onChange={e => setFormTelefono(e.target.value)}
                    className="w-full bg-[#040914] border border-slate-800 focus:border-[#00B4A7] p-3 rounded-xl text-white font-mono font-bold focus:outline-none"
                  />
                </div>
              </div>

              {/* SELECTS */}
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">Escoge tu deporte:</label>
                  <div className="relative">
                    <select
                      value={formDeporte}
                      onChange={e => setFormDeporte(e.target.value)}
                      required
                      className="w-full bg-[#040914] border border-slate-800 focus:border-[#00B4A7] p-3 pr-10 rounded-xl text-white font-bold appearance-none cursor-pointer focus:outline-none transition-colors h-[46px]"
                    >
                      <option value="" disabled>Escoge tu deporte</option>
                      <option value="Básquetbol">🏀 Básquetbol</option>
                      <option value="Voleibol">🏐 Voleibol</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#F7B52C]">
                      <ChevronDown className="w-5 h-5 stroke-[2.5]" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">Escoge tu sede:</label>
                  <div className="relative">
                    <select
                      value={formSede}
                      onChange={e => setFormSede(e.target.value)}
                      required
                      className="w-full bg-[#040914] border border-slate-800 focus:border-[#00B4A7] p-3 pr-10 rounded-xl text-white font-bold appearance-none cursor-pointer text-xs focus:outline-none transition-colors h-[46px] truncate"
                    >
                      <option value="" disabled>Escoge tu sede</option>
                      {sedes.map(s => {
                        const p = precioValido(preciosClaseModelo[s.nombre]);
                        const estaSusp = estaSuspendida(s);
                        const esFatima = s.nombre.toLowerCase().includes('fatima') || s.nombre.toLowerCase().includes('fátima');
                        const esBuenasNuevas = s.nombre.toLowerCase().includes('buenas nuevas');
                        const esSedeNueva = esBuenasNuevas || esFatima;
                        const evClase = clasesModeloSedes[s.nombre] || (esSedeNueva ? { fecha: '2026-11-28', activo: true } : null);
                        const tieneClaseVig = esClaseModeloVigente(evClase);
                        
                        let labelTexto = `${s.nombre} (${p === 0 ? 'Gratis' : p ? mostrarPrecio(p) : 'Tarifa regular'})`;
                        if (tieneClaseVig) {
                          labelTexto = `⭐ ${s.nombre} (¡Clase Modelo ${formatearFechaCorta(evClase.fecha)}!)`;
                        } else if (esSedeNueva) {
                          labelTexto = `⭐ ${s.nombre} (¡Nueva Sede!)`;
                        } else if (estaSusp) {
                          labelTexto += ' - [SUSPENDIDA]';
                        }

                        return (
                          <option key={s.id} value={s.nombre} disabled={estaSusp}>
                            {labelTexto}
                          </option>
                        );
                      })}
                      <option value="Por Coordinar">Quiero que me recomienden sede y horario</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#F7B52C]">
                      <ChevronDown className="w-5 h-5 stroke-[2.5]" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">Escoge tu categoría:</label>
                  <div className="relative">
                    <select
                      value={formEdad}
                      onChange={e => setFormEdad(e.target.value)}
                      required
                      className="w-full bg-[#040914] border border-slate-800 focus:border-[#00B4A7] p-3 pr-10 rounded-xl text-white font-bold appearance-none cursor-pointer focus:outline-none transition-colors h-[46px]"
                    >
                      <option value="" disabled>Escoge tu categoría</option>
                      {categoriasEdades.map(c => (
                        <option key={c.id} value={c.nombre}>{c.nombre}</option>
                      ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#F7B52C]">
                      <ChevronDown className="w-5 h-5 stroke-[2.5]" />
                    </div>
                  </div>
                </div>
              </div>

              {/* BOTÓN DE ENVÍO */}
              <div className="pt-3">
                <button
                  type="submit"
                  disabled={enviandoForm || cargandoDatos || Boolean(errorConsulta) || sedeSuspendida}
                  className="w-full py-4 px-4 bg-gradient-to-r from-[#F7B52C] to-[#e6a524] hover:from-[#ffc247] hover:to-[#F7B52C] text-slate-950 font-black uppercase tracking-wider text-xs sm:text-sm rounded-xl flex items-center justify-center text-center gap-2 shadow-xl shadow-[#F7B52C]/20 transition-all cursor-pointer transform active:scale-98 disabled:opacity-50"
                >
                  {enviandoForm ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <div className="flex items-center justify-center text-center gap-2">
                      <Zap className="w-4 h-4 text-slate-950 fill-slate-950 shrink-0" />
                      <span className="text-center leading-snug">
                        {sedeSuspendida 
                          ? 'Sede Suspendida Temporalmente' 
                          : !formSede
                            ? 'Solicitar clase de prueba'
                            : esClaseGratis 
                              ? 'Reclama tu clase de prueba gratis' 
                              : `Solicitar clase de prueba · ${tarifaClase}`}
                      </span>
                    </div>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* CATÁLOGO DE SEDES */}
      <section className="py-16 max-w-6xl mx-auto px-4 sm:px-6 space-y-8 relative z-10 border-t border-slate-800/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-black uppercase text-[#F7B52C] tracking-wider">
              Infraestructura Techada
            </span>
            <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-white italic">
              Nuestras Sedes en Lima
            </h2>
          </div>
          <Link to="/sedes" className="text-xs font-bold text-[#00B4A7] hover:underline flex items-center gap-1 self-start sm:self-auto">
            <span>Ver fotos, canchas y mapa de todas las sedes</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {(() => {
            // Priorizamos las nuevas sedes (Buenas Nuevas y Fátima) en primer lugar
            const sedesOrdenadas = [...sedes].sort((a, b) => {
              const aBN = a.nombre.toLowerCase().includes('buenas nuevas');
              const bBN = b.nombre.toLowerCase().includes('buenas nuevas');
              const aFatima = a.nombre.toLowerCase().includes('fatima') || a.nombre.toLowerCase().includes('fátima');
              const bFatima = b.nombre.toLowerCase().includes('fatima') || b.nombre.toLowerCase().includes('fátima');
              const aPrio = aBN ? 2 : aFatima ? 1 : 0;
              const bPrio = bBN ? 2 : bFatima ? 1 : 0;
              return bPrio - aPrio;
            });

            return sedesOrdenadas.slice(0, 3).map((s) => {
              const esBN = s.nombre.toLowerCase().includes('buenas nuevas');
              const esFatima = s.nombre.toLowerCase().includes('fatima') || s.nombre.toLowerCase().includes('fátima');
              const esSedeNueva = esBN || esFatima;
              const evClase = clasesModeloSedes[s.nombre] || (esSedeNueva ? { fecha: '2026-11-28', activo: true } : null);
              const tieneClase = esClaseModeloVigente(evClase);

              return (
                <div 
                  key={s.id} 
                  className={`bg-[#071527] rounded-3xl overflow-hidden shadow-xl flex flex-col justify-between group transition-all ${
                    esSedeNueva || tieneClase ? 'border-2 border-[#F7B52C] shadow-[0_0_30px_rgba(247,181,44,0.25)]' : 'border border-slate-800'
                  }`}
                >
                  <div>
                    <div className="relative aspect-video bg-slate-950 overflow-hidden">
                      {(() => {
                        const imgSrc = s.foto_principal || (s.imagenes && s.imagenes.length > 0 ? s.imagenes[0] : null);
                        const safeSrc = typeof imgSrc === 'string' && imgSrc.trim() !== '' ? imgSrc : null;
                        
                        return safeSrc ? (
                          <img loading="lazy" src={safeSrc} alt={s.nombre} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center opacity-20 transition-transform duration-500 group-hover:scale-105">
                            <img loading="lazy" src="/logo.png" alt="Campeones Lima" className="w-20 h-20 object-contain grayscale" />
                          </div>
                        );
                      })()}
                      
                      <div className="absolute top-3 left-3 flex flex-col gap-1 items-start">
                        <span className="bg-[#00B4A7] text-slate-950 font-black text-[10px] px-2.5 py-0.5 rounded shadow">
                          📍 {s.distrito}
                        </span>
                        {esSedeNueva && (
                          <span className="bg-[#F7B52C] text-slate-950 font-black text-[9px] uppercase px-2 py-0.5 rounded shadow flex items-center gap-1">
                            <Sparkles className="w-2.5 h-2.5 fill-slate-950" /> ¡Nueva Sede!
                          </span>
                        )}
                      </div>

                      {tieneClase && (
                        <span className="absolute top-3 right-3 bg-red-600 text-white font-black text-[10px] uppercase px-2.5 py-0.5 rounded shadow animate-pulse">
                          Clase {formatearFechaCorta(evClase.fecha)}
                        </span>
                      )}

                      {estaSuspendida(s) && (
                        <span className="absolute top-3 right-3 bg-red-600 text-white font-black text-[10px] px-2.5 py-0.5 rounded shadow flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> Suspendida
                        </span>
                      )}
                    </div>
                    <div className="p-5 space-y-1.5">
                      <h3 className="font-black text-white text-base">{s.nombre}</h3>
                      <p className="text-xs text-slate-400 truncate">{s.direccion}</p>
                    </div>
                  </div>

                  <div className="p-5 pt-0">
                    <Link to={`/sedes/${s.id}`} className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center text-center gap-1.5 border transition-all ${
                      esSedeNueva || tieneClase 
                        ? 'bg-[#F7B52C] hover:bg-[#ffc247] text-slate-950 border-[#F7B52C] font-black shadow-md' 
                        : 'bg-[#040914] hover:bg-[#00B4A7] hover:text-slate-950 text-white border-slate-700'
                    }`}>
                      <span className="text-center">
                        {tieneClase
                          ? `Ver Clase ${formatearFechaCorta(evClase.fecha)} & Horarios`
                          : (esSedeNueva ? 'Ver Sede & Horarios' : 'Ver Horarios & Tarifas')}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </Link>
                  </div>
                </div>
              );
            });
          })()}
        </div>
      </section>

      <Footer />
    </div>
  );
}

function EnrutadorConScroll() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#040914] grid place-items-center" role="status">Cargando…</div>}>
      <Routes>
        <Route path="/" element={<PaginaInicio />} />
        <Route path="/sedes" element={<Sedes />} />
        <Route path="/sedes/:id" element={<SedeDetalle />} />
        <Route path="/nosotros" element={<Nosotros />} />
        <Route path="/tienda" element={<Tienda />} />
        <Route path="/trabaja" element={<TrabajaConNosotros />} />
        <Route path="/eventos" element={<Eventos />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/terminos" element={<Terminos />} />
        <Route path="*" element={<NoEncontrado />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <BrowserRouter>
          <EnrutadorConScroll />
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}