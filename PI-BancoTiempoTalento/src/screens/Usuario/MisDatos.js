import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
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
} from 'react-native';
import {
  obtenerRolDeUsuario,
  obtenerUsuarioActivoId,
  obtenerUsuarioPorId,
  actualizarDatosUsuario,
} from '../../bancoRepository';
import { validarContraseña, validarCorreo, validarNombre, validarTelefono } from '../../bancoService';

export default function MisDatos() {
  const { id } = useLocalSearchParams();
  const [idUsuarioActivo, setIdUsuarioActivo] = useState(id ? String(id) : null);

  const [nombre, setNombre] = useState("No disponible");
  const [correo, setCorreo] = useState("No disponible");
  const [telefono, setTelefono] = useState("No disponible");
  const [rol, setRol] = useState("No disponible");
  const [fechaRegistro, setFechaRegistro] = useState("No disponible");
  const [creditos, setCreditos] = useState(0);

  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [nombreInput, setNombreInput] = useState("");
  const [correoInput, setCorreoInput] = useState("");
  const [telefonoInput, setTelefonoInput] = useState("");

  // Campos opcionales para cambiar contraseña en modo edición
  const [nuevaContraseña, setNuevaContraseña] = useState("");
  const [confirmarContraseña, setConfirmarContraseña] = useState("");
  const [contraseñaVisible, setContraseñaVisible] = useState(false);

  const cargarUsuario = useCallback(async () => {
    const uid = id ?? (await obtenerUsuarioActivoId());
    if (!uid) {
      Alert.alert("Error", "No hay un id de usuario", [{ text: 'Aceptar' }]);
      return;
    }

    setIdUsuarioActivo(String(uid));

    const resultado = await obtenerUsuarioPorId(uid);
    const usuario = resultado.usuario;
    const resultadoRol = await obtenerRolDeUsuario(uid);
    const nombreRol = resultadoRol.rol;

    if (!usuario) {
      Alert.alert("Problema con el usuario", resultado.error, [{ text: 'Aceptar' }]);
    } else {
      const nom = usuario.nombre_completo ?? "No disponible";
      const cor = usuario.correo ?? "No disponible";
      const tel = usuario.telefono ?? "";

      setNombre(nom);
      setCorreo(cor);
      setTelefono(tel || "No disponible");
      setFechaRegistro(usuario.fecha_registro ?? "No disponible");
      setCreditos(usuario.creditos ?? 0);

      setNombreInput(usuario.nombre_completo ?? "");
      setCorreoInput(usuario.correo ?? "");
      setTelefonoInput(usuario.telefono ?? "");
    }

    if (nombreRol) {
      setRol(nombreRol);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      cargarUsuario();
    }, [cargarUsuario])
  );

  const limpiarCamposPassword = () => {
    setNuevaContraseña("");
    setConfirmarContraseña("");
    setContraseñaVisible(false);
  };

  const handleCancelarEdicion = () => {
    setNombreInput(nombre === "No disponible" ? "" : nombre);
    setCorreoInput(correo === "No disponible" ? "" : correo);
    setTelefonoInput(telefono === "No disponible" ? "" : telefono);
    limpiarCamposPassword();
    setEditando(false);
  };

  const handleGuardarCambios = async () => {
    if (guardando) return;

    const quiereCambiarPass =
      nuevaContraseña.length > 0 || confirmarContraseña.length > 0;

    const validacionNombre = validarNombre(nombreInput);
    if (!validacionNombre.ok) {
      Alert.alert("Error", "- " + validacionNombre.errores.join("- "), [{ text: 'Aceptar' }]);
      return;
    }
    if (!validarCorreo(correoInput)) {
      Alert.alert("Error", "El formato del correo no es correcto.", [{ text: 'Aceptar' }]);
      return;
    }
    const validacionTelefono = validarTelefono(telefonoInput);
    if (!validacionTelefono.ok) {
      Alert.alert("Error", "- " + validacionTelefono.errores.join("- "), [{ text: 'Aceptar' }]);
      return;
    }

    if (quiereCambiarPass) {
      if (nuevaContraseña !== confirmarContraseña) {
        Alert.alert("Error", "Las contraseñas no coinciden.", [{ text: 'Aceptar' }]);
        return;
      }
      if (!validarContraseña(nuevaContraseña)) {
        Alert.alert(
          "Error",
          "La contraseña debe tener por lo menos 8 caracteres, un número, una mayúscula, una minúscula y un carácter especial.",
          [{ text: 'Aceptar' }]
        );
        return;
      }
    }

    setGuardando(true);

    const uid = id ?? idUsuarioActivo ?? (await obtenerUsuarioActivoId());
    const res = await actualizarDatosUsuario(uid, {
      nombre_completo: nombreInput,
      correo: correoInput,
      telefono: telefonoInput,
      contraseña: quiereCambiarPass ? nuevaContraseña : "",
    });

    setGuardando(false);

    if (!res.ok) {
      Alert.alert("Error", res.error || "No se pudieron guardar los cambios.");
      return;
    }

    limpiarCamposPassword();
    setEditando(false);
    await cargarUsuario();
    Alert.alert("Listo", "Tus datos personales han sido actualizados.");
  };

  const irAFavoritos = () => {
    const uid = id ?? idUsuarioActivo;
    router.push({
      pathname: '/favoritos',
      params: uid ? { id: String(uid) } : {},
    });
  };

  const irAMisServicios = () => {
    const uid = id ?? idUsuarioActivo;
    router.push({
      pathname: '/administrarservicios',
      params: uid ? { id: String(uid) } : {},
    });
  };

  return (
    <View style={estilos.contenedorPrincipal}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

      <ScrollView
        style={estilos.contenido}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Información general del usuario */}
        <View style={estilos.tarjetaUsuario}>
          <View style={estilos.avatar}>
            <Text style={estilos.simboloAvatar}>♙</Text>
          </View>

          <View style={estilos.informacionUsuario}>
            <Text style={estilos.nombreUsuario}>{nombre}</Text>
            <Text style={estilos.textoSecundario}>Información personal</Text>
          </View>

          {!editando ? (
            <Pressable
              style={estilos.botonEditar}
              onPress={() => setEditando(true)}
            >
              <Text style={estilos.textoBotonEditar}>Editar</Text>
            </Pressable>
          ) : null}
        </View>

        {/* Saldo de créditos del usuario */}
        <View style={estilos.seccionCreditos}>
          <Text style={estilos.etiquetaCampo}>Mis créditos</Text>
          <View style={estilos.tarjetaCreditos}>
            <View style={estilos.iconoCreditos}>
              <Text style={estilos.simboloCreditos}>◉</Text>
            </View>

            <View style={estilos.informacionCreditos}>
              <Text style={estilos.cantidadCreditos}>{creditos}</Text>
              <Text style={estilos.textoCreditos}>créditos disponibles</Text>
            </View>
          </View>
        </View>

        {/* Nombre completo */}
        <View style={estilos.seccionCampo}>
          <Text style={estilos.etiquetaCampo}>Nombre completo</Text>
          <View style={estilos.campoInformacion}>
            <Text style={estilos.iconoCampo}>♙</Text>
            {editando ? (
              <TextInput
                style={estilos.inputCampo}
                value={nombreInput}
                onChangeText={setNombreInput}
                placeholder="Tu nombre completo"
                placeholderTextColor="#9CA3AF"
              />
            ) : (
              <Text style={estilos.textoCampo}>{nombre}</Text>
            )}
          </View>
        </View>

        {/* Correo electrónico */}
        <View style={estilos.seccionCampo}>
          <Text style={estilos.etiquetaCampo}>Correo electrónico</Text>
          <View style={estilos.campoInformacion}>
            <Text style={estilos.iconoCampo}>✉</Text>
            {editando ? (
              <TextInput
                style={estilos.inputCampo}
                value={correoInput}
                onChangeText={setCorreoInput}
                placeholder="correo@ejemplo.com"
                placeholderTextColor="#9CA3AF"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            ) : (
              <Text style={estilos.textoCampo}>{correo}</Text>
            )}
          </View>
        </View>

        {/* Teléfono */}
        <View style={estilos.seccionCampo}>
          <Text style={estilos.etiquetaCampo}>Número de teléfono</Text>
          <View style={estilos.campoInformacion}>
            <Text style={estilos.iconoCampo}>📞</Text>
            {editando ? (
              <TextInput
                style={estilos.inputCampo}
                value={telefonoInput}
                onChangeText={setTelefonoInput}
                placeholder="Tu número de teléfono"
                placeholderTextColor="#9CA3AF"
                keyboardType="phone-pad"
              />
            ) : (
              <Text style={estilos.textoCampo}>{telefono}</Text>
            )}
          </View>
        </View>

        {/* Cambio opcional de contraseña en modo edición */}
        {editando && (
          <>
            <View style={estilos.seccionCampo}>
              <Text style={estilos.etiquetaCampo}>
                Nueva contraseña (opcional)
              </Text>
              <View style={estilos.campoInformacion}>
                <Text style={estilos.iconoCampo}>▣</Text>
                <TextInput
                  style={estilos.inputCampo}
                  value={nuevaContraseña}
                  onChangeText={setNuevaContraseña}
                  placeholder="Déjala vacía si no deseas cambiarla"
                  placeholderTextColor="#9CA3AF"
                  secureTextEntry={!contraseñaVisible}
                />
                <Pressable
                  onPress={() => setContraseñaVisible(!contraseñaVisible)}
                >
                  <Text style={estilos.iconoOjo}>◉</Text>
                </Pressable>
              </View>
            </View>

            <View style={estilos.seccionCampo}>
              <Text style={estilos.etiquetaCampo}>
                Confirmar nueva contraseña
              </Text>
              <View style={estilos.campoInformacion}>
                <Text style={estilos.iconoCampo}>▣</Text>
                <TextInput
                  style={estilos.inputCampo}
                  value={confirmarContraseña}
                  onChangeText={setConfirmarContraseña}
                  placeholder="Confirma tu nueva contraseña"
                  placeholderTextColor="#9CA3AF"
                  secureTextEntry={!contraseñaVisible}
                />
                <Pressable
                  onPress={() => setContraseñaVisible(!contraseñaVisible)}
                >
                  <Text style={estilos.iconoOjo}>◉</Text>
                </Pressable>
              </View>
            </View>
          </>
        )}

        {/* Botones cuando está en modo edición */}
        {editando && (
          <View style={estilos.filaBotonesEdicion}>
            <Pressable
              style={estilos.botonCancelar}
              onPress={handleCancelarEdicion}
              disabled={guardando}
            >
              <Text style={estilos.textoBotonCancelar}>Cancelar</Text>
            </Pressable>

            <Pressable
              style={estilos.botonGuardar}
              onPress={handleGuardarCambios}
              disabled={guardando}
            >
              <Text style={estilos.textoBotonGuardar}>
                {guardando ? 'Guardando...' : 'Guardar cambios'}
              </Text>
            </Pressable>
          </View>
        )}

        {/* Botón Favoritos */}
        <View style={estilos.seccionCampo}>
          <Text style={estilos.etiquetaCampo}>Servicios guardados</Text>
          <Pressable style={estilos.botonFavoritos} onPress={irAFavoritos}>
            <Text style={estilos.iconoFavorito}>♥</Text>
            <Text style={estilos.textoFavoritos}>Favoritos</Text>
            <Text style={estilos.flechaCampo}>›</Text>
          </Pressable>
        </View>

        {/* Botón Mis servicios debajo de Favoritos */}
        <View style={estilos.seccionCampo}>
          <Text style={estilos.etiquetaCampo}>Servicios ofrecidos</Text>
          <Pressable style={estilos.botonMisServicios} onPress={irAMisServicios}>
            <Text style={estilos.iconoMisServicios}>▤</Text>
            <Text style={estilos.textoMisServicios}>Mis servicios</Text>
            <Text style={estilos.flechaCampo}>›</Text>
          </Pressable>
        </View>

        {/* Tipo de usuario */}
        <View style={estilos.seccionCampo}>
          <Text style={estilos.etiquetaCampo}>Tipo de usuario</Text>
          <View style={estilos.campoInformacion}>
            <Text style={estilos.iconoCampo}>♙</Text>
            <Text style={estilos.textoCampo}>{rol}</Text>
            <Text style={estilos.flechaCampo}>⌄</Text>
          </View>
        </View>

        {/* Fecha de registro */}
        <View style={estilos.seccionCampo}>
          <Text style={estilos.etiquetaCampo}>Fecha de registro</Text>
          <View style={estilos.campoInformacion}>
            <Text style={estilos.iconoCampo}>▦</Text>
            <Text style={estilos.textoCampo}>{fechaRegistro}</Text>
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
  contenido: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 15,
  },
  tarjetaUsuario: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    marginBottom: 18,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 30,
    backgroundColor: '#EAF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  simboloAvatar: {
    fontSize: 34,
    color: '#3978C8',
  },
  informacionUsuario: {
    flex: 1,
  },
  nombreUsuario: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 5,
  },
  textoSecundario: {
    fontSize: 12,
    color: '#888888',
  },
  botonEditar: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#EAF2FF',
  },
  textoBotonEditar: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1E3A8A',
  },
  seccionCampo: {
    width: '100%',
    marginBottom: 16,
  },
  etiquetaCampo: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 7,
  },
  campoInformacion: {
    width: '100%',
    height: 43,
    borderWidth: 1,
    borderColor: '#E8E8E8',
    borderRadius: 7,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
  },
  botonFavoritos: {
    width: '100%',
    height: 45,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    backgroundColor: '#FEF2F2',
  },
  iconoFavorito: {
    fontSize: 17,
    color: '#EF4444',
    marginRight: 10,
  },
  textoFavoritos: {
    flex: 1,
    fontSize: 13,
    fontWeight: 'bold',
    color: '#991B1B',
  },
  botonMisServicios: {
    width: '100%',
    height: 45,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    backgroundColor: '#EFF6FF',
  },
  iconoMisServicios: {
    fontSize: 17,
    color: '#1E3A8A',
    marginRight: 10,
  },
  textoMisServicios: {
    flex: 1,
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1E3A8A',
  },
  iconoCampo: {
    fontSize: 16,
    color: '#888888',
    marginRight: 11,
  },
  textoCampo: {
    flex: 1,
    fontSize: 12,
    color: '#555555',
  },
  inputCampo: {
    flex: 1,
    fontSize: 12,
    color: '#1F2937',
    paddingVertical: 6,
  },
  iconoOjo: {
    fontSize: 16,
    color: '#777777',
    marginLeft: 8,
  },
  flechaCampo: {
    fontSize: 19,
    color: '#888888',
  },
  filaBotonesEdicion: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  botonCancelar: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  textoBotonCancelar: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#374151',
  },
  botonGuardar: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 8,
    backgroundColor: '#1E3A8A',
    alignItems: 'center',
  },
  textoBotonGuardar: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  seccionCreditos: {
    width: '100%',
    marginTop: 3,
    marginBottom: 25,
  },
  tarjetaCreditos: {
    width: '100%',
    minHeight: 75,
    backgroundColor: '#EAF8F0',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
  },
  iconoCreditos: {
    width: 42,
    height: 42,
    borderRadius: 22,
    backgroundColor: '#D2F0DF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  simboloCreditos: {
    fontSize: 22,
    color: '#29945A',
  },
  informacionCreditos: {
    flex: 1,
  },
  cantidadCreditos: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#29945A',
  },
  textoCreditos: {
    fontSize: 11,
    color: '#5F8C70',
  },
});