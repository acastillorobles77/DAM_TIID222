import { conectarBD } from "./database";

export const registrarUsuario = async (nombre, correo, telefono, contraseña) => {
    const bd = await conectarBD();
    let resultado = { ok: false, error: "" };
    const statement = await bd.prepareAsync("insert into usuarios (nombre_completo, correo, telefono, contraseña) values ($nombre, $correo, $telefono, $contraseña)");
    try {
        const result = await statement.executeAsync({ $nombre: nombre, $correo: correo, $telefono: telefono, $contraseña: contraseña });
        resultado.ok = result.changes === 1;
    }
    catch (err) {
        resultado.error = err.message;
    }
    finally {
        try {
            await statement.finalizeAsync();
        } catch { }
    }
    return resultado;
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

export const obtenerUsuarioPorId = async (id) => {
    let resultado = { usuario: null, error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        statement = await bd.prepareAsync("select * from usuarios where id_usuario=$id");
        const result = await statement.executeAsync({ $id: Number(id) });
        const row = await result.getFirstAsync();
        if (row) {
            resultado.usuario = row;
        }
    }
    catch (err) {
        resultado.error = err.message;
    }
    finally {
        if (statement) {
            try {
                await statement.finalizeAsync();
            } catch { }
        }
    }
    return resultado;
};

export const obtenerRolDeUsuario = async (id_usuario) => {
    const bd = await conectarBD();
    let resultado = { rol: null, error: "" };
    const statement = await bd.prepareAsync("select r.nombre as rol from roles as r inner join usuarios as u on r.id_rol = u.id_rol where u.id_usuario=$id_usuario");
    try {
        const result = await statement.executeAsync({ $id_usuario: id_usuario });
        const row = await result.getFirstAsync();
        if (row) {
            resultado.rol = row.rol;
        }
    }
    catch (err) {
        resultado.error = err.message;
    }
    finally {
        try {
            await statement.finalizeAsync();
        } catch { }
    }
    return resultado;
};
