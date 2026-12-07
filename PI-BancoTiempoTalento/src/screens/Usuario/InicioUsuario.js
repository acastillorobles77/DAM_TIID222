import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Pressable,
  Alert,
  BackHandler,
} from 'react-native';
import { obtenerUsuarioPorId } from '../../bancoRepository';

// 3 servicios destacados tomados de los servicios/clases ya disponibles en la app
const serviciosDestacados = [
  {
    id: '9',
    titulo: 'React Native',
    autor: 'Aaron Ferrer',
    categoria: 'Tecnología',
    duracion: '2 Horas',
    descripcion: 'Maquetación de interfaces móviles limpias y responsivas con StyleSheet.',
    costo: '🪙 1 Credito',
    etiquetaDuracion: '1 crédito / hora',
    icono: '💻',
    fondoIcono: '#F0ECFA',
  },
  {
    id: '1',
    titulo: 'Fútbol Soccer',
    autor: 'Luis Pérez',
    categoria: 'Deportes',
    duracion: '2 Horas',
    descripcion: 'Aprende las diferentes alineaciones y tácticas para mejorar tu desempeño en la cancha.',
    costo: '🪙 1 Credito',
    etiquetaDuracion: '1 crédito / hora',
    icono: '⚽',
    fondoIcono: '#EAF6EF',
  },
  {
    id: '5',
    titulo: 'Inglés B2',
    autor: 'Diana Gómez',
    categoria: 'Idiomas',
    duracion: '1.5 Horas',
    descripcion: 'Práctica de gramática avanzada, vocabulario y fluidez conversacional.',
    costo: '🪙 1 Credito',
    etiquetaDuracion: '1 crédito / hora',
    icono: '文',
    fondoIcono: '#FCECEF',
  },
];

export default function InicioUsuario() {
  const { id } = useLocalSearchParams();
  const [nombre, setNombre] = useState("");
  const [creditos, setCreditos] = useState(0);
  const [busqueda, setBusqueda] = useState("");

  const confirmarCerrarSesion = useCallback(() => {
    Alert.alert("Advertencia", "¿Deseas cerrar sesión?", [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Aceptar', onPress: () => router.replace("/login") },
    ]);
  }, []);

  useFocusEffect(
    useCallback(() => {
      const cargarUsuario = async () => {
        const resultado = await obtenerUsuarioPorId(id);
        const usuario = resultado.usuario;
        if (!usuario) {
          Alert.alert("Problema con el usuario", resultado.error, [{ text: 'Aceptar' }]);
        } else {
          setNombre(usuario.nombre_completo);
          setCreditos(usuario.creditos);
        }
      };

      if (id) {
        cargarUsuario();
      }

      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        confirmarCerrarSesion();
        return true;
      });

      return () => sub.remove();
    }, [id, confirmarCerrarSesion])
  );

  const screenAprender = () => {
    router.push({ pathname: "/aprender", params: { id: id } });
  };

  const screenCompartir = () => {
    router.push({ pathname: "/registrarservicio", params: { id: id } });
  };

  const irAExplorarTodos = (textoFiltro = "") => {
    const params = {};
    if (id) params.id = String(id);
    if (textoFiltro && textoFiltro.trim()) {
      params.busqueda = textoFiltro.trim();
    }
    router.push({
      pathname: "/explorarservicios",
      params,
    });
  };

  const interactuarConServicio = (servicio) => {
    router.push({
      pathname: "/contratarservicio",
      params: {
        idServicio: String(servicio.id),
        usuarioId: id ? String(id) : "",
        titulo: servicio.titulo,
        categoria: servicio.categoria,
        duracion: servicio.duracion,
        descripcion: servicio.descripcion,
        autor: servicio.autor,
        costo: servicio.costo,
      },
    });
  };

  return (
    <SafeAreaView style={estilos.contenedor}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#FFFFFF"
      />

      <ScrollView
        style={estilos.scroll}
        contentContainerStyle={estilos.contenido}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* BARRA SUPERIOR CON BOTÓN SALIR */}
        <View style={estilos.barraSuperior}>
          <Text style={estilos.tituloPrincipal}>Inicio</Text>

          <Pressable style={estilos.botonSalir} onPress={confirmarCerrarSesion}>
            <Text style={estilos.iconoSalir}>🚪</Text>
            <Text style={estilos.textoSalir}>Salir</Text>
          </Pressable>
        </View>

        {/* ENCABEZADO DEL USUARIO */}
        <View style={estilos.encabezado}>
          <View style={estilos.avatar}>
            <Text style={estilos.iconoAvatar}>
              👤
            </Text>
          </View>

          <View style={estilos.informacionUsuario}>
            <Text style={estilos.saludo}>
              ¡Hola, {nombre}!
            </Text>

            <Text style={estilos.mensajeBienvenida}>
              Bienvenido de nuevo.
            </Text>
          </View>
        </View>

        {/* BUSCADOR */}
        <View style={estilos.buscador}>
          <Text style={estilos.iconoBuscador}>
            ⌕
          </Text>

          <TextInput
            style={estilos.entradaBusqueda}
            placeholder="Buscar servicios, habilidades o personas..."
            placeholderTextColor="#999999"
            value={busqueda}
            onChangeText={setBusqueda}
            returnKeyType="search"
            onSubmitEditing={() => irAExplorarTodos(busqueda)}
          />
        </View>

        {/* TARJETA DE CRÉDITOS */}
        <View style={estilos.tarjetaCreditos}>
          <View style={estilos.iconoCreditos}>
            <Text style={estilos.simboloCreditos}>
              ◉
            </Text>
          </View>

          <View style={estilos.informacionCreditos}>
            <Text style={estilos.tituloCreditos}>
              Mi cuenta de tiempo
            </Text>

            <View style={estilos.filaCreditos}>
              <Text style={estilos.cantidadCreditos}>
                {creditos}
              </Text>

              <Text style={estilos.textoCreditos}>
                créditos
              </Text>
            </View>
          </View>
        </View>

        {/* SECCIÓN DE ACCIONES */}
        <View style={estilos.seccionAcciones}>
          <Text style={estilos.tituloSeccion}>
            ¿Qué te gustaría hacer hoy?
          </Text>

          <Text style={estilos.descripcionSeccion}>
            Elige una opción para comenzar
          </Text>

          <View style={estilos.contenedorAcciones}>
            {/* TARJETA COMPARTIR */}
            <Pressable style={estilos.tarjetaCompartir} onPress={screenCompartir}>
              <Text style={estilos.iconoCompartir}>
                👥
              </Text>

              <Text style={estilos.tituloCompartir}>
                Compartir
              </Text>

              <Text style={estilos.descripcionTarjeta}>
                Comparte tus conocimientos y habilidades con la comunidad.
              </Text>

              <View style={estilos.filaFlechaCompartir}>
                <Text style={estilos.flechaCompartir}>
                  +
                </Text>
              </View>
            </Pressable>

            {/* TARJETA APRENDER */}
            <Pressable style={estilos.tarjetaAprender} onPress={screenAprender}>
              <Text style={estilos.iconoAprender}>
                📖
              </Text>

              <Text style={estilos.tituloAprender}>
                Aprender
              </Text>

              <Text style={estilos.descripcionTarjeta}>
                Encuentra conocimientos y servicios que necesitas.
              </Text>

              <View style={estilos.filaFlechaAprender}>
                <Text style={estilos.flechaAprender}>
                  +
                </Text>
              </View>
            </Pressable>
          </View>
        </View>

        {/* SERVICIOS DESTACADOS */}
        <View style={estilos.seccionServicios}>
          <View style={estilos.encabezadoServicios}>
            <Text style={estilos.tituloSeccion}>
              Servicios destacados
            </Text>

            <Pressable onPress={() => irAExplorarTodos(busqueda)}>
              <Text style={estilos.verTodos}>
                Ver todos ›
              </Text>
            </Pressable>
          </View>

          <View style={estilos.contenedorServicios}>
            {serviciosDestacados.map((servicio) => (
              <Pressable
                key={servicio.id}
                style={estilos.tarjetaServicio}
                onPress={() => interactuarConServicio(servicio)}
              >
                <View
                  style={[
                    estilos.iconoServicioBase,
                    { backgroundColor: servicio.fondoIcono },
                  ]}
                >
                  <Text style={estilos.simboloServicio}>
                    {servicio.icono}
                  </Text>
                </View>

                <Text style={estilos.nombreServicio} numberOfLines={2}>
                  {servicio.titulo}
                </Text>

                <Text style={estilos.datoServicio} numberOfLines={1}>
                  ◉  {servicio.categoria}
                </Text>

                <Text style={estilos.datoServicio} numberOfLines={1}>
                  ◷  {servicio.etiquetaDuracion}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scroll: {
    flex: 1,
  },
  contenido: {
    paddingHorizontal: 16,
    paddingTop: 40,
    paddingBottom: 15,
  },
  barraSuperior: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  botonSalir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  iconoSalir: {
    fontSize: 15,
  },
  textoSalir: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#DC2626',
  },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 25,
    backgroundColor: '#EDF1F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconoAvatar: {
    fontSize: 23,
  },
  informacionUsuario: {
    marginLeft: 10,
  },
  saludo: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#252525',
  },
  mensajeBienvenida: {
    fontSize: 10,
    color: '#888888',
    marginTop: 3,
  },
  buscador: {
    height: 43,
    borderWidth: 1,
    borderColor: '#E8EAED',
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    marginBottom: 17,
  },
  iconoBuscador: {
    fontSize: 23,
    color: '#888888',
    marginRight: 9,
  },
  entradaBusqueda: {
    flex: 1,
    fontSize: 11,
    color: '#333333',
    paddingVertical: 5,
  },
  tarjetaCreditos: {
    height: 77,
    backgroundColor: '#F8F9FB',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: '#F0F1F3',
  },
  iconoCreditos: {
    width: 43,
    height: 43,
    borderRadius: 9,
    backgroundColor: '#E4F0FA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  simboloCreditos: {
    fontSize: 27,
    color: '#2583C5',
  },
  informacionCreditos: {
    flex: 1,
    marginLeft: 11,
  },
  tituloCreditos: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#333333',
  },
  filaCreditos: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  cantidadCreditos: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#252525',
  },
  textoCreditos: {
    fontSize: 12,
    color: '#555555',
    marginLeft: 6,
  },
  flechaCreditos: {
    fontSize: 27,
    color: '#888888',
  },
  seccionAcciones: {
    marginBottom: 22,
  },
  tituloSeccion: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#252525',
  },
  descripcionSeccion: {
    fontSize: 10,
    color: '#888888',
    marginTop: 4,
    marginBottom: 12,
  },
  contenedorAcciones: {
    flexDirection: 'row',
    gap: 10,
  },
  tarjetaCompartir: {
    flex: 1,
    minHeight: 155,
    backgroundColor: '#E7F6E9',
    borderRadius: 11,
    padding: 11,
  },
  iconoCompartir: {
    fontSize: 30,
    marginBottom: 5,
  },
  tituloCompartir: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#277D43',
    marginBottom: 5,
  },
  descripcionTarjeta: {
    fontSize: 10,
    lineHeight: 14,
    color: '#55765D',
  },
  filaFlechaCompartir: {
    alignItems: 'flex-end',
    marginTop: 5,
  },
  flechaCompartir: {
    width: 23,
    height: 23,
    borderRadius: 15,
    backgroundColor: '#D0EED4',
    textAlign: 'center',
    textAlignVertical: 'center',
    color: '#278A47',
    fontSize: 19,
    fontWeight: 'bold',
  },
  tituloPrincipal: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#222222',
  },
  tarjetaAprender: {
    flex: 1,
    minHeight: 155,
    backgroundColor: '#FFF1DF',
    borderRadius: 11,
    padding: 11,
  },
  iconoAprender: {
    fontSize: 30,
    marginBottom: 5,
  },
  tituloAprender: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#A66A24',
    marginBottom: 5,
  },
  filaFlechaAprender: {
    alignItems: 'flex-end',
    marginTop: 5,
  },
  flechaAprender: {
    width: 23,
    height: 23,
    borderRadius: 15,
    backgroundColor: '#F9E2C4',
    textAlign: 'center',
    textAlignVertical: 'center',
    color: '#B4772D',
    fontSize: 19,
    fontWeight: 'bold',
  },
  seccionServicios: {
    marginBottom: 12,
  },
  encabezadoServicios: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 11,
  },
  verTodos: {
    fontSize: 10,
    color: '#2165E8',
    fontWeight: 'bold',
  },
  contenedorServicios: {
    flexDirection: 'row',
    gap: 8,
  },
  tarjetaServicio: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9EBEF',
    borderRadius: 9,
    padding: 8,
  },
  iconoServicioBase: {
    height: 48,
    borderRadius: 7,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 7,
  },
  simboloServicio: {
    fontSize: 25,
  },
  nombreServicio: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#333333',
    minHeight: 29,
    marginBottom: 5,
  },
  datoServicio: {
    fontSize: 8,
    color: '#777777',
    marginTop: 4,
  },
});