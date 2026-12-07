import React, { useCallback, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Alert,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import {
  cancelarSolicitud,
  completarSolicitud,
  obtenerSolicitudesPorUsuario,
  obtenerUsuarioActivoId,
} from '../../bancoRepository';

export default function HistorialSolicitudes() {
  const params = useLocalSearchParams();
  const paramId = params.id ?? params.usuarioId ?? null;

  const [solicitudes, setSolicitudes] = useState([]);
  const [cargando, setCargando] = useState(true);

  const cargarHistorial = useCallback(async () => {
    setCargando(true);
    try {
      const idActivo = paramId ?? (await obtenerUsuarioActivoId());
      if (!idActivo) {
        setSolicitudes([]);
        return;
      }

      const res = await obtenerSolicitudesPorUsuario(idActivo);
      if (!res.error && Array.isArray(res.solicitudes)) {
        setSolicitudes(res.solicitudes);
      } else {
        setSolicitudes([]);
      }
    } finally {
      setCargando(false);
    }
  }, [paramId]);

  useFocusEffect(
    useCallback(() => {
      cargarHistorial();
    }, [cargarHistorial])
  );

  const manejarCompletar = (idSolicitud) => {
    Alert.alert(
      'Completar aprendizaje',
      '¿Marcar este servicio como completado? Podrás volver a solicitarlo después si lo deseas.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sí, completar',
          onPress: async () => {
            const res = await completarSolicitud(idSolicitud);
            if (res.ok) {
              await cargarHistorial();
            } else {
              Alert.alert('Error', res.error || 'No se pudo completar.');
            }
          },
        },
      ]
    );
  };

  const manejarCancelar = (idSolicitud) => {
    Alert.alert(
      'Cancelar solicitud',
      '¿Seguro que deseas cancelar esta solicitud?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Sí, cancelar',
          style: 'destructive',
          onPress: async () => {
            const res = await cancelarSolicitud(idSolicitud);
            if (res.ok) {
              await cargarHistorial();
            } else {
              Alert.alert('Error', res.error || 'No se pudo cancelar.');
            }
          },
        },
      ]
    );
  };

  const manejarCalificar = (item) => {
    router.push({
      pathname: '/calificarservicio',
      params: {
        idServicio: item.id_servicio ? String(item.id_servicio) : '',
        idEvaluado: item.id_anunciante ? String(item.id_anunciante) : '',
        usuarioId: item.id_solicitante ? String(item.id_solicitante) : '',
        titulo: item.nombre || 'Servicio',
        categoria: item.categoria || 'General',
        autor: item.prestador || 'Usuario prestador',
      },
    });
  };

  return (
    <SafeAreaView style={styles.contenedor}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <ScrollView
        contentContainerStyle={styles.contenido}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.encabezado}>
          <Pressable style={styles.botonVolver} onPress={() => router.back()}>
            <Text style={styles.textoVolver}>‹</Text>
          </Pressable>
          <Text style={styles.tituloPantalla}>Historial de solicitudes</Text>
        </View>

        {cargando ? (
          <Text style={styles.textoEstado}>Cargando historial...</Text>
        ) : solicitudes.length === 0 ? (
          <View style={styles.cajaVacia}>
            <Text style={styles.textoVacio}>
              Aún no has realizado solicitudes con esta cuenta.
            </Text>
          </View>
        ) : (
          solicitudes.map((item) => {
            const estadoActual = String(item.estado || 'Pendiente');
            const estadoMinuscula = estadoActual.toLowerCase();
            const estaCompletada =
              estadoMinuscula === 'completada' || estadoMinuscula === 'completado';
            const estaCancelada =
              estadoMinuscula === 'cancelada' || estadoMinuscula === 'cancelado';
            const puedeCompletar = !estaCompletada && !estaCancelada;
            const puedeCancelar = estadoMinuscula === 'pendiente';

            return (
              <View key={item.id} style={styles.tarjeta}>
                <View style={styles.filaSuperior}>
                  <Text style={styles.categoria}>{item.categoria}</Text>
                  <Text
                    style={[
                      styles.badgeEstado,
                      estaCompletada && styles.estadoCompletada,
                      estaCancelada && styles.estadoCancelada,
                    ]}
                  >
                    {estadoActual}
                  </Text>
                </View>

                <Text style={styles.tituloServicio}>{item.nombre}</Text>
                <Text style={styles.detalle}>Ofrecido por: {item.prestador}</Text>
                <Text style={styles.detalle}>Duración: {item.duracion}</Text>

                {item.mensaje ? (
                  <Text style={styles.mensaje}>“{item.mensaje}”</Text>
                ) : null}

                <View style={styles.filaAcciones}>
                  {puedeCompletar && (
                    <Pressable
                      style={styles.botonCompletar}
                      onPress={() => manejarCompletar(item.id)}
                    >
                      <Text style={styles.textoCompletar}>✓ Completar</Text>
                    </Pressable>
                  )}

                  <Pressable
                    style={styles.botonCalificar}
                    onPress={() => manejarCalificar(item)}
                  >
                    <Text style={styles.textoCalificar}>★ Calificar</Text>
                  </Pressable>

                  {puedeCancelar && (
                    <Pressable
                      style={styles.botonCancelar}
                      onPress={() => manejarCancelar(item.id)}
                    >
                      <Text style={styles.textoCancelar}>Cancelar</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  contenido: {
    padding: 20,
    paddingBottom: 36,
  },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 8,
  },
  botonVolver: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 10,
  },
  textoVolver: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1E3A8A',
  },
  tituloPantalla: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  textoEstado: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 24,
  },
  cajaVacia: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    marginTop: 12,
  },
  textoVacio: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  tarjeta: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 14,
  },
  filaSuperior: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  categoria: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#2165E8',
    textTransform: 'uppercase',
  },
  badgeEstado: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#D97706',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  estadoCompletada: {
    color: '#047857',
    backgroundColor: '#D1FAE5',
  },
  estadoCancelada: {
    color: '#DC2626',
    backgroundColor: '#FEE2E2',
  },
  tituloServicio: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  detalle: {
    fontSize: 13,
    color: '#4B5563',
    marginBottom: 2,
  },
  mensaje: {
    fontSize: 13,
    fontStyle: 'italic',
    color: '#6B7280',
    marginTop: 6,
  },
  filaAcciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 14,
  },
  botonCompletar: {
    backgroundColor: '#D1FAE5',
    borderWidth: 1,
    borderColor: '#34D399',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  textoCompletar: {
    color: '#065F46',
    fontWeight: 'bold',
    fontSize: 13,
  },
  botonCalificar: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  textoCalificar: {
    color: '#B45309',
    fontWeight: 'bold',
    fontSize: 13,
  },
  botonCancelar: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  textoCancelar: {
    color: '#DC2626',
    fontWeight: 'bold',
    fontSize: 13,
  },
});