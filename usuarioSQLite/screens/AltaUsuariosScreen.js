import React, { useState } from 'react';
import { View, SafeAreaView, Text, ToastAndroid, TextInput, Pressable, StyleSheet, } from 'react-native';
import { insertarUsuario } from '../repositories/usuarioRepository';
import { usuarioDuplicado, validarUsuario } from '../services/usuariosService';

export default function AltaUsuariosScreen() {
  const [nombre, setNombre] = useState('');
  const [edad, setEdad] = useState('');
  const [error, setError] = useState('');

  const guardarUsuario = async () => {
    const validacion = validarUsuario(nombre, edad);
    if (!validacion.ok) {
      setError("Error: se encontraron los siguientes problemas al validar el usuario y edad:\n- " + validacion.errores.join("\n- "));
      return;
    }
    if (await usuarioDuplicado(nombre, edad)) {
      setError("Error: este usuario ya existe.");
      return;
    }
    const result = await insertarUsuario(nombre, edad);
    if (result.ok) {
      ToastAndroid.show(`Se ha agregado al usuario '${nombre}' a la base de datos.`, ToastAndroid.SHORT);
      setNombre('');
      setEdad('');
      setError('');
    }
    else {
      setError("Error: " + result.error);
    }
  };

  return (
    <SafeAreaView style={styles.container}>

      <View style={styles.card}>

        <Text style={styles.titulo}>
          Registro de Usuarios
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Nombre del usuario"
          value={nombre}
          onChangeText={setNombre}
        />

        <TextInput
          style={styles.input}
          placeholder="Edad del usuario"
          keyboardType="numeric"
          value={edad}
          onChangeText={setEdad}
        />

        <Pressable style={styles.boton} onPress={guardarUsuario}>
          <Text style={styles.textoBoton}>
            Agregar Usuario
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
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    padding: 25,
    borderRadius: 15,
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },
  },

  error: {
    color: '#ff0000ff',
    textAlign: 'center',
  },

  titulo: {
    fontSize: 26,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 25,
    color: '#1F2937',
  },

  input: {
    height: 50,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 15,
    marginBottom: 18,
    backgroundColor: '#F9FAFB',
    fontSize: 16,
  },

  boton: {
    backgroundColor: '#29bb0c',
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },

  textoBoton: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 'bold',
  },

});