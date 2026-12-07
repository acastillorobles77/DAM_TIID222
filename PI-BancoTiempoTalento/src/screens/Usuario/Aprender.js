import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  StatusBar,
  Pressable,
} from 'react-native';
import { obtenerUsuarioActivoId } from '../../bancoRepository';

export default function Aprender() {
  const params = useLocalSearchParams();
  const [busqueda, setBusqueda] = useState('');

  const obtenerIdActual = async () => {
    const desdeParams = params?.id ?? params?.usuarioId;
    if (desdeParams) return String(desdeParams);
    const desdeSesion = await obtenerUsuarioActivoId();
    return desdeSesion ? String(desdeSesion) : '';
  };

  const irAExplorar = async (categoriaNombre = null, textoBusqueda = '') => {
    const idActual = await obtenerIdActual();
    const nextParams = {};
    if (idActual) nextParams.id = idActual;
    if (categoriaNombre) nextParams.categoria = categoriaNombre;
    if (textoBusqueda && textoBusqueda.trim()) {
      nextParams.busqueda = textoBusqueda.trim();
    }

    router.push({
      pathname: '/explorarservicios',
      params: nextParams,
    });
  };

  const irAAdministrar = async () => {
    const idActual = await obtenerIdActual();
    router.push({
      pathname: '/administrarservicios',
      params: idActual ? { id: idActual } : {},
    });
  };

  const irASolicitudesRecibidas = async () => {
    const idActual = await obtenerIdActual();
    router.push({
      pathname: '/solicitudesrecibidas',
      params: idActual ? { id: idActual } : {},
    });
  };

  const opciones = [
    {
      nombre: 'Explorar servicios',
      descripcion: 'Encuentra servicios de otros usuarios',
      icono: '⌕',
      color: '#EAF2FF',
      colorIcono: '#3978C8',
      onPress: () => irAExplorar(null, busqueda),
    },
    {
      nombre: 'Administrar mis servicios',
      descripcion: 'Gestiona los servicios que ofreces',
      icono: '▤',
      color: '#E8F7ED',
      colorIcono: '#29945A',
      onPress: irAAdministrar,
    },
    {
      nombre: 'Solicitudes recibidas',
      descripcion: 'Revisa quién ha solicitado tus servicios',
      icono: '✉',
      color: '#FEF3C7',
      colorIcono: '#D97706',
      onPress: irASolicitudesRecibidas,
    },
  ];

  const categorias = [
    {
      nombre: 'Salud',
      icono: '✚',
      color: '#EAF2FF',
      colorIcono: '#3978C8',
    },
    {
      nombre: 'Hogar',
      icono: '✿',
      color: '#E8F7ED',
      colorIcono: '#29945A',
    },
    {
      nombre: 'Idiomas',
      icono: '文',
      color: '#F2EAFE',
      colorIcono: '#8254B9',
    },
    {
      nombre: 'Tecnología',
      icono: '▣',
      color: '#EAF4FC',
      colorIcono: '#3785B9',
    },
  ];

  const secciones = [
    'Deportes',
    'Idiomas',
    'Tecnología',
    'Desarrollo Profesional',
  ];

  return (
    <View style={estilos.contenedorPrincipal}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

      <ScrollView
        style={estilos.contenido}
        showsVerticalScrollIndicator={false}
      >
        {/* Buscador */}
        <View style={estilos.contenedorBuscador}>
          <Text style={estilos.iconoBuscar}>⌕</Text>

          <TextInput
            style={estilos.buscador}
            placeholder="Buscar servicios o conocimientos"
            placeholderTextColor="#999999"
            value={busqueda}
            onChangeText={setBusqueda}
            returnKeyType="search"
            onSubmitEditing={() => irAExplorar(null, busqueda)}
          />
        </View>

        {/* Opciones principales */}
        <View style={estilos.seccionOpciones}>
          {opciones.map((opcion, indice) => (
            <Pressable
              key={indice}
              style={estilos.tarjetaOpcion}
              onPress={opcion.onPress}
            >
              <View
                style={[
                  estilos.iconoOpcion,
                  { backgroundColor: opcion.color },
                ]}
              >
                <Text
                  style={[
                    estilos.simboloOpcion,
                    { color: opcion.colorIcono },
                  ]}
                >
                  {opcion.icono}
                </Text>
              </View>

              <View style={estilos.contenidoOpcion}>
                <Text style={estilos.nombreOpcion}>
                  {opcion.nombre}
                </Text>

                <Text style={estilos.descripcionOpcion}>
                  {opcion.descripcion}
                </Text>
              </View>

              <Text style={estilos.flechaOpcion}>›</Text>
            </Pressable>
          ))}
        </View>

        {/* Categorías con desplazamiento horizontal */}
        <View style={estilos.seccionCategorias}>
          <View style={estilos.encabezadoSeccion}>
            <Text style={estilos.tituloSeccion}>Categorías</Text>
            <Pressable onPress={() => router.push('/categorias')}>
              <Text style={estilos.textoVerTodas}>Ver todas</Text>
            </Pressable>
          </View>

          <ScrollView
            horizontal={true}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={estilos.contenedorCategorias}
          >
            {categorias.map((categoria, indice) => (
              <Pressable
                key={indice}
                style={estilos.tarjetaCategoria}
                onPress={() => irAExplorar(categoria.nombre, busqueda)}
              >
                <View
                  style={[
                    estilos.iconoCategoria,
                    { backgroundColor: categoria.color },
                  ]}
                >
                  <Text
                    style={[
                      estilos.simboloCategoria,
                      { color: categoria.colorIcono },
                    ]}
                  >
                    {categoria.icono}
                  </Text>
                </View>

                <Text style={estilos.nombreCategoria}>
                  {categoria.nombre}
                </Text>

                <Text style={estilos.flechaCategoria}>›</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Secciones de conocimientos */}
        <View style={estilos.seccionConocimientos}>
          <Text style={estilos.tituloSeccion}>Secciones</Text>

          <View style={estilos.listaSecciones}>
            {secciones.map((seccion, indice) => (
              <Pressable
                key={indice}
                style={estilos.filaSeccion}
                onPress={() => irAExplorar(seccion, busqueda)}
              >
                <Text style={estilos.nombreSeccion}>
                  {seccion}
                </Text>
                <Text style={estilos.flechaCategoria}>›</Text>
              </Pressable>
            ))}
          </View>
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

  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 15,
    paddingBottom: 15,
  },

  flechaRegreso: {
    fontSize: 34,
    color: '#222222',
    marginRight: 15,
  },

  tituloPrincipal: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#222222',
  },

  contenido: {
    flex: 1,
    paddingHorizontal: 20,
  },

  contenedorBuscador: {
    height: 48,
    backgroundColor: '#F4F5F7',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginTop: 10,
    marginBottom: 22,
  },

  iconoBuscar: {
    fontSize: 25,
    color: '#777777',
    marginRight: 10,
  },

  buscador: {
    flex: 1,
    fontSize: 14,
    color: '#333333',
  },

  seccionOpciones: {
    width: '100%',
    marginBottom: 28,
  },

  tarjetaOpcion: {
    width: '100%',
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDF0F3',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
    marginBottom: 10,
  },

  iconoOpcion: {
    width: 46,
    height: 46,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  simboloOpcion: {
    fontSize: 25,
    fontWeight: 'bold',
  },

  contenidoOpcion: {
    flex: 1,
  },

  nombreOpcion: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 4,
  },

  descripcionOpcion: {
    fontSize: 12,
    color: '#888888',
  },

  flechaOpcion: {
    fontSize: 25,
    color: '#999999',
    marginLeft: 5,
  },

  seccionCategorias: {
    width: '100%',
    marginBottom: 28,
  },

  encabezadoSeccion: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },

  tituloSeccion: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#222222',
  },

  textoVerTodas: {
    fontSize: 13,
    color: '#3978C8',
  },

  contenedorCategorias: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 5,
  },

  tarjetaCategoria: {
    width: 175,
    minHeight: 100,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EDF0F3',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    marginRight: 12,
  },

  iconoCategoria: {
    width: 43,
    height: 43,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },

  simboloCategoria: {
    fontSize: 22,
    fontWeight: 'bold',
  },

  nombreCategoria: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
  },

  flechaCategoria: {
    fontSize: 22,
    color: '#999999',
  },

  seccionConocimientos: {
    width: '100%',
    marginBottom: 25,
  },

  listaSecciones: {
    width: '100%',
    flexDirection: 'column',
  },

  filaSeccion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },

  nombreSeccion: {
    flex: 1,
    fontSize: 15,
    color: '#555555',
    paddingVertical: 13,
  },

  barraInferior: {
    height: 68,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 8,
  },

  opcionNavegacion: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  iconoNavegacion: {
    fontSize: 22,
    color: '#999999',
    marginBottom: 3,
  },

  textoNavegacion: {
    fontSize: 11,
    color: '#999999',
  },

  iconoActivo: {
    fontSize: 22,
    color: '#3978C8',
    marginBottom: 3,
  },

  textoActivo: {
    fontSize: 11,
    color: '#3978C8',
    fontWeight: 'bold',
  },
});