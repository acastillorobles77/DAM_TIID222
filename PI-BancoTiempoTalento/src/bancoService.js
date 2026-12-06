import { ToastAndroid } from "react-native";
import { conectarBD } from "./database";

const SOLO_LETRAS = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]+$/;
const regexCorreo = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const regexSoloNumeros = /^\d+$/;
const regexPassword = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;

export const usuarioDuplicado = async (correo, telefono) => {
    const bd = await conectarBD();
    const statement = await bd.prepareAsync("select count(*) as total_usuarios from usuarios where correo = $correo and telefono = $telefono");
    try {
        const result = await statement.executeAsync({ $correo: correo, $telefono: telefono });
        const row = await result.getFirstAsync();
        return row.total_usuarios > 0;
    }
    catch (err) {
        ToastAndroid.show("Error: " + err.message, ToastAndroid.SHORT);
    }
    finally {
        try {
            await statement.finalizeAsync();
        }
        catch { }
    }
};

export const validarNombre = (nombre) => {
    let resultado = { ok: false, errores: [] };

    const nombreLimpio = String(nombre ?? '').trim(); // comprobamos si el nombre es diferente de null o undefined, si es así lo conservamos, caso contrario devolvemos una cadena vacía; y finalmente le quitamos los espacios al inicio y al final
    if (!nombreLimpio) {
        resultado.errores.push('El nombre es obligatorio.');
    } else if (nombreLimpio.length < 3) {
        resultado.errores.push('El nombre debe tener al menos 3 caracteres.');
    } else if (!SOLO_LETRAS.test(nombreLimpio)) {
        resultado.errores.push('El nombre solo puede contener letras y espacios.');
    }
    resultado.ok = resultado.errores.length === 0;
    return resultado;
};

export const validarCorreo = (correo) => regexCorreo.test(String(correo ?? '').trim());

export const validarTelefono = (telefono) => {
    let resultado = { ok: false, errores: [] };
    if (!telefono.trim()) {
        resultado.errores.push("El teléfono es obligatorio.");
    }
    else if (!regexSoloNumeros.test(telefono)) {
        resultado.errores.push("Solo se permiten números en este campo.");
    }
    else if (telefono.length !== 10) {
        resultado.errores.push("La longitud del teléfono debe ser exactamente de 10 caracteres.");
    }
    resultado.ok = resultado.errores.length === 0;
    return resultado;
};

export const validarContraseña = (contraseña) => regexPassword.test(contraseña);
