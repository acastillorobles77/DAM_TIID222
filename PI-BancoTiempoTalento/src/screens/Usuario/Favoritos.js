import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  Pressable,
  Alert,
} from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import {
  obtenerFavoritosUsuario,
  alternarFavoritoServicio,
  obtenerUsuarioActivoId,
} from '../../bancoRepository';

export default function Favoritos() {
  const params = useLocalSearchParams();
  const rawId = params.id ?? params.usuarioId ?? null;
  const idParam = rawId && !Number.isNaN(Number(rawId)) ? Number(rawId) : null;

  const [favoritos, setFavoritos] = useState([]);
  const [idUsuarioActual, setIdUsuarioActual] = useState(idParam);
  const [cargando, setCargando] = useState(true);

  const cargarFavoritos = useCallback(async () => {
    setCargando(true);
    const uid = idParam ?? (await obtenerUsuarioActivoId());
    setIdUsuarioActual(uid);
    const { favoritos: lista, error } = await obtenerFavoritosUsuario(uid);
    setCargando(false);

    if (error) {
      Alert.alert("Error", error);
      return;
    }
    setFavoritos(Array.isArray(lista) ? lista : []);
  }, [idParam]);

  useFocusEffect(
    useCallback(() => {
      cargarFavoritos();
    }, [cargarFavoritos])
  );

  const handleQuitarFavorito = async (item) => {
    const res = await alternarFavoritoServicio(idUsuarioActual || 1, {
      id: item.id_servicio_ref,
      titulo: item.titulo,
      categoria: item.categoria,
      autor: item.autor,
      duracion: item.duracion,
      descripcion: item.descripcion,
      costo: item.costo,
      badge: item.badge,
    });

    if (res.ok) {
      await cargarFavoritos();
    }
  };

  const handleContratar = (item) => {
    router.push({
      pathname: '/contratarservicio',
      params: {
        idServicio: String(item.id_servicio_ref),
        usuarioId: idUsuarioActual ? String(idUsuarioActual) : '',
        titulo: item.titulo,
        categoria: item.categoria,
        duracion: item.duracion,
        descripcion: item.descripcion,
        autor: item.autor,
        costo: item.costo,
      },
    });
  };

  return (
    <View style={estilos.contenedor}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

      <ScrollView
        style={estilos.scroll}
        contentContainerStyle={estilos.contenido}
        showsVerticalScrollIndicator={false}
      >

        <Text style={estilos.subtitulo}>
          Servicios guardados para acceder o contratarlos rápido
        </Text>

        {favoritos.map((item) => (
          <View key={item.id_favorito} style={estilos.tarjeta}>
            <Pressable
              style={estilos.cuerpoTarjeta}
              onPress={() => handleContratar(item)}
            >
              <View style={estilos.badgeBox}>
                <Text style={estilos.badgeTexto}>{item.badge || '★'}</Text>
              </View>

              <View style={estilos.info}>
                <Text style={estilos.titulo}>{item.titulo}</Text>
                <Text style={estilos.detalle}>👤 {item.autor}</Text>
                <Text style={estilos.detalle}>
                  ▦ {item.categoria} · ◷ {item.duracion}
                </Text>
                <Text style={estilos.costo}>{item.costo}</Text>
              </View>
            </Pressable>

            <Pressable
              style={estilos.botonQuitar}
              onPress={() => handleQuitarFavorito(item)}
            >
              <Text style={estilos.textoQuitar}>★</Text>
            </Pressable>
          </View>
        ))}

        {!cargando && favoritos.length === 0 && (
          <View style={estilos.vacio}>
            <Text style={estilos.iconoVacio}>☆</Text>
            <Text style={estilos.textoVacio}>
              Aún no tienes servicios guardados en favoritos.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1 },
  contenido: { padding: 18, paddingBottom: 32 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 6,
  },
  backButton: { paddingRight: 12, paddingVertical: 4 },
  backButtonText: { fontSize: 26, fontWeight: 'bold', color: '#1E3A8A' },
  tituloHeader: { fontSize: 21, fontWeight: 'bold', color: '#1E3A8A' },
  subtitulo: { fontSize: 13, color: '#6B7280', marginBottom: 16 },
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  cuerpoTarjeta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  badgeBox: {
    width: 46,
    height: 46,
    borderRadius: 10,
    backgroundColor: '#FEF3C7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  badgeTexto: { fontSize: 22 },
  info: { flex: 1 },
  titulo: { fontSize: 14, fontWeight: 'bold', color: '#1F2937', marginBottom: 2 },
  detalle: { fontSize: 11, color: '#6B7280', marginTop: 1 },
  costo: { fontSize: 11, fontWeight: 'bold', color: '#10B981', marginTop: 4 },
  botonQuitar: {
    padding: 8,
    marginLeft: 6,
  },
  textoQuitar: { fontSize: 22, color: '#F59E0B' },
  vacio: { alignItems: 'center', paddingVertical: 60 },
  iconoVacio: { fontSize: 40, color: '#9CA3AF', marginBottom: 10 },
  textoVacio: { fontSize: 13, color: '#6B7280', textAlign: 'center' },
});