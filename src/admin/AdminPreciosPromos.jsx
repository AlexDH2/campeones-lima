import { guardar } from './operaciones';
import { subirArchivoStorage } from './adminUtils';
import React, { useState, useEffect, useMemo } from 'react';
import { useToast } from '../toast';
import ModalConfirmacion from './ModalConfirmacion';
import { 
  Tag, 
  Save, 
  Loader2, 
  Sparkles, 
  Ticket, 
  Plus, 
  Trash2, 
  ChevronDown, 
  ChevronUp, 
  Layers, 
  Users2, 
  Eye, 
  EyeOff, 
  Image as ImageIcon,
  Upload,
  Edit2,
  X,
  Check,
  MapPin,
  Calendar as CalendarIcon,
  Infinity as InfinityIcon,
  Filter,
  Search,
  Clock
} from 'lucide-react';
import { supabase } from '../supabase';
import { esClaseModeloVigente, formatearFechaCorta, fechaLima, obtenerIconoDeporte } from '../domain';

export default function AdminPreciosPromos() {
  const { mostrarToast } = useToast();
  const [confirmacion, setConfirmacion] = useState(null);
  const [sedes, setSedes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [subiendoSede, setSubiendoSede] = useState(null);

  // FILTRO PROMINENTE POR SEDE EN EL ADMIN
  const [filtroSedeAdmin, setFiltroSedeAdmin] = useState('TODAS');

  const [seccionAbierta, setSeccionAbierta] = useState({
    bannersSedes: true,
    tarjetasPromos: true,
    claseModelo: true,
    ciclosExtra: false,
    categorias: false
  });

  const toggleSeccion = (sec) => {
    setSeccionAbierta(prev => ({ ...prev, [sec]: !prev[sec] }));
  };

  // 1. BANNERS POR SEDE
  const [bannersSedes, setBannersSedes] = useState({});

  // 2. TARJETAS INDIVIDUALES DE PROMOCIÓN
  const [promociones, setPromociones] = useState([]);
  const [promoEnEdicionId, setPromoEnEdicionId] = useState(null);

  // Filtros rápidos para tarjetas de promoción
  const [busquedaPromo, setBusquedaPromo] = useState('');
  const [filtroDeportePromo, setFiltroDeportePromo] = useState('TODOS');
  const [filtroEstadoPromo, setFiltroEstadoPromo] = useState('TODOS');

  const fechaHoyStr = new Date().toISOString().split('T')[0];

  const [formPromo, setFormPromo] = useState({
    titulo: '',
    descripcion: '',
    tipo_beneficio: 'precio',
    valor_beneficio: '',
    es_permanente: true,
    fecha_inicio: fechaHoyStr, 
    valido_hasta: '',
    visible_en_web: true,
    flyer_url: '',
    sede: ''
  });

  // CLASE MODELO, CICLOS Y CATEGORÍAS
  const [clasesModeloSedes, setClasesModeloSedes] = useState({});
  const [formClaseModelo, setFormClaseModelo] = useState({
    sede: '',
    fecha: '',
    hora: '4:00 PM - 6:30 PM',
    disciplinas: ['Básquetbol', 'Voleibol'],
    edades: 'De 6 a 17 años',
    titulo: 'Gran Clase Modelo Gratuita',
    descripcion: '',
    activo: true
  });
  const [sedeEnEdicionClase, setSedeEnEdicionClase] = useState(null);

  const [preciosClaseModelo, setPreciosClaseModelo] = useState({});
  const [precioMasivo, setPrecioMasivo] = useState(0);
  const [sedesSeleccionadasMasivo, setSedesSeleccionadasMasivo] = useState([]);
  const [ciclosExtra, setCiclosExtra] = useState([]);
  const [nuevoCiclo, setNuevoCiclo] = useState({ nombre: '', precio: 150 });
  const [categoriasEdades, setCategoriasEdades] = useState([]);
  const [nuevaCategoriaTexto, setNuevaCategoriaTexto] = useState('');

  useEffect(() => {
    async function cargarDatos() {
      try {
        const [resSedes, resConfig] = await Promise.all([
          supabase.from('sedes').select('id, nombre, distrito').order('nombre', { ascending: true }),
          supabase.from('configuracion_web').select('clave, valor').in('clave', [
            'banners_promociones_sedes',
            'promociones_vigentes',
            'precios_clase_modelo',
            'ciclos_adicionales',
            'categorias_edades',
            'clases_modelo_sedes'
          ])
        ]);

        if (resSedes.data && resSedes.data.length > 0) {
          setSedes(resSedes.data);
          setSedesSeleccionadasMasivo(resSedes.data.map(s => s.nombre));
        }

        if (resConfig.data) {
          resConfig.data.forEach(item => {
            if (item.clave === 'banners_promociones_sedes' && typeof item.valor === 'object') {
              setBannersSedes(item.valor || {});
            }
            if (item.clave === 'promociones_vigentes' && Array.isArray(item.valor)) {
              setPromociones(item.valor || []);
            }
            if (item.clave === 'clases_modelo_sedes' && typeof item.valor === 'object') {
              setClasesModeloSedes(item.valor || {});
            }
            if (item.clave === 'precios_clase_modelo' && typeof item.valor === 'object') {
              setPreciosClaseModelo(item.valor || {});
            }
            if (item.clave === 'ciclos_adicionales' && Array.isArray(item.valor)) {
              setCiclosExtra(item.valor || []);
            }
            if (item.clave === 'categorias_edades' && Array.isArray(item.valor)) {
              setCategoriasEdades(item.valor || []);
            }
          });
        }
      } catch (err) {
        console.error("Error al cargar configuración:", err);
      } finally {
        setCargando(false);
      }
    }
    cargarDatos();
  }, []);

  // Lógica de coincidencia entre promoción y sede
  const coincideConSede = (promo, nombreSede) => {
    if (!nombreSede || !promo) return false;
    const sLimpia = nombreSede.toLowerCase().replace(/sede\s*/gi, '').trim();
    const cSede = (promo.sede || '').toLowerCase().trim();
    const cTitulo = (promo.titulo || '').toLowerCase().trim();
    const cDesc = (promo.descripcion || '').toLowerCase().trim();

    return cSede.includes(sLimpia) || cTitulo.includes(sLimpia) || cDesc.includes(sLimpia);
  };

  const contarPromosDeSede = (nombreSede) => {
    return promociones.filter(p => coincideConSede(p, nombreSede)).length;
  };

  // --- SUBIDA DE ARCHIVO DE BANNER PARA UNA SEDE ---
  const handleSubirFlyerSede = async (nombreSede, file, tipo = 'general') => {
    if (!file) return;

    setSubiendoSede(`${nombreSede}-${tipo}`);
    try {
      const publicUrl = await subirArchivoStorage(file, 'promociones');
      if (!publicUrl) throw new Error("Error en la compresión/subida");
      const nuevaUrl = publicUrl;

      const keyUrl = tipo === 'general' ? 'flyer_url' : `flyer_${tipo}_url`;
      const nuevoMapa = {
        ...bannersSedes,
        [nombreSede]: {
          ...(bannersSedes[nombreSede] || {}),
          [keyUrl]: nuevaUrl,
          activo: true,
          titulo: bannersSedes[nombreSede]?.titulo || `Promociones Temporada · ${nombreSede}`
        }
      };

      const { error: errUpsert } = await supabase.from('configuracion_web').upsert({
        clave: 'banners_promociones_sedes',
        valor: nuevoMapa
      });
      if (errUpsert) throw errUpsert;

      setBannersSedes(nuevoMapa);
      mostrarToast(`Banner oficial de ${nombreSede} (${tipo}) subido exitosamente.`, "exito");
    } catch (err) {
      mostrarToast("Error al subir banner: " + (err.message || err), "error");
    } finally {
      setSubiendoSede(null);
    }
  };

  const handleToggleActivoBanner = async (nombreSede) => {
    const actual = bannersSedes[nombreSede] || {};
    const nuevoEstado = actual.activo === false;

    const nuevoMapa = {
      ...bannersSedes,
      [nombreSede]: { ...actual, activo: nuevoEstado }
    };

    try {
      const { error } = await supabase.from('configuracion_web').upsert({
        clave: 'banners_promociones_sedes',
        valor: nuevoMapa
      });
      if (error) throw error;
      setBannersSedes(nuevoMapa);
    } catch (err) {
      mostrarToast("Error: " + err.message, "error");
    }
  };

  const handleEliminarBannerSede = async (nombreSede, tipo = 'general') => {
    setConfirmacion({
      mensaje: `¿Eliminar el banner ${tipo !== 'general' ? 'de ' + tipo : ''} de ${nombreSede}?`,
      peligroso: true,
      onConfirmar: async () => {
        setConfirmacion(null);
        const copia = { ...bannersSedes };
        
        if (!copia[nombreSede]) return;
        
        const keyUrl = tipo === 'general' ? 'flyer_url' : `flyer_${tipo}_url`;
        delete copia[nombreSede][keyUrl];

        // Si ya no le queda ningún flyer, podemos borrar toda la entrada de la sede
        if (!copia[nombreSede].flyer_url && !copia[nombreSede].flyer_basquet_url && !copia[nombreSede].flyer_voley_url) {
          delete copia[nombreSede];
        }

        try {
          const { error } = await supabase.from('configuracion_web').upsert({
            clave: 'banners_promociones_sedes',
            valor: copia
          });
          if (error) throw error;
          setBannersSedes(copia);
        } catch (err) {
          mostrarToast("Error: " + err.message, "error");
        }
      }
    });
  };

  // Quitar todos los flyers de una sede específica de un solo golpe
  const handleQuitarTodosLosFlyersDeSede = (nombreSede) => {
    setConfirmacion({
      mensaje: `¿Deseas quitar todos los flyers de promoción de ${nombreSede}?`,
      peligroso: true,
      onConfirmar: async () => {
        setConfirmacion(null);
        const copia = { ...bannersSedes };
        delete copia[nombreSede];
        try {
          const { error } = await supabase.from('configuracion_web').upsert({
            clave: 'banners_promociones_sedes',
            valor: copia
          });
          if (error) throw error;
          setBannersSedes(copia);
          mostrarToast(`Flyers de ${nombreSede} eliminados exitosamente.`, "exito");
        } catch (err) {
          mostrarToast("Error: " + err.message, "error");
        }
      }
    });
  };

  // Pausar/ocultar todas las promociones en la web al instante
  const handlePausarTodasLasPromociones = async () => {
    const sedesConFlyers = Object.keys(bannersSedes).filter(
      k => bannersSedes[k]?.flyer_url || bannersSedes[k]?.flyer_basquet_url || bannersSedes[k]?.flyer_voley_url
    );
    if (sedesConFlyers.length === 0) {
      return mostrarToast("No hay sedes con flyers para pausar.", "info");
    }

    const nuevoMapa = { ...bannersSedes };
    sedesConFlyers.forEach(k => {
      nuevoMapa[k] = { ...nuevoMapa[k], activo: false };
    });

    try {
      const { error } = await supabase.from('configuracion_web').upsert({
        clave: 'banners_promociones_sedes',
        valor: nuevoMapa
      });
      if (error) throw error;
      setBannersSedes(nuevoMapa);
      mostrarToast("Todas las promociones han sido pausadas (ocultas en la web).", "exito");
    } catch (err) {
      mostrarToast("Error: " + err.message, "error");
    }
  };

  // Activar todas las promociones en la web
  const handleActivarTodasLasPromociones = async () => {
    const sedesConFlyers = Object.keys(bannersSedes).filter(
      k => bannersSedes[k]?.flyer_url || bannersSedes[k]?.flyer_basquet_url || bannersSedes[k]?.flyer_voley_url
    );
    if (sedesConFlyers.length === 0) {
      return mostrarToast("No hay sedes con flyers para activar.", "info");
    }

    const nuevoMapa = { ...bannersSedes };
    sedesConFlyers.forEach(k => {
      nuevoMapa[k] = { ...nuevoMapa[k], activo: true };
    });

    try {
      const { error } = await supabase.from('configuracion_web').upsert({
        clave: 'banners_promociones_sedes',
        valor: nuevoMapa
      });
      if (error) throw error;
      setBannersSedes(nuevoMapa);
      mostrarToast("Todas las promociones han sido activadas en la web.", "exito");
    } catch (err) {
      mostrarToast("Error: " + err.message, "error");
    }
  };

  // Quitar todos los flyers de promoción de todas las sedes de forma masiva
  const handleEliminarTodasLasPromociones = () => {
    const cantidadConFlyers = Object.keys(bannersSedes).filter(
      k => bannersSedes[k]?.flyer_url || bannersSedes[k]?.flyer_basquet_url || bannersSedes[k]?.flyer_voley_url
    ).length;

    if (cantidadConFlyers === 0) {
      return mostrarToast("No hay flyers subidos actualmente.", "info");
    }

    setConfirmacion({
      mensaje: `¿Estás seguro de quitar TODOS los flyers de promoción de las ${cantidadConFlyers} sedes? Esta acción vaciará los banners promocionales actuales.`,
      peligroso: true,
      onConfirmar: async () => {
        setConfirmacion(null);
        try {
          const { error } = await supabase.from('configuracion_web').upsert({
            clave: 'banners_promociones_sedes',
            valor: {}
          });
          if (error) throw error;
          setBannersSedes({});
          mostrarToast("Todos los flyers de promoción han sido eliminados.", "exito");
        } catch (err) {
          mostrarToast("Error: " + err.message, "error");
        }
      }
    });
  };

  // --- GESTIÓN DE TEXTOS Y PRECIOS DE LAS TARJETAS ---
  const handleGuardarTarjetaPromo = async (e) => {
    e.preventDefault();
    if (!formPromo.titulo.trim()) return mostrarToast("Ingresa el título de la promoción.", "error");

    const itemDatos = {
      titulo: formPromo.titulo.trim(),
      descripcion: formPromo.descripcion.trim(),
      tipo_beneficio: 'precio',
      valor_beneficio: formPromo.valor_beneficio.trim(),
      es_permanente: formPromo.es_permanente,
      fecha_inicio: formPromo.fecha_inicio || fechaHoyStr,
      valido_hasta: formPromo.es_permanente ? '' : formPromo.valido_hasta,
      visible_en_web: formPromo.visible_en_web,
      sede: formPromo.sede || (filtroSedeAdmin !== 'TODAS' ? filtroSedeAdmin : '')
    };

    let listaActualizada;
    if (promoEnEdicionId) {
      listaActualizada = promociones.map(p => 
        p.id === promoEnEdicionId ? { ...p, ...itemDatos } : p
      );
    } else {
      listaActualizada = [{ id: Date.now(), ...itemDatos }, ...promociones];
    }

    try {
      const { error } = await supabase.from('configuracion_web').upsert({
        clave: 'promociones_vigentes',
        valor: listaActualizada
      });
      if (error) throw error;

      setPromociones(listaActualizada);
      handleCancelarEdicionPromo();
      mostrarToast(promoEnEdicionId ? "Tarjeta actualizada exitosamente." : "Tarjeta creada exitosamente.", "exito");
    } catch (err) {
      mostrarToast("Error al guardar: " + err.message, "error");
    }
  };

  const handleIniciarEditarPromo = (promo) => {
    setPromoEnEdicionId(promo.id);
    setFormPromo({
      titulo: promo.titulo || '',
      descripcion: promo.descripcion || '',
      tipo_beneficio: 'precio',
      valor_beneficio: promo.valor_beneficio || '',
      es_permanente: promo.es_permanente !== false,
      fecha_inicio: promo.fecha_inicio || fechaHoyStr,
      valido_hasta: promo.valido_hasta || '',
      visible_en_web: promo.visible_en_web !== false,
      flyer_url: promo.flyer_url || '',
      sede: promo.sede || ''
    });

    document.getElementById('editor-tarjetas-promos')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCancelarEdicionPromo = () => {
    setPromoEnEdicionId(null);
    setFormPromo({
      titulo: '',
      descripcion: '',
      tipo_beneficio: 'precio',
      valor_beneficio: '',
      es_permanente: true,
      fecha_inicio: fechaHoyStr,
      valido_hasta: '',
      visible_en_web: true,
      flyer_url: '',
      sede: filtroSedeAdmin !== 'TODAS' ? filtroSedeAdmin : ''
    });
  };

  const handleToggleVisibilidadTarjeta = async (id, estadoActual) => {
    const listaActualizada = promociones.map(p => p.id === id ? { ...p, visible_en_web: !estadoActual } : p);
    try {
      const { error } = await supabase.from('configuracion_web').upsert({
        clave: 'promociones_vigentes',
        valor: listaActualizada
      });
      if (error) throw error;
      setPromociones(listaActualizada);
    } catch (err) {
      mostrarToast("Error: " + err.message, "error");
    }
  };

  const handleEliminarTarjetaPromo = async (id) => {
    setConfirmacion({
      mensaje: "¿Deseas eliminar esta tarjeta de promoción?",
      peligroso: true,
      onConfirmar: async () => {
        setConfirmacion(null);
        const listaActualizada = promociones.filter(p => p.id !== id);
        try {
          const { error } = await supabase.from('configuracion_web').upsert({
            clave: 'promociones_vigentes',
            valor: listaActualizada
          });
          if (error) throw error;
          setPromociones(listaActualizada);
          if (promoEnEdicionId === id) handleCancelarEdicionPromo();
        } catch (err) {
          mostrarToast("Error: " + err.message, "error");
        }
      }
    });
  };

  // Filtrado de tarjetas para la vista del Admin según sede, búsqueda, deporte y visibilidad
  const promocionesFiltradasAdmin = useMemo(() => {
    return promociones.filter(p => {
      // 1. Filtro por sede
      if (filtroSedeAdmin !== 'TODAS' && !coincideConSede(p, filtroSedeAdmin)) {
        return false;
      }

      // 2. Filtro por deporte
      if (filtroDeportePromo !== 'TODOS') {
        const texto = `${p.titulo} ${p.descripcion || ''}`.toLowerCase();
        if (filtroDeportePromo === 'BASQUET' && !texto.includes('básquet') && !texto.includes('basquet') && !texto.includes('basquetbol')) {
          return false;
        }
        if (filtroDeportePromo === 'VOLEY' && !texto.includes('vóley') && !texto.includes('voley') && !texto.includes('voleibol')) {
          return false;
        }
      }

      // 3. Filtro por estado (visible/oculto)
      if (filtroEstadoPromo === 'VISIBLE' && p.visible_en_web === false) {
        return false;
      }
      if (filtroEstadoPromo === 'OCULTO' && p.visible_en_web !== false) {
        return false;
      }

      // 4. Búsqueda por texto (título, precio, descripción, sede)
      if (busquedaPromo.trim()) {
        const query = busquedaPromo.toLowerCase().trim();
        const textoCompleto = `${p.titulo} ${p.valor_beneficio || ''} ${p.descripcion || ''} ${p.sede || ''}`.toLowerCase();
        if (!textoCompleto.includes(query)) {
          return false;
        }
      }

      return true;
    });
  }, [promociones, filtroSedeAdmin, filtroDeportePromo, filtroEstadoPromo, busquedaPromo]);

  // --- GESTIÓN DE CATEGORÍAS DE EDAD ---
  const handleAgregarCategoria = async (e) => {
    e.preventDefault();
    if (!nuevaCategoriaTexto.trim()) return;
    
    const nuevaCategoria = {
      id: crypto.randomUUID(),
      nombre: nuevaCategoriaTexto.trim()
    };
    
    const listaActualizada = [...categoriasEdades, nuevaCategoria];
    try {
      const { error } = await supabase.from('configuracion_web').upsert({
        clave: 'categorias_edades',
        valor: listaActualizada
      });
      if (error) throw error;
      setCategoriasEdades(listaActualizada);
      setNuevaCategoriaTexto('');
      mostrarToast("Categoría agregada exitosamente", "exito");
    } catch (err) {
      mostrarToast("Error al guardar categoría: " + err.message, "error");
    }
  };

  const handleEliminarCategoria = async (id) => {
    setConfirmacion({
      mensaje: "¿Deseas eliminar esta categoría de edad?",
      peligroso: true,
      onConfirmar: async () => {
        setConfirmacion(null);
        const listaActualizada = categoriasEdades.filter(c => c.id !== id);
        try {
          const { error } = await supabase.from('configuracion_web').upsert({
            clave: 'categorias_edades',
            valor: listaActualizada
          });
          if (error) throw error;
          setCategoriasEdades(listaActualizada);
          mostrarToast("Categoría eliminada", "exito");
        } catch (err) {
          mostrarToast("Error al eliminar categoría: " + err.message, "error");
        }
      }
    });
  };

  // --- GESTIÓN DE CLASES MODELO GRATUITAS POR SEDE ---
  const handleGuardarClaseModelo = async (e) => {
    e.preventDefault();
    if (!formClaseModelo.sede) {
      return mostrarToast("Selecciona la sede para la clase modelo.", "error");
    }
    if (!formClaseModelo.fecha) {
      return mostrarToast("Ingresa la fecha de la clase modelo.", "error");
    }

    const nombreSede = formClaseModelo.sede;
    const datosGuardar = {
      activo: formClaseModelo.activo !== false,
      fecha: formClaseModelo.fecha,
      hora: formClaseModelo.hora.trim() || '4:00 PM - 6:30 PM',
      disciplinas: formClaseModelo.disciplinas.length > 0 ? formClaseModelo.disciplinas : ['Básquetbol', 'Voleibol'],
      edades: formClaseModelo.edades.trim() || 'De 6 a 17 años',
      titulo: formClaseModelo.titulo.trim() || 'Gran Clase Modelo Gratuita',
      descripcion: formClaseModelo.descripcion.trim()
    };

    const nuevoMapa = {
      ...clasesModeloSedes,
      [nombreSede]: datosGuardar
    };

    try {
      const { error } = await supabase.from('configuracion_web').upsert({
        clave: 'clases_modelo_sedes',
        valor: nuevoMapa
      });
      if (error) throw error;

      setClasesModeloSedes(nuevoMapa);
      handleCancelarEdicionClase();
      mostrarToast(`Clase modelo de ${nombreSede} programada para el ${formatearFechaCorta(datosGuardar.fecha)}.`, "exito");
    } catch (err) {
      mostrarToast("Error al guardar: " + err.message, "error");
    }
  };

  const handleMoverFechaClaseModelo = async (nombreSede, nuevaFecha) => {
    if (!nuevaFecha) return;
    const actual = clasesModeloSedes[nombreSede] || {};
    const nuevoMapa = {
      ...clasesModeloSedes,
      [nombreSede]: {
        ...actual,
        fecha: nuevaFecha,
        activo: true
      }
    };

    try {
      const { error } = await supabase.from('configuracion_web').upsert({
        clave: 'clases_modelo_sedes',
        valor: nuevoMapa
      });
      if (error) throw error;
      setClasesModeloSedes(nuevoMapa);
      mostrarToast(`Fecha de ${nombreSede} actualizada al ${formatearFechaCorta(nuevaFecha)}.`, "exito");
    } catch (err) {
      mostrarToast("Error al actualizar fecha: " + err.message, "error");
    }
  };

  const handleToggleActivoClaseModelo = async (nombreSede) => {
    const actual = clasesModeloSedes[nombreSede];
    if (!actual) return;
    const nuevoEstado = actual.activo === false;
    const nuevoMapa = {
      ...clasesModeloSedes,
      [nombreSede]: { ...actual, activo: nuevoEstado }
    };

    try {
      const { error } = await supabase.from('configuracion_web').upsert({
        clave: 'clases_modelo_sedes',
        valor: nuevoMapa
      });
      if (error) throw error;
      setClasesModeloSedes(nuevoMapa);
      mostrarToast(nuevoEstado ? `Clase modelo de ${nombreSede} activada.` : `Clase modelo de ${nombreSede} pausada.`, "info");
    } catch (err) {
      mostrarToast("Error: " + err.message, "error");
    }
  };

  const handleEliminarClaseModelo = (nombreSede) => {
    setConfirmacion({
      mensaje: `¿Deseas eliminar la clase modelo programada para ${nombreSede}?`,
      peligroso: true,
      onConfirmar: async () => {
        setConfirmacion(null);
        const copia = { ...clasesModeloSedes };
        delete copia[nombreSede];
        try {
          const { error } = await supabase.from('configuracion_web').upsert({
            clave: 'clases_modelo_sedes',
            valor: copia
          });
          if (error) throw error;
          setClasesModeloSedes(copia);
          if (sedeEnEdicionClase === nombreSede) handleCancelarEdicionClase();
          mostrarToast(`Clase modelo de ${nombreSede} eliminada.`, "exito");
        } catch (err) {
          mostrarToast("Error: " + err.message, "error");
        }
      }
    });
  };

  const handleIniciarEdicionClase = (nombreSede, datos) => {
    setSedeEnEdicionClase(nombreSede);
    setFormClaseModelo({
      sede: nombreSede,
      fecha: datos.fecha || '',
      hora: datos.hora || '4:00 PM - 6:30 PM',
      disciplinas: Array.isArray(datos.disciplinas) ? datos.disciplinas : ['Básquetbol', 'Voleibol'],
      edades: datos.edades || 'De 6 a 17 años',
      titulo: datos.titulo || 'Gran Clase Modelo Gratuita',
      descripcion: datos.descripcion || '',
      activo: datos.activo !== false
    });
    document.getElementById('editor-clases-modelo')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCancelarEdicionClase = () => {
    setSedeEnEdicionClase(null);
    setFormClaseModelo({
      sede: '',
      fecha: '',
      hora: '4:00 PM - 6:30 PM',
      disciplinas: ['Básquetbol', 'Voleibol'],
      edades: 'De 6 a 17 años',
      titulo: 'Gran Clase Modelo Gratuita',
      descripcion: '',
      activo: true
    });
  };

  return (
    <div className="space-y-6 max-w-5xl animate-in fade-in duration-300">
      
      {/* CABECERA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-2">
            <Tag className="w-7 h-7 text-[#F7B52C]" /> Promociones: Banners & Tarjetas
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Administra los flyers y botones de WhatsApp por cada sede de forma individual.
          </p>
        </div>
      </div>

      {/* =========================================================================
          BARRA DE FILTRO POR SEDE (PESTAÑAS CON CONTADOR)
         ========================================================================= */}
      <div className="p-3 sm:p-4 rounded-2xl bg-[#071527] border border-slate-800 space-y-2 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase text-slate-300 tracking-wider flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-[#00B4A7]" /> Filtrar por Sede:
          </span>

          <span className="text-[11px] text-slate-400 font-mono">
            {filtroSedeAdmin === 'TODAS' 
              ? `Todas (${promociones.length} tarjetas)` 
              : `${filtroSedeAdmin} (${promocionesFiltradasAdmin.length})`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {/* BOTÓN TODAS */}
          <button
            type="button"
            onClick={() => setFiltroSedeAdmin('TODAS')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              filtroSedeAdmin === 'TODAS'
                ? 'bg-[#00B4A7] text-slate-950 border-[#00B4A7] font-black shadow-sm'
                : 'bg-[#040914] text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
            }`}
          >
            Todas ({promociones.length})
          </button>

          {/* BOTONES INDIVIDUALES DE CADA SEDE */}
          {sedes.map((s) => {
            const cantidad = contarPromosDeSede(s.nombre);
            const estaActivo = filtroSedeAdmin === s.nombre;
            const tieneBanner = Boolean(bannersSedes[s.nombre]?.flyer_url);

            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setFiltroSedeAdmin(s.nombre)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
                  estaActivo
                    ? 'bg-[#F7B52C] text-slate-950 border-[#F7B52C] font-black shadow-sm'
                    : 'bg-[#040914] text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
                }`}
              >
                <span>📍 {s.nombre}</span>
                
                {/* Contador de tarjetas */}
                <span className={`text-[10px] px-1.5 py-0.2 rounded-md font-mono font-bold ${
                  estaActivo ? 'bg-slate-950/80 text-[#F7B52C]' : 'bg-[#071527] text-slate-400'
                }`}>
                  {cantidad}
                </span>

                {/* Puntito verde si ya tiene banner subido */}
                {tieneBanner && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" title="Banner oficial cargado" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* =========================================================================
          1. BANNERS PROMOCIONALES (FILTRADO POR LA SEDE ELEGIDA)
         ========================================================================= */}
      <div className="bg-[#071527] border border-slate-800 hover:border-slate-700/80 rounded-2xl shadow-sm overflow-hidden transition-all">
        <button
          type="button"
          onClick={() => toggleSeccion('bannersSedes')}
          className="w-full p-4 sm:p-5 flex items-center justify-between text-left hover:bg-slate-800/30 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#F7B52C]/10 text-[#F7B52C]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black text-white">
                Banners Oficiales (Flyers por Sede)
              </h2>
              <p className="text-xs text-slate-400">
                {filtroSedeAdmin === 'TODAS' 
                  ? 'Mostrando flyers de todas las sedes.' 
                  : `Mostrando flyer exclusivo de la sede ${filtroSedeAdmin}.`}
              </p>
            </div>
          </div>
          {seccionAbierta.bannersSedes ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
        </button>

        {seccionAbierta.bannersSedes && (
          <div className="p-4 sm:p-5 pt-0 space-y-4 border-t border-slate-800/80 text-xs">
            {/* BARRA DE ACCIÓN RÁPIDA MASIVA */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 bg-[#040914] rounded-xl border border-slate-800/80">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#F7B52C]" /> Acciones rápidas para promociones:
                </span>
                <span className="text-[11px] text-slate-400">
                  ({Object.keys(bannersSedes).filter(k => (bannersSedes[k]?.flyer_url || bannersSedes[k]?.flyer_basquet_url || bannersSedes[k]?.flyer_voley_url) && bannersSedes[k]?.activo !== false).length} sedes activas)
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePausarTodasLasPromociones}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/20 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                  title="Oculta las promociones de todas las sedes en la web sin borrar los flyers"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  Pausar todas
                </button>
                <button
                  type="button"
                  onClick={handleActivarTodasLasPromociones}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                  title="Vuelve a mostrar los flyers en la web"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Activar todas
                </button>
                <button
                  type="button"
                  onClick={handleEliminarTodasLasPromociones}
                  className="px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                  title="Elimina todos los flyers de promoción de todas las sedes"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Quitar todos los flyers
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {sedes
                .filter(s => filtroSedeAdmin === 'TODAS' || s.nombre === filtroSedeAdmin)
                .map((s) => {
                  const promo = bannersSedes[s.nombre] || {};
                  const tieneAlgunFlyer = Boolean(promo.flyer_url || promo.flyer_basquet_url || promo.flyer_voley_url);
                  const esActivo = promo.activo !== false && tieneAlgunFlyer;

                  const renderSlotFlyer = (tipo, titulo) => {
                    const keyUrl = tipo === 'general' ? 'flyer_url' : `flyer_${tipo}_url`;
                    const flyerUrl = promo[keyUrl];
                    const estaSubiendoSlot = subiendoSede === `${s.nombre}-${tipo}`;

                    if (flyerUrl) {
                      return (
                        <div className="flex-1 space-y-1.5">
                          <p className="text-[10px] font-bold text-center text-slate-400 uppercase tracking-wider">{titulo}</p>
                          <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-black border border-slate-800 shadow group">
                            <img loading="lazy" src={flyerUrl} alt={s.nombre} className="w-full h-full object-cover" />
                            <label className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 text-white font-bold cursor-pointer text-xs">
                              <Upload className="w-4 h-4 text-[#F7B52C]" />
                              <span>Cambiar</span>
                              <input
                                type="file"
                                accept="image/*"
                                disabled={estaSubiendoSlot}
                                onChange={(e) => handleSubirFlyerSede(s.nombre, e.target.files?.[0], tipo)}
                                className="hidden"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => handleEliminarBannerSede(s.nombre, tipo)}
                              className="absolute top-1.5 right-1.5 bg-red-600/90 hover:bg-red-500 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity shadow cursor-pointer"
                              title="Eliminar"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div className="flex-1 space-y-1.5 flex flex-col">
                        <p className="text-[10px] font-bold text-center text-slate-400 uppercase tracking-wider">{titulo}</p>
                        <label className="flex-1 rounded-xl border border-dashed border-slate-800 hover:border-[#00B4A7] bg-slate-900/30 hover:bg-slate-900/60 flex flex-col items-center justify-center gap-1.5 text-slate-400 hover:text-white transition-all cursor-pointer p-3 text-center min-h-[110px]">
                          {estaSubiendoSlot ? <Loader2 className="w-4 h-4 animate-spin text-[#00B4A7]" /> : <Upload className="w-4 h-4 text-slate-400 hover:text-[#00B4A7]" />}
                          <span className="font-semibold text-[11px] text-slate-300">Subir flyer</span>
                          <span className="text-[9px] text-slate-500 font-normal">Formato vertical</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={estaSubiendoSlot}
                            onChange={(e) => handleSubirFlyerSede(s.nombre, e.target.files?.[0], tipo)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    );
                  };

                  return (
                    <div
                      key={s.id}
                      className={`p-3.5 rounded-xl border flex flex-col justify-between space-y-3 transition-all ${
                        esActivo ? 'bg-[#040914] border-slate-800/90 hover:border-slate-700 shadow-sm' : 'bg-[#040914]/60 border-dashed border-slate-800/80 opacity-75'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between pb-2 border-b border-slate-800 mb-2.5">
                          <strong className="text-white text-xs font-black uppercase truncate flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#00B4A7]" /> {s.nombre}
                          </strong>

                          {tieneAlgunFlyer && (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleActivoBanner(s.nombre)}
                                className={`cursor-pointer text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border transition-all ${
                                  esActivo
                                    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30 hover:bg-emerald-500/20'
                                    : 'text-amber-300 bg-amber-500/10 border-amber-500/30 hover:bg-amber-500/20'
                                }`}
                                title={esActivo ? "Clic para pausar (ocultar de la web)" : "Clic para activar (mostrar en la web)"}
                              >
                                {esActivo ? '● Activo' : '⏸ Pausado'}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleQuitarTodosLosFlyersDeSede(s.nombre)}
                                className="p-1 px-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 hover:border-red-500/40 text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer"
                                title={`Quitar todos los flyers de promoción de ${s.nombre}`}
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Quitar</span>
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="flex gap-2">
                          {renderSlotFlyer('basquet', 'Básquet')}
                          {renderSlotFlyer('voley', 'Vóley')}
                        </div>

                        {tieneAlgunFlyer && (
                          <div className="pt-2 mt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[10px]">
                            <span className={esActivo ? 'text-emerald-400/80' : 'text-amber-400/80'}>
                              {esActivo ? '✓ Visible en web' : '⚠ Oculto en web'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuitarTodosLosFlyersDeSede(s.nombre)}
                              className="text-red-400 hover:text-red-300 font-bold flex items-center gap-1 cursor-pointer transition-colors"
                              title={`Eliminar ambos flyers de ${s.nombre}`}
                            >
                              <Trash2 className="w-3 h-3" /> Quitar promociones
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </div>

      {/* =========================================================================
          2. EDITOR DE TEXTOS Y PRECIOS DE LAS TARJETAS (FILTRADO POR SEDE)
         ========================================================================= */}
      <div id="editor-tarjetas-promos" className="bg-[#071527] border border-slate-800 hover:border-slate-700/80 rounded-2xl shadow-sm overflow-hidden transition-all">
        <button
          type="button"
          onClick={() => toggleSeccion('tarjetasPromos')}
          className="w-full p-4 sm:p-5 flex items-center justify-between text-left hover:bg-slate-800/30 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#00B4A7]/10 text-[#00B4A7]">
              <Edit2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black text-white">
                Tarjetas de Promoción ({promocionesFiltradasAdmin.length} mostradas)
              </h2>
              <p className="text-xs text-slate-400">
                {filtroSedeAdmin === 'TODAS'
                  ? 'Mostrando tarjetas de todas las sedes.'
                  : `Filtradas exclusivamente para ${filtroSedeAdmin}.`}
              </p>
            </div>
          </div>
          {seccionAbierta.tarjetasPromos ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
        </button>

        {seccionAbierta.tarjetasPromos && (
          <div className="p-4 sm:p-5 pt-0 space-y-5 border-t border-slate-800/80 text-xs">
            
            {/* FORMULARIO EDITAR / CREAR TARJETA */}
            <form onSubmit={handleGuardarTarjetaPromo} className="p-4 bg-[#040914] rounded-xl border border-slate-800/80 space-y-3.5">
              <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                <span className="text-xs font-bold uppercase text-slate-200 flex items-center gap-1.5">
                  {promoEnEdicionId ? <Edit2 className="w-3.5 h-3.5 text-[#F7B52C]" /> : <Plus className="w-3.5 h-3.5 text-[#00B4A7]" />}
                  <span>{promoEnEdicionId ? 'Editando Textos de la Tarjeta' : `Nueva Tarjeta de Promoción ${filtroSedeAdmin !== 'TODAS' ? `(${filtroSedeAdmin})` : ''}`}</span>
                </span>

                {promoEnEdicionId && (
                  <button
                    type="button"
                    onClick={handleCancelarEdicionPromo}
                    className="text-xs text-slate-400 hover:text-white flex items-center gap-1 font-bold cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Cancelar Edición
                  </button>
                )}
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-slate-300 font-bold mb-1">Título de la Tarjeta *:</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. PROMO X3 (3 MESES) - LICEO NAVAL"
                    value={formPromo.titulo}
                    onChange={e => setFormPromo({ ...formPromo, titulo: e.target.value })}
                    className="w-full bg-[#071527] border border-slate-800 focus:border-[#00B4A7] p-2.5 rounded-xl text-white font-medium text-xs focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">Sede correspondiente *:</label>
                  <select
                    value={formPromo.sede}
                    onChange={e => setFormPromo({ ...formPromo, sede: e.target.value })}
                    className="w-full bg-[#071527] border border-slate-800 focus:border-[#00B4A7] p-2.5 rounded-xl text-white font-medium text-xs cursor-pointer focus:outline-none transition-colors"
                  >
                    <option value="">Todas las Sedes</option>
                    {sedes.map(s => (
                      <option key={s.id} value={s.nombre}>📍 {s.nombre}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">Precio / Inversión (S/.) *:</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. S/ 450 o S/ 550 con uniforme"
                    value={formPromo.valor_beneficio}
                    onChange={e => setFormPromo({ ...formPromo, valor_beneficio: e.target.value })}
                    className="w-full bg-[#071527] border border-slate-800 focus:border-[#F7B52C] p-2.5 rounded-xl text-[#F7B52C] font-mono font-bold text-xs focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">Vigencia:</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFormPromo({ ...formPromo, es_permanente: !formPromo.es_permanente })}
                      className={`px-3 py-2 rounded-xl font-bold text-xs border cursor-pointer transition-all ${
                        formPromo.es_permanente ? 'bg-[#F7B52C] text-slate-950 border-[#F7B52C]' : 'bg-[#071527] text-slate-400 border-slate-800 hover:text-white'
                      }`}
                    >
                      {formPromo.es_permanente ? 'Permanente' : 'Con Fecha'}
                    </button>
                    {!formPromo.es_permanente && (
                      <input
                        type="date"
                        value={formPromo.valido_hasta}
                        onChange={e => setFormPromo({ ...formPromo, valido_hasta: e.target.value })}
                        className="w-full bg-[#071527] border border-slate-800 p-2 rounded-xl text-white font-mono text-xs focus:outline-none focus:border-[#00B4A7]"
                      />
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">
                  Descripción (Días, Horas y Qué incluye):
                </label>
                <textarea
                  rows={2}
                  placeholder="Ej. Plan trimestral para Básquetbol (10 a 13 años). Días: Lunes, Miércoles y Viernes..."
                  value={formPromo.descripcion}
                  onChange={e => setFormPromo({ ...formPromo, descripcion: e.target.value })}
                  className="w-full bg-[#071527] border border-slate-800 focus:border-[#00B4A7] p-2.5 rounded-xl text-white text-xs leading-relaxed focus:outline-none transition-colors"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                {promoEnEdicionId && (
                  <button
                    type="button"
                    onClick={handleCancelarEdicionPromo}
                    className="px-4 py-2 text-slate-400 hover:text-white font-bold text-xs"
                  >
                    Cancelar
                  </button>
                )}

                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#00B4A7] hover:bg-[#00c9ba] text-slate-950 font-bold uppercase tracking-wider text-xs rounded-xl shadow cursor-pointer flex items-center gap-1.5 transition-all"
                >
                  <Check className="w-4 h-4" />
                  <span>{promoEnEdicionId ? 'Guardar Cambios' : 'Guardar Tarjeta'}</span>
                </button>
              </div>
            </form>

            {/* =========================================================================
                BARRA DE BÚSQUEDA Y FILTRADO RÁPIDO DE TARJETAS POR SEDE
               ========================================================================= */}
            <div className="p-3.5 bg-[#040914] rounded-xl border border-slate-800/80 space-y-2.5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* SELECTOR RÁPIDO DE SEDE */}
                <div className="flex-1">
                  <label className="block text-[11px] font-bold text-slate-300 mb-1 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#00B4A7]" /> Filtrar por Sede:
                  </label>
                  <select
                    value={filtroSedeAdmin}
                    onChange={(e) => setFiltroSedeAdmin(e.target.value)}
                    className="w-full bg-[#071527] border border-slate-700 hover:border-[#00B4A7] text-white p-2.5 rounded-xl font-bold text-xs cursor-pointer focus:outline-none focus:border-[#00B4A7] transition-colors"
                  >
                    <option value="TODAS">🏢 Todas las Sedes ({promociones.length} promociones en total)</option>
                    {sedes.map((s) => {
                      const count = contarPromosDeSede(s.nombre);
                      return (
                        <option key={s.id} value={s.nombre}>
                          📍 {s.nombre} ({count} {count === 1 ? 'tarjeta' : 'tarjetas'})
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* BUSCADOR EN VIVO */}
                <div className="flex-1">
                  <label className="block text-[11px] font-bold text-slate-300 mb-1 flex items-center gap-1.5">
                    <Search className="w-3.5 h-3.5 text-[#F7B52C]" /> Buscar promoción:
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={busquedaPromo}
                      onChange={(e) => setBusquedaPromo(e.target.value)}
                      placeholder="Buscar por título, precio (ej. S/ 440), edad o deporte..."
                      className="w-full bg-[#071527] border border-slate-700 hover:border-[#F7B52C] focus:border-[#F7B52C] text-white pl-3 pr-8 py-2.5 rounded-xl text-xs placeholder-slate-500 font-medium transition-colors"
                    />
                    {busquedaPromo && (
                      <button
                        type="button"
                        onClick={() => setBusquedaPromo('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                        title="Limpiar búsqueda"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* FILTROS ADICIONALES (DEPORTE Y ESTADO) */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-800/80">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] uppercase font-bold text-slate-400 mr-1">Deporte:</span>
                  {[
                    { id: 'TODOS', label: 'Todos' },
                    { id: 'BASQUET', label: '🏀 Básquet' },
                    { id: 'VOLEY', label: '🏐 Vóley' },
                  ].map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setFiltroDeportePromo(d.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                        filtroDeportePromo === d.id
                          ? 'bg-[#F7B52C] text-slate-950 border-[#F7B52C] shadow-sm'
                          : 'bg-[#071527] text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] uppercase font-bold text-slate-400 mr-1">Estado:</span>
                  {[
                    { id: 'TODOS', label: 'Todos' },
                    { id: 'VISIBLE', label: '👁️ Visibles' },
                    { id: 'OCULTO', label: '🔒 Ocultas' },
                  ].map((est) => (
                    <button
                      key={est.id}
                      type="button"
                      onClick={() => setFiltroEstadoPromo(est.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                        filtroEstadoPromo === est.id
                          ? 'bg-[#00B4A7] text-slate-950 border-[#00B4A7] shadow-sm'
                          : 'bg-[#071527] text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
                      }`}
                    >
                      {est.label}
                    </button>
                  ))}

                  {(filtroSedeAdmin !== 'TODAS' || busquedaPromo || filtroDeportePromo !== 'TODOS' || filtroEstadoPromo !== 'TODOS') && (
                    <button
                      type="button"
                      onClick={() => {
                        setFiltroSedeAdmin('TODAS');
                        setBusquedaPromo('');
                        setFiltroDeportePromo('TODOS');
                        setFiltroEstadoPromo('TODOS');
                      }}
                      className="text-[11px] text-red-400 hover:text-red-300 font-bold ml-2 underline cursor-pointer"
                    >
                      Restablecer filtros
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* LISTADO DE TARJETAS FILTRADAS */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-black text-white">
                  Tarjetas de {filtroSedeAdmin === 'TODAS' ? 'todas las sedes' : filtroSedeAdmin} ({promocionesFiltradasAdmin.length} encontradas)
                </h3>
                {filtroSedeAdmin !== 'TODAS' && (
                  <button
                    type="button"
                    onClick={() => setFiltroSedeAdmin('TODAS')}
                    className="text-[11px] text-[#00B4A7] hover:underline font-bold"
                  >
                    Ver todas las sedes
                  </button>
                )}
              </div>

              {promocionesFiltradasAdmin.length === 0 ? (
                <div className="p-8 text-center rounded-2xl bg-[#040914] border border-dashed border-slate-800 space-y-3">
                  <div className="w-10 h-10 rounded-full bg-slate-800/80 text-slate-400 mx-auto flex items-center justify-center">
                    <Search className="w-5 h-5" />
                  </div>
                  <p className="text-xs text-slate-300 font-bold">
                    No se encontraron tarjetas de promoción con los filtros actuales.
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Prueba cambiando la sede seleccionada o limpiando el texto de búsqueda.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setFiltroSedeAdmin('TODAS');
                      setBusquedaPromo('');
                      setFiltroDeportePromo('TODOS');
                      setFiltroEstadoPromo('TODOS');
                    }}
                    className="px-4 py-1.5 rounded-xl bg-[#00B4A7]/15 hover:bg-[#00B4A7]/25 text-[#00B4A7] font-bold text-xs border border-[#00B4A7]/30 transition-all cursor-pointer"
                  >
                    Restablecer todos los filtros
                  </button>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {promocionesFiltradasAdmin.map(p => (
                  <div
                    key={p.id}
                    className={`p-3.5 rounded-xl border flex flex-col justify-between space-y-2.5 transition-all ${
                      promoEnEdicionId === p.id 
                        ? 'bg-[#071527] border-[#F7B52C] ring-1 ring-[#F7B52C]/40' 
                        : 'bg-[#040914] border-slate-800 hover:border-slate-700 shadow-sm'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-bold text-white text-xs leading-snug">{p.titulo}</h4>
                        <span className="font-mono font-bold text-xs px-2 py-0.5 rounded-lg bg-amber-500/10 text-[#F7B52C] border border-[#F7B52C]/30 shrink-0">
                          {p.valor_beneficio}
                        </span>
                      </div>

                      {p.descripcion && (
                        <p className="text-slate-400 text-xs line-clamp-2 whitespace-pre-line leading-relaxed">{p.descripcion}</p>
                      )}

                      {p.sede && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-[#00B4A7] bg-[#00B4A7]/10 border border-[#00B4A7]/20 px-2 py-0.5 rounded-md font-semibold">
                          📍 {p.sede}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs">
                      <button
                        type="button"
                        onClick={() => handleIniciarEditarPromo(p)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white font-medium text-xs flex items-center gap-1.5 cursor-pointer border border-slate-700/60 transition-colors"
                      >
                        <Edit2 className="w-3 h-3 text-[#F7B52C]" />
                        <span>Editar</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleVisibilidadTarjeta(p.id, p.visible_en_web !== false)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 cursor-pointer transition-colors"
                          title={p.visible_en_web !== false ? "Visible en web" : "Oculta en web"}
                        >
                          {p.visible_en_web !== false ? <Eye className="w-3.5 h-3.5 text-emerald-400" /> : <EyeOff className="w-3.5 h-3.5 text-slate-500" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleEliminarTarjetaPromo(p.id)}
                          className="p-1.5 rounded-lg text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 cursor-pointer transition-colors"
                          title="Eliminar tarjeta"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            </div>

          </div>
        )}
      </div>

      {/* =========================================================================
          3. CLASES MODELO GRATUITAS & EVENTOS POR SEDE (DESACTIVACIÓN AUTOMÁTICA)
         ========================================================================= */}
      <div id="editor-clases-modelo" className="bg-[#071527] border border-slate-800 hover:border-slate-700/80 rounded-2xl shadow-sm overflow-hidden transition-all">
        <button
          type="button"
          onClick={() => toggleSeccion('claseModelo')}
          className="w-full p-4 sm:p-5 flex items-center justify-between text-left hover:bg-slate-800/30 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#F7B52C]/10 text-[#F7B52C]">
              <CalendarIcon className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-black text-white">
                  Clases Modelo Gratuitas & Eventos por Sede
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-[#00B4A7]/15 text-[#00B4A7] font-mono text-[10px] font-bold border border-[#00B4A7]/30">
                  Auto-desactivación
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Programa fechas de clases modelo por sede. Cuando la fecha pasa, se desactiva sola en la web.
              </p>
            </div>
          </div>
          {seccionAbierta.claseModelo ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
        </button>

        {seccionAbierta.claseModelo && (
          <div className="p-4 sm:p-5 pt-0 space-y-5 border-t border-slate-800/80 text-xs">
            
            {/* FORMULARIO AGREGAR / EDITAR CLASE MODELO */}
            <form onSubmit={handleGuardarClaseModelo} className="p-4 bg-[#040914] rounded-xl border border-slate-800/80 space-y-3.5 shadow-sm">
              <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                <span className="text-xs font-bold uppercase text-[#F7B52C] flex items-center gap-1.5">
                  {sedeEnEdicionClase ? <Edit2 className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  {sedeEnEdicionClase ? `Editando Clase Modelo de ${sedeEnEdicionClase}` : '+ Programar Nueva Clase Modelo Gratuita'}
                </span>

                {sedeEnEdicionClase && (
                  <button
                    type="button"
                    onClick={handleCancelarEdicionClase}
                    className="text-xs text-slate-400 hover:text-white flex items-center gap-1 font-bold cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Cancelar Edición
                  </button>
                )}
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                {/* SEDE */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#00B4A7]" /> Sede deportiva *:
                  </label>
                  <select
                    required
                    value={formClaseModelo.sede}
                    onChange={e => setFormClaseModelo({ ...formClaseModelo, sede: e.target.value })}
                    className="w-full bg-[#071527] border border-slate-700 hover:border-[#00B4A7] p-2.5 rounded-xl text-white font-bold cursor-pointer focus:outline-none focus:border-[#00B4A7]"
                  >
                    <option value="">Selecciona una sede...</option>
                    {sedes.map(s => (
                      <option key={s.id} value={s.nombre}>📍 {s.nombre}</option>
                    ))}
                  </select>
                </div>

                {/* FECHA DEL EVENTO */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1 flex items-center gap-1">
                    <CalendarIcon className="w-3.5 h-3.5 text-[#F7B52C]" /> Fecha de la Clase *:
                  </label>
                  <input
                    type="date"
                    required
                    value={formClaseModelo.fecha}
                    onChange={e => setFormClaseModelo({ ...formClaseModelo, fecha: e.target.value })}
                    className="w-full bg-[#071527] border border-slate-700 hover:border-[#F7B52C] focus:border-[#F7B52C] p-2.5 rounded-xl text-white font-mono font-bold focus:outline-none"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    Si la fecha ya pasó, se ocultará sola de la web.
                  </p>
                </div>

                {/* HORARIO */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#00B4A7]" /> Horario / Turno:
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. 4:00 PM a 6:30 PM"
                    value={formClaseModelo.hora}
                    onChange={e => setFormClaseModelo({ ...formClaseModelo, hora: e.target.value })}
                    className="w-full bg-[#071527] border border-slate-700 p-2.5 rounded-xl text-white font-bold focus:outline-none focus:border-[#00B4A7]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                {/* DISCIPLINAS */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1">Disciplinas a incluir:</label>
                  <div className="flex flex-wrap gap-1.5">
                    {(() => {
                      const sedeActual = sedes.find(s => s.nombre === formClaseModelo.sede);
                      const deportesHorarios = (sedeActual?.horarios || []).map(h => h.deporte).filter(Boolean);
                      const opciones = Array.from(new Set(['Básquetbol', 'Voleibol', ...(sedeActual?.disciplinas || []), ...deportesHorarios]));
                      return opciones.map((dep) => {
                        const seleccionada = formClaseModelo.disciplinas.includes(dep);
                        const icono = obtenerIconoDeporte(dep);
                        return (
                          <button
                            key={dep}
                            type="button"
                            onClick={() => {
                              const nuevas = seleccionada
                                ? formClaseModelo.disciplinas.filter(d => d !== dep)
                                : [...formClaseModelo.disciplinas, dep];
                              setFormClaseModelo({ ...formClaseModelo, disciplinas: nuevas });
                            }}
                            className={`py-1.5 px-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1 ${
                              seleccionada
                                ? 'bg-[#00B4A7] text-slate-950 border-[#00B4A7] font-black'
                                : 'bg-[#071527] text-slate-400 border-slate-800 hover:text-white'
                            }`}
                          >
                            <span>{icono}</span>
                            <span>{dep}</span>
                          </button>
                        );
                      });
                    })()}
                  </div>
                </div>

                {/* EDADES */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1">Edades / Categorías:</label>
                  <input
                    type="text"
                    placeholder="Ej. De 6 a 17 años"
                    value={formClaseModelo.edades}
                    onChange={e => setFormClaseModelo({ ...formClaseModelo, edades: e.target.value })}
                    className="w-full bg-[#071527] border border-slate-700 p-2.5 rounded-xl text-white font-bold focus:outline-none focus:border-[#00B4A7]"
                  />
                </div>

                {/* TÍTULO */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1">Título del Evento:</label>
                  <input
                    type="text"
                    placeholder="Ej. Gran Clase Modelo Gratuita"
                    value={formClaseModelo.titulo}
                    onChange={e => setFormClaseModelo({ ...formClaseModelo, titulo: e.target.value })}
                    className="w-full bg-[#071527] border border-slate-700 p-2.5 rounded-xl text-white font-bold focus:outline-none focus:border-[#00B4A7]"
                  />
                </div>
              </div>

              {/* DESCRIPCIÓN */}
              <div>
                <label className="block text-slate-300 font-bold mb-1">
                  Descripción o Indicaciones para los Padres (Opcional):
                </label>
                <textarea
                  rows={2}
                  placeholder="Ej. Ven a conocer nuestras instalaciones techadas. Participa en los entrenamientos formativos. Cupos limitados por orden de llegada..."
                  value={formClaseModelo.descripcion}
                  onChange={e => setFormClaseModelo({ ...formClaseModelo, descripcion: e.target.value })}
                  className="w-full bg-[#071527] border border-slate-700 p-2.5 rounded-xl text-white text-xs leading-relaxed focus:outline-none focus:border-[#00B4A7]"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <label className="flex items-center gap-2 cursor-pointer text-slate-300 font-bold text-xs select-none">
                  <input
                    type="checkbox"
                    checked={formClaseModelo.activo}
                    onChange={e => setFormClaseModelo({ ...formClaseModelo, activo: e.target.checked })}
                    className="w-4 h-4 accent-[#00B4A7] rounded cursor-pointer"
                  />
                  <span>Evento activo en la web (mientras la fecha no haya pasado)</span>
                </label>

                <div className="flex gap-2">
                  {sedeEnEdicionClase && (
                    <button
                      type="button"
                      onClick={handleCancelarEdicionClase}
                      className="px-4 py-2 text-slate-400 hover:text-white font-bold cursor-pointer"
                    >
                      Cancelar
                    </button>
                  )}

                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-[#F7B52C] hover:bg-[#ffc247] text-slate-950 font-black uppercase tracking-wider rounded-xl shadow cursor-pointer flex items-center gap-1.5 transition-all transform hover:-translate-y-0.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>{sedeEnEdicionClase ? 'Guardar Cambios de la Clase' : '+ Programar Clase Modelo'}</span>
                  </button>
                </div>
              </div>
            </form>

            {/* LISTADO DE CLASES MODELO CONFIGURADAS */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-black text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#F7B52C]" />
                  <span>Sedes con Clase Modelo ({Object.keys(clasesModeloSedes).length})</span>
                </h3>
                <span className="text-[11px] text-slate-400">
                  Hoy es: <strong className="text-white font-mono">{formatearFechaCorta(fechaLima())}</strong>
                </span>
              </div>

              {Object.keys(clasesModeloSedes).length === 0 ? (
                <div className="p-8 text-center rounded-2xl bg-[#040914] border border-dashed border-slate-800 space-y-2">
                  <CalendarIcon className="w-8 h-8 text-slate-500 mx-auto opacity-50" />
                  <p className="text-xs text-slate-300 font-bold">No hay clases modelo programadas actualmente.</p>
                  <p className="text-[11px] text-slate-500">
                    Utiliza el formulario superior para programar una clase modelo gratuita en cualquier sede.
                  </p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3.5">
                  {Object.entries(clasesModeloSedes).map(([nombreSede, evento]) => {
                    const esVigente = esClaseModeloVigente(evento);
                    const hoyStr = fechaLima();
                    const fechaEvento = evento.fecha || '';
                    const fechaPasada = fechaEvento && fechaEvento < hoyStr;

                    return (
                      <div
                        key={nombreSede}
                        className={`p-3.5 rounded-xl border flex flex-col justify-between space-y-3 transition-all ${
                          esVigente 
                            ? 'bg-[#040914] border-amber-500/40 shadow-sm' 
                            : 'bg-[#040914] border-slate-800/80 hover:border-slate-700'
                        }`}
                      >
                        <div className="space-y-2">
                          {/* CABECERA DE LA TARJETA */}
                          <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-800/80">
                            <div>
                              <strong className="text-white text-xs font-black uppercase flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 text-[#00B4A7]" /> {nombreSede}
                              </strong>
                              <p className="text-[10px] text-slate-400 mt-0.5">{evento.titulo || 'Clase Modelo Gratuita'}</p>
                            </div>

                            {/* BADGE DE ESTADO */}
                            {esVigente ? (
                              <span className="text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20 text-[10px] font-mono font-bold flex items-center gap-1 shrink-0 animate-pulse">
                                ● Vigente en Web
                              </span>
                            ) : fechaPasada ? (
                              <span className="text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20 text-[10px] font-mono font-bold shrink-0" title="Se desactivó sola porque la fecha ya pasó">
                                ⏳ Fecha Pasada (Desactivada)
                              </span>
                            ) : (
                              <span className="text-slate-400 bg-slate-800 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0">
                                ⏸ Pausada
                              </span>
                            )}
                          </div>

                          {/* DATOS DEL EVENTO */}
                          <div className="space-y-1.5 text-[11px]">
                            <div className="flex items-center justify-between">
                              <span className="text-slate-400 font-bold">Fecha del Evento:</span>
                              <span className={`font-mono font-bold ${esVigente ? 'text-[#F7B52C]' : 'text-slate-400'}`}>
                                📅 {evento.fecha} ({formatearFechaCorta(evento.fecha)})
                              </span>
                            </div>

                            {evento.hora && (
                              <div className="flex items-center justify-between">
                                <span className="text-slate-400 font-bold">Horario:</span>
                                <span className="font-mono text-white">⏰ {evento.hora}</span>
                              </div>
                            )}

                            {evento.edades && (
                              <div className="flex items-center justify-between">
                                <span className="text-slate-400 font-bold">Edades:</span>
                                <span className="text-slate-200">🎯 {evento.edades}</span>
                              </div>
                            )}

                            <div className="flex items-center gap-1.5 pt-1">
                              {(evento.disciplinas || ['Básquetbol', 'Voleibol']).map(d => (
                                <span
                                  key={d}
                                  className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#071527] border border-slate-700 text-[#00B4A7]"
                                >
                                  {d.toLowerCase().includes('voley') ? '🏐' : '🏀'} {d}
                                </span>
                              ))}
                            </div>
                          </div>

                          {/* REPROGRAMADOR RÁPIDO DE FECHA ("MOVER FECHAS") */}
                          <div className="p-2.5 rounded-xl bg-[#071527] border border-slate-800 flex items-center justify-between gap-2 mt-2">
                            <span className="text-[10px] font-bold text-slate-300 flex items-center gap-1 shrink-0">
                              <CalendarIcon className="w-3 h-3 text-[#F7B52C]" /> Mover fecha:
                            </span>
                            <input
                              type="date"
                              value={evento.fecha || ''}
                              onChange={(e) => handleMoverFechaClaseModelo(nombreSede, e.target.value)}
                              className="bg-[#040914] border border-slate-700 hover:border-[#F7B52C] focus:border-[#F7B52C] text-white px-2 py-1 rounded-lg text-xs font-mono font-bold cursor-pointer"
                              title="Cambia la fecha de la clase modelo directamente para reactivarla"
                            />
                          </div>
                        </div>

                        {/* BOTONES DE EDICIÓN / ELIMINACIÓN */}
                        <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
                          <button
                            type="button"
                            onClick={() => handleToggleActivoClaseModelo(nombreSede)}
                            className="text-[11px] font-bold text-slate-400 hover:text-white cursor-pointer"
                          >
                            {evento.activo !== false ? 'Pausar' : 'Activar'}
                          </button>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleIniciarEdicionClase(nombreSede, evento)}
                              className="px-2.5 py-1 rounded-lg bg-[#F7B52C]/15 hover:bg-[#F7B52C]/25 text-[#F7B52C] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Edit2 className="w-3 h-3" />
                              <span>Editar</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleEliminarClaseModelo(nombreSede)}
                              className="p-1 rounded-lg text-red-400 hover:bg-red-950/40 hover:text-red-300 cursor-pointer"
                              title="Eliminar evento"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>
        )}
      </div>

      {/* =========================================================================
          🎯 GESTIÓN DE CATEGORÍAS DE EDAD
         ========================================================================= */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#071527] border border-slate-800 space-y-4 shadow-sm">
        <div className="flex items-center gap-2 mb-2">
          <Tag className="w-5 h-5 text-[#00B4A7]" />
          <h2 className="text-lg font-black text-white">Categorías de Edad</h2>
        </div>
        <p className="text-xs text-slate-400">
          Estas categorías aparecerán en el formulario de inscripción de la página principal.
        </p>

        <form onSubmit={handleAgregarCategoria} className="flex gap-2 items-end">
          <div className="flex-1">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">
              Nueva Categoría
            </label>
            <input
              type="text"
              value={nuevaCategoriaTexto}
              onChange={e => setNuevaCategoriaTexto(e.target.value)}
              placeholder="Ej: Mini (8 - 10 años)"
              className="w-full bg-[#040914] border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:border-[#00B4A7] focus:outline-none transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={!nuevaCategoriaTexto.trim()}
            className="px-4 py-2.5 rounded-xl font-bold bg-[#00B4A7] text-slate-950 hover:bg-[#00c9ba] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Agregar
          </button>
        </form>

        {categoriasEdades.length > 0 ? (
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2 mt-4">
            {categoriasEdades.map(cat => (
              <div key={cat.id} className="flex items-center justify-between p-3 rounded-xl bg-[#040914] border border-slate-800">
                <span className="text-sm font-bold text-slate-200">{cat.nombre}</span>
                <button
                  type="button"
                  onClick={() => handleEliminarCategoria(cat.id)}
                  className="p-1.5 rounded-lg text-red-400 hover:bg-red-950/40 hover:text-red-300 cursor-pointer transition-colors"
                  title="Eliminar categoría"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-[#040914] border border-slate-800 border-dashed text-center">
            <p className="text-sm text-slate-500">No hay categorías registradas.</p>
          </div>
        )}
      </div>

      <ModalConfirmacion
        abierto={!!confirmacion}
        mensaje={confirmacion?.mensaje || ''}
        textoConfirmar={confirmacion?.textoConfirmar || 'Confirmar'}
        peligroso={confirmacion?.peligroso || false}
        conInput={confirmacion?.conInput || false}
        valorInicial={confirmacion?.valorInicial || ''}
        placeholderInput={confirmacion?.placeholderInput || ''}
        onConfirmar={confirmacion?.onConfirmar || (() => setConfirmacion(null))}
        onCancelar={() => setConfirmacion(null)}
      />
    </div>
  );
}