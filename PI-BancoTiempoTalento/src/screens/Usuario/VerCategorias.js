import { router, useFocusEffect } from 'expo-router';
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

const categoriasBase = [
  {
    nombre: 'Salud',
    descripcion: 'Bienestar, hábitos saludables y primeros auxilios',
    icono: '✚',
    color: '#EAF2FF',
    colorIcono: '#3978C8',
  },
  {
    nombre: 'Hogar',
    descripcion: 'Mantenimiento, orden y tareas del hogar',
    icono: '✿',
    color: '#E8F7ED',
    colorIcono: '#29945A',
  },
  {
    nombre: 'Idiomas',
    descripcion: 'Práctica y aprendizaje de distintos idiomas',
    icono: '文',
    color: '#F2EAFE',
    colorIcono: '#8254B9',
  },
  {
    nombre: 'Tecnología',
    descripcion: 'Programación, diseño, datos y herramientas digitales',
    icono: '▣',
    color: '#EAF4FC',
    colorIcono: '#3785B9',
  },
  {
    nombre: 'Deportes',
    descripcion: 'Entrenamiento físico, rutinas y disciplinas deportivas',
    icono: '⚽',
    color: '#FFF4E5',
    colorIcono: '#D97706',
  },
  {
    nombre: 'Desarrollo Profesional',
    descripcion: 'Liderazgo, finanzas, gestión y habilidades laborales',
    icono: '💼',
    color: '#EEF2FF',
    colorIcono: '#4F46E5',
  },
];

const paletasExtra = [
  { icono: '★', color: '#E0F2FE', colorIcono: '#0284C7' },
  { icono: '◈', color: '#FCE7F3', colorIcono: '#DB2777' },
  { icono: '❖', color: '#ECFDF5', colorIcono: '#059669' },
  { icono: '✦', color: '#FEF3C7', colorIcono: '#B45309' },
];

export default function Categorias() {
  const [categoriasBD, setCategoriasBD] = useState([]);

  const cargarCategorias = useCallback(async () => {
    const { categorias } = await obtenerCategorias();
    if (Array.isArray(categorias)) {
      setCategoriasBD(categorias);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargarCategorias();
    }, [cargarCategorias])
  );

  // Combina las categorías base con las registradas en SQLite sin duplicar por nombre
  const mapaCategorias = new Map();

  categoriasBase.forEach((cat) => {
    mapaCategorias.set(cat.nombre.trim().toLowerCase(), cat);
  });

  categoriasBD.forEach((fila, idx) => {
    const nombreLimpio = (fila.nombre || '').trim();
    if (!nombreLimpio) return;

    const clave = nombreLimpio.toLowerCase();
    const existente = mapaCategorias.get(clave);
    const paleta = paletasExtra[idx % paletasExtra.length];

    if (existente) {
      mapaCategorias.set(clave, {
        ...existente,
        descripcion: fila.descripcion || existente.descripcion,
      });
    } else {
      mapaCategorias.set(clave, {
        nombre: nombreLimpio,
        descripcion: fila.descripcion || 'Categoría registrada en el sistema',
        icono: paleta.icono,
        color: paleta.color,
        colorIcono: paleta.colorIcono,
      });
    }
  });

  const todasLasCategorias = Array.from(mapaCategorias.values());

  const abrirCategoria = (nombreCategoria) => {
    router.push({
      pathname: '/explorarservicios',
      params: { categoria: nombreCategoria },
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
          {todasLasCategorias.map((cat, index) => (
            <Pressable
              key={`${cat.nombre}-${index}`}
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
          ))}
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
});