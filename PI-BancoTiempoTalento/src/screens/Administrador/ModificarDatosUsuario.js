import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ToastAndroid,
  StyleSheet,
  StatusBar,
  Pressable,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { actualizarDatosUsuario, obtenerUsuarioPorId, suspenderUsuario, usuarioEstaSuspendido } from '../../bancoRepository';
import { validarContraseña, validarCorreo, validarNombre, validarTelefono } from '../../bancoService';

export default function ModificarDatosUsuario() {

  const { id_usuario } = useLocalSearchParams();

  // Esta sección contiene los datos originales del usuario.
  const [nombreOriginal, setNombreOriginal] = useState("No disponible");
  const [correoOriginal, setCorreoOriginal] = useState("No disponible");

  // Esta sección permite editar los datos del usuario.
  const [nombre, setNombre] = useState("No disponible");
  const [correo, setCorreo] = useState("No disponible");
  const [telefono, setTelefono] = useState("No disponible");
  const [creditos, setCreditos] = useState("0");
  const [contraseña, setContraseña] = useState("");
  const [contraseñaVisible, setContraseñaVisible] = useState(false);

  // States para el boton de suspender/activar usuario
  const [estiloBotonSuspender, setEstiloBotonSuspender] = useState(estilos.botonSuspender);
  const [textoSuspender, setTextoSuspender] = useState("Suspender usuario");

  const handleSuspender = async () => {
    const resultadoSuspendido = await usuarioEstaSuspendido(id_usuario);
    if (resultadoSuspendido.error !== "") {
      setError(resultadoSuspendido.error);
      return;
    }

    if (resultadoSuspendido.suspendido) {
      // si se encuentra suspendido lo activamos
      const resultadoActivacion = await suspenderUsuario(id_usuario, false);
      if (resultadoActivacion.ok) {
        ToastAndroid.show("El usuario ha sido activado.", ToastAndroid.SHORT);
        setTextoSuspender("Suspender usuario");
        setEstiloBotonSuspender(estilos.botonSuspender);
      }
      else {
        setError(resultadoActivacion.error);
      }
    }
    else {
      // si está activo lo suspendemos
      const resultadoSuspension = await suspenderUsuario(id_usuario, true);
      if (resultadoSuspension.ok) {
        ToastAndroid.show("El usuario ha sido suspendido.", ToastAndroid.SHORT);
        setTextoSuspender("Activar usuario");
        setEstiloBotonSuspender(estilos.botonActivar);
      }
      else {
        setError(resultadoSuspension.error);
      }
    }
  };


  // Hook para cargar los datos del usuario al cargar la screen
  useFocusEffect(
    useCallback(() => {
      const cargarUsuario = async () => {
        const resultadoUsuario = await obtenerUsuarioPorId(id_usuario);
        const resultadoSuspendido = await usuarioEstaSuspendido(id_usuario);
        const usuario = resultadoUsuario.usuario;
        if (usuario) {
          setNombreOriginal(usuario.nombre_completo);
          setCorreoOriginal(usuario.correo);
          setNombre(usuario.nombre_completo);
          setCorreo(usuario.correo);
          setTelefono(usuario.telefono);
          setCreditos(String(usuario.creditos ?? 0));
        }
        else {
          setError(usuario.error);
        }
        if (resultadoSuspendido.suspendido) {
          setTextoSuspender("Activar usuario");
          setEstiloBotonSuspender(estilos.botonActivar);
        }
        else {
          if (resultadoSuspendido.error !== "") { // si hay un error
            setError(resultadoSuspendido.error);
          }
          else {
            setTextoSuspender("Suspender usuario");
            setEstiloBotonSuspender(estilos.botonSuspender);
          }
        }
      };

      cargarUsuario();
    }, [])
  );

  // Esta sección controla las ventanas emergentes.
  const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);
  const [mostrarExito, setMostrarExito] = useState(false);

  // State para los errores
  const [error, setError] = useState("");

  // Esta función abre la confirmación de los cambios.
  const prepararActualizacion = () => {
    setMostrarConfirmacion(true);
  };

  // Esta función realiza la actualización de los datos.
  const actualizarDatos = async () => {
    setMostrarConfirmacion(false);
    if (nombre !== nombreOriginal) {
      // Validar el nombre y que el usuario no exista ya
      const validacionNombre = validarNombre(nombre);
      if (!validacionNombre.ok) {
        Alert.alert("Error", "- " + validacionNombre.errores.join("- "), [{ text: 'Aceptar', onclick: () => null }]);
        return;
      }
      else if (await usuarioDuplicado(correo, telefono)) {
        Alert.alert("Error", "Este usuario ya está registrado.", [{ text: 'Aceptar', onclick: () => null }]);
        return;
      }
    }

    if (correo !== correoOriginal) {
      // Validación del correo
      if (!validarCorreo(correo)) {
        Alert.alert("Error", "El formato del correo no es correcto.", [{ text: 'Aceptar', onclick: () => null }]);
        return;
      }
    }

    // Validación del teléfono
    const validacionTelefono = validarTelefono(telefono);
    if (!validacionTelefono.ok) {
      Alert.alert("Error", "- " + validacionTelefono.errores.join("- "), [{ text: 'Aceptar', onclick: () => null }]);
      return;
    }

    if (contraseña.trim() !== "") {
      // Validacion de la contraseña
      if (!validarContraseña(contraseña)) {
        Alert.alert("Error", "Las contraseña debe tener por lo menos 8 caracteres, un número, una mayúscula, una minúscula y un carácter especial.", [{ text: 'Aceptar', onclick: () => null }]);
        return;
      }
    }

    const creditosNum = Number(String(creditos).trim());
    if (String(creditos).trim() === "" || Number.isNaN(creditosNum) || creditosNum < 0) {
      Alert.alert("Error", "Ingresa una cantidad válida de créditos (0 o mayor).", [{ text: 'Aceptar' }]);
      return;
    }

    // Si se pasan las validaciones, actualizar los datos del usuario
    const resultadoActualizar = await actualizarDatosUsuario(id_usuario, {
      nombre_completo: nombre,
      correo,
      telefono,
      contraseña,
      creditos: creditosNum,
    });
    if (resultadoActualizar.ok) {
      Alert.alert("Aviso", "Los datos del usuario han sido actualizados correctamente.", [{ text: 'Aceptar', onPress: () => router.back() }]);
    }
    else {
      setError(resultadoActualizar.error);
    }
  };

  // Esta función restaura los datos originales.
  const cancelarCambios = () => {
    router.back();
  };

  return (
    <View style={estilos.contenedorPrincipal}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

      <KeyboardAvoidingView
        style={estilos.teclado}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >

        <ScrollView
          style={estilos.contenido}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >

          {/* Información del usuario seleccionado */}
          <View style={estilos.tarjetaUsuario}>

            <View style={estilos.avatarUsuario}>
              <Text style={estilos.simboloAvatar}>♟</Text>
            </View>

            <View style={estilos.informacionUsuario}>
              <Text style={estilos.nombreUsuario}>
                {nombreOriginal}
              </Text>

              <Text style={estilos.correoUsuario}>
                {correoOriginal}
              </Text>
            </View>

          </View>

          {/* Campo para modificar el nombre completo */}
          <View style={estilos.seccionCampo}>
            <Text style={estilos.etiquetaCampo}>
              Nombre completo
            </Text>

            <View style={estilos.campoInformacion}>
              <Text style={estilos.iconoCampo}>♙</Text>

              <TextInput
                style={estilos.campoTexto}
                placeholder="Ingresa el nombre completo"
                placeholderTextColor="#999999"
                value={nombre}
                onChangeText={setNombre}
              />
            </View>
          </View>

          {/* Campo para modificar el correo electrónico */}
          <View style={estilos.seccionCampo}>
            <Text style={estilos.etiquetaCampo}>
              Correo electrónico
            </Text>

            <View style={estilos.campoInformacion}>
              <Text style={estilos.iconoCampo}>✉</Text>

              <TextInput
                style={estilos.campoTexto}
                placeholder="Ingresa el correo electrónico"
                placeholderTextColor="#999999"
                keyboardType="email-address"
                autoCapitalize="none"
                value={correo}
                onChangeText={setCorreo}
              />
            </View>
          </View>

          {/* Campo para modificar el teléfono */}
          <View style={estilos.seccionCampo}>
            <Text style={estilos.etiquetaCampo}>
              Número de teléfono
            </Text>

            <View style={estilos.campoInformacion}>
              <Text style={estilos.iconoCampo}>📞</Text>

              <TextInput
                style={estilos.campoTexto}
                placeholder="Ingresa el número de teléfono"
                placeholderTextColor="#999999"
                keyboardType="numeric"
                autoCapitalize="none"
                value={telefono}
                onChangeText={setTelefono}
              />
            </View>
          </View>

          {/* Campo para modificar los créditos */}
          <View style={estilos.seccionCampo}>
            <Text style={estilos.etiquetaCampo}>
              Créditos disponibles
            </Text>

            <View style={estilos.campoInformacion}>
              <Text style={estilos.iconoCampo}>◉</Text>

              <TextInput
                style={estilos.campoTexto}
                placeholder="Ingresa la cantidad de créditos"
                placeholderTextColor="#999999"
                keyboardType="decimal-pad"
                value={creditos}
                onChangeText={setCreditos}
              />
            </View>
          </View>

          {/* CAMPO DE CONTRASEÑA */}
          <View style={estilos.seccionCampo}>
            <Text style={estilos.etiquetaCampo}>
              Contraseña nueva
            </Text>

            <View style={estilos.campoInformacion}>
              <Text style={estilos.iconoCampo}>▣</Text>

              <TextInput
                style={estilos.campoTexto}
                placeholder="Ingresa la nueva contraseña"
                placeholderTextColor="#999999"
                secureTextEntry={!contraseñaVisible}
                autoCapitalize="none"
                value={contraseña}
                onChangeText={setContraseña}
              />

              <Pressable onPress={() => setContraseñaVisible(!contraseñaVisible)}>
                <Text style={estilos.iconoOjo}>
                  ◉
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Botón para actualizar los datos */}
          <Pressable
            style={estilos.botonModificar}
            onPress={prepararActualizacion}
          >
            <Text style={estilos.textoBoton}>
              Modificar datos
            </Text>
          </Pressable>

          {/* Botón para suspender/activar al usuario */}
          <Pressable
            style={estiloBotonSuspender}
            onPress={handleSuspender}
          >
            <Text style={estilos.textoBoton}>
              {textoSuspender}
            </Text>
          </Pressable>

          {/* Botón para cancelar los cambios */}
          <Pressable
            style={estilos.botonCancelar}
            onPress={cancelarCambios}
          >
            <Text style={estilos.textoCancelar}>
              Cancelar
            </Text>
          </Pressable>

          {/* Text para los errores */}
          <Text style={estilos.error}>{error}</Text>

        </ScrollView>

      </KeyboardAvoidingView>

      {/* Ventana emergente de confirmación de actualización de los datos */}
      <Modal
        transparent={true}
        visible={mostrarConfirmacion}
        animationType="fade"
        onRequestClose={() => setMostrarConfirmacion(false)}
      >
        <View style={estilos.fondoModal}>
          <View style={estilos.contenedorModal}>

            <View style={estilos.iconoPregunta}>
              <Text style={estilos.simboloPregunta}>!</Text>
            </View>

            <Text style={estilos.tituloModal}>
              ¿Guardar cambios?
            </Text>

            <Text style={estilos.mensajeModal}>
              Se actualizarán los datos
              del usuario. ¿Deseas continuar?
            </Text>

            <View style={estilos.botonesModal}>

              <Pressable
                style={estilos.botonCancelarModal}
                onPress={() => setMostrarConfirmacion(false)}
              >
                <Text style={estilos.textoCancelarModal}>
                  No
                </Text>
              </Pressable>

              <Pressable
                style={estilos.botonAceptar}
                onPress={actualizarDatos}
              >
                <Text style={estilos.textoBotonModal}>
                  Sí
                </Text>
              </Pressable>

            </View>

          </View>
        </View>
      </Modal>

      {/* Ventana emergente de actualización exitosa */}
      <Modal
        transparent={true}
        visible={mostrarExito}
        animationType="fade"
        onRequestClose={() => setMostrarExito(false)}
      >
        <View style={estilos.fondoModal}>
          <View style={estilos.contenedorModal}>

            <View style={estilos.iconoExito}>
              <Text style={estilos.simboloExito}>✓</Text>
            </View>

            <Text style={estilos.tituloModal}>
              Datos actualizados
            </Text>

            <Text style={estilos.mensajeModal}>
              La información del usuario se ha actualizado
              correctamente.
            </Text>

            <Pressable
              style={estilos.botonAceptarCompleto}
              onPress={() => setMostrarExito(false)}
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

  teclado: {
    flex: 1,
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

  error: {
    color: "#ff0000ff",
  },

  flechaRegreso: {
    fontSize: 30,
    color: '#222222',
  },

  iconoOjo: {
    fontSize: 19,
    color: '#777777',
    marginLeft: 8,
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
    paddingHorizontal: 18,
    paddingTop: 15,
  },

  // Información general del usuario.
  tarjetaUsuario: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    marginBottom: 22,
  },

  avatarUsuario: {
    width: 48,
    height: 48,
    borderRadius: 25,
    backgroundColor: '#EAF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  simboloAvatar: {
    fontSize: 28,
    color: '#3978C8',
  },

  informacionUsuario: {
    flex: 1,
  },

  nombreUsuario: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 5,
  },

  correoUsuario: {
    fontSize: 10,
    color: '#888888',
  },

  // Campos de edición.
  seccionCampo: {
    width: '100%',
    marginBottom: 18,
  },

  etiquetaCampo: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
  },

  campoInformacion: {
    width: '100%',
    height: 43,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 7,
    paddingHorizontal: 12,
  },

  iconoCampo: {
    fontSize: 16,
    color: '#888888',
    marginRight: 10,
  },

  campoTexto: {
    flex: 1,
    height: '100%',
    fontSize: 12,
    color: '#333333',
  },

  // Botones principales.
  botonModificar: {
    width: '100%',
    height: 44,
    backgroundColor: '#1675E8',
    borderRadius: 7,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },

  botonSuspender: {
    width: '100%',
    height: 44,
    backgroundColor: '#ff0000ff',
    borderRadius: 7,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },

  botonActivar: {
    width: '100%',
    height: 44,
    backgroundColor: '#37ff00ff',
    borderRadius: 7,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },

  textoBoton: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },

  botonCancelar: {
    width: '100%',
    height: 42,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
  },

  textoCancelar: {
    fontSize: 12,
    color: '#777777',
  },

  // Estilos de las ventanas emergentes.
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
    fontSize: 27,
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
    fontSize: 16,
    fontWeight: 'bold',
    color: '#222222',
    textAlign: 'center',
    marginBottom: 10,
  },

  mensajeModal: {
    fontSize: 12,
    color: '#777777',
    textAlign: 'center',
    lineHeight: 18,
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
    height: 42,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },

  botonAceptar: {
    flex: 1,
    height: 42,
    backgroundColor: '#1675E8',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },

  botonAceptarCompleto: {
    width: '100%',
    height: 42,
    backgroundColor: '#1675E8',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },

  textoBotonModal: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },

  textoCancelarModal: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#555555',
  },

});
