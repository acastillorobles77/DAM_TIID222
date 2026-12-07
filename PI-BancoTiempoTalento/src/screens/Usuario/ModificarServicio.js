import React, { useCallback, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  ScrollView,
  Pressable,
  Alert,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import {
  modificarServicioUsuario,
  obtenerCategorias,
  obtenerServicioPorId,
} from '../../bancoRepository';

const DURACIONES = [
  { etiqueta: '1 Hora', creditos: 1 },
  { etiqueta: '1.5 Horas', creditos: 1.5 },
  { etiqueta: '2 Horas', creditos: 2 },
];

export default function ModificarServicio() {
  const params = useLocalSearchParams();
  const idServicio = params.idServicio ?? params.id ?? null;

  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [categoriasBD, setCategoriasBD] = useState([]);
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('');
  const [duracionSeleccionada, setDuracionSeleccionada] = useState(DURACIONES[0]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    try {
      const [{ categorias }, { servicio }] = await Promise.all([
        obtenerCategorias(),
        idServicio ? obtenerServicioPorId(idServicio) : Promise.resolve({ servicio: null }),
      ]);

      const listaCats = Array.isArray(categorias)
        ? categorias.map((c) => String(c?.nombre || '').trim()).filter(Boolean)
        : [];

      const unicas = Array.from(
        new Map(listaCats.map((c) => [c.toLowerCase(), c])).values()
      );
      setCategoriasBD(unicas);

      if (servicio) {
        setNombre(String(servicio.nombre || ''));
        setDescripcion(String(servicio.descripcion || ''));

        const catServicio = String(servicio.categoria || '').trim();
        const coincidenciaBD = unicas.find(
          (c) => c.toLowerCase() === catServicio.toLowerCase()
        );
        setCategoriaSeleccionada(coincidenciaBD || unicas[0] || '');

        const costoActual = Number(servicio.costo_creditos_hora) || 1;
        const encontrada = DURACIONES.find((d) => d.creditos === costoActual);
        setDuracionSeleccionada(
          encontrada || { etiqueta: `${costoActual} Hora(s)`, creditos: costoActual }
        );
      } else {
        setCategoriaSeleccionada((prev) => prev || unicas[0] || '');
      }
    } finally {
      setCargando(false);
    }
  }, [idServicio]);

  useFocusEffect(
    useCallback(() => {
      cargarDatos();
    }, [cargarDatos])
  );

  const handleActualizar = async () => {
    if (guardando) return;

    const nombreLimpio = nombre.trim();
    const descripcionLimpia = descripcion.trim();
    const categoriaFinal = categoriaSeleccionada.trim();

    if (!idServicio) {
      Alert.alert('Error', 'No se identificó el servicio a modificar.');
      return;
    }

    if (!nombreLimpio) {
      Alert.alert('Campo requerido', 'El nombre del servicio no puede estar vacío.');
      return;
    }

    if (!categoriaFinal) {
      Alert.alert(
        'Categoría requerida',
        'No hay categorías disponibles en la base de datos para seleccionar.'
      );
      return;
    }

    setGuardando(true);
    try {
      const res = await modificarServicioUsuario(idServicio, {
        nombre: nombreLimpio,
        descripcion: descripcionLimpia,
        categoria: categoriaFinal,
        costo_creditos_hora: duracionSeleccionada.creditos,
        duracion: duracionSeleccionada.etiqueta,
      });

      if (res.ok) {
        Alert.alert('¡Actualizado!', 'Los cambios del servicio se guardaron.', [
          {
            text: 'Aceptar',
            onPress: () => router.back(),
          },
        ]);
      } else {
        Alert.alert('Error', res.error || 'No se pudo modificar el servicio.');
      }
    } finally {
      setGuardando(false);
    }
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
          <Text style={styles.titulo}>Modificar servicio</Text>
        </View>

        {cargando ? (
          <Text style={styles.textoEstado}>Cargando información del servicio...</Text>
        ) : (
          <>
            <Text style={styles.etiqueta}>Nombre del servicio</Text>
            <TextInput
              style={styles.input}
              placeholder="Nombre del servicio"
              placeholderTextColor="#9CA3AF"
              value={nombre}
              onChangeText={setNombre}
            />

            <Text style={styles.etiqueta}>Descripción</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Descripción del servicio"
              placeholderTextColor="#9CA3AF"
              value={descripcion}
              onChangeText={setDescripcion}
              multiline
              numberOfLines={3}
            />

            <Text style={styles.etiqueta}>Categoría</Text>
            {categoriasBD.length === 0 ? (
              <Text style={styles.textoAyuda}>
                No hay categorías registradas en la base de datos.
              </Text>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.chipsScroll}
                contentContainerStyle={styles.chipsContent}
              >
                {categoriasBD.map((cat) => {
                  const activa = cat.toLowerCase() === categoriaSeleccionada.toLowerCase();
                  return (
                    <Pressable
                      key={cat}
                      style={[styles.chip, activa && styles.chipActivo]}
                      onPress={() => setCategoriaSeleccionada(cat)}
                    >
                      <Text
                        style={[styles.chipTexto, activa && styles.chipTextoActivo]}
                      >
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            <Text style={styles.etiqueta}>Duración y créditos</Text>
            <View style={styles.filaDuracion}>
              {DURACIONES.map((d) => {
                const seleccionada = d.creditos === duracionSeleccionada.creditos;
                return (
                  <Pressable
                    key={d.etiqueta}
                    style={[
                      styles.opcionDuracion,
                      seleccionada && styles.opcionDuracionActiva,
                    ]}
                    onPress={() => setDuracionSeleccionada(d)}
                  >
                    <Text
                      style={[
                        styles.textoDuracion,
                        seleccionada && styles.textoDuracionActiva,
                      ]}
                    >
                      {d.etiqueta}
                    </Text>
                    <Text
                      style={[
                        styles.subtextoDuracion,
                        seleccionada && styles.textoDuracionActiva,
                      ]}
                    >
                      🪙 {d.creditos}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              style={[styles.botonGuardar, guardando && styles.botonDeshabilitado]}
              onPress={handleActualizar}
              disabled={guardando}
            >
              <Text style={styles.textoGuardar}>
                {guardando ? 'Guardando cambios...' : 'Guardar cambios'}
              </Text>
            </Pressable>
          </>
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
    marginBottom: 18,
    marginTop: 6,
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
  titulo: {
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
  etiqueta: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#374151',
    marginBottom: 6,
    marginTop: 8,
  },
  textoAyuda: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 12,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: '#111827',
    marginBottom: 10,
  },
  textArea: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  chipsScroll: {
    marginBottom: 12,
  },
  chipsContent: {
    gap: 8,
    paddingRight: 8,
  },
  chip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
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
  filaDuracion: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
    marginBottom: 22,
  },
  opcionDuracion: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  opcionDuracionActiva: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  textoDuracion: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  subtextoDuracion: {
    fontSize: 11,
    color: '#059669',
    fontWeight: '600',
    marginTop: 2,
  },
  textoDuracionActiva: {
    color: '#1D4ED8',
  },
  botonGuardar: {
    backgroundColor: '#2563EB',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  botonDeshabilitado: {
    opacity: 0.6,
  },
  textoGuardar: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
});