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
  actualizarEstadoSolicitud,
  cancelarSolicitud,
  obtenerSolicitudesRecibidas,
  obtenerUsuarioActivoId,
} from '../../bancoRepository';

export default function SolicitudesRecibidas() {
  const params = useLocalSearchParams();
  const paramId = params.id ?? params.usuarioId ?? null;

  const [solicitudes, setSolicitudes] = useState([]);
  const [cargando, setCargando] = useState(true);

  const cargarSolicitudes = useCallback(async () => {
    setCargando(true);
    try {
      const idActivo = paramId ?? (await obtenerUsuarioActivoId());
      if (!idActivo) {
        setSolicitudes([]);
        return;
      }

      const res = await obtenerSolicitudesRecibidas(idActivo);
      if (!res.error && Array.isArray(res.solicitudes)) {
        const filtradas = res.solicitudes.filter(
          (s) =>
            s &&
            s.solicitante &&
            String(s.solicitante).trim().length > 0 &&
            Number(s.id_solicitante) !== Number(idActivo)
        );
        setSolicitudes(filtradas);
      } else {
        setSolicitudes([]);
      }
    } finally {
      setCargando(false);
    }
  }, [paramId]);

  useFocusEffect(
    useCallback(() => {
      cargarSolicitudes();
    }, [cargarSolicitudes])
  );

  const cambiarEstado = (idSolicitud, estadoDestino, tituloAccion) => {
    Alert.alert(
      tituloAccion,
      `¿Deseas marcar esta solicitud como "${estadoDestino}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: async () => {
            const res = await actualizarEstadoSolicitud(idSolicitud, estadoDestino);
            if (res.ok) {
              if (res.creditosGanados > 0) {
                Alert.alert(
                  '¡Solicitud aceptada!',
                  `Se acreditaron +${res.creditosGanados} crédito(s) a tu cuenta.`
                );
              }
              await cargarSolicitudes();
            } else {
              Alert.alert('Error', res.error || 'No se pudo actualizar la solicitud.');
            }
          },
        },
      ]
    );
  };

  const manejarCancelar = (idSolicitud) => {
    Alert.alert(
      'Cancelar solicitud',
      '¿Seguro que deseas cancelar esta solicitud? Se devolverán los créditos al solicitante y se descontarán de tu saldo.',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Sí, cancelar',
          style: 'destructive',
          onPress: async () => {
            const res = await cancelarSolicitud(idSolicitud);
            if (res.ok) {
              Alert.alert(
                'Solicitud cancelada',
                res.descontadoAnunciante
                  ? `Se devolvieron ${res.creditosDevueltos} crédito(s) al solicitante y se descontaron de tu saldo.`
                  : 'La solicitud fue cancelada correctamente.'
              );
              await cargarSolicitudes();
            } else {
              Alert.alert('Error', res.error || 'No se pudo cancelar la solicitud.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.contenedor}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <ScrollView
        contentContainerStyle={styles.contenido}
        showsVerticalScrollIndicator={false}
      >


        {cargando ? (
          <Text style={styles.textoEstado}>Cargando solicitudes...</Text>
        ) : solicitudes.length === 0 ? (
          <View style={styles.cajaVacia}>
            <Text style={styles.textoVacio}>
              Aún ningún usuario ha solicitado tus servicios.
            </Text>
          </View>
        ) : (
          solicitudes.map((item) => {
            const estadoActual = String(item.estado || 'Pendiente');
            const estadoMinuscula = estadoActual.toLowerCase();
            const esPendiente = estadoMinuscula === 'pendiente';
            const esAceptada =
              estadoMinuscula === 'aceptada' || estadoMinuscula === 'aceptado';
            const estaCompletada =
              estadoMinuscula === 'completada' || estadoMinuscula === 'completado';
            const estaRechazada =
              estadoMinuscula === 'rechazada' ||
              estadoMinuscula === 'rechazado' ||
              estadoMinuscula === 'cancelada';

            return (
              <View key={item.id} style={styles.tarjeta}>
                <View style={styles.filaSuperior}>
                  <Text style={styles.categoria}>{item.categoria}</Text>
                  <Text
                    style={[
                      styles.badgeEstado,
                      esAceptada && styles.estadoAceptada,
                      estaCompletada && styles.estadoCompletada,
                      estaRechazada && styles.estadoRechazada,
                    ]}
                  >
                    {estadoActual}
                  </Text>
                </View>

                <Text style={styles.tituloServicio}>{item.nombre}</Text>
                <Text style={styles.detalle}>
                  Solicitado por: <Text style={styles.negrita}>{item.solicitante}</Text>
                </Text>
                <Text style={styles.detalle}>Duración: {item.duracion}</Text>

                {item.mensaje ? (
                  <Text style={styles.mensaje}>“{item.mensaje}”</Text>
                ) : null}

                <View style={styles.filaAcciones}>
                  {esPendiente && (
                    <>
                      <Pressable
                        style={styles.botonAceptar}
                        onPress={() =>
                          cambiarEstado(item.id, 'Aceptada', 'Aceptar solicitud')
                        }
                      >
                        <Text style={styles.textoAceptar}>✓ Aceptar</Text>
                      </Pressable>

                      <Pressable
                        style={styles.botonRechazar}
                        onPress={() =>
                          cambiarEstado(item.id, 'Rechazada', 'Rechazar solicitud')
                        }
                      >
                        <Text style={styles.textoRechazar}>✕ Rechazar</Text>
                      </Pressable>
                    </>
                  )}

                  {esAceptada && (
                    <>
                      <Pressable
                        style={styles.botonCompletar}
                        onPress={() =>
                          cambiarEstado(item.id, 'Completada', 'Completar servicio')
                        }
                      >
                        <Text style={styles.textoCompletar}>✓ Completar</Text>
                      </Pressable>

                      <Pressable
                        style={styles.botonRechazar}
                        onPress={() => manejarCancelar(item.id)}
                      >
                        <Text style={styles.textoRechazar}>✕ Cancelar</Text>
                      </Pressable>
                    </>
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
  estadoAceptada: {
    color: '#1D4ED8',
    backgroundColor: '#DBEAFE',
  },
  estadoCompletada: {
    color: '#047857',
    backgroundColor: '#D1FAE5',
  },
  estadoRechazada: {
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
  negrita: {
    fontWeight: 'bold',
    color: '#111827',
  },
  mensaje: {
    fontSize: 13,
    fontStyle: 'italic',
    color: '#6B7280',
    marginTop: 6,
  },
  filaAcciones: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 14,
  },
  botonAceptar: {
    backgroundColor: '#DBEAFE',
    borderWidth: 1,
    borderColor: '#60A5FA',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  textoAceptar: {
    color: '#1E40AF',
    fontWeight: 'bold',
    fontSize: 13,
  },
  botonRechazar: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  textoRechazar: {
    color: '#DC2626',
    fontWeight: 'bold',
    fontSize: 13,
  },
  botonCompletar: {
    backgroundColor: '#D1FAE5',
    borderWidth: 1,
    borderColor: '#34D399',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  textoCompletar: {
    color: '#065F46',
    fontWeight: 'bold',
    fontSize: 13,
  },
});