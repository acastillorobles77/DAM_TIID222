import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    StyleSheet,
    StatusBar,
    Pressable,
    Modal,
} from 'react-native';
import { obtenerCategorias } from '../../bancoRepository';

export default function GestionarCategorias() {

    const [categorias, setCategorias] = useState([]);

    // Esta sección controla las ventanas emergentes de eliminación.
    const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);
    const [mostrarExito, setMostrarExito] = useState(false);

    // Esta variable guarda temporalmente la categoría seleccionada.
    const [categoriaSeleccionada, setCategoriaSeleccionada] = useState(null);

    // State para los errores
    const [error, setError] = useState("");

    // hook para cargar categorías al llegar a la screen
    useFocusEffect(
        useCallback(() => {
            const cargarCategorias = async () => {
                const resultadoCategorias = await obtenerCategorias();
                if (resultadoCategorias.categorias) {
                    setCategorias(resultadoCategorias.categorias);
                }
                else {
                    setError(resultadoCategorias.error);
                }
            };
            cargarCategorias();
        }, [])
    );

    // Esta función prepara la confirmación de eliminación.
    const prepararEliminacion = (cat) => {
        setCategoriaSeleccionada(cat);
        setMostrarConfirmacion(true);
    };

    // Esta función elimina el Categoria seleccionado de la lista local.
    const eliminarCategoria = () => {
        if (categoriaSeleccionada) {
            setCategorias((listaActual) =>
                listaActual.filter(
                    (categoria) => categoria.id_categoria !== categoriaSeleccionada.id
                )
            );
        }

        setMostrarConfirmacion(false);
        setMostrarExito(true);
    };

    return (
        <View style={estilos.contenedorPrincipal}>
            <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

            <ScrollView
                style={estilos.contenido}
                showsVerticalScrollIndicator={false}
            >

                {/* Botón para registrar una categoría nueva*/}
                <Pressable style={estilos.botonRegistrar} onPress={() => router.push("/registrarcategoria")}>
                    <Text style={estilos.simboloRegistrar}>＋</Text>
                    <Text style={estilos.textoBotonRegistrar}>
                        Registrar nueva categoría
                    </Text>
                </Pressable>

                {/* Listado de Categorias del usuario */}
                <View style={estilos.listaCategorias}>

                    {categorias.map((categoria) => (
                        <View
                            key={categoria.id_categoria}
                            style={estilos.tarjetaCategoria}
                        >

                            {/* Icono del Categoria */}
                            <View
                                style={[
                                    estilos.iconoCategoria,
                                    { backgroundColor: categoria.color },
                                ]}
                            >
                                <Text
                                    style={[
                                        estilos.simboloCategoria,
                                        { color: categoria.color_icono },
                                    ]}
                                >
                                    {categoria.icono} {/* usaremos ionicons aquí */}
                                </Text>
                            </View>

                            {/* Información del Categoria */}
                            <View style={estilos.informacionCategoria}>

                                <Text style={estilos.nombreCategoria}>
                                    {categoria.nombre}
                                </Text>

                                <Text style={estilos.datoCategoria}>
                                    {categoria.descripcion}
                                </Text>

                            </View>

                            {/* Opciones para modificar y eliminar */}
                            <View style={estilos.botonesAccion}>

                                <Pressable style={estilos.botonModificar}>
                                    <Text style={estilos.textoModificar}>
                                        ✎ Modificar
                                    </Text>
                                </Pressable>

                                <Pressable
                                    style={estilos.botonEliminar}
                                    onPress={() => prepararEliminacion(categoria)}
                                >
                                    <Text style={estilos.textoEliminar}>
                                        ▣ Eliminar
                                    </Text>
                                </Pressable>

                            </View>

                        </View>
                    ))}

                    {categorias.length === 0 && (
                        <Text style={estilos.textoSinCategorias}>
                            No tienes categorías registradas.
                        </Text>
                    )}

                </View>

                {/* Texto de errores */}
                <Text style={estilos.error}>{error}</Text>

            </ScrollView>

            {/* Ventana de confirmación para eliminar */}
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

                        <Text style={estilos.tituloModal}>
                            ¿Deseas eliminar esta categoria?
                        </Text>

                        <Text style={estilos.mensajeModal}>
                            Esta acción eliminará la categoria de tu lista.
                            ¿Deseas continuar?
                        </Text>

                        <View style={estilos.botonesModal}>

                            <Pressable
                                style={estilos.botonAceptar}
                                onPress={eliminarCategoria}
                            >
                                <Text style={estilos.textoBotonModal}>
                                    Sí
                                </Text>
                            </Pressable>

                            <Pressable
                                style={estilos.botonCancelar}
                                onPress={() => setMostrarConfirmacion(false)}
                            >
                                <Text style={estilos.textoCancelar}>
                                    No
                                </Text>
                            </Pressable>

                        </View>

                    </View>
                </View>
            </Modal>

            {/* Ventana de aviso de eliminación completada */}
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
                            Categoria eliminada
                        </Text>

                        <Text style={estilos.mensajeModal}>
                            La categoria fue eliminada correctamente.
                        </Text>

                        <Pressable
                            style={estilos.botonAceptarCompleto}
                            onPress={() => {
                                setMostrarExito(false);
                                setCategoriaSeleccionada(null);
                            }}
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

// Esta sección contiene los estilos visuales de la interfaz.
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

    error: {
        color: "#ff0000ff",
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
        paddingHorizontal: 16,
    },

    botonRegistrar: {
        width: '100%',
        height: 44,
        backgroundColor: '#1675E8',
        borderRadius: 7,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 18,
        marginBottom: 18,
    },

    simboloRegistrar: {
        fontSize: 23,
        color: '#FFFFFF',
        marginRight: 8,
    },

    textoBotonRegistrar: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#FFFFFF',
    },

    listaCategorias: {
        width: '100%',
    },

    tarjetaCategoria: {
        width: '100%',
        minHeight: 110,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#EEEEEE',
        borderRadius: 10,
        padding: 10,
        marginBottom: 12,
    },

    iconoCategoria: {
        width: 43,
        height: 43,
        borderRadius: 9,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 9,
    },

    simboloCategoria: {
        fontSize: 23,
        fontWeight: 'bold',
    },

    informacionCategoria: {
        flex: 1,
        justifyContent: 'center',
    },

    nombreCategoria: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#222222',
        marginBottom: 5,
    },

    datoCategoria: {
        fontSize: 10,
        color: '#777777',
        marginBottom: 3,
    },

    botonesAccion: {
        width: 76,
        alignItems: 'stretch',
        marginLeft: 5,
    },

    botonModificar: {
        backgroundColor: '#EAF2FF',
        paddingVertical: 7,
        borderRadius: 5,
        alignItems: 'center',
        marginBottom: 7,
    },

    textoModificar: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#3978C8',
    },

    botonEliminar: {
        backgroundColor: '#FDECEC',
        paddingVertical: 7,
        borderRadius: 5,
        alignItems: 'center',
    },

    textoEliminar: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#D9534F',
    },

    textoSinCategorias: {
        fontSize: 14,
        color: '#888888',
        textAlign: 'center',
        marginTop: 35,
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
        width: 58,
        height: 58,
        borderRadius: 30,
        backgroundColor: '#E5F1FF',
        borderWidth: 5,
        borderColor: '#D1E6FF',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },

    simboloPregunta: {
        fontSize: 30,
        fontWeight: 'bold',
        color: '#2584D8',
    },

    iconoExito: {
        width: 58,
        height: 58,
        borderRadius: 30,
        backgroundColor: '#E2F6E9',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },

    simboloExito: {
        fontSize: 35,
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

    botonAceptar: {
        flex: 1,
        height: 42,
        backgroundColor: '#1675E8',
        borderRadius: 6,
        justifyContent: 'center',
        alignItems: 'center',
    },

    botonCancelar: {
        flex: 1,
        height: 42,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#DDDDDD',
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

    textoCancelar: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#555555',
    },

});
