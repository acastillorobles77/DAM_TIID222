import { conectarBD } from "./database";

export const registrarUsuario = async () => {
    const bd = await conectarBD();
};

export const iniciarSesion = async (correo, contraseña) => {
    let resultado = { usuario: null, error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        statement = await bd.prepareAsync("select u.id_usuario, u.nombre_completo as nombre, u.correo, u.contraseña, u.estado, r.nombre as rol from usuarios as u inner join roles as r on u.id_rol = r.id_rol where u.correo=$correo and u.contraseña=$contraseña");
        const result = await statement.executeAsync({ $correo: correo, $contraseña: contraseña });
        resultado.usuario = await result.getFirstAsync();
    }
    catch (err) {
        resultado.error = err.message;
    }
    finally {
        if (statement) {
            try {
                await statement.finalizeAsync();
            }
            catch { }
        }
    }
    return resultado;
};
