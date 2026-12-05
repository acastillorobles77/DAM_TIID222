import { ToastAndroid } from "react-native";
import { conectarBD } from "./database";

const EDAD_MINIMA = 1;
const EDAD_MAXIMA = 120;
const SOLO_LETRAS = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]+$/;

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

export const validarUsuario = (nombre, edad) => {
    let resultado = { ok: false, errores: [] };

    const nombreLimpio = String(nombre ?? '').trim(); // comprobamos si el nombre es diferente de null o undefined, si es así lo conservamos, caso contrario devolvemos una cadena vacía; y finalmente le quitamos los espacios al inicio y al final
    if (!nombreLimpio) {
        resultado.errores.push('El nombre es obligatorio.');
    } else if (nombreLimpio.length < 3) {
        resultado.errores.push('El nombre debe tener al menos 3 caracteres.');
    } else if (!SOLO_LETRAS.test(nombreLimpio)) {
        resultado.errores.push('El nombre solo puede contener letras y espacios.');
    }

    const edadTexto = String(edad ?? '').trim();
    const edadNumero = Number(edadTexto);
    if (edadNumero < EDAD_MINIMA || edadNumero > EDAD_MAXIMA) {
        resultado.errores.push(`La edad debe estar entre ${EDAD_MINIMA} y ${EDAD_MAXIMA}.`);
    }
    resultado.ok = resultado.errores.length == 0;
    return resultado;
};