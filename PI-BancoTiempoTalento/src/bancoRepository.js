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



export const obtenerEstadisticasSistema = async () => {
    let resultado = {
        totalUsuarios: 0,
        serviciosAprobados: 0,
        serviciosPendientes: 0,
        totalIntercambios: 0,
        creditosIntercambiados: 0,
        usuariosPorMes: [],
        categoriasDemandadas: [],
        usuariosMejorValorados: [],
        error: ""
    };

    let statement = null;

    try {
        const bd = await conectarBD();

        // Contar usuarios activos
        statement = await bd.prepareAsync("select count(*) as total from usuarios where estado = 'Activo'");
        let res = await statement.executeAsync();
        let fila = await res.getFirstAsync();
        resultado.totalUsuarios = fila ? fila.total : 0;
        await statement.finalizeAsync();

        // Contar servicios aprobados
        statement = await bd.prepareAsync("select count(*) as total from servicios where estado = 'Aprobado'");
        res = await statement.executeAsync();
        fila = await res.getFirstAsync();
        resultado.serviciosAprobados = fila ? fila.total : 0;
        await statement.finalizeAsync();

        // Contar servicios pendientes
        statement = await bd.prepareAsync("select count(*) as total from servicios where estado = 'Pendiente'");
        res = await statement.executeAsync();
        fila = await res.getFirstAsync();
        resultado.serviciosPendientes = fila ? fila.total : 0;
        await statement.finalizeAsync();

        // Contar intercambios y suma de créditos
        statement = await bd.prepareAsync("select count(*) as total, sum(creditos_intercambiados) as creditos from intercambios");
        res = await statement.executeAsync();
        fila = await res.getFirstAsync();
        resultado.totalIntercambios = fila ? fila.total : 0;
        resultado.creditosIntercambiados = (fila && fila.creditos) ? fila.creditos : 0;
        await statement.finalizeAsync();

        // Usuarios registrados por mes
        statement = await bd.prepareAsync("select strftime('%m', fecha_registro) as mes_num, count(*) as cantidad from usuarios where estado != 'Eliminado' group by mes_num order by mes_num asc limit 4");
        res = await statement.executeAsync();
        const filasMeses = await res.getAllAsync();
        await statement.finalizeAsync();

        const nombresMeses = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
        for (let i = 0; i < filasMeses.length; i++) {
            let numeroMes = parseInt(filasMeses[i].mes_num) - 1;
            resultado.usuariosPorMes.push({
                mes: nombresMeses[numeroMes] || "Mes",
                cantidad: filasMeses[i].cantidad
            });
        }

        // Categorías más demandadas
        statement = await bd.prepareAsync("select c.id_categoria as id, c.nombre as nombre, count(sol.id_solicitud) as total from categorias c left join servicios s on s.id_categoria = c.id_categoria left join solicitudes sol on sol.id_servicio = s.id_servicio group by c.id_categoria, c.nombre order by total desc limit 4");
        res = await statement.executeAsync();
        const filasCategorias = await res.getAllAsync();
        await statement.finalizeAsync();

        let sumaSolicitudes = 0;
        for (let i = 0; i < filasCategorias.length; i++) {
            sumaSolicitudes = sumaSolicitudes + filasCategorias[i].total;
        }

        const colores = ['#3989D8', '#35A879', '#A17BD5', '#E6AD52'];
        for (let i = 0; i < filasCategorias.length; i++) {
            let porc = 0;
            if (sumaSolicitudes > 0) {
                porc = Math.round((filasCategorias[i].total / sumaSolicitudes) * 100);
            }
            resultado.categoriasDemandadas.push({
                id: filasCategorias[i].id,
                nombre: filasCategorias[i].nombre,
                porcentaje: porc,
                color: colores[i]
            });
        }

        // Top 3 usuarios mejor valorados
        statement = await bd.prepareAsync("select u.id_usuario as id, u.nombre_completo as nombre, round(avg(c.puntuacion), 1) as promedio from usuarios u inner join calificaciones c on c.id_usuario_evaluado = u.id_usuario where u.estado = 'Activo' group by u.id_usuario, u.nombre_completo order by promedio desc limit 3");
        res = await statement.executeAsync();
        const filasUsuarios = await res.getAllAsync();
        await statement.finalizeAsync();

        const fondos = ['#EAF2FF', '#FFF3DF', '#E8F7ED'];
        const iconosColor = ['#3978C8', '#D99B36', '#29945A'];

        for (let i = 0; i < filasUsuarios.length; i++) {
            resultado.usuariosMejorValorados.push({
                id: filasUsuarios[i].id,
                nombre: filasUsuarios[i].nombre,
                calificacion: String(filasUsuarios[i].promedio),
                icono: '♙',
                color: fondos[i],
                colorIcono: iconosColor[i]
            });
        }
    }
    catch (err) {
        resultado.error = err.message;
    }

    return resultado;
};