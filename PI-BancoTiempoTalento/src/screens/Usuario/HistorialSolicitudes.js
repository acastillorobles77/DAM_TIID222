import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  Pressable,
  Modal,
  Alert,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import {
  obtenerSolicitudesPorUsuario,
  cancelarSolicitud,
} from '../../bancoRepository';

const estilosPorCategoria = {
  Deportes: { icono: '⚽', color: '#E2F5E8', colorIcono: '#29945A' },
  Idiomas: { icono: '文', color: '#F2EAFE', colorIcono: '#8254B9' },
  Tecnología: { icono: '▣', color: '#EAF2FF', colorIcono: '#3978C8' },
  'Desarrollo Profesional': { icono: '✦', color: '#FFF1E3', colorIcono: '#D98A36' },
  Salud: { icono: '✚', color: '#EAF2FF', colorIcono: '#3978C8' },
  Hogar: { icono: '✿', color: '#E8F7ED', colorIcono: '#29945A' },
};

export default function HistorialSolicitudes() {
  const params = useLocalSearchParams();
  const rawId = params.id ?? params.usuarioId ?? params.id_usuario;
  const idParam = rawId && !Number.isNaN(Number(rawId)) ? Number(rawId) : null;

  const [solicitudes, setSolicitudes] = useState([]);
  const [filtroActivo, setFiltroActivo] = useState('Todos');
  const [cargando, setCargando] = useState(true);
  const [solicitudDetalle, setSolicitudDetalle] = useState(null);
  const [cancelando, setCancelando] = useState(false);

  const filtros = ['Todos', 'Pendientes', 'Aprobadas', 'Canceladas'];

  const cargarSolicitudes = useCallback(async () => {
    setCargando(true);
    const { solicitudes: datos, error } = await obtenerSolicitudesPorUsuario(
      idParam
    );
    setCargando(false);

    if (error) {
      Alert.alert('Error', error);
      return;
    }
    setSolicitudes(Array.isArray(datos) ? datos : []);
  }, [idParam]);

  useFocusEffect(
    useCallback(() => {
      cargarSolicitudes();
    }, [cargarSolicitudes])
  );

  const normalizarEstadoVisible = (estado) => {
    if (estado === 'Aceptada' || estado === 'Aprobada') return 'Aprobada';
    if (estado === 'Cancelada' || estado === 'Rechazada') return 'Cancelada';
    return 'Pendiente';
  };

  const solicitudesFiltradas = solicitudes.filter((solicitud) => {
    const estadoVisible = normalizarEstadoVisible(solicitud.estado);
    if (filtroActivo === 'Todos') return true;
    if (filtroActivo === 'Pendientes') return estadoVisible === 'Pendiente';
    if (filtroActivo === 'Aprobadas') return estadoVisible === 'Aprobada';
    if (filtroActivo === 'Canceladas') return estadoVisible === 'Cancelada';
    return true;
  });

  const obtenerColorEstado = (estadoVisible) => {
    if (estadoVisible === 'Aprobada') {
      return { fondo: '#E4F5E9', texto: '#29945A' };
    }
    if (estadoVisible === 'Pendiente') {
      return { fondo: '#E6F0FF', texto: '#3978C8' };
    }
    return { fondo: '#FDEAEA', texto: '#D9534F' };
  };

  const handleConfirmarCancelacion = () => {
    if (!solicitudDetalle || cancelando) return;

    Alert.alert(
      'Cancelar solicitud',
      `¿Deseas cancelar la solicitud de "${solicitudDetalle.nombre}"?`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Sí',
          style: 'destructive',
          onPress: async () => {
            setCancelando(true);
            const res = await cancelarSolicitud(solicitudDetalle.id);
            setCancelando(false);

            if (!res.ok) {
              Alert.alert('Error', res.error || 'No se pudo cancelar.');
              return;
            }

            setSolicitudDetalle(null);
            await cargarSolicitudes();
            Alert.alert('Solicitud cancelada', 'El estado cambió a Cancelada.');
          },
        },
      ]
    );
  };

  return (
    <View style={estilos.contenedorPrincipal}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

      {/* Filtros por estado */}
      <View style={estilos.seccionFiltros}>
        <ScrollView
          horizontal={true}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={estilos.contenedorFiltros}
        >
          {filtros.map((filtro, indice) => (
            <Pressable
              key={indice}
              style={[
                estilos.botonFiltro,
                filtroActivo === filtro && estilos.filtroActivo,
              ]}
              onPress={() => setFiltroActivo(filtro)}
            >
              <Text
                style={[
                  estilos.textoFiltro,
                  filtroActivo === filtro && estilos.textoFiltroActivo,
                ]}
              >
                {filtro}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Listado de solicitudes */}
      <ScrollView
        style={estilos.contenido}
        showsVerticalScrollIndicator={false}
      >
        {solicitudesFiltradas.map((solicitud, index) => {
          const estadoVisible = normalizarEstadoVisible(solicitud.estado);
          const colorEstado = obtenerColorEstado(estadoVisible);
          const estiloCat = estilosPorCategoria[solicitud.categoria] || {
            icono: '◈',
            color: '#EAF2FF',
            colorIcono: '#3978C8',
          };

          return (
            <Pressable
              key={solicitud.id ?? index}
              style={estilos.tarjetaSolicitud}
              onPress={() => setSolicitudDetalle(solicitud)}
            >
              <View
                style={[
                  estilos.iconoServicio,
                  { backgroundColor: estiloCat.color },
                ]}
              >
                <Text
                  style={[
                    estilos.simboloServicio,
                    { color: estiloCat.colorIcono },
                  ]}
                >
                  {estiloCat.icono}
                </Text>
              </View>

              <View style={estilos.informacionSolicitud}>
                <Text style={estilos.nombreServicio}>
                  {solicitud.nombre}
                </Text>

                <Text style={estilos.datoSolicitud}>
                  ♟ {solicitud.prestador}
                </Text>

                <Text style={estilos.datoSolicitud}>
                  ▦ {solicitud.categoria}
                </Text>

                <Text style={estilos.datoSolicitud}>
                  ◷ {solicitud.duracion || '1 hora'}
                </Text>
              </View>

              <View style={estilos.contenedorEstado}>
                <View
                  style={[
                    estilos.etiquetaEstado,
                    { backgroundColor: colorEstado.fondo },
                  ]}
                >
                  <Text
                    style={[
                      estilos.textoEstado,
                      { color: colorEstado.texto },
                    ]}
                  >
                    {estadoVisible}
                  </Text>
                </View>

                <Text style={estilos.flechaSolicitud}>›</Text>
              </View>
            </Pressable>
          );
        })}

        {!cargando && solicitudesFiltradas.length === 0 && (
          <View style={estilos.contenedorVacio}>
            <Text style={estilos.iconoVacio}>◷</Text>
            <Text style={estilos.textoVacio}>
              No hay solicitudes en este estado.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Modal de detalle y cancelación de la solicitud */}
      <Modal
        visible={Boolean(solicitudDetalle)}
        transparent
        animationType="fade"
        onRequestClose={() => setSolicitudDetalle(null)}
      >
        <View style={estilos.fondoModal}>
          {solicitudDetalle && (() => {
            const estadoVisible = normalizarEstadoVisible(
              solicitudDetalle.estado
            );
            const colorEstado = obtenerColorEstado(estadoVisible);
            const puedeCancelar = estadoVisible === 'Pendiente';

            return (
              <View style={estilos.cajaModal}>
                <Text style={estilos.tituloModal}>
                  {solicitudDetalle.nombre}
                </Text>

                <View
                  style={[
                    estilos.etiquetaEstadoModal,
                    { backgroundColor: colorEstado.fondo },
                  ]}
                >
                  <Text
                    style={[
                      estilos.textoEstado,
                      { color: colorEstado.texto },
                    ]}
                  >
                    {estadoVisible}
                  </Text>
                </View>

                <View style={estilos.filaDetalle}>
                  <Text style={estilos.etiquetaDetalle}>Prestador:</Text>
                  <Text style={estilos.valorDetalle}>
                    {solicitudDetalle.prestador}
                  </Text>
                </View>

                <View style={estilos.filaDetalle}>
                  <Text style={estilos.etiquetaDetalle}>Categoría:</Text>
                  <Text style={estilos.valorDetalle}>
                    {solicitudDetalle.categoria}
                  </Text>
                </View>

                <View style={estilos.filaDetalle}>
                  <Text style={estilos.etiquetaDetalle}>Duración:</Text>
                  <Text style={estilos.valorDetalle}>
                    {solicitudDetalle.duracion || '1 hora'}
                  </Text>
                </View>

                {solicitudDetalle.descripcion ? (
                  <View style={estilos.bloqueDescripcion}>
                    <Text style={estilos.etiquetaDetalle}>Descripción:</Text>
                    <Text style={estilos.textoDescripcion}>
                      {solicitudDetalle.descripcion}
                    </Text>
                  </View>
                ) : null}

                <View style={estilos.botonesModal}>
                  <Pressable
                    style={estilos.botonCerrar}
                    onPress={() => setSolicitudDetalle(null)}
                    disabled={cancelando}
                  >
                    <Text style={estilos.textoCerrar}>Cerrar</Text>
                  </Pressable>

                  {puedeCancelar && (
                    <Pressable
                      style={estilos.botonCancelarSol}
                      onPress={handleConfirmarCancelacion}
                      disabled={cancelando}
                    >
                      <Text style={estilos.textoCancelarSol}>
                        {cancelando ? 'Cancelando...' : 'Cancelar solicitud'}
                      </Text>
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })()}
        </View>
      </Modal>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedorPrincipal: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  seccionFiltros: {
    width: '100%',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  contenedorFiltros: {
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
  },
  botonFiltro: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: '#F4F5F7',
    marginRight: 9,
  },
  filtroActivo: {
    backgroundColor: '#EAF2FF',
  },
  textoFiltro: {
    fontSize: 12,
    color: '#777777',
  },
  textoFiltroActivo: {
    color: '#3978C8',
    fontWeight: 'bold',
  },
  contenido: {
    flex: 1,
    paddingHorizontal: 15,
    paddingTop: 15,
  },
  tarjetaSolicitud: {
    width: '100%',
    minHeight: 100,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EEEEEE',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  iconoServicio: {
    width: 43,
    height: 43,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  simboloServicio: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  informacionSolicitud: {
    flex: 1,
  },
  nombreServicio: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#222222',
    marginBottom: 5,
  },
  datoSolicitud: {
    fontSize: 10,
    color: '#777777',
    marginBottom: 3,
  },
  contenedorEstado: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    paddingVertical: 5,
  },
  etiquetaEstado: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },
  textoEstado: {
    fontSize: 9,
    fontWeight: 'bold',
  },
  flechaSolicitud: {
    fontSize: 22,
    color: '#AAAAAA',
  },
  contenedorVacio: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  iconoVacio: {
    fontSize: 38,
    color: '#AAAAAA',
    marginBottom: 12,
  },
  textoVacio: {
    fontSize: 13,
    color: '#888888',
  },
  fondoModal: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  cajaModal: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 20,
  },
  tituloModal: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  etiquetaEstadoModal: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    marginBottom: 14,
  },
  filaDetalle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  etiquetaDetalle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#6B7280',
  },
  valorDetalle: {
    fontSize: 12,
    color: '#1F2937',
    fontWeight: '600',
  },
  bloqueDescripcion: {
    marginTop: 4,
    marginBottom: 14,
  },
  textoDescripcion: {
    fontSize: 12,
    color: '#4B5563',
    marginTop: 4,
    lineHeight: 18,
  },
  botonesModal: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 8,
  },
  botonCerrar: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  textoCerrar: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#374151',
  },
  botonCancelarSol: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#EF4444',
  },
  textoCancelarSol: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
});