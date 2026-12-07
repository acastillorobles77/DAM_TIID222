import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  ScrollView,
  Pressable,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import {
  obtenerCategorias,
  obtenerServiciosDisponiblesParaSolicitar,
  obtenerUsuarioActivoId,
  obtenerUsuarioPorId,
} from '../../bancoRepository';

const listaClasesBase = [
  // Salud
  { id: '17', categoria: 'Salud', titulo: 'Nutrición Básica', autor: 'Sofía Morales', duracion: '1 Hora', descripcion: 'Guía práctica para armar comidas balanceadas y mejorar tus hábitos diarios.', costo: '🪙 1 Credito', badge: '🥗' },
  { id: '18', categoria: 'Salud', titulo: 'Primeros Auxilios', autor: 'Mario Soto', duracion: '1.5 Horas', descripcion: 'Acciones esenciales ante emergencias comunes en casa o el trabajo.', costo: '🪙 1 Credito', badge: '🩺' },

  // Hogar
  { id: '19', categoria: 'Hogar', titulo: 'Reparaciones en Casa', autor: 'Carlos Ruiz', duracion: '2 Horas', descripcion: 'Aprende a resolver detalles básicos de plomería, pintura y mantenimiento.', costo: '🪙 1 Credito', badge: '🛠️' },
  { id: '20', categoria: 'Hogar', titulo: 'Organización y Limpieza', autor: 'Ana Torres', duracion: '1 Hora', descripcion: 'Métodos sencillos para mantener espacios ordenados y funcionales.', costo: '🪙 1 Credito', badge: '🏡' },

  // Deportes
  { id: '1', categoria: 'Deportes', titulo: 'Fútbol Soccer', autor: 'Luis Pérez', duracion: '2 Horas', descripcion: 'Aprende las diferentes alineaciones y tácticas para mejorar tu desempeño en la cancha.', costo: '🪙 1 Credito', badge: '⚽' },
  { id: '2', categoria: 'Deportes', titulo: 'Entrenamiento', autor: 'Carlos Ruiz', duracion: '1.5 Horas', descripcion: 'Rutinas de acondicionamiento físico funcional y fuerza corporal.', costo: '🪙 1 Credito', badge: '💪' },
  { id: '3', categoria: 'Deportes', titulo: 'Yoga y Estiramiento', autor: 'Ana Torres', duracion: '1 Hora', descripcion: 'Ejercicios de relajación, flexibilidad y respiración consciente.', costo: '🪙 1 Credito', badge: '🧘' },
  { id: '4', categoria: 'Deportes', titulo: 'Natación Básica', autor: 'Mario Soto', duracion: '2 Horas', descripcion: 'Técnicas de respiración y estilos básicos en el agua.', costo: '🪙 1.5 Creditos', badge: '🏊' },

  // Idiomas
  { id: '5', categoria: 'Idiomas', titulo: 'Inglés B2', autor: 'Diana Gómez', duracion: '1.5 Horas', descripcion: 'Práctica de gramática avanzada, vocabulario y fluidez conversacional.', costo: '🪙 1 Credito', badge: '🇬🇧' },
  { id: '6', categoria: 'Idiomas', titulo: 'Francés Básico', autor: 'Sofía Morales', duracion: '1 Hora', descripcion: 'Introducción al idioma francés, saludos y expresiones cotidianas.', costo: '🪙 1 Credito', badge: '🇫🇷' },
  { id: '7', categoria: 'Idiomas', titulo: 'Conversación Inglés', autor: 'Kevin Smith', duracion: '1 Hora', descripcion: 'Debates y charlas dinámicas para perder el miedo a hablar en inglés.', costo: '🪙 1 Credito', badge: '💬' },
  { id: '8', categoria: 'Idiomas', titulo: 'Japonés Inicial', autor: 'Akane Yuki', duracion: '2 Horas', descripcion: 'Aprende silabarios básicos (Hiragana/Katakana) y gramática elemental.', costo: '🪙 1.5 Creditos', badge: '🇯🇵' },

  // Tecnología
  { id: '9', categoria: 'Tecnología', titulo: 'React Native', autor: 'Aaron Ferrer', duracion: '2 Horas', descripcion: 'Maquetación de interfaces móviles limpias y responsivas con StyleSheet.', costo: '🪙 1 Credito', badge: '📱' },
  { id: '10', categoria: 'Tecnología', titulo: 'Python Fundamentos', autor: 'Kevin Smith', duracion: '1.5 Horas', descripcion: 'Lógica de programación, variables, estructuras de control y funciones.', costo: '🪙 1 Credito', badge: '🐍' },
  { id: '11', categoria: 'Tecnología', titulo: 'Bases de Datos SQL', autor: 'Berza López', duracion: '2 Horas', descripcion: 'Consultas multitabla, Joins, subconsultas y administración en MySQL.', costo: '🪙 1 Credito', badge: '🗄️' },
  { id: '12', categoria: 'Tecnología', titulo: 'Diseño UI/UX Figma', autor: 'Diana Gómez', duracion: '1.5 Horas', descripcion: 'Creación de prototipos interactivos y wireframes profesionales.', costo: '🪙 1.5 Creditos', badge: '🎨' },

  // Desarrollo Profesional
  { id: '13', categoria: 'Desarrollo Profesional', titulo: 'Finanzas Personales', autor: 'Berza López', duracion: '1 Hora', descripcion: 'Estrategias de ahorro, control de gastos y presupuestos inteligentes.', costo: '🪙 1 Credito', badge: '💼' },
  { id: '14', categoria: 'Desarrollo Profesional', titulo: 'Oratoria y Liderazgo', autor: 'Aaron Ferrer', duracion: '1.5 Horas', descripcion: 'Técnicas para hablar en público con seguridad y persuasión.', costo: '🪙 1 Credito', badge: '🎤' },
  { id: '15', categoria: 'Desarrollo Profesional', titulo: 'Gestión de Proyectos', autor: 'Carlos Ruiz', duracion: '2 Horas', descripcion: 'Metodologías ágiles y tradicionales para la administración de equipos.', costo: '🪙 1 Credito', badge: '📊' },
  { id: '16', categoria: 'Desarrollo Profesional', titulo: 'Excel Empresarial', autor: 'María López', duracion: '2 Horas', descripcion: 'Tablas dinámicas, fórmulas avanzadas y automatización básica.', costo: '🪙 1 Credito', badge: '📈' },
];

const categoriasBase = [
  'Salud',
  'Hogar',
  'Idiomas',
  'Tecnología',
  'Deportes',
  'Desarrollo Profesional',
];

export default function ExplorarServicios() {
  const params = useLocalSearchParams();
  const paramId = params.id ?? params.usuarioId ?? null;
  const categoriaInicial = params.categoria ? String(params.categoria) : 'Todas';
  const busquedaInicial = params.busqueda ? String(params.busqueda) : '';

  const [usuarioId, setUsuarioId] = useState(paramId ? String(paramId) : null);
  const [nombreUsuarioActual, setNombreUsuarioActual] = useState('');
  const [busqueda, setBusqueda] = useState(busquedaInicial);
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState(categoriaInicial);
  const [categoriasBD, setCategoriasBD] = useState([]);
  const [serviciosBD, setServiciosBD] = useState([]);

  useEffect(() => {
    if (params.categoria) {
      setCategoriaSeleccionada(String(params.categoria));
    }
    if (params.busqueda !== undefined) {
      setBusqueda(String(params.busqueda));
    }
  }, [params.categoria, params.busqueda]);

  useFocusEffect(
    useCallback(() => {
      let activo = true;
      const cargarDatos = async () => {
        const idActivo = paramId ?? (await obtenerUsuarioActivoId());
        if (!activo) return;

        const idStr = idActivo ? String(idActivo) : null;
        setUsuarioId(idStr);

        let nombreActual = '';
        if (idActivo) {
          const resUsuario = await obtenerUsuarioPorId(idActivo);
          if (!activo) return;
          nombreActual = String(
            resUsuario?.usuario?.nombre_completo || resUsuario?.usuario?.nombre || ''
          ).trim();
          setNombreUsuarioActual(nombreActual);
        } else {
          setNombreUsuarioActual('');
        }

        const [{ categorias }, { servicios }] = await Promise.all([
          obtenerCategorias(),
          obtenerServiciosDisponiblesParaSolicitar(idActivo),
        ]);
        if (!activo) return;
        if (Array.isArray(categorias)) setCategoriasBD(categorias);
        if (Array.isArray(servicios)) setServiciosBD(servicios);
      };

      cargarDatos();
      return () => {
        activo = false;
      };
    }, [paramId])
  );

  const clasesCombinadas = useMemo(() => {
    const idNum = usuarioId ? Number(usuarioId) : null;
    const nombreLimpio = nombreUsuarioActual.trim().toLowerCase();
    const mapa = new Map();

    listaClasesBase.forEach((c) => {
      const autorClase = String(c.autor || '').trim().toLowerCase();
      if (nombreLimpio && autorClase === nombreLimpio) return;
      mapa.set(c.titulo.trim().toLowerCase(), c);
    });

    serviciosBD.forEach((s) => {
      const estadoLimpio = String(s?.estado || 'Aprobado').trim().toLowerCase();
      if (estadoLimpio === 'eliminado') return;
      if (idNum && Number(s?.id_anunciante) === idNum) return;

      const autorServicio = String(s?.autor || '').trim().toLowerCase();
      if (nombreLimpio && autorServicio === nombreLimpio) return;

      const titulo = String(s?.nombre || '').trim();
      if (!titulo) return;
      const clave = titulo.toLowerCase();
      const costoNum = Number(s?.costo_creditos_hora) || 1;

      mapa.set(clave, {
        id: String(s.id_servicio),
        idAnunciante: s.id_anunciante,
        categoria: String(s.categoria || 'Tecnología'),
        titulo,
        autor: String(s.autor || 'Comunidad'),
        duracion: `${costoNum} ${costoNum === 1 ? 'Hora' : 'Horas'}`,
        descripcion: String(s.descripcion || 'Servicio disponible en la plataforma.'),
        costo: `🪙 ${costoNum} ${costoNum === 1 ? 'Credito' : 'Creditos'}`,
        badge: '📘',
      });
    });

    return Array.from(mapa.values()).filter((clase) => {
      if (idNum && clase.idAnunciante !== undefined && Number(clase.idAnunciante) === idNum) {
        return false;
      }
      if (nombreLimpio && String(clase.autor || '').trim().toLowerCase() === nombreLimpio) {
        return false;
      }
      return true;
    });
  }, [serviciosBD, usuarioId, nombreUsuarioActual]);

  const mapaCategorias = new Map();
  categoriasBase.forEach((nombre) => {
    mapaCategorias.set(nombre.trim().toLowerCase(), nombre);
  });
  categoriasBD.forEach((fila) => {
    const limpio = (fila?.nombre || '').trim();
    if (!limpio) return;
    const clave = limpio.toLowerCase();
    if (!mapaCategorias.has(clave)) {
      mapaCategorias.set(clave, limpio);
    }
  });
  clasesCombinadas.forEach((clase) => {
    const limpio = String(clase?.categoria || '').trim();
    if (!limpio) return;
    const clave = limpio.toLowerCase();
    if (!mapaCategorias.has(clave)) {
      mapaCategorias.set(clave, limpio);
    }
  });

  const categoriasSinTodas = Array.from(mapaCategorias.values());
  const categoriasDisponibles = ['Todas', ...categoriasSinTodas];

  const clasesFiltradas = clasesCombinadas.filter((clase) => {
    const coincideCategoria =
      categoriaSeleccionada === 'Todas' ||
      clase.categoria.toLowerCase() === categoriaSeleccionada.toLowerCase();

    const texto = busqueda.trim().toLowerCase();
    const coincideBusqueda =
      !texto ||
      clase.titulo.toLowerCase().includes(texto) ||
      clase.autor.toLowerCase().includes(texto) ||
      clase.categoria.toLowerCase().includes(texto);

    return coincideCategoria && coincideBusqueda;
  });

  const categoriasAMostrar =
    categoriaSeleccionada === 'Todas'
      ? categoriasSinTodas
      : categoriasSinTodas.filter(
          (c) => c.toLowerCase() === categoriaSeleccionada.toLowerCase()
        );

  const handleSeleccionarClase = (item) => {
    router.push({
      pathname: '/contratarservicio',
      params: {
        idServicio: String(item.id),
        usuarioId: usuarioId ? String(usuarioId) : '',
        titulo: item.titulo,
        categoria: item.categoria,
        duracion: item.duracion,
        descripcion: item.descripcion,
        autor: item.autor,
        costo: item.costo,
        badge: item.badge || '📘',
      },
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scrollContent}>

        <Text style={styles.subtitulo}>
          {categoriaSeleccionada === 'Todas'
            ? 'Explora las clases y conocimientos disponibles para aprender'
            : `Clases disponibles en ${categoriaSeleccionada}`}
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipsScroll}
          contentContainerStyle={styles.chipsContent}
        >
          {categoriasDisponibles.map((cat) => {
            const activa =
              cat.toLowerCase() === categoriaSeleccionada.toLowerCase();
            return (
              <Pressable
                key={cat}
                style={[styles.chip, activa && styles.chipActivo]}
                onPress={() => setCategoriaSeleccionada(cat)}
              >
                <Text style={[styles.chipTexto, activa && styles.chipTextoActivo]}>
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <TextInput
          style={styles.searchInput}
          placeholder="🔍 Buscar habilidades, clases o profesores..."
          placeholderTextColor="#9CA3AF"
          value={busqueda}
          onChangeText={setBusqueda}
        />

        {clasesFiltradas.length === 0 && (
          <View style={styles.noResultsContainer}>
            <Text style={styles.noResultsText}>
              {busqueda
                ? `No se encontraron resultados en "${categoriaSeleccionada}" para "${busqueda}"`
                : `Aún no hay clases registradas en "${categoriaSeleccionada}".`}
            </Text>
          </View>
        )}

        {categoriasAMostrar.map((nombreCat) => {
          const itemsCategoria = clasesFiltradas.filter(
            (c) => c.categoria.toLowerCase() === nombreCat.toLowerCase()
          );

          const estaEnfocada =
            categoriaSeleccionada.toLowerCase() === nombreCat.toLowerCase();

          if (itemsCategoria.length === 0 && !estaEnfocada) return null;

          return (
            <View key={nombreCat} style={styles.bloqueCategoria}>
              <View style={styles.categoriaHeader}>
                <Text style={styles.categoriaTitulo}>{nombreCat}</Text>
                <Pressable
                  onPress={() =>
                    setCategoriaSeleccionada(estaEnfocada ? 'Todas' : nombreCat)
                  }
                >
                  <Text style={styles.enlaceCategoria}>
                    {estaEnfocada ? 'Ver todas' : 'Entrar →'}
                  </Text>
                </Pressable>
              </View>

              {itemsCategoria.length === 0 ? (
                <View style={styles.vacioCategoriaBox}>
                  <Text style={styles.vacioCategoriaTexto}>
                    Próximamente habrá servicios en {nombreCat}.
                  </Text>
                </View>
              ) : (
                <ScrollView
                  horizontal={!estaEnfocada}
                  showsHorizontalScrollIndicator={false}
                  style={styles.horizontalScroll}
                  contentContainerStyle={
                    estaEnfocada ? styles.gridEnfocada : undefined
                  }
                >
                  {itemsCategoria.map((item) => (
                    <Pressable
                      key={`${item.id}-${item.titulo}`}
                      style={[
                        styles.servicioCard,
                        estaEnfocada && styles.servicioCardEnfocada,
                      ]}
                      onPress={() => handleSeleccionarClase(item)}
                    >
                      <View style={styles.servThumb}>
                        <Text style={styles.servBadge}>{item.badge || '📘'}</Text>
                      </View>
                      <Text style={styles.servTitulo}>{item.titulo}</Text>
                      <Text style={styles.servAutor}>👤 {item.autor}</Text>
                      <Text style={styles.servCosto}>{item.costo}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  scrollContent: { padding: 20, paddingBottom: 36 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    marginTop: 6,
  },
  backButton: { padding: 6, marginRight: 12 },
  backButtonText: { fontSize: 26, fontWeight: 'bold', color: '#1E3A8A' },
  tituloHeader: { fontSize: 22, fontWeight: 'bold', color: '#1E3A8A' },
  subtitulo: { fontSize: 13, color: '#6B7280', marginBottom: 14 },
  chipsScroll: { marginBottom: 14 },
  chipsContent: { paddingRight: 10, gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  chipActivo: {
    backgroundColor: '#1E3A8A',
    borderColor: '#1E3A8A',
  },
  chipTexto: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  chipTextoActivo: {
    color: '#FFFFFF',
  },
  searchInput: {
    width: '100%',
    height: 48,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 14,
    marginBottom: 18,
    fontSize: 14,
    color: '#1F2937',
  },
  noResultsContainer: { padding: 20, alignItems: 'center' },
  noResultsText: {
    fontSize: 14,
    color: '#6B7280',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  bloqueCategoria: { marginBottom: 8 },
  categoriaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  categoriaTitulo: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  enlaceCategoria: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1675E8',
  },
  vacioCategoriaBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    padding: 16,
    marginBottom: 10,
  },
  vacioCategoriaTexto: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  horizontalScroll: { marginBottom: 10 },
  gridEnfocada: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  servicioCard: {
    width: 145,
    backgroundColor: '#FFF',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginRight: 12,
    alignItems: 'center',
  },
  servicioCardEnfocada: {
    width: '47%',
    marginRight: 0,
  },
  servThumb: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  servBadge: { fontSize: 22 },
  servTitulo: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    minHeight: 34,
  },
  servAutor: {
    fontSize: 11,
    color: '#6B7280',
    marginVertical: 4,
    textAlign: 'center',
  },
  servCosto: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#10B981',
    textAlign: 'center',
  },
});