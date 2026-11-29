import * as SQLite from 'expo-sqlite';

var bd = null;

export const conectarBD = async () => {
    if (!bd) {
        bd = await SQLite.openDatabaseAsync("proyecto.db");
        await crearTablaUsuarios();
    }
    return bd;
};

const crearTablaUsuarios = async () => {
    await bd.execAsync(`create table if not exists usuarios (
        id integer not null unique primary key autoincrement,
        nombre text not null,
        edad integer not null,
        unique (nombre, edad)
    );`);
};



