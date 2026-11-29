import React, { useState } from 'react';
import { SafeAreaView, View, Text, ToastAndroid, TextInput, Pressable, StyleSheet, } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { editarUsuario } from '../repositories/usuarioRepository';
import { usuarioDuplicado, validarUsuario } from '../services/usuariosService';



export default function ActualizarUsuarioScreen() {

  const params = useLocalSearchParams();
  const [nombre, setNombre] = useState(params.nombre);
  const [edad, setEdad] = useState(params.edad);

  const [error, setError] = useState("");

  const actualizarUsuario = async () => {
    const validacion = validarUsuario(nombre, edad);
    if (!validacion.ok) {
      setError("Error: se encontraron los siguientes problemas al validar el usuario y edad:\n- " + validacion.errores.join("\n- "));
      return;
    }
    if (await usuarioDuplicado(nombre, edad)) {
      setError("Error: este usuario ya existe.");
      return;
    }
    const result = await editarUsuario(params.id, nombre, edad);
    if (result.ok) {
      ToastAndroid.show(`Se ha actualizado al usuario '${nombre}' correctamente.`, ToastAndroid.SHORT);
      router.push("/consulta");
    }
    else {
      setError("Error: " + result.error);
    }
  };




  return (
    <SafeAreaView style={styles.container}>

      <Text style={styles.titulo}>
        Actualizar Usuario
      </Text>

      <View style={styles.card}>

        <Text style={styles.label}>
          Nombre
        </Text>

        <TextInput
          style={styles.input}
          value={nombre}
          onChangeText={setNombre}
          placeholder="Nombre"
        />

        <Text style={styles.label}>
          Edad
        </Text>

        <TextInput
          style={styles.input}
          value={edad}
          onChangeText={setEdad}
          placeholder="Edad"
          keyboardType="numeric"
        />

        <Pressable
          style={styles.boton}
          onPress={actualizarUsuario}
        >
          <Text style={styles.textoBoton}>
            Guardar cambios
          </Text>
        </Pressable>

        <Text style={styles.error}>{error}</Text>

      </View>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
    padding: 20,
  },

  titulo: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#1F2937',
    marginBottom: 25,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 25,
    elevation: 5,
  },

  error: {
    color: '#ff0000ff',
    textAlign: 'center',
  },

  label: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#374151',
    marginBottom: 8,
  },

  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 20,
  },

  boton: {
    backgroundColor: '#FACC15',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },

  textoBoton: {
    color: '#1F2937',
    fontSize: 16,
    fontWeight: 'bold',
  },

});