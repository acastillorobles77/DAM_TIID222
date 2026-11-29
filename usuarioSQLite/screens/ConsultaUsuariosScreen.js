import React, { useCallback, useState } from 'react';
import { SafeAreaView, View, Text, FlatList, StyleSheet, Pressable } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { cargarUsuarios } from '../repositories/usuarioRepository';

export default function ConsultaUsuariosScreen() {

  const [usuarios, setUsuarios] = useState([]);
  const [error, setError] = useState("");

  /* const usuarios = [
    { id: '1', nombre: 'Isay Guerra', edad: 22 },
    { id: '2', nombre: 'Ana López', edad: 19 },

    { id: '3', nombre: 'Carlos Gonzalez', edad: 25 },
    { id: '4', nombre: 'Bjork Guerra', edad: 21 },
    { id: '5', nombre: 'Luisa Martínez', edad: 28 },
  ]; */

  // Recarga la lista cada vez que la pantalla recibe el foco
  useFocusEffect(
    useCallback(() => {
      const cargar = async () => {
        try {
          setUsuarios(await cargarUsuarios());
          setError('');
        } catch (e) {
          setError("Error: " + e.message);
        }
      };
      cargar();
    }, [])
  );

  const renderTarjeta = ({ item }) => (
    <Pressable
      onPress={() => router.push({ pathname: "/detalle", params: { id: item.id, nombre: item.nombre, edad: item.edad } })}
    >
      <View style={styles.card}>

        <Text style={styles.nombre}>{item.nombre}</Text>

        <View style={styles.linea}></View>

        <Text style={styles.info}>
          Edad: {item.edad} años
        </Text>

      </View>
    </Pressable>
  );

  return (

    <SafeAreaView style={styles.container}>

      <Text style={styles.titulo}>
        Lista de Usuarios
      </Text>

      <FlatList
        data={usuarios}
        keyExtractor={(item) => item.id}
        renderItem={renderTarjeta}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 20 }}
        ListEmptyComponent={
          <Text style={styles.vacio}>
            {error || 'No hay usuarios registrados. Agrega uno en la pestaña "Formulario".'}
          </Text>
        }
      />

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
    marginBottom: 20,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 18,
    marginBottom: 15,
    elevation: 4,

    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 5,
    shadowOffset: {
      width: 0,
      height: 3,
    },
  },

  nombre: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2563EB',
  },

  linea: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 10,
  },

  info: {
    fontSize: 16,
    color: '#4B5563',
  },

  vacio: {
    textAlign: 'center',
  },

});