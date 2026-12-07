
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  Pressable,
  Modal,
} from 'react-native';
import {
  actualizarEstadoServicio,
  eliminarServicioPorId,
  obtenerServicios,
} from '../../bancoRepository';

export default function AdministrarServiciosAprobacion() {

  // Esta sección contiene los servicios registrados por los usuarios en SQLite.
  const [servicios, setServicios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  // Esta sección controla las ventanas emergentes.
  const [mostrarModal, setMostrarModal] = useState(false);
  const [mostrarResultado, setMostrarResultado] = useState(false);

  // Esta sección identifica el servicio y la acción seleccionados.
  const [servicioSeleccionado, setServicioSeleccionado] = useState(null);
  const [accionSeleccionada, setAccionSeleccionada] = useState('');

  const cargarServicios = useCallback(async () => {
    setCargando(true);
    const res = await obtenerServicios();
    if (res.error) {
      setError(res.error);
      setServicios([]);
    } else {
      setError('');
      setServicios(Array.isArray(res.servicios) ? res.servicios : []);
    }
    setCargando(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargarServicios();
    }, [cargarServicios])
  );

  // Esta sección contiene los mensajes de confirmación.
  const obtenerMensaje = () => {
    if (accionSeleccionada === 'Aprobar') {
      return {
        titulo: '¿Deseas aprobar este servicio?',
        descripcion: 'El servicio será visible y podrá ser contratado por otros usuarios.',
        resultado: 'Servicio aprobado',
        mensajeResultado: 'El servicio ha sido aprobado correctamente.',
      };
    }

    if (accionSeleccionada === 'Rechazar') {
      return {
        titulo: '¿Deseas rechazar este servicio?',
        descripcion: 'El servicio no será visible ni podrá ser contratado por otros usuarios.',
        resultado: 'Servicio rechazado',
        mensajeResultado: 'El servicio ha sido rechazado correctamente.',
      };
    }

    return {
      titulo: '¿Deseas eliminar este servicio?',
      descripcion: 'Esta acción eliminará el servicio del listado y dejará de estar disponible.',
      resultado: 'Servicio eliminado',
      mensajeResultado: 'El servicio ha sido eliminado correctamente.',
    };
  };

  // Esta función abre la confirmación de una acción.
  const confirmarAccion = (servicio, accion) => {
    setServicioSeleccionado(servicio);
    setAccionSeleccionada(accion);
    setMostrarModal(true);
  };

  // Esta función ejecuta la acción seleccionada en SQLite.
  const ejecutarAccion = async () => {
    if (!servicioSeleccionado) {
      return;
    }

    const idServicio = servicioSeleccionado.id_servicio;
    let res;

    if (accionSeleccionada === 'Eliminar') {
      res = await eliminarServicioPorId(idServicio);
    } else if (accionSeleccionada === 'Aprobar') {
      res = await actualizarEstadoServicio(idServicio, 'Aprobado');
    } else {
      res = await actualizarEstadoServicio(idServicio, 'Rechazado');
    }

    setMostrarModal(false);

    if (!res.ok) {
      Alert.alert('Error', res.error || 'No se pudo actualizar el servicio.');
      return;
    }

    await cargarServicios();
    setMostrarResultado(true);
  };

  // Esta función determina el color del estado.
  const obtenerColorEstado = (estado) => {
    if (estado === 'Aprobado') {
      return {
        fondo: '#E4F5E9',
        texto: '#29945A',
      };
    }

    if (estado === 'Rechazado' || estado === 'Denegado') {
      return {
        fondo: '#FDEAEA',
        texto: '#D9534F',
      };
    }

    return {
      fondo: '#FFF4DF',
      texto: '#C58B28',
    };
  };

  const mensajes = obtenerMensaje();

  return (
    <View style={estilos.contenedorPrincipal}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

      <ScrollView
        style={estilos.contenido}
        showsVerticalScrollIndicator={false}
      >

        {/* Descripción de la sección */}
        <View style={estilos.seccionIntroduccion}>
          <Text style={estilos.tituloIntroduccion}>
            Servicios registrados
          </Text>

          <Text style={estilos.descripcionIntroduccion}>
            Revisa los servicios enviados por los usuarios y decide
            si deseas aprobarlos, denegarlos o eliminarlos.
          </Text>
        </View>

        {/* Contador de servicios pendientes */}
        <View style={estilos.resumenServicios}>
          <Text style={estilos.numeroPendientes}>
            {servicios.filter(
              (servicio) => servicio.estado === 'Pendiente'
            ).length}
          </Text>

          <Text style={estilos.textoPendientes}>
            Servicios pendientes de revisión
          </Text>
        </View>

        {/* Listado de servicios */}
        <View style={estilos.listaServicios}>

          {error !== '' && (
            <Text style={{ color: '#D9534F', marginBottom: 12, fontSize: 12 }}>
              {error}
            </Text>
          )}

          {servicios.map((servicio) => {
            const estadoActual = servicio.estado || 'Pendiente';
            const colorEstado = obtenerColorEstado(estadoActual);

            return (
              <View
                key={String(servicio.id_servicio)}
                style={estilos.tarjetaServicio}
              >

                {/* Información del servicio */}
                <View style={estilos.encabezadoServicio}>
                  <View style={estilos.iconoServicio}>
                    <Text style={estilos.simboloServicio}>▤</Text>
                  </View>

                  <View style={estilos.informacionServicio}>
                    <Text style={estilos.nombreServicio}>
                      {servicio.nombre}
                    </Text>

                    <Text style={estilos.usuarioServicio}>
                      Prestador: {servicio.autor}
                    </Text>
                  </View>
                </View>

                {/* Datos del servicio */}
                <View style={estilos.detallesServicio}>
                  <Text style={estilos.textoDetalle}>
                    Categoría: {servicio.categoria}
                  </Text>

                  <Text style={estilos.textoDetalle}>
                    Costo: {servicio.costo_creditos_hora} crédito(s) / hora
                  </Text>

                  {servicio.descripcion ? (
                    <Text style={estilos.textoDetalle}>
                      Descripción: {servicio.descripcion}
                    </Text>
                  ) : null}
                </View>

                {/* Estado actual */}
                <View style={estilos.contenedorEstado}>
                  <Text style={estilos.etiquetaEstado}>
                    Estado:
                  </Text>

                  <View
                    style={[
                      estilos.etiquetaEstadoValor,
                      { backgroundColor: colorEstado.fondo },
                    ]}
                  >
                    <Text
                      style={[
                        estilos.textoEstado,
                        { color: colorEstado.texto },
                      ]}
                    >
                      {estadoActual}
                    </Text>
                  </View>
                </View>

                {/* Acciones administrativas */}
                <View style={estilos.contenedorAcciones}>
                  {estadoActual !== 'Aprobado' && (
                    <Pressable
                      style={estilos.botonAprobar}
                      onPress={() =>
                        confirmarAccion(servicio, 'Aprobar')
                      }
                    >
                      <Text style={estilos.textoBoton}>
                        Aprobar
                      </Text>
                    </Pressable>
                  )}

                  {estadoActual !== 'Rechazado' && (
                    <Pressable
                      style={estilos.botonDenegar}
                      onPress={() =>
                        confirmarAccion(servicio, 'Rechazar')
                      }
                    >
                      <Text style={estilos.textoBoton}>
                        Rechazar
                      </Text>
                    </Pressable>
                  )}

                  <Pressable
                    style={estilos.botonEliminar}
                    onPress={() =>
                      confirmarAccion(servicio, 'Eliminar')
                    }
                  >
                    <Text style={estilos.textoBoton}>
                      Eliminar
                    </Text>
                  </Pressable>
                </View>

              </View>
            );
          })}

          {/* Mensaje cuando no hay servicios */}
          {!cargando && servicios.length === 0 && (
            <View style={estilos.contenedorVacio}>
              <Text style={estilos.iconoVacio}>✓</Text>

              <Text style={estilos.textoVacio}>
                No hay servicios registrados.
              </Text>
            </View>
          )}

        </View>

      </ScrollView>

      {/* Ventana emergente de confirmación */}
      <Modal
        transparent={true}
        visible={mostrarModal}
        animationType="fade"
        onRequestClose={() => setMostrarModal(false)}
      >
        <View style={estilos.fondoModal}>
          <View style={estilos.contenedorModal}>

            <View style={estilos.iconoPregunta}>
              <Text style={estilos.simboloPregunta}>?</Text>
            </View>

            <Text style={estilos.tituloModal}>
              {mensajes.titulo}
            </Text>

            <Text style={estilos.mensajeModal}>
              {mensajes.descripcion}
            </Text>

            <View style={estilos.botonesModal}>

              <Pressable
                style={estilos.botonCancelarModal}
                onPress={() => setMostrarModal(false)}
              >
                <Text style={estilos.textoCancelar}>
                  No
                </Text>
              </Pressable>

              <Pressable
                style={estilos.botonAceptarModal}
                onPress={ejecutarAccion}
              >
                <Text style={estilos.textoBotonModal}>
                  Sí
                </Text>
              </Pressable>

            </View>

          </View>
        </View>
      </Modal>

      {/* Ventana emergente de resultado */}
      <Modal
        transparent={true}
        visible={mostrarResultado}
        animationType="fade"
        onRequestClose={() => setMostrarResultado(false)}
      >
        <View style={estilos.fondoModal}>
          <View style={estilos.contenedorModal}>

            <View style={estilos.iconoExito}>
              <Text style={estilos.simboloExito}>✓</Text>
            </View>

            <Text style={estilos.tituloModal}>
              {mensajes.resultado}
            </Text>

            <Text style={estilos.mensajeModal}>
              {mensajes.mensajeResultado}
            </Text>

            <Pressable
              style={estilos.botonAceptarCompleto}
              onPress={() => setMostrarResultado(false)}
            >
              <Text style={estilos.textoBotonModal}>
                Aceptar
              </Text>
            </Pressable>

          </View>
        </View>
      </Modal>

    </View>
  );
}

// Esta sección contiene los estilos visuales de la pantalla.
const estilos = StyleSheet.create({

  contenedorPrincipal: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  encabezado: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },

  flechaRegreso: {
    fontSize: 30,
    color: '#222222',
  },

  tituloPrincipal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#222222',
  },

  espacioEncabezado: {
    width: 25,
  },

  contenido: {
    flex: 1,
    paddingHorizontal: 15,
  },

  // Introducción de la pantalla.
  seccionIntroduccion: {
    marginTop: 17,
    marginBottom: 14,
  },

  tituloIntroduccion: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 6,
  },

  descripcionIntroduccion: {
    fontSize: 11,
    color: '#888888',
    lineHeight: 17,
  },

  // Resumen de servicios pendientes.
  resumenServicios: {
    minHeight: 55,
    backgroundColor: '#EAF2FF',
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    marginBottom: 15,
  },

  numeroPendientes: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#3978C8',
    marginRight: 11,
  },

  textoPendientes: {
    fontSize: 11,
    color: '#56799F',
  },

  // Listado de servicios.
  listaServicios: {
    width: '100%',
    paddingBottom: 20,
  },

  tarjetaServicio: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#EEEEEE',
    borderRadius: 10,
    padding: 12,
    marginBottom: 13,
    backgroundColor: '#FFFFFF',
  },

  encabezadoServicio: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },

  iconoServicio: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: '#EAF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },

  simboloServicio: {
    fontSize: 20,
    color: '#3978C8',
  },

  informacionServicio: {
    flex: 1,
  },

  nombreServicio: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 4,
  },

  usuarioServicio: {
    fontSize: 10,
    color: '#888888',
  },

  detallesServicio: {
    paddingLeft: 48,
    marginBottom: 9,
  },

  textoDetalle: {
    fontSize: 10,
    color: '#777777',
    marginBottom: 4,
  },

  contenedorEstado: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },

  etiquetaEstado: {
    fontSize: 10,
    color: '#777777',
    marginRight: 7,
  },

  etiquetaEstadoValor: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 5,
  },

  textoEstado: {
    fontSize: 9,
    fontWeight: 'bold',
  },

  // Botones de aprobación, denegación y eliminación.
  contenedorAcciones: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 7,
  },

  botonAprobar: {
    flex: 1,
    height: 34,
    backgroundColor: '#29945A',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },

  botonDenegar: {
    flex: 1,
    height: 34,
    backgroundColor: '#E7A13B',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },

  botonEliminar: {
    flex: 1,
    height: 34,
    backgroundColor: '#D9534F',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },

  textoBoton: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },

  // Mensaje cuando no existen servicios.
  contenedorVacio: {
    alignItems: 'center',
    paddingVertical: 45,
  },

  iconoVacio: {
    fontSize: 35,
    color: '#29945A',
    marginBottom: 10,
  },

  textoVacio: {
    fontSize: 12,
    color: '#888888',
  },

  // Ventanas emergentes.
  fondoModal: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 35,
  },

  contenedorModal: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },

  iconoPregunta: {
    width: 55,
    height: 55,
    borderRadius: 30,
    backgroundColor: '#E5F1FF',
    borderWidth: 5,
    borderColor: '#D1E6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },

  simboloPregunta: {
    fontSize: 29,
    fontWeight: 'bold',
    color: '#2584D8',
  },

  iconoExito: {
    width: 55,
    height: 55,
    borderRadius: 30,
    backgroundColor: '#E2F6E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },

  simboloExito: {
    fontSize: 34,
    fontWeight: 'bold',
    color: '#29945A',
  },

  tituloModal: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#222222',
    textAlign: 'center',
    marginBottom: 10,
  },

  mensajeModal: {
    fontSize: 11,
    color: '#777777',
    textAlign: 'center',
    lineHeight: 17,
    marginBottom: 18,
  },

  botonesModal: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },

  botonCancelarModal: {
    flex: 1,
    height: 40,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },

  botonAceptarModal: {
    flex: 1,
    height: 40,
    backgroundColor: '#1675E8',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },

  botonAceptarCompleto: {
    width: '100%',
    height: 40,
    backgroundColor: '#1675E8',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },

  textoCancelar: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#555555',
  },

  textoBotonModal: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },

});
