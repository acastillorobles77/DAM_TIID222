import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import { conectarBD } from '../../database';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { obtenerUsuarioPorId } from '../../bancoRepository';

export default function InicioSuperusuario() {

    const { id } = useLocalSearchParams();

    const [nombre, setNombre] = useState("");
    const [cargando, setCargando] = useState(false);
    const [consulta, setConsulta] = useState("");
    const [estiloResultado, setEstiloResultado] = useState(estilos.entrada);
    const [resultadoConsulta, setResultadoConsulta] = useState("");

    useFocusEffect(
        useCallback(() => {
            const cargarUsuario = async () => {
                const resultado = await obtenerUsuarioPorId(id);
                const usuario = resultado.usuario;
                if (!usuario) {
                    Alert.alert("Problema con el usuario", resultado.error, [{ text: 'Aceptar' }]);
                }
                else {
                    setNombre(usuario.nombre_completo);
                }
            };

            if (id) {
                cargarUsuario();
            }

            const sub = BackHandler.addEventListener("hardwareBackPress", () => {
                Alert.alert("Advertencia", "¿Deseas cerrar sesión?", [
                    { text: 'Cancelar' },
                    { text: 'Aceptar', onPress: () => router.replace("/login") }
                ]);
                return true; // evita el comportamiento por defecto
            });

            return () => sub.remove();
        }, [id])
    );

    const ejecutarConsulta = async () => {
        if (!consulta.trim()) return;

        setCargando(true);
        const bd = await conectarBD();
        let statement = null;

        try {

            statement = await bd.prepareAsync(consulta);
            const result = await statement.executeAsync();
            const filas = await result.getAllAsync();


            if (filas.length > 0) {
                setResultadoConsulta(JSON.stringify(filas, null, 2));
            } else {
                setResultadoConsulta(
                    `Consulta ejecutada con éxito.\nFilas afectadas: ${result.changes}\nÚltimo ID insertado o modificado: ${result.lastInsertRowId}`
                );
            }

            setEstiloResultado(estilos.entrada);
        } catch (error) {
            setResultadoConsulta(error.message || error);
            setEstiloResultado(estilos.entradaError);
        } finally {
            if (statement) {
                await statement.finalizeAsync();
            }
            setCargando(false);
        }
    };


    return (
        <SafeAreaView style={estilos.contenedor}>
            <StatusBar
                barStyle="dark-content"
                backgroundColor="#FFFFFF"
            />

            <KeyboardAvoidingView
                style={estilos.teclado}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    contentContainerStyle={estilos.contenido}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    <Text style={estilos.nombreProyecto}>Consola SQL de Superusuario</Text>
                    <Text style={estilos.descripcion}>Bienvenido, {nombre}</Text>
                    <Text>Consola SQL</Text>
                    <View style={estilos.campo}>
                        <TextInput style={estilos.entrada} multiline={true} value={consulta} onChangeText={setConsulta} placeholder='Escribe código SQL aquí para ejecutar sobre la BD. . .' />
                    </View>
                    <Text>Resultado</Text>
                    <View style={estilos.campoResultado}>
                        <TextInput readOnly={true} style={estiloResultado} multiline={true} value={resultadoConsulta} placeholder='El resultado de la consulta aparecerá aquí. . .' />
                    </View>
                    <ActivityIndicator animating={cargando} />
                    <Pressable style={estilos.boton} onPress={() => setResultadoConsulta('')}>
                        <Text style={{ color: "#ffffff" }}>Limpiar resultado</Text>
                    </Pressable>
                    <Pressable style={estilos.boton} onPress={ejecutarConsulta}>
                        <Text style={{ color: "#ffffff" }}>Ejecutar consulta</Text>
                    </Pressable>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

// ======================================================
// 3. ZONA DE ESTILOS
// ======================================================

const estilos = StyleSheet.create({

    // CONTENEDOR GENERAL
    contenedor: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },

    teclado: {
        flex: 1,
    },

    contenido: {
        flexGrow: 1,
        paddingHorizontal: 25,
        paddingTop: 90,
        paddingBottom: 30,
    },

    // LOGOTIPO
    seccionLogo: {
        alignItems: 'center',
        marginBottom: 35,
    },

    logo: {
        width: 90,
        height: 90,
        backgroundColor: '#F2F3F5',
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },

    grupoPersonas: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'center',
        height: 42,
        gap: 5,
    },

    persona: {
        alignItems: 'center',
        marginTop: 10,
    },

    cabeza: {
        width: 15,
        height: 15,
        borderRadius: 10,
        backgroundColor: '#252525',
    },

    cuerpo: {
        width: 23,
        height: 19,
        backgroundColor: '#252525',
        borderTopLeftRadius: 12,
        borderTopRightRadius: 12,
        marginTop: 3,
    },

    personaCentral: {
        alignItems: 'center',
    },

    cabezaCentral: {
        width: 19,
        height: 19,
        borderRadius: 12,
        backgroundColor: '#252525',
    },

    cuerpoCentral: {
        width: 29,
        height: 22,
        backgroundColor: '#252525',
        borderTopLeftRadius: 15,
        borderTopRightRadius: 15,
        marginTop: 3,
    },

    reloj: {
        width: 33,
        height: 33,
        borderRadius: 20,
        borderWidth: 3,
        borderColor: '#252525',
        backgroundColor: '#FFFFFF',
        position: 'absolute',
        bottom: 2,
        justifyContent: 'center',
        alignItems: 'center',
    },

    manecillas: {
        width: 2,
        height: 11,
        backgroundColor: '#252525',
    },

    // NOMBRE DEL PROYECTO
    nombreProyecto: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#202124',
        textAlign: 'center',
        lineHeight: 25,
    },

    descripcion: {
        fontSize: 11,
        color: '#858585',
        textAlign: 'center',
        marginTop: 8,
        lineHeight: 16,
        paddingHorizontal: 8,
    },

    // ENCABEZADO
    encabezado: {
        alignItems: 'center',
        marginBottom: 30,
    },

    titulo: {
        fontSize: 26,
        fontWeight: 'bold',
        color: '#202124',
        marginBottom: 5,
    },

    subtitulo: {
        fontSize: 11,
        color: '#858585',
        textAlign: 'center',
    },

    // FORMULARIO
    formulario: {
        width: '100%',
    },

    etiqueta: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#303030',
        marginBottom: 7,
        marginTop: 10,
    },

    campo: {
        height: 49,
        width: '100%',
        borderWidth: 1,
        borderColor: '#E1E4E8',
        borderRadius: 8,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        backgroundColor: '#FFFFFF',
    },

    // Reemplaza o agrega este estilo para las cajas de texto multilínea
    campoResultado: {
        minHeight: 120,
        width: '100%',
        borderWidth: 1,
        borderColor: '#E1E4E8',
        borderRadius: 8,
        padding: 12,
        backgroundColor: '#F8F9FA',
    },


    icono: {
        fontSize: 19,
        color: '#777777',
        marginRight: 10,
        width: 22,
        textAlign: 'center',
    },

    entrada: {
        flex: 1,
        fontSize: 12,
        color: '#303030',
        paddingVertical: 8,
    },

    entradaError: {
        flex: 1,
        fontSize: 12,
        color: '#ff0000ff',
        paddingVertical: 8,
    },

    iconoOjo: {
        fontSize: 19,
        color: '#777777',
        marginLeft: 8,
    },

    recuperar: {
        fontSize: 11,
        fontWeight: '500',
        color: '#2165E8',
        textAlign: 'right',
        marginTop: 10,
    },

    // BOTÓN
    boton: {
        height: 49,
        width: '100%',
        backgroundColor: '#2165E8',
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 25,
    },

    textoBoton: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#FFFFFF',
    },

    // REGISTRO
    seccionRegistro: {
        alignItems: 'center',
        marginTop: 35,
    },

    textoRegistro: {
        fontSize: 11,
        color: '#858585',
        marginBottom: 5,
    },

    enlaceRegistro: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#2165E8',
    },

});


