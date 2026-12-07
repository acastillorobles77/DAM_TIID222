import React, { useCallback, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  Pressable,
  ScrollView,
  Alert,
  SafeAreaView,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import {
  obtenerCalificacionesDeUsuario,
  obtenerUsuarioActivoId,
  registrarCalificacionServicio,
  verificarCalificacionExistente,
} from '../../bancoRepository';

const opcionesEstrellas = [1, 2, 3, 4, 5];

export default function CalificarServicio() {
  const params = useLocalSearchParams();

  const tituloServicio = params.titulo ? String(params.titulo) : 'Servicio';
  const categoriaServicio = params.categoria ? String(params.categoria) : 'General';
  const nombrePrestador = params.autor || params.prestador
    ? String(params.autor || params.prestador)
    : 'Usuario prestador';
  const idServicio = params.idServicio ?? params.id_servicio ?? null;
  const idEvaluadoParam = params.idEvaluado ?? params.id_anunciante ?? null;
  const idEvaluadorParam = params.usuarioId ?? params.id ?? null;

  const [puntuacion, setPuntuacion] = useState(5);
  const [comentario, setComentario] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [yaCalificado, setYaCalificado] = useState(false);
  const [resumenCalificaciones, setResumenCalificaciones] = useState({
    calificaciones: [],
    promedio: 0,
    total: 0,
  });

  const cargarCalificaciones = useCallback(async () => {
    const idEvaluadorFinal = idEvaluadorParam ?? (await obtenerUsuarioActivoId());
    if (idServicio) {
      const existe = await verificarCalificacionExistente(idServicio, idEvaluadorFinal);
      setYaCalificado(Boolean(existe));
    } else {
      setYaCalificado(false);
    }

    if (!idEvaluadoParam) return;
    const res = await obtenerCalificacionesDeUsuario(idEvaluadoParam);
    if (!res.error) {
      setResumenCalificaciones({
        calificaciones: res.calificaciones || [],
        promedio: res.promedio || 0,
        total: res.total || 0,
      });
    }
  }, [idEvaluadoParam, idEvaluadorParam, idServicio]);

  useFocusEffect(
    useCallback(() => {
      cargarCalificaciones();
    }, [cargarCalificaciones])
  );

  const manejarEnviarCalificacion = async () => {
    if (guardando || yaCalificado) return;
    setGuardando(true);
    try {
      const idEvaluadorFinal = idEvaluadorParam ?? (await obtenerUsuarioActivoId());
      const res = await registrarCalificacionServicio({
        id_servicio: idServicio,
        id_evaluador: idEvaluadorFinal,
        id_evaluado: idEvaluadoParam,
        puntuacion,
        comentario,
      });

      if (!res.ok) {
        Alert.alert('No se pudo guardar', res.error || 'Intenta de nuevo.');
        if (String(res.error || '').toLowerCase().includes('ya calificaste')) {
          setYaCalificado(true);
        }
        return;
      }

      setComentario('');
      setYaCalificado(true);
      await cargarCalificaciones();
      Alert.alert(
        '¡Gracias por calificar!',
        `Calificaste a ${nombrePrestador} con ${puntuacion} ${puntuacion === 1 ? 'estrella' : 'estrellas'}.`,
        [{ text: 'Aceptar', onPress: () => router.back() }]
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <SafeAreaView style={styles.contenedor}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.contenido}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.encabezado}>
            <Pressable style={styles.botonVolver} onPress={() => router.back()}>
              <Text style={styles.textoVolver}>‹</Text>
            </Pressable>
            <Text style={styles.tituloPantalla}>Calificar servicio</Text>
          </View>

          <View style={styles.tarjetaInfo}>
            <Text style={styles.etiquetaCategoria}>{categoriaServicio}</Text>
            <Text style={styles.tituloServicio}>{tituloServicio}</Text>
            <Text style={styles.prestadorTexto}>
              Usuario a calificar: <Text style={styles.negrita}>{nombrePrestador}</Text>
            </Text>
            {resumenCalificaciones.total > 0 && (
              <Text style={styles.promedioTexto}>
                ★ {resumenCalificaciones.promedio} ({resumenCalificaciones.total}{' '}
                {resumenCalificaciones.total === 1 ? 'calificación' : 'calificaciones'})
              </Text>
            )}
          </View>

          {yaCalificado ? (
            <View style={styles.avisoYaCalificado}>
              <Text style={styles.textoYaCalificado}>
                Ya enviaste tu calificación para este servicio.
              </Text>
            </View>
          ) : (
            <>
              <Text style={styles.etiquetaSeccion}>¿Qué tal fue el servicio?</Text>
              <View style={styles.filaEstrellas}>
                {opcionesEstrellas.map((valor) => {
                  const activa = valor <= puntuacion;
                  return (
                    <Pressable
                      key={valor}
                      style={[styles.botonEstrella, activa && styles.botonEstrellaActiva]}
                      onPress={() => setPuntuacion(valor)}
                    >
                      <Text style={[styles.estrellaTexto, activa && styles.estrellaTextoActiva]}>
                        ★
                      </Text>
                      <Text style={[styles.numeroEstrella, activa && styles.estrellaTextoActiva]}>
                        {valor}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.etiquetaSeccion}>Comentario (opcional)</Text>
              <TextInput
                style={styles.entradaComentario}
                placeholder="Cuéntale a la comunidad cómo fue tu experiencia..."
                placeholderTextColor="#9CA3AF"
                value={comentario}
                onChangeText={setComentario}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </>
          )}

          <Pressable
            style={[
              styles.botonEnviar,
              (guardando || yaCalificado) && styles.botonDeshabilitado,
            ]}
            onPress={manejarEnviarCalificacion}
            disabled={guardando || yaCalificado}
          >
            <Text style={styles.textoEnviar}>
              {yaCalificado
                ? 'Servicio ya calificado'
                : guardando
                  ? 'Guardando...'
                  : 'Enviar calificación'}
            </Text>
          </Pressable>

          {resumenCalificaciones.calificaciones.length > 0 && (
            <View style={styles.seccionHistorialCalif}>
              <Text style={styles.etiquetaSeccion}>
                Reseñas recientes de {nombrePrestador}
              </Text>
              {resumenCalificaciones.calificaciones.map((item) => (
                <View key={item.id} style={styles.tarjetaResena}>
                  <View style={styles.filaResenaTop}>
                    <Text style={styles.autorResena}>{item.evaluador}</Text>
                    <Text style={styles.puntosResena}>
                      {'★'.repeat(Number(item.puntuacion) || 5)} ({item.puntuacion}/5)
                    </Text>
                  </View>
                  <Text style={styles.servicioResena}>{item.nombre_servicio}</Text>
                  {item.comentario ? (
                    <Text style={styles.comentarioResena}>{item.comentario}</Text>
                  ) : null}
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  flex: {
    flex: 1,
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
  tarjetaInfo: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 20,
  },
  etiquetaCategoria: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#2165E8',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  tituloServicio: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 6,
  },
  prestadorTexto: {
    fontSize: 13,
    color: '#4B5563',
  },
  negrita: {
    fontWeight: 'bold',
    color: '#111827',
  },
  promedioTexto: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: 'bold',
    color: '#D97706',
  },
  avisoYaCalificado: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#6EE7B7',
    borderRadius: 10,
    padding: 14,
    marginBottom: 18,
  },
  textoYaCalificado: {
    fontSize: 13,
    fontWeight: '600',
    color: '#065F46',
    textAlign: 'center',
  },
  etiquetaSeccion: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 10,
  },
  filaEstrellas: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 20,
  },
  botonEstrella: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  botonEstrellaActiva: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
  },
  estrellaTexto: {
    fontSize: 20,
    color: '#9CA3AF',
  },
  estrellaTextoActiva: {
    color: '#D97706',
  },
  numeroEstrella: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#4B5563',
    marginTop: 2,
  },
  entradaComentario: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    padding: 12,
    minHeight: 100,
    fontSize: 14,
    color: '#1F2937',
    marginBottom: 20,
  },
  botonEnviar: {
    backgroundColor: '#2165E8',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  botonDeshabilitado: {
    opacity: 0.6,
  },
  textoEnviar: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  seccionHistorialCalif: {
    marginTop: 26,
  },
  tarjetaResena: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 10,
  },
  filaResenaTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  autorResena: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  puntosResena: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#D97706',
  },
  servicioResena: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 4,
  },
  comentarioResena: {
    fontSize: 13,
    color: '#374151',
  },
});