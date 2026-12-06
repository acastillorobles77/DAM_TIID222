import React, { useCallback, useState } from 'react';
import {
    Alert,
    View,
    Text,
    ScrollView,
    StyleSheet,
    StatusBar,
    BackHandler,
    Pressable,
} from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { obtenerUsuarioPorId } from '../../bancoRepository';

export default function GestionarCategorias() {

    // Esta sección contiene la información del administrador.
    const { id } = useLocalSearchParams();

    return (
        <View style={estilos.contenedorPrincipal}>
            <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

            <ScrollView
                style={estilos.contenido}
                showsVerticalScrollIndicator={false}
            >

            </ScrollView>
        </View>
    );
}

// Esta sección contiene los estilos visuales de la pantalla.
const estilos = StyleSheet.create({

    contenedorPrincipal: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },

    contenido: {
        flex: 1,
        paddingHorizontal: 20,
    },

    // Encabezado del administrador.
    encabezado: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 20,
        marginTop: 10,
        marginBottom: 20,
    },

    avatar: {
        width: 55,
        height: 55,
        borderRadius: 30,
        backgroundColor: '#EAF2FF',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 13,
    },

    simboloAvatar: {
        fontSize: 32,
        color: '#3978C8',
    },

    informacionAdministrador: {
        flex: 1,
    },

    nombreAdministrador: {
        fontSize: 17,
        fontWeight: 'bold',
        color: '#222222',
        marginBottom: 5,
    },

    descripcionAdministrador: {
        fontSize: 12,
        color: '#888888',
    },

    // Listado de opciones principales.
    listaOpciones: {
        width: '100%',
    },

    tarjetaOpcion: {
        width: '100%',
        minHeight: 85,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#EEEEEE',
        borderRadius: 11,
        paddingHorizontal: 13,
        paddingVertical: 12,
        marginBottom: 13,
    },

    iconoOpcion: {
        width: 46,
        height: 46,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },

    simboloOpcion: {
        fontSize: 24,
        fontWeight: 'bold',
    },

    informacionOpcion: {
        flex: 1,
    },

    nombreOpcion: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#333333',
        marginBottom: 5,
    },

    textoOpcion: {
        fontSize: 10,
        color: '#888888',
        lineHeight: 15,
    },

    flechaOpcion: {
        fontSize: 25,
        color: '#AAAAAA',
        marginLeft: 8,
    },

});
