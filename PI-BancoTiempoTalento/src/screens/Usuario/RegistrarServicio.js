import React, { useCallback, useState } from 'react';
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
  obtenerUsuarioActivoId,
  registrarServicioUsuario,
} from '../../bancoRepository';

const categoriasBase = [
  'Salud',
  'Hogar',
  'Idiomas',
  'Tecnología',
  'Deportes',
  'Desarrollo Profesional',
];

export default function RegistrarServicio() {
  const params = useLocalSearchParams();
  const rawId = params.id ?? params.usuarioId ?? null;
  const idParam = rawId && !Number.isNaN(Number(rawId)) ? Number(rawId) : null;

  // Datos opcionales si se abrió con información de un servicio de referencia/contratación
  const tituloReferencia = params.titulo ?? params.nombre ?? '';
  const autorReferencia = params.autor ?? params.prestador ?? '';
  const categoriaReferencia = params.categoria ?? '';
  const duracionReferencia = params.duracion ?? '';
  const costoReferencia = params.costo ?? '';
  const descripcionReferencia = params.descripcion ?? '';

  const tieneInfoReferencia = Boolean(
    tituloReferencia || autorReferencia || descripcionReferencia
  );

  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [creditosHora, setCreditosHora] = useState('1');
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('Tecnología');
  const [categoriasOpciones, setCategoriasOpciones] = useState(categoriasBase);
  const [guardando, setGuardando] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let activo = true;
      const cargarCategorias = async () => {
        const { categorias } = await obtenerCategorias();
        if (!activo) return;

        const mapa = new Map();
        categoriasBase.forEach((n) => mapa.set(n.trim().toLowerCase(), n));

        if (Array.isArray(categorias)) {
          categorias.forEach((c) => {
            const limpio = (c?.nombre || '').trim();
            if (limpio && !mapa.has(limpio.toLowerCase())) {
              mapa.set(limpio.toLowerCase(), limpio);
            }
          });
        }

        const listaFinal = Array.from(mapa.values());
        setCategoriasOpciones(listaFinal);
        if (listaFinal.length > 0 && !listaFinal.includes(categoriaSeleccionada)) {
          setCategoriaSeleccionada(listaFinal[0]);
        }
      };

      cargarCategorias();
      return () => {
        activo = false;
      };
    }, [categoriaSeleccionada])
  );

  const handleGuardarServicio = async () => {
    if (guardando) return;

    if (!nombre.trim()) {
      Alert.alert('Campo obligatorio', 'Ingresa el nombre de tu servicio o habilidad.');
      return;
    }

    const costoNum = parseFloat(String(creditosHora || '1').replace(/[^0-9.]/g, ''));
    if (!costoNum || Number.isNaN(costoNum) || costoNum <= 0) {
      Alert.alert('Dato inválido', 'Ingresa una cantidad válida de créditos por hora.');
      return;
    }

    setGuardando(true);
    const idUsuario = idParam ?? (await obtenerUsuarioActivoId()) ?? 1;

    const res = await registrarServicioUsuario(
      nombre.trim(),
      descripcion.trim(),
      costoNum,
      idUsuario,
      categoriaSeleccionada
    );

    setGuardando(false);

    if (!res.ok) {
      Alert.alert('Error', res.error || 'No se pudo publicar el servicio.');
      return;
    }

    Alert.alert(
      'Servicio publicado',
      `Se guardó "${nombre.trim()}" en la categoría "${categoriaSeleccionada}".`,
      [
        {
          text: 'Aceptar',
          onPress: () => router.back(),
        },
      ]
    );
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
          Publica un servicio para compartir tus conocimientos con la comunidad
        </Text>

        {tieneInfoReferencia && (
          <View style={estilos.tarjetaReferencia}>
            <Text style={estilos.etiquetaReferencia}>
              INFORMACIÓN DEL SERVICIO
            </Text>
            {tituloReferencia ? (
              <Text style={estilos.tituloReferencia}>
                {String(tituloReferencia)}
              </Text>
            ) : null}
            {autorReferencia ? (
              <Text style={estilos.datoReferencia}>
                👤 {String(autorReferencia)}
              </Text>
            ) : null}
            {(categoriaReferencia || duracionReferencia) ? (
              <Text style={estilos.datoReferencia}>
                {categoriaReferencia ? `▦ ${String(categoriaReferencia)}` : ''}
                {categoriaReferencia && duracionReferencia ? ' · ' : ''}
                {duracionReferencia ? `◷ ${String(duracionReferencia)}` : ''}
              </Text>
            ) : null}
            {costoReferencia ? (
              <Text style={estilos.costoReferencia}>
                {String(costoReferencia)}
              </Text>
            ) : null}
            {descripcionReferencia ? (
              <Text style={estilos.descReferencia}>
                {String(descripcionReferencia)}
              </Text>
            ) : null}
          </View>
        )}

        <Text style={estilos.etiqueta}>Nombre del servicio o habilidad</Text>
        <TextInput
          style={estilos.input}
          placeholder="Ej. Clases de guitarra o Soporte en Excel"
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
          placeholder="Describe en qué consiste lo que vas a enseñar o apoyar..."
          placeholderTextColor="#9CA3AF"
          multiline
          numberOfLines={4}
          value={descripcion}
          onChangeText={setDescripcion}
        />

        <Pressable
          style={estilos.botonGuardar}
          onPress={handleGuardarServicio}
          disabled={guardando}
        >
          <Text style={estilos.textoBotonGuardar}>
            {guardando ? 'Guardando...' : 'Publicar servicio'}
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
  tarjetaReferencia: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 10,
    padding: 14,
    marginBottom: 16,
  },
  etiquetaReferencia: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#1E3A8A',
    marginBottom: 4,
  },
  tituloReferencia: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 2,
  },
  datoReferencia: {
    fontSize: 12,
    color: '#4B5563',
    marginTop: 2,
  },
  costoReferencia: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#10B981',
    marginTop: 4,
  },
  descReferencia: {
    fontSize: 12,
    color: '#374151',
    marginTop: 6,
    lineHeight: 17,
  },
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