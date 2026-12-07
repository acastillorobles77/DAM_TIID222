import React, { useCallback, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import {
  solicitarServicio,
  obtenerUsuarioActivoId,
  obtenerFavoritosUsuario,
  alternarFavoritoServicio,
} from '../../bancoRepository';

export default function ContratarServicio() {
  const params = useLocalSearchParams();

  const [modalContratarVisible, setModalContratarVisible] = useState(false);
  const [modalExitoVisible, setModalExitoVisible] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [esFavorito, setEsFavorito] = useState(false);
  const [cambiandoFavorito, setCambiandoFavorito] = useState(false);

  const servicio = {
    id: params.idServicio ?? params.id ?? '1',
    usuarioId: params.usuarioId ?? params.idUsuario ?? null,
    titulo: params.titulo ? String(params.titulo) : 'Posesión de balón',
    categoria: params.categoria ? String(params.categoria) : 'Deportes',
    duracion: params.duracion ? String(params.duracion) : '2 Horas',
    descripcion: params.descripcion
      ? String(params.descripcion)
      : 'Aprende las diferentes alineaciones y formas de crear jugadas efectivas en el campo.',
    autor: params.autor ? String(params.autor) : 'Aaron Ferrer',
    costo: params.costo ? String(params.costo) : '🪙 1 Credito',
    badge: params.badge ? String(params.badge) : '★',
  };

  const resolverIdUsuario = useCallback(async () => {
    if (servicio.usuarioId && !Number.isNaN(Number(servicio.usuarioId))) {
      return Number(servicio.usuarioId);
    }
    const activo = await obtenerUsuarioActivoId();
    return activo || 1;
  }, [servicio.usuarioId]);

  useFocusEffect(
    useCallback(() => {
      let activo = true;
      const verificarFavorito = async () => {
        const uid = await resolverIdUsuario();
        const { favoritos } = await obtenerFavoritosUsuario(uid);
        if (!activo || !Array.isArray(favoritos)) return;

        const refActual = String(servicio.id ?? servicio.titulo);
        const encontrado = favoritos.some(
          (f) =>
            String(f.id_servicio_ref) === refActual ||
            f.titulo.toLowerCase() === servicio.titulo.toLowerCase()
        );
        setEsFavorito(encontrado);
      };

      verificarFavorito();
      return () => {
        activo = false;
      };
    }, [resolverIdUsuario, servicio.id, servicio.titulo])
  );

  const handleToggleFavorito = async () => {
    if (cambiandoFavorito) return;
    setCambiandoFavorito(true);
    const uid = await resolverIdUsuario();
    const res = await alternarFavoritoServicio(uid, servicio);
    setCambiandoFavorito(false);

    if (!res.ok) {
      Alert.alert('Error', res.error || 'No se pudo actualizar favoritos.');
      return;
    }
    setEsFavorito(Boolean(res.esFavorito));
  };

  const handleIntentarContratar = () => {
    setModalContratarVisible(true);
  };

  const handleConfirmarSi = async () => {
    if (procesando) return;
    setProcesando(true);

    const idSolicitante = await resolverIdUsuario();

    const res = await solicitarServicio(
      servicio.id,
      idSolicitante,
      `Solicitud para: ${servicio.titulo}`,
      servicio
    );

    setProcesando(false);
    setModalContratarVisible(false);

    if (!res.ok) {
      Alert.alert('Error', res.error || 'No se pudo completar la contratación.');
      return;
    }

    setModalExitoVisible(true);
  };

  const handleAceptarExito = async () => {
    setModalExitoVisible(false);
    const uid = await resolverIdUsuario();
    router.replace({
      pathname: '/(usuario)/(tabs)/historial',
      params: uid ? { id: String(uid) } : {},
    });
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.cardDetalle}>
          <View style={styles.rowTopCard}>
            <View style={styles.avatarBadge}>
              <Text style={styles.avatarTexto}>
                {servicio.autor.charAt(0).toUpperCase()}
              </Text>
            </View>

            <View style={styles.textContainerTop}>
              <Text style={styles.tituloServicio}>{servicio.titulo}</Text>
              <Text style={styles.autorServicio}>Prof. {servicio.autor}</Text>
            </View>

            <Pressable
              style={[
                styles.botonCorazon,
                esFavorito && styles.botonCorazonActivo,
              ]}
              onPress={handleToggleFavorito}
              disabled={cambiandoFavorito}
            >
              <Text
                style={[
                  styles.iconoCorazon,
                  esFavorito ? styles.corazonRojo : styles.corazonBlanco,
                ]}
              >
                {esFavorito ? '♥' : '♡'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.seccionInfo}>
            <Text style={styles.labelInfo}>Categoría</Text>
            <Text style={styles.valorInfo}>{servicio.categoria}</Text>
          </View>

          <View style={styles.seccionInfo}>
            <Text style={styles.labelInfo}>Duración</Text>
            <Text style={styles.valorInfo}>{servicio.duracion}</Text>
          </View>

          <View style={styles.seccionInfo}>
            <Text style={styles.labelInfo}>Costo</Text>
            <Text style={styles.valorCosto}>{servicio.costo}</Text>
          </View>

          <View style={styles.seccionInfo}>
            <Text style={styles.labelInfo}>Descripción</Text>
            <Text style={styles.valorDescripcion}>{servicio.descripcion}</Text>
          </View>
        </View>

        <Pressable style={styles.botonContratar} onPress={handleIntentarContratar}>
          <Text style={styles.textoBotonContratar}>Contratar servicio</Text>
        </Pressable>
      </ScrollView>

      <Modal visible={modalContratarVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalIcon}>⚠️</Text>
            <Text style={styles.modalTitle}>¿Desea contratar el servicio?</Text>
            <Text style={styles.modalSub}>
              Se registrará tu solicitud para {servicio.titulo}.
            </Text>

            <View style={styles.modalBtnRow}>
              <Pressable
                style={styles.btnNo}
                onPress={() => setModalContratarVisible(false)}
                disabled={procesando}
              >
                <Text style={styles.btnTextNo}>NO</Text>
              </Pressable>

              <Pressable
                style={styles.btnSi}
                onPress={handleConfirmarSi}
                disabled={procesando}
              >
                <Text style={styles.btnTextSi}>
                  {procesando ? '...' : 'SÍ'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={modalExitoVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalIconSuccess}>✅</Text>
            <Text style={styles.modalTitle}>Servicio contratado</Text>
            <Text style={styles.modalSub}>
              ¡Listo! Tu solicitud ha sido registrada.
            </Text>

            <Pressable style={styles.btnAceptar} onPress={handleAceptarExito}>
              <Text style={styles.btnTextAceptar}>Aceptar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  cardDetalle: {
    width: '100%',
    backgroundColor: '#F9FAFB',
    padding: 20,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  rowTopCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingBottom: 14,
  },
  avatarBadge: {
    width: 55,
    height: 55,
    borderRadius: 27.5,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  avatarTexto: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1E3A8A',
  },
  textContainerTop: {
    flex: 1,
    justifyContent: 'center',
    paddingRight: 8,
  },
  tituloServicio: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  autorServicio: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  botonCorazon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  botonCorazonActivo: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  iconoCorazon: {
    fontSize: 22,
    lineHeight: 24,
  },
  corazonBlanco: {
    color: '#9CA3AF',
  },
  corazonRojo: {
    color: '#EF4444',
  },
  seccionInfo: {
    marginBottom: 14,
    alignItems: 'flex-start',
  },
  labelInfo: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#9CA3AF',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  valorInfo: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
  },
  valorCosto: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#10B981',
  },
  valorDescripcion: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 20,
    textAlign: 'left',
  },
  botonContratar: {
    width: '100%',
    backgroundColor: '#1E3A8A',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  textoBotonContratar: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    width: '85%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 22,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalIcon: { fontSize: 32, marginBottom: 8 },
  modalIconSuccess: { fontSize: 32, marginBottom: 8 },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 6,
  },
  modalSub: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  btnNo: {
    flex: 1,
    backgroundColor: '#EF4444',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginRight: 8,
  },
  btnTextNo: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 },
  btnSi: {
    flex: 1,
    backgroundColor: '#10B981',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginLeft: 8,
  },
  btnTextSi: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 },
  btnAceptar: {
    width: '100%',
    backgroundColor: '#1E3A8A',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnTextAceptar: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 },
});