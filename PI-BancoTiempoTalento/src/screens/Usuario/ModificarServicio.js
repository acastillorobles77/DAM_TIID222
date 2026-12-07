import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  StatusBar,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import {
  obtenerCategorias,
  obtenerServicioPorId,
  modificarServicioUsuario,
} from '../../bancoRepository';

const categoriasBase = [
  'Salud',
  'Hogar',
  'Idiomas',
  'Tecnología',
  'Deportes',
  'Desarrollo Profesional',
];

const parsearServicioParam = (raw) => {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  try {
    const parsed = JSON.parse(String(raw));
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
};

export default function ModificarServicio() {
  const params = useLocalSearchParams();
  const objServicio = parsearServicioParam(params.servicio);

  const idServicio =
    params.idServicio ??
    params.id ??
    params.id_servicio ??
    objServicio?.id_servicio ??
    objServicio?.id ??
    null;

  const nombreInicialParam =
    params.nombre ??
    params.nombre_servicio ??
    params.titulo ??
    objServicio?.nombre ??
    objServicio?.titulo ??
    '';

  const descripcionInicialParam =
    params.descripcion ?? objServicio?.descripcion ?? '';

  const categoriaInicialParam =
    params.categoria ??
    params.nombre_categoria ??
    objServicio?.categoria ??
    'Tecnología';

  const costoInicialParam =
    params.costo_creditos_hora ??
    params.creditos ??
    objServicio?.costo_creditos_hora ??
    (params.costo
      ? String(params.costo).replace(/[^0-9.]/g, '')
      : objServicio?.costo
      ? String(objServicio.costo).replace(/[^0-9.]/g, '')
      : '1');

  const [nombre, setNombre] = useState(String(nombreInicialParam || ''));
  const [descripcion, setDescripcion] = useState(String(descripcionInicialParam || ''));
  const [creditosHora, setCreditosHora] = useState(String(costoInicialParam || '1'));
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState(
    String(categoriaInicialParam || 'Tecnología')
  );
  const [categoriasOpciones, setCategoriasOpciones] = useState(categoriasBase);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (nombreInicialParam) {
      setNombre(String(nombreInicialParam));
    }
    if (descripcionInicialParam) {
      setDescripcion(String(descripcionInicialParam));
    }
    if (categoriaInicialParam) {
      setCategoriaSeleccionada(String(categoriaInicialParam));
    }
    if (costoInicialParam) {
      setCreditosHora(String(costoInicialParam));
    }
  }, [
    nombreInicialParam,
    descripcionInicialParam,
    categoriaInicialParam,
    costoInicialParam,
  ]);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      const cargarDatos = async () => {
        const [{ categorias }, resServ] = await Promise.all([
          obtenerCategorias(),
          idServicio ? obtenerServicioPorId(idServicio) : Promise.resolve({ servicio: null }),
        ]);

        if (!activo) return;

        const servBD = resServ?.servicio;
        if (servBD) {
          if (servBD.nombre) {
            setNombre(String(servBD.nombre));
          }
          if (servBD.descripcion !== undefined && servBD.descripcion !== null) {
            setDescripcion(String(servBD.descripcion));
          }
          if (servBD.costo_creditos_hora !== undefined && servBD.costo_creditos_hora !== null) {
            setCreditosHora(String(servBD.costo_creditos_hora));
          }
          if (servBD.categoria) {
            setCategoriaSeleccionada(String(servBD.categoria));
          }
        }

        const mapa = new Map();
        categoriasBase.forEach((n) => mapa.set(n.trim().toLowerCase(), n));

        const catExtra = servBD?.categoria || categoriaInicialParam;
        if (catExtra) {
          const limpioExtra = String(catExtra).trim();
          if (limpioExtra && !mapa.has(limpioExtra.toLowerCase())) {
            mapa.set(limpioExtra.toLowerCase(), limpioExtra);
          }
        }

        if (Array.isArray(categorias)) {
          categorias.forEach((c) => {
            const limpio = (c?.nombre || '').trim();
            if (limpio && !mapa.has(limpio.toLowerCase())) {
              mapa.set(limpio.toLowerCase(), limpio);
            }
          });
        }

        setCategoriasOpciones(Array.from(mapa.values()));
      };

      cargarDatos();
      return () => {
        activo = false;
      };
    }, [idServicio, categoriaInicialParam])
  );

  const handleGuardarCambios = async () => {
    if (guardando) return;

    if (!nombre.trim()) {
      Alert.alert('Campo obligatorio', 'El nombre del servicio no puede ir vacío.');
      return;
    }

    const costoNum = parseFloat(String(creditosHora || '1').replace(/[^0-9.]/g, ''));
    if (!costoNum || Number.isNaN(costoNum) || costoNum <= 0) {
      Alert.alert('Dato inválido', 'Ingresa una cantidad válida de créditos por hora.');
      return;
    }

    setGuardando(true);
    const res = await modificarServicioUsuario(idServicio, {
      nombre: nombre.trim(),
      descripcion: descripcion.trim(),
      costo_creditos_hora: costoNum,
      categoria: categoriaSeleccionada,
    });
    setGuardando(false);

    if (!res.ok) {
      Alert.alert('Error', res.error || 'No se pudieron actualizar los datos del servicio.');
      return;
    }

    Alert.alert('Cambios guardados', 'Tu servicio se actualizó correctamente.', [
      {
        text: 'Aceptar',
        onPress: () => router.back(),
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      style={estilos.contenedor}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />
      <ScrollView
        style={estilos.scroll}
        contentContainerStyle={estilos.contenido}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >

        <Text style={estilos.subtitulo}>
          Actualiza la información de tu servicio publicado
        </Text>

        <Text style={estilos.etiqueta}>Nombre del servicio o habilidad</Text>
        <TextInput
          style={estilos.input}
          placeholder="Nombre del servicio"
          placeholderTextColor="#9CA3AF"
          value={nombre}
          onChangeText={setNombre}
        />

        <Text style={estilos.etiqueta}>Categoría</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={estilos.chipsScroll}
          contentContainerStyle={estilos.chipsContent}
        >
          {categoriasOpciones.map((cat) => {
            const activa = cat.toLowerCase() === categoriaSeleccionada.toLowerCase();
            return (
              <Pressable
                key={cat}
                style={[estilos.chip, activa && estilos.chipActivo]}
                onPress={() => setCategoriaSeleccionada(cat)}
              >
                <Text style={[estilos.chipTexto, activa && estilos.chipTextoActivo]}>
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={estilos.etiqueta}>Créditos por hora</Text>
        <TextInput
          style={estilos.input}
          placeholder="1"
          placeholderTextColor="#9CA3AF"
          keyboardType="decimal-pad"
          value={creditosHora}
          onChangeText={setCreditosHora}
        />

        <Text style={estilos.etiqueta}>Descripción</Text>
        <TextInput
          style={[estilos.input, estilos.textArea]}
          placeholder="Describe en qué consiste el servicio..."
          placeholderTextColor="#9CA3AF"
          multiline
          numberOfLines={4}
          value={descripcion}
          onChangeText={setDescripcion}
        />

        <Pressable
          style={estilos.botonGuardar}
          onPress={handleGuardarCambios}
          disabled={guardando}
        >
          <Text style={estilos.textoBotonGuardar}>
            {guardando ? 'Guardando...' : 'Guardar cambios'}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1 },
  contenido: { padding: 20, paddingBottom: 36 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 8,
  },
  backButton: { padding: 6, marginRight: 10 },
  backButtonText: { fontSize: 26, fontWeight: 'bold', color: '#1E3A8A' },
  tituloHeader: { fontSize: 21, fontWeight: 'bold', color: '#1E3A8A' },
  subtitulo: { fontSize: 13, color: '#6B7280', marginBottom: 18 },
  etiqueta: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#374151',
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: '#1F2937',
  },
  textArea: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  chipsScroll: { marginVertical: 4 },
  chipsContent: { gap: 8, paddingRight: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  chipActivo: {
    backgroundColor: '#1E3A8A',
    borderColor: '#1E3A8A',
  },
  chipTexto: { fontSize: 12, fontWeight: '600', color: '#374151' },
  chipTextoActivo: { color: '#FFFFFF' },
  botonGuardar: {
    marginTop: 22,
    backgroundColor: '#1E3A8A',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  textoBotonGuardar: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
});