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
import {
  cerrarSesionUsuario,
  obtenerUsuarioActivoId,
  obtenerUsuarioPorId,
  obtenerUsuariosMejorValorados,
} from '../../bancoRepository';

const fondosAvatar = ['#F0ECFA', '#EAF6EF', '#FCECEF', '#EAF2FF', '#FFF1DF'];

export default function InicioUsuario() {
  const { id } = useLocalSearchParams();
  const [idUsuarioActivo, setIdUsuarioActivo] = useState(id ? String(id) : null);
  const [nombre, setNombre] = useState("");
  const [creditos, setCreditos] = useState(0);
  const [busqueda, setBusqueda] = useState("");
  const [mejorValorados, setMejorValorados] = useState([]);

  const confirmarCerrarSesion = useCallback(() => {
    Alert.alert("Advertencia", "¿Deseas cerrar sesión?", [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Aceptar',
        onPress: async () => {
          await cerrarSesionUsuario();
          router.replace("/login");
        },
      },
    ]);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      const cargarDatos = async () => {
        const uid = id ?? (await obtenerUsuarioActivoId());
        if (!activo) return;

        if (uid) {
          setIdUsuarioActivo(String(uid));
          const resultado = await obtenerUsuarioPorId(uid);
          if (!activo) return;
          const usuario = resultado.usuario;
          if (!usuario) {
            Alert.alert("Problema con el usuario", resultado.error, [{ text: 'Aceptar' }]);
          } else {
            setNombre(usuario.nombre_completo);
            setCreditos(usuario.creditos);
          }
        }

        const resTop = await obtenerUsuariosMejorValorados(5);
        if (!activo) return;
        if (!resTop.error && Array.isArray(resTop.usuarios)) {
          setMejorValorados(resTop.usuarios);
        } else {
          setMejorValorados([]);
        }
      };

      cargarDatos();

      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        confirmarCerrarSesion();
        return true;
      });

      return () => {
        activo = false;
        sub.remove();
      };
    }, [id, confirmarCerrarSesion])
  );

  const screenAprender = () => {
    const uid = id ?? idUsuarioActivo;
    router.push({ pathname: "/aprender", params: uid ? { id: String(uid) } : {} });
  };

  const screenCompartir = () => {
    const uid = id ?? idUsuarioActivo;
    router.push({ pathname: "/registrarservicio", params: uid ? { id: String(uid) } : {} });
  };

  const irAExplorarTodos = (textoFiltro = "") => {
    const uid = id ?? idUsuarioActivo;
    const params = {};
    if (uid) params.id = String(uid);
    if (textoFiltro && textoFiltro.trim()) {
      params.busqueda = textoFiltro.trim();
    }
    router.push({
      pathname: "/explorarservicios",
      params,
    });
  };

  const verCalificacionesUsuario = (usuarioTop) => {
    router.push({
      pathname: "/calificarservicio",
      params: {
        idEvaluado: usuarioTop?.id_usuario ? String(usuarioTop.id_usuario) : "",
        usuarioId: id ? String(id) : "",
        titulo: usuarioTop?.especialidad || "Servicio",
        categoria: usuarioTop?.especialidad || "General",
        autor: usuarioTop?.nombre || "Usuario prestador",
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

        {/* USUARIOS MEJOR VALORADOS */}
        <View style={estilos.seccionServicios}>
          <View style={estilos.encabezadoServicios}>
            <Text style={estilos.tituloSeccion}>
              Usuarios mejor valorados
            </Text>

            <Pressable onPress={() => irAExplorarTodos(busqueda)}>
              <Text style={estilos.verTodos}>
                Explorar ›
              </Text>
            </Pressable>
          </View>

          {mejorValorados.length === 0 ? (
            <View style={estilos.tarjetaVaciaTop}>
              <Text style={estilos.textoVacioTop}>
                Aún no hay usuarios con calificaciones registradas.
              </Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={estilos.contenedorServiciosHorizontal}
            >
              {mejorValorados.map((usuarioTop, index) => {
                const inicial = String(usuarioTop.nombre || 'U').charAt(0).toUpperCase();
                const fondo = fondosAvatar[index % fondosAvatar.length];
                const promedioNum = Number(usuarioTop.promedio || 0).toFixed(1);

                return (
                  <Pressable
                    key={usuarioTop.id_usuario}
                    style={estilos.tarjetaServicioHorizontal}
                    onPress={() => verCalificacionesUsuario(usuarioTop)}
                  >
                    <View
                      style={[
                        estilos.iconoServicioBase,
                        { backgroundColor: fondo },
                      ]}
                    >
                      <Text style={estilos.inicialAvatar}>
                        {inicial}
                      </Text>
                    </View>

                    <Text style={estilos.nombreServicio} numberOfLines={2}>
                      {usuarioTop.nombre}
                    </Text>

                    <Text style={estilos.datoServicio} numberOfLines={1}>
                      ◉  {usuarioTop.especialidad || 'General'}
                    </Text>

                    <Text style={estilos.puntajeTop} numberOfLines={1}>
                      ★  {promedioNum} ({usuarioTop.total_resenas})
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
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
  contenedorServiciosHorizontal: {
    gap: 8,
    paddingRight: 4,
  },
  tarjetaServicioHorizontal: {
    width: 126,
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
  inicialAvatar: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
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
  puntajeTop: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#D97706',
    marginTop: 5,
  },
  tarjetaVaciaTop: {
    backgroundColor: '#F8F9FB',
    borderWidth: 1,
    borderColor: '#E9EBEF',
    borderRadius: 9,
    padding: 14,
    alignItems: 'center',
  },
  textoVacioTop: {
    fontSize: 11,
    color: '#777777',
    textAlign: 'center',
  },
});