import { conectarBD } from "../database/database";

export const cargarUsuarios = async () => {
    const bd = await conectarBD();
    const statement = await bd.prepareAsync("select * from usuarios");
    let usuarios = [];
    try {
        const result = await statement.executeAsync();
        // podemos devolver todas las filas obtenidas directamente ya que los campos de la tabla son los mismos parámetros que reciben las screens,
        // getAllAsync() devolverá algo como lo siguiente:
        // const usuarios = [{ id: 1, nombre: 'Angel', edad: 19 }];
        usuarios = await result.getAllAsync();
    } finally {
        await statement.finalizeAsync();
    }
    return usuarios;
};

export const editarUsuario = async (id, nombre, edad) => {
    const bd = await conectarBD();
    const statement = await bd.prepareAsync(
        "update usuarios set nombre = $nombre, edad = $edad where id=$id"
    );
    let resultado = { ok: false, error: "" };
    try {
        const result = await statement.executeAsync({ $nombre: nombre, $edad: edad, $id: id });
        resultado.ok = result.changes === 1;
    } catch (err) {
        resultado.error = err.message;
    } finally {
        try {
            await statement.finalizeAsync();
        }
        catch { }
    }
    return resultado;
};

export const eliminarUsuario = async (id) => {
    const bd = await conectarBD();
    const statement = await bd.prepareAsync("delete from usuarios where id = $id");
    let resultado = { ok: false, error: "" };
    try {
        const result = await statement.executeAsync({ $id: id });
        resultado.ok = result.changes === 1;
    }
    catch (err) {
        resultado.error = err.message;
    }
    finally {
        try {
            await statement.finalizeAsync();
        }
        catch { }
    }
    return resultado;
};

export const insertarUsuario = async (nombre, edad) => {
    const bd = await conectarBD();
    const statement = await bd.prepareAsync(
        "insert into usuarios (nombre, edad) values ($nombre, $edad)"
    );
    let resultado = { ok: false, error: "" };
    try {
        const result = await statement.executeAsync({ $nombre: nombre, $edad: edad });
        resultado.ok = result.changes === 1;
    } catch (err) {
        resultado.error = err.message;
    } finally {
        try {
            await statement.finalizeAsync();
        }
        catch { }
    }
    return resultado;
};