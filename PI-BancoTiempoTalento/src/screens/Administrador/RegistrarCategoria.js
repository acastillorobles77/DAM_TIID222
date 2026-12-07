import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  StatusBar,
  Pressable,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { registrarCategoria } from '../../bancoRepository';

export default function RegistrarCategoria() {
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [error, setError] = useState('');
  const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);
  const [mostrarExito, setMostrarExito] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const prepararRegistro = () => {
    setError('');
    const nombreLimpio = nombre.trim();
    const descripcionLimpia = descripcion.trim();

    if (!nombreLimpio) {
      Alert.alert('Campo obligatorio', 'Ingresa el nombre de la categoría.');
      return;
    }
    if (nombreLimpio.length < 3) {
      Alert.alert('Nombre muy corto', 'El nombre debe tener al menos 3 caracteres.');
      return;
    }
    if (!descripcionLimpia) {
      Alert.alert('Campo obligatorio', 'Ingresa una descripción para la categoría.');
      return;
    }
    if (descripcionLimpia.length < 5) {
      Alert.alert('Descripción muy corta', 'La descripción debe tener al menos 5 caracteres.');
      return;
    }

    setMostrarConfirmacion(true);
  };

  const confirmarRegistro = async () => {
    if (guardando) return;
    setGuardando(true);
    setMostrarConfirmacion(false);

    const resultado = await registrarCategoria(nombre, descripcion);
    setGuardando(false);

    if (resultado.ok) {
      setMostrarExito(true);
    } else {
      setError(resultado.error || 'Ocurrió un problema al registrar la categoría.');
    }
  };

  const finalizarRegistro = () => {
    setMostrarExito(false);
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
          contentContainerStyle={estilos.contenidoScroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Encabezado descriptivo */}
          <View style={estilos.tarjetaEncabezado}>
            <View style={estilos.iconoEncabezado}>
              <Text style={estilos.simboloEncabezado}>▦</Text>
            </View>

            <View style={estilos.textoEncabezado}>
              <Text style={estilos.tituloSeccion}>Nueva categoría</Text>
              <Text style={estilos.subtituloSeccion}>
                Crea una categoría para clasificar los servicios y talentos de la comunidad.
              </Text>
            </View>
          </View>

          {/* Campo: Nombre de la categoría */}
          <View style={estilos.seccionCampo}>
            <Text style={estilos.etiquetaCampo}>Nombre de la categoría</Text>

            <View style={estilos.campoInformacion}>
              <Text style={estilos.iconoCampo}>◈</Text>
              <TextInput
                style={estilos.campoTexto}
                placeholder="Ej. Música, Idiomas, Programación..."
                placeholderTextColor="#999999"
                maxLength={100}
                value={nombre}
                onChangeText={(texto) => {
                  setNombre(texto);
                  if (error) setError('');
                }}
              />
            </View>
          </View>

          {/* Campo: Descripción de la categoría */}
          <View style={estilos.seccionCampo}>
            <View style={estilos.filaEtiqueta}>
              <Text style={estilos.etiquetaCampo}>Descripción</Text>
              <Text style={estilos.contadorCaracteres}>{descripcion.length}/255</Text>
            </View>

            <View style={estilos.campoDescripcion}>
              <TextInput
                style={estilos.textoDescripcion}
                placeholder="Describe qué tipo de servicios o conocimientos incluye esta categoría..."
                placeholderTextColor="#999999"
                multiline={true}
                numberOfLines={4}
                maxLength={255}
                textAlignVertical="top"
                value={descripcion}
                onChangeText={(texto) => {
                  setDescripcion(texto);
                  if (error) setError('');
                }}
              />
            </View>
          </View>

          {/* Mensaje de error si falla o está duplicada */}
          {error !== '' && <Text style={estilos.error}>{error}</Text>}

          {/* Botones de acción */}
          <Pressable
            style={[estilos.botonRegistrar, guardando && estilos.botonDeshabilitado]}
            onPress={prepararRegistro}
            disabled={guardando}
          >
            <Text style={estilos.textoBoton}>
              {guardando ? 'Registrando...' : 'Registrar categoría'}
            </Text>
          </Pressable>

          <Pressable style={estilos.botonCancelar} onPress={() => router.back()}>
            <Text style={estilos.textoCancelar}>Cancelar</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Modal de confirmación */}
      <Modal
        transparent={true}
        visible={mostrarConfirmacion}
        animationType="fade"
        onRequestClose={() => setMostrarConfirmacion(false)}
      >
        <View style={estilos.fondoModal}>
          <View style={estilos.contenedorModal}>
            <View style={estilos.iconoPregunta}>
              <Text style={estilos.simboloPregunta}>?</Text>
            </View>

            <Text style={estilos.tituloModal}>¿Registrar categoría?</Text>

            <Text style={estilos.mensajeModal}>
              Se agregará la categoría "{nombre.trim()}" al catálogo de la plataforma. ¿Deseas continuar?
            </Text>

            <View style={estilos.botonesModal}>
              <Pressable
                style={estilos.botonCancelarModal}
                onPress={() => setMostrarConfirmacion(false)}
              >
                <Text style={estilos.textoCancelarModal}>No</Text>
              </Pressable>

              <Pressable style={estilos.botonAceptar} onPress={confirmarRegistro}>
                <Text style={estilos.textoBotonModal}>Sí, registrar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal de éxito */}
      <Modal
        transparent={true}
        visible={mostrarExito}
        animationType="fade"
        onRequestClose={finalizarRegistro}
      >
        <View style={estilos.fondoModal}>
          <View style={estilos.contenedorModal}>
            <View style={estilos.iconoExito}>
              <Text style={estilos.simboloExito}>✓</Text>
            </View>

            <Text style={estilos.tituloModal}>Categoría registrada</Text>

            <Text style={estilos.mensajeModal}>
              La categoría se guardó correctamente y ya está disponible para los usuarios.
            </Text>

            <Pressable style={estilos.botonAceptarCompleto} onPress={finalizarRegistro}>
              <Text style={estilos.textoBotonModal}>Aceptar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedorPrincipal: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  teclado: {
    flex: 1,
  },

  contenido: {
    flex: 1,
  },

  contenidoScroll: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 30,
  },

  tarjetaEncabezado: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFD',
    borderWidth: 1,
    borderColor: '#E8EEF7',
    borderRadius: 10,
    padding: 14,
    marginBottom: 22,
  },

  iconoEncabezado: {
    width: 46,
    height: 46,
    borderRadius: 10,
    backgroundColor: '#EAF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  simboloEncabezado: {
    fontSize: 22,
    color: '#1675E8',
  },

  textoEncabezado: {
    flex: 1,
  },

  tituloSeccion: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#222222',
    marginBottom: 4,
  },

  subtituloSeccion: {
    fontSize: 11,
    color: '#777777',
    lineHeight: 16,
  },

  seccionCampo: {
    width: '100%',
    marginBottom: 18,
  },

  filaEtiqueta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },

  etiquetaCampo: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
  },

  contadorCaracteres: {
    fontSize: 11,
    color: '#999999',
    marginBottom: 8,
  },

  campoInformacion: {
    width: '100%',
    height: 45,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 7,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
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

  campoDescripcion: {
    width: '100%',
    minHeight: 110,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 7,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
  },

  textoDescripcion: {
    flex: 1,
    minHeight: 90,
    fontSize: 12,
    color: '#333333',
    lineHeight: 18,
  },

  error: {
    color: '#D93025',
    fontSize: 12,
    marginBottom: 10,
  },

  botonRegistrar: {
    width: '100%',
    height: 44,
    backgroundColor: '#1675E8',
    borderRadius: 7,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },

  botonDeshabilitado: {
    opacity: 0.65,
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
    marginTop: 6,
  },

  textoCancelar: {
    fontSize: 12,
    color: '#777777',
  },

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
    fontSize: 26,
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
    fontSize: 32,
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
