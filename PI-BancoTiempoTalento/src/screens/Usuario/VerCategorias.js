import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  Pressable,
} from 'react-native';
import { obtenerCategorias } from '../../bancoRepository';

const paletasCategorias = [
  { icono: '✚', color: '#EAF2FF', colorIcono: '#3978C8' },
  { icono: '✿', color: '#E8F7ED', colorIcono: '#29945A' },
  { icono: '文', color: '#F2EAFE', colorIcono: '#8254B9' },
  { icono: '▣', color: '#EAF4FC', colorIcono: '#3785B9' },
  { icono: '⚽', color: '#FFF4E5', colorIcono: '#D97706' },
  { icono: '💼', color: '#EEF2FF', colorIcono: '#4F46E5' },
  { icono: '★', color: '#E0F2FE', colorIcono: '#0284C7' },
  { icono: '◈', color: '#FCE7F3', colorIcono: '#DB2777' },
];

export default function Categorias() {
  const { id } = useLocalSearchParams();
  const [categoriasBD, setCategoriasBD] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargarCategorias = useCallback(async () => {
    setCargando(true);
    const resultado = await obtenerCategorias();
    if (resultado.error) {
      setError(resultado.error);
      setCategoriasBD([]);
    } else {
      setError('');
      setCategoriasBD(Array.isArray(resultado.categorias) ? resultado.categorias : []);
    }
    setCargando(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargarCategorias();
    }, [cargarCategorias])
  );

  const todasLasCategorias = categoriasBD.map((fila, idx) => {
    const paleta = paletasCategorias[idx % paletasCategorias.length];
    return {
      id_categoria: fila.id_categoria,
      nombre: String(fila.nombre || '').trim(),
      descripcion: String(fila.descripcion || 'Categoría registrada en el sistema').trim(),
      icono: paleta.icono,
      color: paleta.color,
      colorIcono: paleta.colorIcono,
    };
  });

  const abrirCategoria = (nombreCategoria) => {
    router.push({
      pathname: '/explorarservicios',
      params: id ? { id, categoria: nombreCategoria } : { categoria: nombreCategoria },
    });
  };

  return (
    <View style={estilos.contenedorPrincipal}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

      <ScrollView
        style={estilos.contenido}
        showsVerticalScrollIndicator={false}
      >
        <View style={estilos.encabezado}>
        </View>

        <Text style={estilos.subtitulo}>
          Selecciona una categoría para ver sus servicios disponibles
        </Text>

        <View style={estilos.listaCategorias}>
          {cargando ? (
            <Text style={estilos.textoEstado}>Cargando categorías...</Text>
          ) : error !== '' ? (
            <Text style={estilos.textoError}>{error}</Text>
          ) : todasLasCategorias.length === 0 ? (
            <Text style={estilos.textoEstado}>
              No hay categorías registradas todavía.
            </Text>
          ) : (
            todasLasCategorias.map((cat) => (
              <Pressable
                key={String(cat.id_categoria)}
                style={estilos.tarjetaCategoria}
                onPress={() => abrirCategoria(cat.nombre)}
              >
                <View
                  style={[
                    estilos.iconoCategoria,
                    { backgroundColor: cat.color },
                  ]}
                >
                  <Text
                    style={[
                      estilos.simboloCategoria,
                      { color: cat.colorIcono },
                    ]}
                  >
                    {cat.icono}
                  </Text>
                </View>

                <View style={estilos.infoCategoria}>
                  <Text style={estilos.nombreCategoria}>{cat.nombre}</Text>
                  <Text style={estilos.descripcionCategoria} numberOfLines={2}>
                    {cat.descripcion}
                  </Text>
                </View>

                <Text style={estilos.flecha}>›</Text>
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedorPrincipal: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  contenido: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 28,
  },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 6,
  },
  botonRegreso: {
    paddingRight: 12,
    paddingVertical: 4,
  },
  flechaRegreso: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#1E3A8A',
  },
  tituloPrincipal: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#1E3A8A',
  },
  subtitulo: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 18,
  },
  listaCategorias: {
    width: '100%',
  },
  tarjetaCategoria: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDF0F3',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  iconoCategoria: {
    width: 46,
    height: 46,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 13,
  },
  simboloCategoria: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  infoCategoria: {
    flex: 1,
  },
  nombreCategoria: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#222222',
    marginBottom: 3,
  },
  descripcionCategoria: {
    fontSize: 12,
    color: '#777777',
  },
  flecha: {
    fontSize: 24,
    color: '#999999',
    marginLeft: 8,
  },
  textoEstado: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 24,
  },
  textoError: {
    fontSize: 13,
    color: '#D93025',
    textAlign: 'center',
    marginTop: 24,
  },
});