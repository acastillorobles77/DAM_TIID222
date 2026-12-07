import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  ToastAndroid,
  View,
} from 'react-native';
import {
  actualizarDatosUsuario,
  eliminarAdministrador,
  obtenerAdministradores,
  registrarAdministrador,
} from '../../bancoRepository';
import {
  validarContraseña,
  validarCorreo,
  validarNombre,
  validarTelefono,
} from '../../bancoService';

export default function GestionarAdministradores() {
  const [administradores, setAdministradores] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  // Modal para dar de alta o modificar un administrador
  const [modalVisible, setModalVisible] = useState(false);
  const [adminEditando, setAdminEditando] = useState(null);
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  const [contraseña, setContraseña] = useState('');
  const [contraseñaVisible, setContraseñaVisible] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const cargarAdministradores = useCallback(async () => {
    setCargando(true);
    const res = await obtenerAdministradores();
    if (res.error) {
      setError(res.error);
      setAdministradores([]);
    } else {
      setError('');
      setAdministradores(Array.isArray(res.administradores) ? res.administradores : []);
    }
    setCargando(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargarAdministradores();
    }, [cargarAdministradores])
  );

  const limpiarFormulario = () => {
    setAdminEditando(null);
    setNombre('');
    setCorreo('');
    setTelefono('');
    setContraseña('');
    setContraseñaVisible(false);
  };

  const abrirModalNuevo = () => {
    limpiarFormulario();
    setModalVisible(true);
  };

  const abrirModalEditar = (admin) => {
    setAdminEditando(admin);
    setNombre(admin.nombre_completo || '');
    setCorreo(admin.correo || '');
    setTelefono(admin.telefono || '');
    setContraseña('');
    setContraseñaVisible(false);
    setModalVisible(true);
  };

  const cerrarModal = () => {
    if (guardando) return;
    setModalVisible(false);
    limpiarFormulario();
  };

  const guardarAdministrador = async () => {
    if (guardando) return;

    const validacionNombre = validarNombre(nombre);
    if (!validacionNombre.ok) {
      Alert.alert('Error en el nombre', validacionNombre.errores.join('\n'));
      return;
    }

    if (!validarCorreo(correo.trim())) {
      Alert.alert('Error en el correo', 'El formato del correo electrónico no es válido.');
      return;
    }

    const validacionTelefono = validarTelefono(telefono.trim());
    if (!validacionTelefono.ok) {
      Alert.alert('Error en el teléfono', validacionTelefono.errores.join('\n'));
      return;
    }

    const esEdicion = Boolean(adminEditando);
    const quiereCambiarPass = contraseña.length > 0;

    if (!esEdicion || quiereCambiarPass) {
      if (!validarContraseña(contraseña)) {
        Alert.alert(
          'Error en la contraseña',
          'La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial.'
        );
        return;
      }
    }

    setGuardando(true);
    let res;
    if (esEdicion) {
      res = await actualizarDatosUsuario(adminEditando.id_usuario, {
        nombre_completo: nombre.trim(),
        correo: correo.trim(),
        telefono: telefono.trim(),
        contraseña: quiereCambiarPass ? contraseña : '',
      });
    } else {
      res = await registrarAdministrador(
        nombre.trim(),
        correo.trim(),
        telefono.trim(),
        contraseña
      );
    }
    setGuardando(false);

    if (!res.ok) {
      Alert.alert('Error', res.error || 'No se pudo guardar el administrador.');
      return;
    }

    setModalVisible(false);
    limpiarFormulario();
    await cargarAdministradores();

    if (Platform.OS === 'android') {
      ToastAndroid.show(
        esEdicion
          ? 'Administrador actualizado correctamente.'
          : 'Administrador registrado correctamente.',
        ToastAndroid.SHORT
      );
    } else {
      Alert.alert(
        'Listo',
        esEdicion
          ? 'Administrador actualizado correctamente.'
          : 'Administrador registrado correctamente.'
      );
    }
  };

  const confirmarEliminar = (admin) => {
    Alert.alert(
      'Quitar administrador',
      `¿Seguro que deseas eliminar la cuenta de administrador de "${admin.nombre_completo}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            const res = await eliminarAdministrador(admin.id_usuario);
            if (!res.ok) {
              Alert.alert('Error', res.error || 'No se pudo eliminar el administrador.');
              return;
            }
            await cargarAdministradores();
            if (Platform.OS === 'android') {
              ToastAndroid.show('Administrador eliminado.', ToastAndroid.SHORT);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={estilos.contenedorPrincipal}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

      <ScrollView
        style={estilos.contenido}
        contentContainerStyle={estilos.contenidoScroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={estilos.seccionIntroduccion}>
          <Text style={estilos.tituloIntroduccion}>Administradores del sistema</Text>
          <Text style={estilos.textoIntroduccion}>
            Da de alta nuevos administradores, modifica sus datos o quítalos del sistema.
          </Text>
        </View>

        <Pressable style={estilos.botonRegistrar} onPress={abrirModalNuevo}>
          <Text style={estilos.simboloRegistrar}>＋</Text>
          <Text style={estilos.textoBotonRegistrar}>Registrar nuevo administrador</Text>
        </Pressable>

        {error !== '' && <Text style={estilos.error}>{error}</Text>}

        {/* Listado */}
        {cargando ? (
          <Text style={estilos.textoEstado}>Cargando administradores...</Text>
        ) : administradores.length === 0 ? (
          <View style={estilos.cajaVacia}>
            <Text style={estilos.textoVacio}>
              No hay administradores registrados todavía.
            </Text>
          </View>
        ) : (
          administradores.map((admin) => (
            <View key={String(admin.id_usuario)} style={estilos.tarjetaAdmin}>
              <View style={estilos.filaSuperior}>
                <View style={estilos.avatarAdmin}>
                  <Text style={estilos.simboloAvatar}>🛡</Text>
                </View>

                <View style={estilos.infoAdmin}>
                  <Text style={estilos.nombreAdmin}>{admin.nombre_completo}</Text>
                  <Text style={estilos.datoAdmin}>✉ {admin.correo}</Text>
                  <Text style={estilos.datoAdmin}>📞 {admin.telefono}</Text>
                </View>
              </View>

              <View style={estilos.filaAcciones}>
                <Pressable
                  style={estilos.botonEditar}
                  onPress={() => abrirModalEditar(admin)}
                >
                  <Text style={estilos.textoEditar}>✎ Modificar</Text>
                </Pressable>

                <Pressable
                  style={estilos.botonEliminar}
                  onPress={() => confirmarEliminar(admin)}
                >
                  <Text style={estilos.textoEliminar}>✕ Quitar</Text>
                </Pressable>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Modal para crear / editar administrador */}
      <Modal
        transparent={true}
        visible={modalVisible}
        animationType="fade"
        onRequestClose={cerrarModal}
      >
        <KeyboardAvoidingView
          style={estilos.fondoModal}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={estilos.contenedorModal}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={estilos.tituloModal}>
                {adminEditando ? 'Modificar administrador' : 'Registrar administrador'}
              </Text>

              <Text style={estilos.etiquetaCampo}>Nombre completo</Text>
              <TextInput
                style={estilos.inputModal}
                placeholder="Ej. María López"
                placeholderTextColor="#999999"
                value={nombre}
                onChangeText={setNombre}
              />

              <Text style={estilos.etiquetaCampo}>Correo electrónico</Text>
              <TextInput
                style={estilos.inputModal}
                placeholder="admin@correo.com"
                placeholderTextColor="#999999"
                keyboardType="email-address"
                autoCapitalize="none"
                value={correo}
                onChangeText={setCorreo}
              />

              <Text style={estilos.etiquetaCampo}>Teléfono (10 dígitos)</Text>
              <TextInput
                style={estilos.inputModal}
                placeholder="1234567890"
                placeholderTextColor="#999999"
                keyboardType="numeric"
                maxLength={10}
                value={telefono}
                onChangeText={setTelefono}
              />

              <Text style={estilos.etiquetaCampo}>
                {adminEditando ? 'Nueva contraseña (opcional)' : 'Contraseña'}
              </Text>
              <View style={estilos.campoPassword}>
                <TextInput
                  style={estilos.inputPassword}
                  placeholder={
                    adminEditando
                      ? 'Déjala vacía para conservar la actual'
                      : 'Mín. 8 caracteres, mayús., número y símbolo'
                  }
                  placeholderTextColor="#999999"
                  secureTextEntry={!contraseñaVisible}
                  autoCapitalize="none"
                  value={contraseña}
                  onChangeText={setContraseña}
                />
                <Pressable onPress={() => setContraseñaVisible(!contraseñaVisible)}>
                  <Text style={estilos.iconoOjo}>◉</Text>
                </Pressable>
              </View>

              <View style={estilos.botonesModal}>
                <Pressable style={estilos.botonCancelarModal} onPress={cerrarModal}>
                  <Text style={estilos.textoCancelarModal}>Cancelar</Text>
                </Pressable>

                <Pressable
                  style={[estilos.botonGuardarModal, guardando && estilos.botonDeshabilitado]}
                  onPress={guardarAdministrador}
                  disabled={guardando}
                >
                  <Text style={estilos.textoGuardarModal}>
                    {guardando
                      ? 'Guardando...'
                      : adminEditando
                      ? 'Guardar cambios'
                      : 'Registrar'}
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  contenedorPrincipal: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  contenido: {
    flex: 1,
  },
  contenidoScroll: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 30,
  },
  seccionIntroduccion: {
    marginBottom: 14,
  },
  tituloIntroduccion: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#222222',
    marginBottom: 4,
  },
  textoIntroduccion: {
    fontSize: 12,
    color: '#777777',
    lineHeight: 17,
  },
  botonRegistrar: {
    width: '100%',
    height: 44,
    backgroundColor: '#1675E8',
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  simboloRegistrar: {
    fontSize: 20,
    color: '#FFFFFF',
    marginRight: 8,
  },
  textoBotonRegistrar: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  error: {
    color: '#D93025',
    fontSize: 12,
    marginBottom: 12,
  },
  textoEstado: {
    fontSize: 13,
    color: '#777777',
    textAlign: 'center',
    marginTop: 24,
  },
  cajaVacia: {
    borderWidth: 1,
    borderColor: '#EEEEEE',
    borderRadius: 10,
    padding: 24,
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
  },
  textoVacio: {
    fontSize: 13,
    color: '#777777',
    textAlign: 'center',
  },
  tarjetaAdmin: {
    borderWidth: 1,
    borderColor: '#EAEAEA',
    borderRadius: 10,
    padding: 13,
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
  },
  filaSuperior: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarAdmin: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EAF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 11,
  },
  simboloAvatar: {
    fontSize: 20,
  },
  infoAdmin: {
    flex: 1,
  },
  nombreAdmin: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#222222',
    marginBottom: 2,
  },
  datoAdmin: {
    fontSize: 11,
    color: '#666666',
    marginTop: 1,
  },
  filaAcciones: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F2F2F2',
  },
  botonEditar: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#EAF2FF',
  },
  textoEditar: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#1675E8',
  },
  botonEliminar: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#FDEAEA',
  },
  textoEliminar: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#D9534F',
  },
  fondoModal: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  contenedorModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    maxHeight: '85%',
  },
  tituloModal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#222222',
    marginBottom: 14,
    textAlign: 'center',
  },
  etiquetaCampo: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 6,
    marginTop: 8,
  },
  inputModal: {
    height: 43,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 7,
    paddingHorizontal: 12,
    fontSize: 12,
    color: '#333333',
    backgroundColor: '#FFFFFF',
  },
  campoPassword: {
    height: 43,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 7,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
  },
  inputPassword: {
    flex: 1,
    fontSize: 12,
    color: '#333333',
  },
  iconoOjo: {
    fontSize: 18,
    color: '#777777',
    marginLeft: 8,
  },
  botonesModal: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  botonCancelarModal: {
    flex: 1,
    height: 42,
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 7,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textoCancelarModal: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#555555',
  },
  botonGuardarModal: {
    flex: 1,
    height: 42,
    backgroundColor: '#1675E8',
    borderRadius: 7,
    justifyContent: 'center',
    alignItems: 'center',
  },
  botonDeshabilitado: {
    opacity: 0.65,
  },
  textoGuardarModal: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
});
