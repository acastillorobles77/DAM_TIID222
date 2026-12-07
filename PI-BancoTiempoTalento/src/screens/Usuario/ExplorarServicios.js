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
        setCategoriasBD(Array.isArray(categorias) ? categorias : []);
        setServiciosBD(Array.isArray(servicios) ? servicios : []);
      };

      cargarDatos();
      return () => {
        activo = false;
      };
    }, [paramId])
  );

  const serviciosReales = useMemo(() => {
    const idNum = usuarioId ? Number(usuarioId) : null;
    const nombreLimpio = nombreUsuarioActual.trim().toLowerCase();

    return serviciosBD
      .filter((s) => {
        const estadoLimpio = String(s?.estado || 'Aprobado').trim().toLowerCase();
        if (estadoLimpio === 'eliminado') return false;
        if (idNum && Number(s?.id_anunciante) === idNum) return false;

        const autorServicio = String(s?.autor || '').trim().toLowerCase();
        if (nombreLimpio && autorServicio === nombreLimpio) return false;

        const titulo = String(s?.nombre || '').trim();
        return Boolean(titulo);
      })
      .map((s) => {
        const titulo = String(s.nombre || '').trim();
        const costoNum = Number(s?.costo_creditos_hora) || 1;
        return {
          id: String(s.id_servicio),
          idAnunciante: s.id_anunciante,
          categoria: String(s.categoria || 'General').trim(),
          titulo,
          autor: String(s.autor || 'Usuario').trim(),
          duracion: `${costoNum} ${costoNum === 1 ? 'Hora' : 'Horas'}`,
          descripcion: String(s.descripcion || 'Servicio registrado en la comunidad.'),
          costo: `🪙 ${costoNum} ${costoNum === 1 ? 'Credito' : 'Creditos'}`,
          badge: '📘',
        };
      });
  }, [serviciosBD, usuarioId, nombreUsuarioActual]);

  const categoriasSinTodas = useMemo(() => {
    const mapaCategorias = new Map();

    categoriasBD.forEach((fila) => {
      const limpio = String(fila?.nombre || '').trim();
      if (!limpio) return;
      const clave = limpio.toLowerCase();
      if (!mapaCategorias.has(clave)) {
        mapaCategorias.set(clave, limpio);
      }
    });

    serviciosReales.forEach((clase) => {
      const limpio = String(clase?.categoria || '').trim();
      if (!limpio) return;
      const clave = limpio.toLowerCase();
      if (!mapaCategorias.has(clave)) {
        mapaCategorias.set(clave, limpio);
      }
    });

    return Array.from(mapaCategorias.values());
  }, [categoriasBD, serviciosReales]);

  const categoriasDisponibles = useMemo(
    () => ['Todas', ...categoriasSinTodas],
    [categoriasSinTodas]
  );

  const clasesFiltradas = useMemo(() => {
    return serviciosReales.filter((clase) => {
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
  }, [serviciosReales, categoriaSeleccionada, busqueda]);

  const categoriasAMostrar = useMemo(() => {
    if (categoriaSeleccionada !== 'Todas') {
      return categoriasSinTodas.filter(
        (c) => c.toLowerCase() === categoriaSeleccionada.toLowerCase()
      );
    }

    return categoriasSinTodas;
  }, [categoriaSeleccionada, categoriasSinTodas]);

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
            ? 'Explora los servicios registrados por otros usuarios'
            : `Servicios disponibles en ${categoriaSeleccionada}`}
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
          placeholder="🔍 Buscar servicios, habilidades o usuarios..."
          placeholderTextColor="#9CA3AF"
          value={busqueda}
          onChangeText={setBusqueda}
        />

        {categoriasAMostrar.length === 0 ? (
          <View style={styles.noResultsContainer}>
            <Text style={styles.noResultsText}>
              No hay categorías registradas en la base de datos.
            </Text>
          </View>
        ) : (
          categoriasAMostrar.map((nombreCat) => {
            const itemsCategoria = clasesFiltradas.filter(
              (c) => c.categoria.toLowerCase() === nombreCat.toLowerCase()
            );

            const estaEnfocada =
              categoriaSeleccionada.toLowerCase() === nombreCat.toLowerCase();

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
                      {busqueda
                        ? `Sin coincidencias en ${nombreCat} para "${busqueda}".`
                        : `Aún no hay servicios registrados en ${nombreCat}.`}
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
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  scrollContent: { padding: 20, paddingBottom: 36 },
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