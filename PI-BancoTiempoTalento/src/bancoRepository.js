import { conectarBD } from "./database";

// Operaciones de usuarios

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

export const obtenerUsuarios = async () => {
    const bd = await conectarBD();
    const statement = await bd.prepareAsync("select * from usuarios");
    let resultado = { usuarios: null, error: "" };
    try {
        const result = await statement.executeAsync();
        const rows = await result.getAllAsync();
        if (rows) {
            resultado.usuarios = rows;
        }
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

export const suspenderUsuario = async (id_usuario, suspender) => {
    let resultado = { ok: false, error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        statement = await bd.prepareAsync(`update usuarios set estado='${suspender ? "Suspendido" : "Activo"}' where id_usuario=$id_usuario`);
        const result = await statement.executeAsync({ $id_usuario: Number(id_usuario) });
        resultado.ok = result.changes === 1;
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

export const usuarioEstaSuspendido = async (id_usuario) => {
    let resultado = { suspendido: false, error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        statement = await bd.prepareAsync("select estado from usuarios where id_usuario=$id_usuario");
        const result = await statement.executeAsync({ $id_usuario: Number(id_usuario) });
        const row = await result.getFirstAsync();
        if (row) {
            resultado.suspendido = row.estado === "Suspendido";
        }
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

// Operaciones de administradores (Superusuario)

export const obtenerAdministradores = async () => {
    let resultado = { administradores: [], error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        statement = await bd.prepareAsync(`
            select
                u.id_usuario,
                u.nombre_completo,
                u.telefono,
                u.correo,
                u.estado,
                u.fecha_registro,
                u.id_rol,
                r.nombre as rol
            from usuarios as u
            inner join roles as r on u.id_rol = r.id_rol
            where lower(trim(r.nombre)) = 'administrador'
              and lower(trim(coalesce(u.estado, 'Activo'))) != 'eliminado'
            order by u.id_usuario desc
        `);
        const res = await statement.executeAsync();
        resultado.administradores = await res.getAllAsync();
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};

export const registrarAdministrador = async (nombre, correo, telefono, contraseña) => {
    let resultado = { ok: false, id_usuario: null, error: "" };
    let stmtExiste = null;
    let stmtRol = null;
    let stmtInsert = null;
    try {
        const bd = await conectarBD();
        const nombreLimpio = String(nombre ?? "").trim();
        const correoLimpio = String(correo ?? "").trim();
        const telefonoLimpio = String(telefono ?? "").trim();
        const passLimpia = String(contraseña ?? "");

        stmtExiste = await bd.prepareAsync(`
            select id_usuario
            from usuarios
            where lower(trim(correo)) = lower(trim($correo))
               or trim(telefono) = trim($telefono)
            limit 1
        `);
        const resExiste = await stmtExiste.executeAsync({
            $correo: correoLimpio,
            $telefono: telefonoLimpio,
        });
        const existente = await resExiste.getFirstAsync();
        if (existente) {
            resultado.error = "Ya existe una cuenta registrada con ese correo o teléfono.";
            return resultado;
        }

        let idRolAdmin = 2;
        stmtRol = await bd.prepareAsync(
            "select id_rol from roles where lower(trim(nombre)) = 'administrador' limit 1"
        );
        const resRol = await stmtRol.executeAsync();
        const filaRol = await resRol.getFirstAsync();
        if (filaRol?.id_rol) {
            idRolAdmin = Number(filaRol.id_rol);
        }

        stmtInsert = await bd.prepareAsync(
            `insert into usuarios (nombre_completo, correo, telefono, contraseña, id_rol)
             values ($nombre, $correo, $telefono, $contraseña, $id_rol)`
        );
        const resInsert = await stmtInsert.executeAsync({
            $nombre: nombreLimpio,
            $correo: correoLimpio,
            $telefono: telefonoLimpio,
            $contraseña: passLimpia,
            $id_rol: idRolAdmin,
        });

        resultado.ok = resInsert.changes === 1;
        resultado.id_usuario = resInsert.lastInsertRowId ? Number(resInsert.lastInsertRowId) : null;
        if (!resultado.ok) {
            resultado.error = "No se pudo registrar al administrador.";
        }
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (stmtExiste) {
            try { await stmtExiste.finalizeAsync(); } catch { }
        }
        if (stmtRol) {
            try { await stmtRol.finalizeAsync(); } catch { }
        }
        if (stmtInsert) {
            try { await stmtInsert.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};

export const eliminarAdministrador = async (id_usuario) => {
    let resultado = { ok: false, error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        const idNum = Number(id_usuario);
        if (!idNum || Number.isNaN(idNum)) {
            resultado.error = "ID de administrador no válido.";
            return resultado;
        }

        try {
            statement = await bd.prepareAsync(`
                delete from usuarios
                where id_usuario = $id
                  and id_rol = (select id_rol from roles where lower(trim(nombre)) = 'administrador' limit 1)
            `);
            const resDel = await statement.executeAsync({ $id: idNum });
            await statement.finalizeAsync();
            statement = null;

            if (resDel.changes > 0) {
                resultado.ok = true;
                return resultado;
            }
        } catch {
            if (statement) {
                try { await statement.finalizeAsync(); } catch { }
                statement = null;
            }
            // Si tiene referencias en movimientos_credito, aplicar baja lógica
            statement = await bd.prepareAsync(
                "update usuarios set estado = 'Eliminado' where id_usuario = $id"
            );
            const resSoft = await statement.executeAsync({ $id: idNum });
            resultado.ok = resSoft.changes > 0;
            if (!resultado.ok) {
                resultado.error = "No se pudo eliminar al administrador.";
            }
            return resultado;
        }

        resultado.error = "No se encontró el administrador a eliminar.";
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};


// Operaciones de categorías

export const obtenerCategorias = async () => {
    let resultado = { categorias: [], error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        statement = await bd.prepareAsync(
            "select id_categoria, nombre, descripcion from categorias order by id_categoria asc"
        );
        const result = await statement.executeAsync();
        resultado.categorias = await result.getAllAsync();
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try {
                await statement.finalizeAsync();
            } catch { }
        }
    }
    return resultado;
};

export const registrarCategoria = async (nombre, descripcion) => {
    let resultado = { ok: false, id_categoria: null, error: "" };
    let stmtExiste = null;
    let stmtInsert = null;
    try {
        const bd = await conectarBD();
        const nombreLimpio = String(nombre ?? "").trim();
        const descripcionLimpia = String(descripcion ?? "").trim();

        stmtExiste = await bd.prepareAsync(
            "select id_categoria from categorias where lower(trim(nombre)) = lower(trim($nombre)) limit 1"
        );
        const resExiste = await stmtExiste.executeAsync({ $nombre: nombreLimpio });
        const existente = await resExiste.getFirstAsync();
        if (existente) {
            resultado.error = "Ya existe una categoría registrada con ese nombre.";
            return resultado;
        }

        stmtInsert = await bd.prepareAsync(
            "insert into categorias (nombre, descripcion) values ($nombre, $descripcion)"
        );
        const resInsert = await stmtInsert.executeAsync({
            $nombre: nombreLimpio,
            $descripcion: descripcionLimpia,
        });

        resultado.ok = resInsert.changes === 1;
        resultado.id_categoria = resInsert.lastInsertRowId ? Number(resInsert.lastInsertRowId) : null;
        if (!resultado.ok) {
            resultado.error = "No se pudo registrar la categoría.";
        }
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (stmtExiste) {
            try { await stmtExiste.finalizeAsync(); } catch { }
        }
        if (stmtInsert) {
            try { await stmtInsert.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};

export const eliminarCategoriaPorId = async (id_categoria) => {
    let resultado = { ok: false, error: "" };
    let stmtServicios = null;
    let stmtDelete = null;
    try {
        const bd = await conectarBD();
        const idCat = Number(id_categoria);
        if (!idCat || Number.isNaN(idCat)) {
            resultado.error = "ID de categoría no válido.";
            return resultado;
        }

        stmtServicios = await bd.prepareAsync(
            "select count(*) as total from servicios where id_categoria = $id_categoria"
        );
        const resServicios = await stmtServicios.executeAsync({ $id_categoria: idCat });
        const fila = await resServicios.getFirstAsync();
        const totalServicios = fila ? Number(fila.total) : 0;

        if (totalServicios > 0) {
            resultado.error = `No se puede eliminar esta categoría porque tiene ${totalServicios} ${totalServicios === 1 ? 'servicio asociado' : 'servicios asociados'}.`;
            return resultado;
        }

        stmtDelete = await bd.prepareAsync(
            "delete from categorias where id_categoria = $id_categoria"
        );
        const resDelete = await stmtDelete.executeAsync({ $id_categoria: idCat });
        resultado.ok = resDelete.changes > 0;
        if (!resultado.ok) {
            resultado.error = "No se encontró la categoría para eliminar.";
        }
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (stmtServicios) {
            try { await stmtServicios.finalizeAsync(); } catch { }
        }
        if (stmtDelete) {
            try { await stmtDelete.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};

// Obtiene o crea la categoría por nombre para cumplir con la FK id_categoria
const obtenerOCrearCategoriaId = async (bd, nombreCategoria) => {
    const limpia = (nombreCategoria || "General").trim();
    let stmtBuscar = await bd.prepareAsync("select id_categoria from categorias where nombre = $nombre");
    try {
        const resBuscar = await stmtBuscar.executeAsync({ $nombre: limpia });
        const fila = await resBuscar.getFirstAsync();
        if (fila && fila.id_categoria) {
            return fila.id_categoria;
        }
    } finally {
        try { await stmtBuscar.finalizeAsync(); } catch { }
    }

    let stmtInsert = await bd.prepareAsync(
        "insert into categorias (nombre, descripcion) values ($nombre, $descripcion)"
    );
    try {
        await stmtInsert.executeAsync({
            $nombre: limpia,
            $descripcion: `Categoría ${limpia}`,
        });
    } finally {
        try { await stmtInsert.finalizeAsync(); } catch { }
    }

    let stmtRebuscar = await bd.prepareAsync("select id_categoria from categorias where nombre = $nombre");
    try {
        const resRebuscar = await stmtRebuscar.executeAsync({ $nombre: limpia });
        const fila = await resRebuscar.getFirstAsync();
        return fila?.id_categoria ?? 1;
    } finally {
        try { await stmtRebuscar.finalizeAsync(); } catch { }
    }
};

const convertirDuracionACreditos = (duracion) => {
    if (!duracion) return 1;
    const match = String(duracion).match(/(\d+(\.\d+)?)/);
    const num = match ? Number(match[1]) : 1;
    return num > 0 ? num : 1;
};

const existeServicioDuplicado = async (bd, nombre, idExcluir = null) => {
    const nombreLimpio = String(nombre ?? "").trim();
    if (!nombreLimpio) return false;

    const sql = idExcluir
        ? `select id_servicio from servicios
           where lower(trim(nombre)) = lower(trim($nombre))
             and lower(trim(coalesce(estado, 'Pendiente'))) != 'eliminado'
             and id_servicio != $id_excluir
           limit 1`
        : `select id_servicio from servicios
           where lower(trim(nombre)) = lower(trim($nombre))
             and lower(trim(coalesce(estado, 'Pendiente'))) != 'eliminado'
           limit 1`;

    const stmt = await bd.prepareAsync(sql);
    try {
        const params = idExcluir
            ? { $nombre: nombreLimpio, $id_excluir: Number(idExcluir) }
            : { $nombre: nombreLimpio };
        const res = await stmt.executeAsync(params);
        const fila = await res.getFirstAsync();
        return Boolean(fila?.id_servicio);
    } finally {
        try { await stmt.finalizeAsync(); } catch { }
    }
};

export const registrarServicio = async (id_usuario, nombre, descripcion, categoria, duracion) => {
    let resultado = { ok: false, error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        const nombreLimpio = String(nombre ?? "").trim();

        if (await existeServicioDuplicado(bd, nombreLimpio)) {
            resultado.error = "Ya existe un servicio registrado con ese nombre.";
            return resultado;
        }

        const idCategoria = await obtenerOCrearCategoriaId(bd, categoria);
        const creditosHora = convertirDuracionACreditos(duracion);

        statement = await bd.prepareAsync(
            `insert into servicios (nombre, descripcion, costo_creditos_hora, id_anunciante, id_categoria)
             values ($nombre, $descripcion, $costo_creditos_hora, $id_anunciante, $id_categoria)`
        );
        const result = await statement.executeAsync({
            $nombre: nombreLimpio,
            $descripcion: descripcion,
            $costo_creditos_hora: creditosHora,
            $id_anunciante: Number(id_usuario),
            $id_categoria: Number(idCategoria),
        });
        resultado.ok = result.changes === 1;
        if (!resultado.ok) {
            resultado.error = "No se pudo registrar el servicio.";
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

export const actualizarServicio = async (id_servicio, nombre, descripcion, categoria, duracion) => {
    let resultado = { ok: false, error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        const idCategoria = await obtenerOCrearCategoriaId(bd, categoria);
        const creditosHora = convertirDuracionACreditos(duracion);

        statement = await bd.prepareAsync(
            `update servicios
             set nombre = $nombre,
                 descripcion = $descripcion,
                 costo_creditos_hora = $costo_creditos_hora,
                 id_categoria = $id_categoria
             where id_servicio = $id_servicio`
        );
        const result = await statement.executeAsync({
            $id_servicio: Number(id_servicio),
            $nombre: nombre,
            $descripcion: descripcion,
            $costo_creditos_hora: creditosHora,
            $id_categoria: Number(idCategoria),
        });
        resultado.ok = result.changes > 0;
        if (!resultado.ok) {
            resultado.error = "No se encontró el servicio para actualizar.";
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

const cancelarSolicitudesActivasDeServicio = async (bd, id_servicio) => {
    const idServNum = Number(id_servicio);
    if (!idServNum || Number.isNaN(idServNum)) return 0;

    let stmt = null;
    let filas = [];
    try {
        stmt = await bd.prepareAsync(`
            select id_solicitud
            from solicitudes
            where id_servicio = $id_servicio
              and lower(trim(coalesce(estado, 'Pendiente'))) not in ('cancelada', 'cancelado', 'rechazada', 'rechazado', 'completada', 'completado')
        `);
        const res = await stmt.executeAsync({ $id_servicio: idServNum });
        filas = await res.getAllAsync();
    } finally {
        if (stmt) {
            try { await stmt.finalizeAsync(); } catch { }
        }
    }

    let canceladas = 0;
    for (const fila of filas) {
        if (fila?.id_solicitud) {
            const resCancel = await cancelarSolicitud(fila.id_solicitud);
            if (resCancel.ok) {
                canceladas += 1;
            }
        }
    }
    return canceladas;
};

export const actualizarEstadoServicio = async (id_servicio, nuevoEstado) => {
    let resultado = { ok: false, error: "", solicitudesCanceladas: 0 };
    let statement = null;
    try {
        const bd = await conectarBD();
        const idNum = Number(id_servicio);
        if (!idNum || Number.isNaN(idNum)) {
            resultado.error = "ID de servicio no válido.";
            return resultado;
        }

        const estadoLimpio = String(nuevoEstado ?? "").trim();
        const estadosPermitidos = ["Borrador", "Pendiente", "Aprobado", "Rechazado", "Eliminado"];
        if (!estadosPermitidos.includes(estadoLimpio)) {
            resultado.error = "Estado de servicio no válido.";
            return resultado;
        }

        statement = await bd.prepareAsync(
            "update servicios set estado = $estado where id_servicio = $id_servicio"
        );
        const result = await statement.executeAsync({
            $estado: estadoLimpio,
            $id_servicio: idNum,
        });
        await statement.finalizeAsync();
        statement = null;

        resultado.ok = result.changes > 0;
        if (!resultado.ok) {
            resultado.error = "No se encontró el servicio para actualizar.";
        } else if (estadoLimpio === "Rechazado" || estadoLimpio === "Eliminado") {
            resultado.solicitudesCanceladas = await cancelarSolicitudesActivasDeServicio(bd, idNum);
        }
    }
    catch (err) {
        resultado.error = err.message;
    }
    finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};

export const eliminarServicioPorId = async (id_servicio) => {
    let resultado = { ok: false, error: "", solicitudesCanceladas: 0 };
    let statement = null;
    try {
        const bd = await conectarBD();
        const idNum = Number(id_servicio);
        statement = await bd.prepareAsync(
            "update servicios set estado = 'Eliminado' where id_servicio = $id_servicio"
        );
        const result = await statement.executeAsync({ $id_servicio: idNum });
        await statement.finalizeAsync();
        statement = null;

        resultado.ok = result.changes > 0;
        if (!resultado.ok) {
            resultado.error = "No se encontró el servicio para eliminar.";
        } else {
            resultado.solicitudesCanceladas = await cancelarSolicitudesActivasDeServicio(bd, idNum);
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

const registrarMovimientoCredito = async (
    bd,
    { tipo_movimiento, cantidad_creditos, descripcion, id_usuario, id_intercambio = null }
) => {
    const cantidadNum = Number(cantidad_creditos);
    const idUserNum = Number(id_usuario);
    if (!idUserNum || Number.isNaN(idUserNum) || !cantidadNum || cantidadNum <= 0) {
        return;
    }

    const stmtMov = await bd.prepareAsync(
        `insert into movimientos_credito
         (tipo_movimiento, cantidad_creditos, descripcion, id_usuario, id_intercambio)
         values ($tipo, $cantidad, $descripcion, $id_usuario, $id_intercambio)`
    );
    try {
        await stmtMov.executeAsync({
            $tipo: tipo_movimiento,
            $cantidad: cantidadNum,
            $descripcion: descripcion ? String(descripcion).slice(0, 255) : null,
            $id_usuario: idUserNum,
            $id_intercambio: id_intercambio ? Number(id_intercambio) : null,
        });
    } finally {
        try { await stmtMov.finalizeAsync(); } catch { }
    }
};

export const solicitarServicio = async (
    id_servicio,
    id_solicitante,
    mensaje = 'Solicitud desde la app',
    datosServicio = null
) => {
    let resultado = { ok: false, error: "", creditosRestantes: null };
    let statement = null;
    try {
        const bd = await conectarBD();
        const idSolNum = Number(id_solicitante);

        if (!idSolNum || Number.isNaN(idSolNum)) {
            resultado.error = "No se identificó al usuario solicitante.";
            return resultado;
        }

        // 1. Obtener créditos actuales del solicitante
        const stmtUser = await bd.prepareAsync(
            "select id_usuario, coalesce(creditos, 0) as creditos from usuarios where id_usuario = $id limit 1"
        );
        let creditosActuales = 0;
        try {
            const resUser = await stmtUser.executeAsync({ $id: idSolNum });
            const filaUser = await resUser.getFirstAsync();
            if (!filaUser) {
                resultado.error = "No se encontró el usuario solicitante.";
                return resultado;
            }
            creditosActuales = Number(filaUser.creditos) || 0;
        } finally {
            try { await stmtUser.finalizeAsync(); } catch { }
        }

        let idServFinal = null;
        let costoServicio = null;
        let nombreServicioFinal = "";

        const tituloSolicitado = datosServicio?.titulo
            ? String(datosServicio.titulo).trim()
            : "";

        // 2. Buscar servicio vigente por título o por ID
        if (tituloSolicitado) {
            const stmtBuscarNombre = await bd.prepareAsync(
                `select id_servicio, nombre, coalesce(costo_creditos_hora, 1) as costo_creditos_hora
                 from servicios
                 where lower(trim(nombre)) = lower(trim($nombre))
                   and lower(trim(coalesce(estado, 'Pendiente'))) = 'aprobado'
                 limit 1`
            );
            try {
                const resBusq = await stmtBuscarNombre.executeAsync({
                    $nombre: tituloSolicitado,
                });
                const filaServ = await resBusq.getFirstAsync();
                if (filaServ?.id_servicio) {
                    idServFinal = Number(filaServ.id_servicio);
                    costoServicio = Number(filaServ.costo_creditos_hora) || 1;
                    nombreServicioFinal = String(filaServ.nombre || tituloSolicitado);
                }
            } finally {
                try { await stmtBuscarNombre.finalizeAsync(); } catch { }
            }

            if (!idServFinal) {
                const idCat = await resolverIdCategoria(bd, datosServicio.categoria);

                let idAnuncianteCatalogo = idSolNum;
                const stmtOtroUser = await bd.prepareAsync(
                    "select id_usuario from usuarios where id_usuario != $id_sol limit 1"
                );
                try {
                    const resOtro = await stmtOtroUser.executeAsync({ $id_sol: idSolNum });
                    const filaOtro = await resOtro.getFirstAsync();
                    if (filaOtro?.id_usuario) {
                        idAnuncianteCatalogo = Number(filaOtro.id_usuario);
                    }
                } finally {
                    try { await stmtOtroUser.finalizeAsync(); } catch { }
                }

                const costoParseado =
                    parseFloat(
                        String(datosServicio.costo ?? datosServicio.costo_creditos_hora ?? '1').replace(
                            /[^0-9.]/g,
                            ''
                        )
                    ) || 1;

                const stmtInsertServ = await bd.prepareAsync(
                    `insert into servicios (nombre, descripcion, costo_creditos_hora, estado, id_anunciante, id_categoria)
                     values ($nombre, $descripcion, $costo, 'Aprobado', $id_anunciante, $id_categoria)`
                );
                try {
                    const resServ = await stmtInsertServ.executeAsync({
                        $nombre: tituloSolicitado,
                        $descripcion: String(
                            datosServicio.descripcion || 'Servicio disponible para aprender.'
                        ),
                        $costo: costoParseado,
                        $id_anunciante: idAnuncianteCatalogo,
                        $id_categoria: Number(idCat),
                    });
                    idServFinal = Number(resServ.lastInsertRowId);
                    costoServicio = costoParseado;
                    nombreServicioFinal = tituloSolicitado;
                } finally {
                    try { await stmtInsertServ.finalizeAsync(); } catch { }
                }
            }
        } else {
            const idNum = Number(id_servicio);
            if (idNum && !Number.isNaN(idNum)) {
                const stmtCheck = await bd.prepareAsync(
                    `select id_servicio, nombre, coalesce(costo_creditos_hora, 1) as costo_creditos_hora
                     from servicios
                     where id_servicio = $id
                       and lower(trim(coalesce(estado, 'Pendiente'))) = 'aprobado'
                     limit 1`
                );
                try {
                    const resCheck = await stmtCheck.executeAsync({ $id: idNum });
                    const fila = await resCheck.getFirstAsync();
                    if (fila?.id_servicio) {
                        idServFinal = Number(fila.id_servicio);
                        costoServicio = Number(fila.costo_creditos_hora) || 1;
                        nombreServicioFinal = String(fila.nombre || "");
                    }
                } finally {
                    try { await stmtCheck.finalizeAsync(); } catch { }
                }
            }
        }

        if (!idServFinal) {
            resultado.error = "Este servicio no está aprobado o ya no está disponible.";
            return resultado;
        }

        // 3. Validar que no tenga ya una solicitud sin completar de este mismo servicio
        const stmtSolActiva = await bd.prepareAsync(`
            select id_solicitud, estado
            from solicitudes
            where id_solicitante = $id_solicitante
              and id_servicio = $id_servicio
              and lower(trim(coalesce(estado, 'Pendiente'))) not in ('completada', 'completado', 'cancelada', 'cancelado')
            order by id_solicitud desc
            limit 1
        `);
        try {
            const resSol = await stmtSolActiva.executeAsync({
                $id_solicitante: idSolNum,
                $id_servicio: idServFinal,
            });
            const filaSol = await resSol.getFirstAsync();
            if (filaSol?.id_solicitud) {
                resultado.error =
                    "Ya solicitaste este servicio y aún no has completado el aprendizaje.";
                return resultado;
            }
        } finally {
            try { await stmtSolActiva.finalizeAsync(); } catch { }
        }

        // Si se pasó un costo explícito en datosServicio y no venía de BD, usarlo como respaldo
        if (costoServicio === null) {
            costoServicio =
                parseFloat(
                    String(datosServicio?.costo ?? datosServicio?.costo_creditos_hora ?? '1').replace(
                        /[^0-9.]/g,
                        ''
                    )
                ) || 1;
        }

        // 4. Validar que el usuario tenga créditos suficientes
        if (creditosActuales < costoServicio) {
            resultado.error = `Créditos insuficientes. Tienes ${creditosActuales} crédito(s) y el servicio requiere ${costoServicio}.`;
            return resultado;
        }

        // 5. Registrar la solicitud
        statement = await bd.prepareAsync(
            `insert into solicitudes (mensaje, estado, id_servicio, id_solicitante)
             values ($mensaje, 'Pendiente', $id_servicio, $id_solicitante)`
        );
        const result = await statement.executeAsync({
            $mensaje: mensaje,
            $id_servicio: idServFinal,
            $id_solicitante: idSolNum,
        });

        if (result.changes !== 1) {
            resultado.error = "No se pudo registrar la solicitud.";
            return resultado;
        }

        // 6. Descontar créditos al solicitante en SQLite y registrar el movimiento
        const nuevoSaldo = Math.max(0, creditosActuales - costoServicio);
        const stmtCobro = await bd.prepareAsync(
            "update usuarios set creditos = $creditos where id_usuario = $id"
        );
        try {
            await stmtCobro.executeAsync({
                $creditos: nuevoSaldo,
                $id: idSolNum,
            });
        } finally {
            try { await stmtCobro.finalizeAsync(); } catch { }
        }

        await registrarMovimientoCredito(bd, {
            tipo_movimiento: 'Gastado',
            cantidad_creditos: costoServicio,
            descripcion: `Solicitud de servicio: ${nombreServicioFinal || tituloSolicitado || 'Servicio'}`,
            id_usuario: idSolNum,
        });

        resultado.ok = true;
        resultado.creditosRestantes = nuevoSaldo;
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try {
                await statement.finalizeAsync();
            } catch { }
        }
    }
    return resultado;
};

export const insertarServiciosConCategoriasExistentes = async (idAnunciante = 1) => {
    let resultado = { insertados: 0, omitidos: 0, errores: [] };
    try {
        const bd = await conectarBD();

        const serviciosSemilla = [
            {
                nombre: 'Fútbol Soccer',
                descripcion: 'Aprende diferentes alineaciones y tácticas para mejorar tu desempeño en la cancha.',
                costo_creditos_hora: 1.0,
                categoria: 'Deportes',
            },
            {
                nombre: 'Yoga y Estiramiento',
                descripcion: 'Ejercicios de relajación, flexibilidad y respiración consciente.',
                costo_creditos_hora: 1.0,
                categoria: 'Deportes',
            },
            {
                nombre: 'Inglés B2',
                descripcion: 'Práctica de gramática avanzada, vocabulario y fluidez conversacional.',
                costo_creditos_hora: 1.0,
                categoria: 'Idiomas',
            },
            {
                nombre: 'Francés Básico',
                descripcion: 'Introducción al idioma francés, saludos y expresiones cotidianas.',
                costo_creditos_hora: 1.0,
                categoria: 'Idiomas',
            },
            {
                nombre: 'React Native',
                descripcion: 'Maquetación de interfaces móviles limpias y responsivas con StyleSheet.',
                costo_creditos_hora: 1.0,
                categoria: 'Tecnología',
            },
            {
                nombre: 'Bases de Datos SQL',
                descripcion: 'Consultas multitabla, joins y administración en bases de datos.',
                costo_creditos_hora: 1.0,
                categoria: 'Tecnología',
            },
            {
                nombre: 'Finanzas Personales',
                descripcion: 'Estrategias de ahorro, control de gastos y presupuestos inteligentes.',
                costo_creditos_hora: 1.0,
                categoria: 'Desarrollo Profesional',
            },
            {
                nombre: 'Oratoria y Liderazgo',
                descripcion: 'Técnicas para hablar en público con seguridad y persuasión.',
                costo_creditos_hora: 1.0,
                categoria: 'Desarrollo Profesional',
            },
        ];

        const stmtCat = await bd.prepareAsync(
            "select id_categoria from categorias where lower(trim(nombre)) = lower(trim($nombre)) limit 1"
        );
        const stmtExisteServ = await bd.prepareAsync(
            "select id_servicio from servicios where lower(trim(nombre)) = lower(trim($nombre)) and id_anunciante = $id_anunciante and estado != 'Eliminado' limit 1"
        );
        const stmtInsertServ = await bd.prepareAsync(
            `insert into servicios (nombre, descripcion, costo_creditos_hora, estado, id_anunciante, id_categoria)
             values ($nombre, $descripcion, $costo_creditos_hora, 'Aprobado', $id_anunciante, $id_categoria)`
        );

        try {
            for (const item of serviciosSemilla) {
                const resCat = await stmtCat.executeAsync({ $nombre: item.categoria });
                const filaCat = await resCat.getFirstAsync();

                if (!filaCat?.id_categoria) {
                    resultado.errores.push(`Categoría no encontrada en BD: "${item.categoria}"`);
                    continue;
                }

                const resExiste = await stmtExisteServ.executeAsync({
                    $nombre: item.nombre,
                    $id_anunciante: Number(idAnunciante),
                });
                const filaExiste = await resExiste.getFirstAsync();

                if (filaExiste) {
                    resultado.omitidos += 1;
                    continue;
                }

                const resInsert = await stmtInsertServ.executeAsync({
                    $nombre: item.nombre,
                    $descripcion: item.descripcion,
                    $costo_creditos_hora: Number(item.costo_creditos_hora),
                    $id_anunciante: Number(idAnunciante),
                    $id_categoria: Number(filaCat.id_categoria),
                });

                if (resInsert.changes > 0) {
                    resultado.insertados += 1;
                }
            }
        } finally {
            try { await stmtCat.finalizeAsync(); } catch { }
            try { await stmtExisteServ.finalizeAsync(); } catch { }
            try { await stmtInsertServ.finalizeAsync(); } catch { }
        }
    } catch (err) {
        resultado.errores.push(err.message);
    }
    return resultado;
};

export const cancelarSolicitud = async (id_solicitud) => {
    let resultado = { ok: false, error: "", creditosDevueltos: 0, descontadoAnunciante: false };
    let statement = null;
    try {
        const bd = await conectarBD();
        const idNum = Number(id_solicitud);
        if (!idNum || Number.isNaN(idNum)) {
            resultado.error = "ID de solicitud no válido.";
            return resultado;
        }

        // 1. Obtener datos de la solicitud, servicio, solicitante y anunciante
        const stmtInfo = await bd.prepareAsync(`
            select
                sol.id_solicitud,
                sol.estado as estado_actual,
                sol.id_solicitante,
                s.id_anunciante,
                s.nombre as nombre_servicio,
                coalesce(s.costo_creditos_hora, 1) as costo
            from solicitudes as sol
            inner join servicios as s on sol.id_servicio = s.id_servicio
            where sol.id_solicitud = $id
            limit 1
        `);
        let infoSol = null;
        try {
            const resInfo = await stmtInfo.executeAsync({ $id: idNum });
            infoSol = await resInfo.getFirstAsync();
        } finally {
            try { await stmtInfo.finalizeAsync(); } catch { }
        }

        if (!infoSol) {
            resultado.error = "No se encontró la solicitud.";
            return resultado;
        }

        const estadoPrevio = String(infoSol.estado_actual || "").trim().toLowerCase();
        if (estadoPrevio === "cancelada" || estadoPrevio === "cancelado") {
            resultado.error = "Esta solicitud ya fue cancelada anteriormente.";
            return resultado;
        }
        if (estadoPrevio === "rechazada" || estadoPrevio === "rechazado") {
            resultado.error = "Esta solicitud ya fue rechazada.";
            return resultado;
        }
        if (estadoPrevio === "completada" || estadoPrevio === "completado") {
            resultado.error = "No se puede cancelar una solicitud que ya fue completada.";
            return resultado;
        }

        // 2. Marcar la solicitud como Cancelada
        statement = await bd.prepareAsync(
            "update solicitudes set estado = 'Cancelada' where id_solicitud = $id"
        );
        const res = await statement.executeAsync({ $id: idNum });
        if (res.changes <= 0) {
            resultado.error = "No se pudo cancelar la solicitud.";
            return resultado;
        }

        const costoServicio = Number(infoSol.costo) || 1;
        const idSolicitante = Number(infoSol.id_solicitante);
        const idAnunciante = infoSol.id_anunciante ? Number(infoSol.id_anunciante) : null;
        const nombreServicio = String(infoSol.nombre_servicio || "Servicio");

        // 3. Consultar si existía un intercambio registrado para esta solicitud
        let idIntercambio = null;
        const stmtInter = await bd.prepareAsync(
            "select id_intercambio from intercambios where id_solicitud = $id limit 1"
        );
        try {
            const resInter = await stmtInter.executeAsync({ $id: idNum });
            const filaInter = await resInter.getFirstAsync();
            if (filaInter?.id_intercambio) {
                idIntercambio = Number(filaInter.id_intercambio);
            }
        } finally {
            try { await stmtInter.finalizeAsync(); } catch { }
        }

        // 4. Regresar los créditos al solicitante y registrar el movimiento
        if (idSolicitante) {
            const stmtReembolso = await bd.prepareAsync(
                "update usuarios set creditos = coalesce(creditos, 0) + $costo where id_usuario = $id"
            );
            try {
                await stmtReembolso.executeAsync({
                    $costo: costoServicio,
                    $id: idSolicitante,
                });
            } finally {
                try { await stmtReembolso.finalizeAsync(); } catch { }
            }

            await registrarMovimientoCredito(bd, {
                tipo_movimiento: 'Ajuste_positivo',
                cantidad_creditos: costoServicio,
                descripcion: `Reembolso por cancelación de servicio: ${nombreServicio}`,
                id_usuario: idSolicitante,
                id_intercambio: idIntercambio,
            });
            resultado.creditosDevueltos = costoServicio;
        }

        // 5. Si la solicitud había sido aceptada (o ya tenía intercambio), descontar los créditos del anunciante
        const fueAceptada =
            estadoPrevio === "aceptada" ||
            estadoPrevio === "aceptado" ||
            idIntercambio !== null;

        if (fueAceptada && idAnunciante && idAnunciante !== idSolicitante) {
            const stmtDescuento = await bd.prepareAsync(
                "update usuarios set creditos = max(0, coalesce(creditos, 0) - $costo) where id_usuario = $id"
            );
            try {
                await stmtDescuento.executeAsync({
                    $costo: costoServicio,
                    $id: idAnunciante,
                });
            } finally {
                try { await stmtDescuento.finalizeAsync(); } catch { }
            }

            await registrarMovimientoCredito(bd, {
                tipo_movimiento: 'Ajuste_negativo',
                cantidad_creditos: costoServicio,
                descripcion: `Descuento por cancelación de servicio: ${nombreServicio}`,
                id_usuario: idAnunciante,
                id_intercambio: idIntercambio,
            });
            resultado.descontadoAnunciante = true;
        }

        resultado.ok = true;
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};

export const actualizarDatosUsuario = async (
    id_usuario,
    { nombre_completo, correo, telefono, contraseña = "", creditos = undefined }
) => {
    let resultado = { ok: false, error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        const idNum = Number(id_usuario);
        if (!idNum || Number.isNaN(idNum)) {
            resultado.error = "ID de usuario no válido.";
            return resultado;
        }

        const nombreLimpio = String(nombre_completo ?? "").trim();
        const correoLimpio = String(correo ?? "").trim();
        const telefonoLimpio = String(telefono ?? "").trim();
        const passLimpia = String(contraseña ?? "");

        if (!nombreLimpio || !correoLimpio) {
            resultado.error = "El nombre completo y el correo electrónico son obligatorios.";
            return resultado;
        }

        const actualizarCreditos =
            creditos !== undefined && creditos !== null && String(creditos).trim() !== "";
        let creditosNum = null;
        let creditosPrevios = null;

        if (actualizarCreditos) {
            creditosNum = Number(creditos);
            if (Number.isNaN(creditosNum) || creditosNum < 0) {
                resultado.error = "La cantidad de créditos debe ser un número mayor o igual a 0.";
                return resultado;
            }

            const stmtPrev = await bd.prepareAsync(
                "select coalesce(creditos, 0) as creditos from usuarios where id_usuario = $id limit 1"
            );
            try {
                const resPrev = await stmtPrev.executeAsync({ $id: idNum });
                const filaPrev = await resPrev.getFirstAsync();
                if (filaPrev) {
                    creditosPrevios = Number(filaPrev.creditos) || 0;
                }
            } finally {
                try { await stmtPrev.finalizeAsync(); } catch { }
            }
        }

        const camposSet = [
            "nombre_completo = $nombre",
            "correo = $correo",
            "telefono = $telefono",
        ];
        const params = {
            $nombre: nombreLimpio,
            $correo: correoLimpio,
            $telefono: telefonoLimpio,
            $id: idNum,
        };

        if (passLimpia.length > 0) {
            camposSet.push("contraseña = $pass");
            params.$pass = passLimpia;
        }

        if (actualizarCreditos) {
            camposSet.push("creditos = $creditos");
            params.$creditos = creditosNum;
        }

        statement = await bd.prepareAsync(
            `update usuarios set ${camposSet.join(", ")} where id_usuario = $id`
        );
        const res = await statement.executeAsync(params);
        resultado.ok = res.changes >= 0;

        if (!resultado.ok) {
            resultado.error = "No se pudieron actualizar los datos del usuario.";
        } else if (actualizarCreditos && creditosPrevios !== null && creditosNum !== creditosPrevios) {
            const diferencia = Number(Math.abs(creditosNum - creditosPrevios).toFixed(2));
            if (diferencia > 0) {
                // Solo se registra en movimientos_credito (sin tocar intercambios) para que no altere las estadísticas
                await registrarMovimientoCredito(bd, {
                    tipo_movimiento: creditosNum > creditosPrevios ? 'Ajuste_positivo' : 'Ajuste_negativo',
                    cantidad_creditos: diferencia,
                    descripcion: 'Ajuste manual de créditos por administrador',
                    id_usuario: idNum,
                    id_intercambio: null,
                });
            }
        }
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};

const asegurarTablaFavoritos = async (bd) => {
    const stmtInfo = await bd.prepareAsync("pragma table_info(favoritos)");
    let columnas = [];
    try {
        const resInfo = await stmtInfo.executeAsync();
        columnas = await resInfo.getAllAsync();
    } catch {
        columnas = [];
    } finally {
        try { await stmtInfo.finalizeAsync(); } catch { }
    }

    const tieneIdFavorito = columnas.some((col) => col.name === "id_favorito");
    if (columnas.length > 0 && !tieneIdFavorito) {
        await bd.execAsync("drop table if exists favoritos");
    }

    await bd.execAsync(`
        create table if not exists favoritos (
            id_favorito integer primary key autoincrement,
            id_usuario integer not null,
            id_servicio_ref text not null,
            titulo text not null,
            categoria text not null,
            autor text not null,
            duracion text not null,
            descripcion text,
            costo text not null,
            badge text,
            unique(id_usuario, id_servicio_ref)
        );
    `);
};

export const obtenerFavoritosUsuario = async (id_usuario = null) => {
    let resultado = { favoritos: [], error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        await asegurarTablaFavoritos(bd);

        const idNum =
            id_usuario && !Number.isNaN(Number(id_usuario))
                ? Number(id_usuario)
                : null;

        if (idNum) {
            statement = await bd.prepareAsync(
                "select * from favoritos where id_usuario = $id order by id_favorito desc"
            );
            const res = await statement.executeAsync({ $id: idNum });
            resultado.favoritos = await res.getAllAsync();
        } else {
            statement = await bd.prepareAsync(
                "select * from favoritos order by id_favorito desc"
            );
            const res = await statement.executeAsync();
            resultado.favoritos = await res.getAllAsync();
        }
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};

export const alternarFavoritoServicio = async (id_usuario, servicio) => {
    let resultado = { ok: false, esFavorito: false, error: "" };
    try {
        const bd = await conectarBD();
        await asegurarTablaFavoritos(bd);

        const idUserNum = Number(id_usuario) || 1;
        const refId = String(servicio?.id ?? servicio?.idServicio ?? servicio?.titulo ?? "");
        if (!refId) {
            resultado.error = "Servicio no válido para favoritos.";
            return resultado;
        }

        const stmtCheck = await bd.prepareAsync(
            "select id_favorito from favoritos where id_usuario = $id_u and id_servicio_ref = $ref limit 1"
        );
        let existe = null;
        try {
            const resCheck = await stmtCheck.executeAsync({
                $id_u: idUserNum,
                $ref: refId,
            });
            existe = await resCheck.getFirstAsync();
        } finally {
            try { await stmtCheck.finalizeAsync(); } catch { }
        }

        if (existe?.id_favorito) {
            const stmtDel = await bd.prepareAsync(
                "delete from favoritos where id_favorito = $id_fav"
            );
            try {
                await stmtDel.executeAsync({ $id_fav: Number(existe.id_favorito) });
            } finally {
                try { await stmtDel.finalizeAsync(); } catch { }
            }
            resultado.ok = true;
            resultado.esFavorito = false;
            return resultado;
        }

        const stmtIns = await bd.prepareAsync(
            `insert into favoritos
             (id_usuario, id_servicio_ref, titulo, categoria, autor, duracion, descripcion, costo, badge)
             values ($id_u, $ref, $titulo, $cat, $autor, $dur, $desc, $costo, $badge)`
        );
        try {
            await stmtIns.executeAsync({
                $id_u: idUserNum,
                $ref: refId,
                $titulo: String(servicio.titulo || "Servicio"),
                $cat: String(servicio.categoria || "General"),
                $autor: String(servicio.autor || "Instructor"),
                $dur: String(servicio.duracion || "1 Hora"),
                $desc: String(servicio.descripcion || ""),
                $costo: String(servicio.costo || "🪙 1 Credito"),
                $badge: String(servicio.badge || "★"),
            });
        } finally {
            try { await stmtIns.finalizeAsync(); } catch { }
        }

        resultado.ok = true;
        resultado.esFavorito = true;
    } catch (err) {
        resultado.error = err.message;
    }
    return resultado;
};

export const registrarServicioUsuario = async (
    nombre,
    descripcion,
    costo_creditos_hora,
    id_anunciante,
    nombre_categoria
) => {
    let resultado = { ok: false, id_servicio: null, error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        const nombreLimpio = String(nombre ?? "").trim();

        if (await existeServicioDuplicado(bd, nombreLimpio)) {
            resultado.error = "Ya existe un servicio registrado con ese nombre.";
            return resultado;
        }

        const idAnun = Number(id_anunciante) || 1;
        const costoNum = Number(costo_creditos_hora) || 1;
        const idCat = await resolverIdCategoria(bd, nombre_categoria);

        statement = await bd.prepareAsync(
            `insert into servicios (nombre, descripcion, costo_creditos_hora, estado, id_anunciante, id_categoria)
             values ($nombre, $descripcion, $costo, 'Pendiente', $id_anunciante, $id_categoria)`
        );
        const res = await statement.executeAsync({
            $nombre: nombreLimpio,
            $descripcion: String(descripcion ?? "").trim(),
            $costo: costoNum,
            $id_anunciante: idAnun,
            $id_categoria: idCat,
        });

        resultado.ok = res.changes === 1;
        resultado.id_servicio = res.lastInsertRowId ? Number(res.lastInsertRowId) : null;
        if (!resultado.ok) {
            resultado.error = "No se pudo registrar el servicio.";
        }
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};

export const obtenerServicioPorId = async (id_servicio) => {
    let resultado = { servicio: null, error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        const idNum = Number(id_servicio);
        if (!idNum || Number.isNaN(idNum)) {
            resultado.error = "ID de servicio no válido.";
            return resultado;
        }

        statement = await bd.prepareAsync(`
            select
                s.id_servicio,
                s.nombre,
                s.descripcion,
                s.costo_creditos_hora,
                s.id_anunciante,
                s.id_categoria,
                coalesce(c.nombre, 'Tecnología') as categoria
            from servicios as s
            left join categorias as c on s.id_categoria = c.id_categoria
            where s.id_servicio = $id
            limit 1
        `);
        const res = await statement.executeAsync({ $id: idNum });
        const fila = await res.getFirstAsync();
        resultado.servicio = fila || null;
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};


export const guardarSesionUsuario = async (id_usuario) => {
    const idNum = Number(id_usuario);
    if (!idNum || Number.isNaN(idNum)) return false;
    let statement = null;
    try {
        const bd = await conectarBD();
        await bd.execAsync(`
            create table if not exists sesion_activa (
                id integer primary key check (id = 1),
                id_usuario integer not null
            );
        `);
        statement = await bd.prepareAsync(
            "insert or replace into sesion_activa (id, id_usuario) values (1, $id_usuario)"
        );
        const res = await statement.executeAsync({ $id_usuario: idNum });
        return res.changes > 0;
    } catch {
        return false;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
};

export const obtenerUsuarioActivoId = async () => {
    let statement = null;
    try {
        const bd = await conectarBD();
        await bd.execAsync(`
            create table if not exists sesion_activa (
                id integer primary key check (id = 1),
                id_usuario integer not null
            );
        `);
        statement = await bd.prepareAsync(
            "select id_usuario from sesion_activa where id = 1 limit 1"
        );
        const res = await statement.executeAsync();
        const fila = await res.getFirstAsync();
        return fila?.id_usuario ? Number(fila.id_usuario) : null;
    } catch {
        return null;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
};

export const cerrarSesionUsuario = async () => {
    try {
        const bd = await conectarBD();
        await bd.execAsync("delete from sesion_activa where id = 1");
    } catch { }
};

export const obtenerServicios = async (id_usuario = null, excluir_anunciante = null) => {
    let resultado = { servicios: [], error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        const baseSelect = `
            select
                s.id_servicio,
                s.nombre,
                s.descripcion,
                s.costo_creditos_hora,
                s.estado,
                s.fecha_publicacion,
                s.id_anunciante,
                s.id_categoria,
                coalesce(c.nombre, 'General') as categoria,
                coalesce(u.nombre_completo, 'Usuario #' || s.id_anunciante) as autor,
                cast(s.costo_creditos_hora as text) || ' hora(s)' as duracion
            from servicios as s
            left join categorias as c on s.id_categoria = c.id_categoria
            left join usuarios as u on s.id_anunciante = u.id_usuario
            where lower(trim(coalesce(s.estado, 'Aprobado'))) != 'eliminado'
        `;

        if (id_usuario) {
            statement = await bd.prepareAsync(
                `${baseSelect} and s.id_anunciante = $id_anunciante order by s.id_servicio desc`
            );
            const result = await statement.executeAsync({ $id_anunciante: Number(id_usuario) });
            resultado.servicios = await result.getAllAsync();
        } else if (excluir_anunciante) {
            statement = await bd.prepareAsync(
                `${baseSelect} and lower(trim(coalesce(s.estado, 'Pendiente'))) = 'aprobado' and s.id_anunciante != $excluir_id order by s.id_servicio desc`
            );
            const result = await statement.executeAsync({ $excluir_id: Number(excluir_anunciante) });
            resultado.servicios = await result.getAllAsync();
        } else {
            statement = await bd.prepareAsync(
                `${baseSelect} order by case when lower(trim(coalesce(s.estado, 'Pendiente'))) = 'pendiente' then 0 else 1 end, s.id_servicio desc`
            );
            const result = await statement.executeAsync();
            resultado.servicios = await result.getAllAsync();
        }
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};

export const obtenerServiciosDisponiblesParaSolicitar = async (id_usuario_actual = null) => {
    let resultado = { servicios: [], error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        const idActual =
            id_usuario_actual && !Number.isNaN(Number(id_usuario_actual))
                ? Number(id_usuario_actual)
                : await obtenerUsuarioActivoId();

        if (!idActual) {
            resultado.servicios = [];
            return resultado;
        }

        statement = await bd.prepareAsync(`
            select
                s.id_servicio,
                s.nombre,
                s.descripcion,
                s.costo_creditos_hora,
                s.estado,
                s.fecha_publicacion,
                s.id_anunciante,
                s.id_categoria,
                coalesce(c.nombre, 'General') as categoria,
                coalesce(u.nombre_completo, 'Usuario #' || s.id_anunciante) as autor,
                cast(s.costo_creditos_hora as text) || ' hora(s)' as duracion
            from servicios as s
            left join categorias as c on s.id_categoria = c.id_categoria
            left join usuarios as u on s.id_anunciante = u.id_usuario
            where lower(trim(coalesce(s.estado, 'Pendiente'))) = 'aprobado'
              and s.id_anunciante != $id_actual
            order by s.id_servicio desc
        `);
        const result = await statement.executeAsync({ $id_actual: idActual });
        resultado.servicios = await result.getAllAsync();
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};

export const obtenerSolicitudesPorUsuario = async (id_solicitante = null) => {
    let resultado = { solicitudes: [], error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        const idFinal =
            id_solicitante && !Number.isNaN(Number(id_solicitante))
                ? Number(id_solicitante)
                : await obtenerUsuarioActivoId();

        if (!idFinal) {
            resultado.solicitudes = [];
            return resultado;
        }

        statement = await bd.prepareAsync(`
            select
                sol.id_solicitud as id,
                sol.fecha_solicitud,
                sol.mensaje,
                sol.estado,
                sol.id_servicio,
                sol.id_solicitante,
                s.id_anunciante,
                s.nombre,
                s.descripcion,
                cast(s.costo_creditos_hora as text) || ' hora(s)' as duracion,
                s.costo_creditos_hora,
                coalesce(c.nombre, 'General') as categoria,
                coalesce(u.nombre_completo, 'Usuario #' || s.id_anunciante) as prestador
            from solicitudes as sol
            inner join servicios as s on sol.id_servicio = s.id_servicio
            left join categorias as c on s.id_categoria = c.id_categoria
            left join usuarios as u on s.id_anunciante = u.id_usuario
            where sol.id_solicitante = $id_solicitante
            order by sol.id_solicitud desc
        `);
        const result = await statement.executeAsync({ $id_solicitante: idFinal });
        resultado.solicitudes = await result.getAllAsync();
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};

export const obtenerServiciosCatalogo = async (id_usuario_actual = null) => {
    return obtenerServiciosDisponiblesParaSolicitar(id_usuario_actual);
};

// Estadísticas y reportes del administrador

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

        // Contar usuarios activos, que no sean administradores o superusuarios
        statement = await bd.prepareAsync("select count(*) as total from usuarios where estado = 'Activo' and id_rol=1");
        let res = await statement.executeAsync();
        let fila = await res.getFirstAsync();
        resultado.totalUsuarios = fila ? fila.total : 0;
        await statement.finalizeAsync();
        statement = null;

        // Contar servicios aprobados
        statement = await bd.prepareAsync("select count(*) as total from servicios where estado = 'Aprobado'");
        res = await statement.executeAsync();
        fila = await res.getFirstAsync();
        resultado.serviciosAprobados = fila ? fila.total : 0;
        await statement.finalizeAsync();
        statement = null;

        // Contar servicios pendientes
        statement = await bd.prepareAsync("select count(*) as total from servicios where estado = 'Pendiente'");
        res = await statement.executeAsync();
        fila = await res.getFirstAsync();
        resultado.serviciosPendientes = fila ? fila.total : 0;
        await statement.finalizeAsync();
        statement = null;

        // Contar intercambios y suma de créditos
        statement = await bd.prepareAsync("select count(*) as total, sum(creditos_intercambiados) as creditos from intercambios");
        res = await statement.executeAsync();
        fila = await res.getFirstAsync();
        resultado.totalIntercambios = fila ? fila.total : 0;
        resultado.creditosIntercambiados = (fila && fila.creditos) ? fila.creditos : 0;
        await statement.finalizeAsync();
        statement = null;

        // Usuarios registrados por mes
        statement = await bd.prepareAsync("select strftime('%m', fecha_registro) as mes_num, count(*) as cantidad from usuarios where estado != 'Eliminado' group by mes_num order by mes_num asc limit 4");
        res = await statement.executeAsync();
        const filasMeses = await res.getAllAsync();
        await statement.finalizeAsync();
        statement = null;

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
        statement = null;

        let sumaSolicitudes = 0;
        for (let i = 0; i < filasCategorias.length; i++) {
            sumaSolicitudes = sumaSolicitudes + filasCategorias[i].total;
        }

        const colores = ['#3989D8', '#35A879', '#A17BD5', '#E6AD52'];
        let sumaPorcentajes = 0;
        let indiceMayor = -1;
        let maxTotal = -1;

        for (let i = 0; i < filasCategorias.length; i++) {
            let porc = 0;
            if (sumaSolicitudes > 0) {
                porc = Math.round((filasCategorias[i].total / sumaSolicitudes) * 100);
                sumaPorcentajes += porc;
                if (filasCategorias[i].total > maxTotal) {
                    maxTotal = filasCategorias[i].total;
                    indiceMayor = i;
                }
            }
            resultado.categoriasDemandadas.push({
                id: filasCategorias[i].id,
                nombre: filasCategorias[i].nombre,
                total: filasCategorias[i].total,
                porcentaje: porc,
                color: colores[i]
            });
        }

        if (sumaSolicitudes > 0 && indiceMayor >= 0 && sumaPorcentajes !== 100) {
            resultado.categoriasDemandadas[indiceMayor].porcentaje += (100 - sumaPorcentajes);
        }

        // Top 3 usuarios mejor valorados
        statement = await bd.prepareAsync("select u.id_usuario as id, u.nombre_completo as nombre, round(avg(c.puntuacion), 1) as promedio from usuarios u inner join calificaciones c on c.id_usuario_evaluado = u.id_usuario where u.estado = 'Activo' group by u.id_usuario, u.nombre_completo order by promedio desc limit 3");
        res = await statement.executeAsync();
        const filasUsuarios = await res.getAllAsync();
        await statement.finalizeAsync();
        statement = null;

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
    finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }

    return resultado;
};

export const obtenerUsuariosMejorValorados = async (limite = 5) => {
    let resultado = { usuarios: [], error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        await asegurarTablaCalificaciones(bd);

        const limNum = Number(limite) || 5;
        statement = await bd.prepareAsync(`
            select
                u.id_usuario,
                u.nombre_completo as nombre,
                round(avg(cal.puntuacion), 1) as promedio,
                count(cal.id_calificacion) as total_resenas,
                coalesce((
                    select c.nombre
                    from servicios as s
                    left join categorias as c on s.id_categoria = c.id_categoria
                    where s.id_anunciante = u.id_usuario
                      and lower(trim(coalesce(s.estado, 'Aprobado'))) != 'eliminado'
                    order by s.id_servicio desc
                    limit 1
                ), 'General') as especialidad
            from calificaciones as cal
            inner join usuarios as u on cal.id_evaluado = u.id_usuario
            group by u.id_usuario, u.nombre_completo
            order by promedio desc, total_resenas desc, u.nombre_completo asc
            limit $limite
        `);
        const res = await statement.executeAsync({ $limite: limNum });
        resultado.usuarios = await res.getAllAsync();
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};

const asegurarTablaCalificaciones = async (bd) => {
    const stmtInfo = await bd.prepareAsync("pragma table_info(calificaciones)");
    let columnas = [];
    try {
        const resInfo = await stmtInfo.executeAsync();
        columnas = await resInfo.getAllAsync();
    } catch {
        columnas = [];
    } finally {
        try { await stmtInfo.finalizeAsync(); } catch { }
    }

    const nombresColumnas = columnas.map((c) => String(c.name || "").toLowerCase());
    const tieneEstructuraValida =
        nombresColumnas.includes("id_evaluador") &&
        nombresColumnas.includes("id_evaluado") &&
        nombresColumnas.includes("puntuacion");

    if (columnas.length > 0 && !tieneEstructuraValida) {
        await bd.execAsync("drop table if exists calificaciones");
    }

    await bd.execAsync(`
        create table if not exists calificaciones (
            id_calificacion integer primary key autoincrement,
            id_servicio integer,
            id_evaluador integer not null,
            id_evaluado integer not null,
            puntuacion integer not null check (puntuacion between 1 and 5),
            comentario text,
            fecha_creacion text default (datetime('now', 'localtime'))
        );
    `);

    const stmtCheckCols = await bd.prepareAsync("pragma table_info(calificaciones)");
    let colsActuales = [];
    try {
        const resCols = await stmtCheckCols.executeAsync();
        colsActuales = await resCols.getAllAsync();
    } catch {
        colsActuales = [];
    } finally {
        try { await stmtCheckCols.finalizeAsync(); } catch { }
    }

    const actualesMinusculas = colsActuales.map((c) => String(c.name || "").toLowerCase());
    if (!actualesMinusculas.includes("id_servicio")) {
        await bd.execAsync("alter table calificaciones add column id_servicio integer");
    }
    if (!actualesMinusculas.includes("comentario")) {
        await bd.execAsync("alter table calificaciones add column comentario text");
    }
    if (!actualesMinusculas.includes("fecha_creacion")) {
        await bd.execAsync("alter table calificaciones add column fecha_creacion text");
    }
};

export const verificarCalificacionExistente = async (id_servicio, id_evaluador = null) => {
    try {
        const bd = await conectarBD();
        await asegurarTablaCalificaciones(bd);

        const evaluadorFinal =
            id_evaluador && !Number.isNaN(Number(id_evaluador))
                ? Number(id_evaluador)
                : await obtenerUsuarioActivoId();
        const servicioNum =
            id_servicio && !Number.isNaN(Number(id_servicio))
                ? Number(id_servicio)
                : null;

        if (!evaluadorFinal || !servicioNum) return false;

        const stmt = await bd.prepareAsync(`
            select id_calificacion
            from calificaciones
            where id_evaluador = $id_evaluador
              and id_servicio = $id_servicio
            limit 1
        `);
        try {
            const res = await stmt.executeAsync({
                $id_evaluador: evaluadorFinal,
                $id_servicio: servicioNum,
            });
            const fila = await res.getFirstAsync();
            return Boolean(fila?.id_calificacion);
        } finally {
            try { await stmt.finalizeAsync(); } catch { }
        }
    } catch {
        return false;
    }
};

export const registrarCalificacionServicio = async ({
    id_servicio = null,
    id_evaluador = null,
    id_evaluado = null,
    puntuacion,
    comentario = "",
}) => {
    let resultado = { ok: false, error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        await asegurarTablaCalificaciones(bd);

        const evaluadorFinal =
            id_evaluador && !Number.isNaN(Number(id_evaluador))
                ? Number(id_evaluador)
                : await obtenerUsuarioActivoId();

        let evaluadoFinal =
            id_evaluado && !Number.isNaN(Number(id_evaluado))
                ? Number(id_evaluado)
                : null;

        const servicioNum =
            id_servicio && !Number.isNaN(Number(id_servicio))
                ? Number(id_servicio)
                : null;

        if (!evaluadoFinal && servicioNum) {
            const stmtServ = await bd.prepareAsync(
                "select id_anunciante from servicios where id_servicio = $id limit 1"
            );
            try {
                const resServ = await stmtServ.executeAsync({ $id: servicioNum });
                const filaServ = await resServ.getFirstAsync();
                if (filaServ?.id_anunciante) {
                    evaluadoFinal = Number(filaServ.id_anunciante);
                }
            } finally {
                try { await stmtServ.finalizeAsync(); } catch { }
            }
        }

        const puntosNum = Number(puntuacion);
        if (!evaluadorFinal) {
            resultado.error = "No se identificó el usuario que califica.";
            return resultado;
        }
        if (!evaluadoFinal) {
            resultado.error = "No se identificó al usuario prestador del servicio.";
            return resultado;
        }
        if (!puntosNum || puntosNum < 1 || puntosNum > 5) {
            resultado.error = "Selecciona una calificación del 1 al 5.";
            return resultado;
        }
        if (evaluadorFinal === evaluadoFinal) {
            resultado.error = "No puedes calificarte a ti mismo.";
            return resultado;
        }

        // Validación: no volver a calificar el mismo servicio
        if (servicioNum) {
            const stmtYaCalificado = await bd.prepareAsync(`
                select id_calificacion
                from calificaciones
                where id_evaluador = $id_evaluador
                  and id_servicio = $id_servicio
                limit 1
            `);
            try {
                const resYa = await stmtYaCalificado.executeAsync({
                    $id_evaluador: evaluadorFinal,
                    $id_servicio: servicioNum,
                });
                const filaYa = await resYa.getFirstAsync();
                if (filaYa?.id_calificacion) {
                    resultado.error = "Ya calificaste este servicio anteriormente.";
                    return resultado;
                }
            } finally {
                try { await stmtYaCalificado.finalizeAsync(); } catch { }
            }
        }

        statement = await bd.prepareAsync(`
            insert into calificaciones (id_servicio, id_evaluador, id_evaluado, puntuacion, comentario)
            values ($id_servicio, $id_evaluador, $id_evaluado, $puntuacion, $comentario)
        `);
        const res = await statement.executeAsync({
            $id_servicio: servicioNum,
            $id_evaluador: evaluadorFinal,
            $id_evaluado: evaluadoFinal,
            $puntuacion: puntosNum,
            $comentario: String(comentario ?? "").trim(),
        });

        resultado.ok = res.changes === 1;
        if (!resultado.ok) {
            resultado.error = "No se pudo guardar la calificación.";
        }
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};

export const obtenerCalificacionesDeUsuario = async (id_usuario) => {
    let resultado = { calificaciones: [], promedio: 0, total: 0, error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        await asegurarTablaCalificaciones(bd);

        const idNum = Number(id_usuario);
        if (!idNum || Number.isNaN(idNum)) {
            return resultado;
        }

        statement = await bd.prepareAsync(`
            select
                cal.id_calificacion as id,
                cal.id_servicio,
                cal.id_evaluador,
                cal.id_evaluado,
                cal.puntuacion,
                cal.comentario,
                cal.fecha_creacion,
                coalesce(u.nombre_completo, 'Usuario #' || cal.id_evaluador) as evaluador,
                coalesce(s.nombre, 'Servicio') as nombre_servicio
            from calificaciones as cal
            left join usuarios as u on cal.id_evaluador = u.id_usuario
            left join servicios as s on cal.id_servicio = s.id_servicio
            where cal.id_evaluado = $id
            order by cal.id_calificacion desc
        `);
        const res = await statement.executeAsync({ $id: idNum });
        const filas = await res.getAllAsync();
        resultado.calificaciones = filas;
        resultado.total = filas.length;
        if (filas.length > 0) {
            const suma = filas.reduce((acc, item) => acc + Number(item.puntuacion || 0), 0);
            resultado.promedio = Number((suma / filas.length).toFixed(1));
        }
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};

export const completarSolicitud = async (id_solicitud) => {
    let resultado = { ok: false, error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        const idNum = Number(id_solicitud);
        if (!idNum || Number.isNaN(idNum)) {
            resultado.error = "ID de solicitud no válido.";
            return resultado;
        }

        statement = await bd.prepareAsync(
            "update solicitudes set estado = 'Completada' where id_solicitud = $id"
        );
        const res = await statement.executeAsync({ $id: idNum });
        resultado.ok = res.changes > 0;
        if (!resultado.ok) {
            resultado.error = "No se pudo marcar la solicitud como completada.";
        }
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};

export const obtenerSolicitudesRecibidas = async (id_anunciante = null) => {
    let resultado = { solicitudes: [], error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        const idFinal =
            id_anunciante && !Number.isNaN(Number(id_anunciante))
                ? Number(id_anunciante)
                : await obtenerUsuarioActivoId();

        if (!idFinal) {
            resultado.solicitudes = [];
            return resultado;
        }

        statement = await bd.prepareAsync(`
            select
                sol.id_solicitud as id,
                sol.fecha_solicitud,
                sol.mensaje,
                sol.estado,
                sol.id_servicio,
                sol.id_solicitante,
                s.nombre,
                s.descripcion,
                cast(s.costo_creditos_hora as text) || ' hora(s)' as duracion,
                s.costo_creditos_hora,
                coalesce(c.nombre, 'General') as categoria,
                u.nombre_completo as solicitante
            from solicitudes as sol
            inner join servicios as s on sol.id_servicio = s.id_servicio
            inner join usuarios as u on sol.id_solicitante = u.id_usuario
            left join categorias as c on s.id_categoria = c.id_categoria
            where s.id_anunciante = $id_anunciante
              and sol.id_solicitante != $id_anunciante
              and lower(trim(coalesce(s.estado, 'Aprobado'))) != 'eliminado'
            order by sol.id_solicitud desc
        `);
        const result = await statement.executeAsync({ $id_anunciante: idFinal });
        resultado.solicitudes = await result.getAllAsync();
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};

export const actualizarEstadoSolicitud = async (id_solicitud, nuevoEstado) => {
    let resultado = { ok: false, error: "", creditosGanados: 0 };
    let statement = null;
    try {
        const bd = await conectarBD();
        const idNum = Number(id_solicitud);
        if (!idNum || Number.isNaN(idNum)) {
            resultado.error = "ID de solicitud no válido.";
            return resultado;
        }

        const estadoDestino = String(nuevoEstado).trim();
        const estadoDestinoLower = estadoDestino.toLowerCase();
        const esAceptar =
            estadoDestinoLower === "aceptada" ||
            estadoDestinoLower === "aceptado";
        const esRechazar =
            estadoDestinoLower === "rechazada" ||
            estadoDestinoLower === "rechazado";

        // 1. Consultar estado actual, costo del servicio, solicitante y anunciante
        const stmtInfo = await bd.prepareAsync(`
            select
                sol.estado as estado_actual,
                sol.id_solicitante,
                s.id_anunciante,
                s.nombre as nombre_servicio,
                coalesce(s.costo_creditos_hora, 1) as costo
            from solicitudes as sol
            inner join servicios as s on sol.id_servicio = s.id_servicio
            where sol.id_solicitud = $id
            limit 1
        `);
        let infoSol = null;
        try {
            const resInfo = await stmtInfo.executeAsync({ $id: idNum });
            infoSol = await resInfo.getFirstAsync();
        } finally {
            try { await stmtInfo.finalizeAsync(); } catch { }
        }

        if (!infoSol) {
            resultado.error = "No se encontró la solicitud.";
            return resultado;
        }

        const estadoPrevio = String(infoSol.estado_actual || "").trim().toLowerCase();
        const costoServicio = Number(infoSol.costo) || 1;
        const idAnunciante = infoSol.id_anunciante ? Number(infoSol.id_anunciante) : null;
        const idSolicitante = infoSol.id_solicitante ? Number(infoSol.id_solicitante) : null;
        const nombreServicio = String(infoSol.nombre_servicio || "Servicio");

        // 2. Actualizar el estado de la solicitud
        statement = await bd.prepareAsync(
            "update solicitudes set estado = $estado where id_solicitud = $id"
        );
        const res = await statement.executeAsync({
            $estado: estadoDestino,
            $id: idNum,
        });

        if (res.changes <= 0) {
            resultado.error = "No se pudo actualizar el estado de la solicitud.";
            return resultado;
        }

        // 3. Si pasa de 'Pendiente' a 'Aceptada', acreditar créditos al anunciante y registrar intercambio + movimiento
        if (esAceptar && estadoPrevio === "pendiente" && idAnunciante) {
            const stmtSumar = await bd.prepareAsync(
                "update usuarios set creditos = coalesce(creditos, 0) + $costo where id_usuario = $id"
            );
            try {
                await stmtSumar.executeAsync({
                    $costo: costoServicio,
                    $id: idAnunciante,
                });
                resultado.creditosGanados = costoServicio;
            } finally {
                try { await stmtSumar.finalizeAsync(); } catch { }
            }

            // Registrar el intercambio en la tabla `intercambios`
            let idIntercambio = null;
            const stmtInter = await bd.prepareAsync(
                "insert or ignore into intercambios (creditos_intercambiados, id_solicitud) values ($creditos, $id_solicitud)"
            );
            try {
                const resInter = await stmtInter.executeAsync({
                    $creditos: costoServicio,
                    $id_solicitud: idNum,
                });
                if (resInter?.lastInsertRowId) {
                    idIntercambio = Number(resInter.lastInsertRowId);
                }
            } finally {
                try { await stmtInter.finalizeAsync(); } catch { }
            }

            if (!idIntercambio) {
                const stmtBuscarInter = await bd.prepareAsync(
                    "select id_intercambio from intercambios where id_solicitud = $id_solicitud limit 1"
                );
                try {
                    const resBuscar = await stmtBuscarInter.executeAsync({ $id_solicitud: idNum });
                    const filaInter = await resBuscar.getFirstAsync();
                    if (filaInter?.id_intercambio) {
                        idIntercambio = Number(filaInter.id_intercambio);
                    }
                } finally {
                    try { await stmtBuscarInter.finalizeAsync(); } catch { }
                }
            }

            await registrarMovimientoCredito(bd, {
                tipo_movimiento: 'Ganado',
                cantidad_creditos: costoServicio,
                descripcion: `Intercambio aceptado: ${nombreServicio}`,
                id_usuario: idAnunciante,
                id_intercambio: idIntercambio,
            });
        }

        // 4. Si pasa de 'Pendiente' a 'Rechazada', regresar los créditos al solicitante y registrar el movimiento
        if (esRechazar && estadoPrevio === "pendiente" && idSolicitante) {
            const stmtReembolso = await bd.prepareAsync(
                "update usuarios set creditos = coalesce(creditos, 0) + $costo where id_usuario = $id"
            );
            try {
                await stmtReembolso.executeAsync({
                    $costo: costoServicio,
                    $id: idSolicitante,
                });
            } finally {
                try { await stmtReembolso.finalizeAsync(); } catch { }
            }

            await registrarMovimientoCredito(bd, {
                tipo_movimiento: 'Ajuste_positivo',
                cantidad_creditos: costoServicio,
                descripcion: `Reembolso por rechazo de servicio: ${nombreServicio}`,
                id_usuario: idSolicitante,
            });
        }

        resultado.ok = true;
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};

const resolverIdCategoria = async (bd, nombreCategoria) => {
    const limpio = String(nombreCategoria ?? "").trim();
    if (limpio) {
        const stmt = await bd.prepareAsync(
            "select id_categoria from categorias where lower(trim(nombre)) = lower(trim($nombre)) limit 1"
        );
        try {
            const res = await stmt.executeAsync({ $nombre: limpio });
            const fila = await res.getFirstAsync();
            if (fila?.id_categoria) return Number(fila.id_categoria);
        } finally {
            try { await stmt.finalizeAsync(); } catch { }
        }

        // Si no existe esa categoría en la tabla `categorias`, la creamos para que no caiga en otra
        const stmtCrear = await bd.prepareAsync(
            "insert into categorias (nombre, descripcion) values ($nombre, $descripcion)"
        );
        try {
            const resCrear = await stmtCrear.executeAsync({
                $nombre: limpio,
                $descripcion: `Categoría ${limpio}`,
            });
            if (resCrear?.lastInsertRowId) {
                return Number(resCrear.lastInsertRowId);
            }
        } finally {
            try { await stmtCrear.finalizeAsync(); } catch { }
        }
    }

    const stmtFallback = await bd.prepareAsync(
        "select id_categoria from categorias order by id_categoria asc limit 1"
    );
    try {
        const resFb = await stmtFallback.executeAsync();
        const filaFb = await resFb.getFirstAsync();
        return filaFb?.id_categoria ? Number(filaFb.id_categoria) : 1;
    } finally {
        try { await stmtFallback.finalizeAsync(); } catch { }
    }
};

export const modificarServicioUsuario = async (
    id_servicio,
    datos = {}
) => {
    let resultado = { ok: false, error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        const idServ = Number(id_servicio);
        if (!idServ || Number.isNaN(idServ)) {
            resultado.error = "ID de servicio no válido.";
            return resultado;
        }

        const {
            nombre,
            descripcion = "",
            costo_creditos_hora,
            duracion,
            categoria,
            nombre_categoria,
        } = datos;

        const nombreLimpio = String(nombre ?? "").trim();
        if (await existeServicioDuplicado(bd, nombreLimpio, idServ)) {
            resultado.error = "Ya existe otro servicio registrado con ese nombre.";
            return resultado;
        }

        const categoriaElegida = String(categoria ?? nombre_categoria ?? "").trim();
        const costoNum =
            Number(costo_creditos_hora) ||
            convertirDuracionACreditos(duracion) ||
            1;

        const idCat = await resolverIdCategoria(bd, categoriaElegida);

        statement = await bd.prepareAsync(
            `update servicios
             set nombre = $nombre,
                 descripcion = $descripcion,
                 costo_creditos_hora = $costo,
                 id_categoria = $id_categoria
             where id_servicio = $id_servicio`
        );
        const res = await statement.executeAsync({
            $nombre: nombreLimpio,
            $descripcion: String(descripcion ?? "").trim(),
            $costo: costoNum,
            $id_categoria: Number(idCat),
            $id_servicio: idServ,
        });

        resultado.ok = res.changes > 0;
        if (!resultado.ok) {
            resultado.error = "No se pudo modificar el servicio.";
        }
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};

export const obtenerCategoriasBD = async () => {
    let resultado = { categorias: [], error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        statement = await bd.prepareAsync(`
            select
                id_categoria,
                nombre,
                coalesce(descripcion, '') as descripcion
            from categorias
            where trim(coalesce(nombre, '')) != ''
            order by nombre asc
        `);
        const res = await statement.executeAsync();
        resultado.categorias = await res.getAllAsync();
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};

export const obtenerServiciosParaAprender = async (
    id_usuario_actual = null,
    { categoria = "", busqueda = "" } = {}
) => {
    let resultado = { servicios: [], error: "" };
    let statement = null;
    try {
        const bd = await conectarBD();
        const idNum =
            id_usuario_actual && !Number.isNaN(Number(id_usuario_actual))
                ? Number(id_usuario_actual)
                : await obtenerUsuarioActivoId();

        let sql = `
            select
                s.id_servicio as id,
                s.nombre as titulo,
                s.descripcion,
                s.costo_creditos_hora,
                cast(s.costo_creditos_hora as text) || ' hora(s)' as duracion,
                cast(s.costo_creditos_hora as text) || ' crédito(s) / hora' as etiquetaDuracion,
                '🪙 ' || cast(s.costo_creditos_hora as text) || ' Crédito(s)' as costo,
                s.id_anunciante,
                coalesce(c.nombre, 'General') as categoria,
                coalesce(u.nombre_completo, 'Usuario') as autor
            from servicios as s
            inner join usuarios as u on s.id_anunciante = u.id_usuario
            left join categorias as c on s.id_categoria = c.id_categoria
            where lower(trim(coalesce(s.estado, 'Pendiente'))) = 'aprobado'
              and trim(coalesce(s.nombre, '')) != ''
        `;

        const bindParams = {};

        if (idNum) {
            sql += ` and s.id_anunciante != $id_usuario`;
            bindParams.$id_usuario = idNum;
        }

        const catLimpia = String(categoria || "").trim();
        if (catLimpia && catLimpia.toLowerCase() !== "todas") {
            sql += ` and lower(trim(coalesce(c.nombre, ''))) = lower(trim($categoria))`;
            bindParams.$categoria = catLimpia;
        }

        const busqLimpia = String(busqueda || "").trim();
        if (busqLimpia) {
            sql += `
                and (
                    lower(s.nombre) like lower($busqueda)
                    or lower(coalesce(s.descripcion, '')) like lower($busqueda)
                    or lower(coalesce(c.nombre, '')) like lower($busqueda)
                    or lower(coalesce(u.nombre_completo, '')) like lower($busqueda)
                )
            `;
            bindParams.$busqueda = `%${busqLimpia}%`;
        }

        sql += ` order by s.id_servicio desc`;

        statement = await bd.prepareAsync(sql);
        const res = await statement.executeAsync(bindParams);
        resultado.servicios = await res.getAllAsync();
    } catch (err) {
        resultado.error = err.message;
    } finally {
        if (statement) {
            try { await statement.finalizeAsync(); } catch { }
        }
    }
    return resultado;
};