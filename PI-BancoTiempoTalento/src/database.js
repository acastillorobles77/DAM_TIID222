import * as SQLite from 'expo-sqlite';

let bd = null;

export const conectarBD = async () => {
    if (!bd) {
        const nuevaBD = await SQLite.openDatabaseAsync("proyectobanco.db");
        await crearTablas(nuevaBD);
        bd = nuevaBD;
    }
    return bd;
};

const crearTablas = async (db) => {
    await db.execAsync(
        `
create table if not exists roles (
    id_rol integer primary key,
    nombre text not null unique
);

insert into roles (nombre) values ('Usuario') on conflict (nombre) do nothing;
insert into roles (nombre) values ('Administrador') on conflict (nombre) do nothing;
insert into roles (nombre) values ('Superusuario') on conflict (nombre) do nothing;

create table if not exists usuarios (
    id_usuario integer primary key,
    nombre_completo varchar(50) not null,
    telefono varchar(20) not null unique check ( length(telefono) = 10 ),
    correo varchar(254) not null unique,
    contraseña varchar(255) not null, -- guardar hash de la contraseña aquí
    creditos decimal(10,2) not null default 250.00, -- darle por defecto a cada usuario nuevo 250 créditos
    -- estado enum('Activo', 'Suspendido') not null default 'Activo', -- por defecto, todos los usuarios son marcados como Activos (SQLite NO tiene enum)
    estado text default 'Activo' not null check (estado in ('Activo', 'Suspendido', 'Eliminado')),
    fecha_registro datetime not null default current_timestamp, -- se guarda por defecto la fecha actual del sistema cada vez que un usuario se registra
    id_rol int not null default 1,
    foreign key (id_rol) references roles(id_rol) on delete restrict
);

insert or ignore into usuarios (nombre_completo, telefono, correo, contraseña) values ('Angel', '1234567890', 'angel@gmail.com', 'SeMeOlvido01');
insert or ignore into usuarios (nombre_completo, telefono, correo, contraseña, id_rol) values ('Alex', '1122334455', 'alex@gmail.com', 'SeMeOlvido01', 2); 
insert or ignore into usuarios (nombre_completo, telefono, correo, contraseña, id_rol) values ('Superusuario', '9876543211', 'superuser@gmail.com', 'SeMeOlvido01', 3);


-- generamos una tabla de categorias, para clasificar servicios y habilidades de los usuarios
create table if not exists categorias (
    id_categoria integer primary key,
    nombre varchar(100) not null unique, -- los nombres de cada categoría son únicos
    descripcion varchar(255) not null -- dejamos un campo para la descripción de la categoría
);

-- tabla habilidades
create table if not exists habilidades (
    id_habilidad integer primary key ,
    nombre varchar(100) not null unique,
    descripcion varchar(255) not null
);

-- tabla intermedia para relacionar los usuarios con las habilidades (esto porque, un usuario puede poseer varias habilidades, pero al mismo tiempo esa habilidad en particular la pueden tener varios usuarios) (cardinalidad N:M)
create table if not exists usuario_habilidad (
    id_usuario int not null,
    id_habilidad int not null,
    fecha_registro datetime not null default current_timestamp,
    primary key (id_usuario, id_habilidad), -- clave primaria compuesta
    foreign key (id_usuario) references usuarios(id_usuario) on delete cascade,
    foreign key (id_habilidad) references habilidades(id_habilidad) on delete restrict
);

-- tabla de los servicios a ofrecer
create table if not exists servicios (
    id_servicio integer primary key ,
    nombre varchar(50) not null,
    descripcion varchar(254) not null,
    costo_creditos_hora decimal(8, 2) not null check (costo_creditos_hora > 0), -- 8 números en total, de los cuales los últimos dos son decimales
    -- estado enum('Borrador', 'Pendiente', 'Aprobado', 'Rechazado', 'Eliminado') not null default 'Pendiente', -- se me ocurre, por defecto al publicar un servicio se marca como Pendiente (en espera de aprobación del administrador), aunque antes de publicarse también se puede guardar como borrador. Cuando finalmente se publique, se autoriza o se rechaza, y si el usuario decide eliminar el servicio éste no desaparece mas que de su vista, ya que la información se sigue conservando.
    estado text default 'Pendiente' not null check (estado in ('Borrador', 'Pendiente', 'Aprobado', 'Rechazado', 'Eliminado')),
    fecha_publicacion datetime not null default current_timestamp,
    id_anunciante int not null, -- el id del usuario que publicó el servicio
    id_categoria int not null, -- id de la categoría a la que pertenece el servicio
    foreign key (id_anunciante) references usuarios(id_usuario) on delete cascade, -- eliminar el servicio si el usuario se elimina de la base de datos
    foreign key (id_categoria) references categorias(id_categoria) on delete restrict -- evitar que se elimine la categoria si tiene algún servicio registrado
);

-- tabla solicitud: un usuario quiere solicitar un servicio de otro; puede aceptarse, rechazarse o cancelarse.
create table if not exists solicitudes (
    id_solicitud integer primary key ,
    fecha_solicitud datetime not null default current_timestamp,
    mensaje varchar(500) null, -- puede no haber mensaje
    -- estado enum('Pendiente', 'Aceptada', 'Rechazada', 'Cancelada') not null default 'Pendiente',
    estado text default 'Pendiente' not null check (estado in ('Completada', 'Pendiente', 'Aceptada', 'Rechazada', 'Cancelada')),
    id_servicio int not null, -- el servicio en cuestión
    id_solicitante int not null, -- el usuario que está pidiendo este servicio
    foreign key (id_servicio) references servicios(id_servicio) on delete cascade, -- si por casualidad se elimina el registro de la tabla, eliminar la solicitud junto con él
    foreign key (id_solicitante) references usuarios(id_usuario) on delete cascade -- lo mismo, si el usuario que pidió el servicio se elimina, entonces eliminar sus solicitudes junto con él
);

-- tabla de intercambios: suponiendo que la solicitud sea aceptada, registrar el intercambio correspondiente
create table if not exists intercambios (
    id_intercambio integer primary key ,
    fecha_intercambio datetime not null default current_timestamp,
    creditos_intercambiados decimal(8,2) not null check (creditos_intercambiados > 0), -- 6 dígitos, 2 decimales
    id_solicitud int not null unique, -- la solicitud no debe poder repetirse
    foreign key (id_solicitud) references solicitudes(id_solicitud)
);

-- tabla de movimientos_credito: sirve para llevar un registro de cada transacción que se realiza
create table if not exists movimientos_credito (
    id_movimiento integer primary key ,
    -- tipo_movimiento enum('Ganado', 'Gastado', 'Ajuste_positivo', 'Ajuste_negativo') not null, -- los dos primeros se explican solos, mientras que los dos últimos corresponden a movimientos hechos por parte de algún administrador
    tipo_movimiento text not null check (tipo_movimiento in ('Ganado', 'Gastado', 'Ajuste_positivo', 'Ajuste_negativo')),
    cantidad_creditos decimal(8, 2) not null check (cantidad_creditos > 0),
    descripcion varchar(255) null, -- dejaremos la descripción del movimiento como opcional, temporalmente
    fecha_movimiento datetime not null default current_timestamp,
    id_usuario int not null, -- el usuario que hizo el movimiento (solicitante, anunciante del servicio, etc.)
    id_intercambio int null, -- este campo es opcional, en caso de que el ajuste de créditos no corresponda a un intercambio
    foreign key (id_usuario) references usuarios(id_usuario) on delete restrict, -- evitar que el usuario se elimine si tiene algún movimiento hecho
    foreign key (id_intercambio) references intercambios(id_intercambio) on delete set null -- en caso de que el intercambio sea eliminado de la base de datos, dejar en blanco este campo{
);

-- tabla de calificaciones
create table if not exists calificaciones (
    id_calificacion integer primary key ,
    id_evaluador int null, -- opcional: queda en null si el evaluador se elimina (on delete set null)
    id_usuario_evaluado int not null,
    id_intercambio int not null,
    puntuacion tinyint not null check (puntuacion <= 10), -- solo permitimos calificaciones de 0 a 10
    comentario varchar(500) null, -- el comentario es opcional
    fecha_calificacion datetime not null default current_timestamp,
    foreign key (id_evaluador) references usuarios(id_usuario) on delete set null, -- dejar como nulo el id del evaluador, suponiendo que se elimine
    foreign key (id_usuario_evaluado) references usuarios(id_usuario) on delete cascade, -- si el usuario evaluado se elimina, no tiene mucho sentido conservar la calificación
    foreign key (id_intercambio) references intercambios(id_intercambio) on delete cascade, -- si el intercambio desaparece, borrar la calificación
    unique (id_intercambio, id_evaluador) -- el evaluador solo puede calificar el intercambio una sola vez
    -- check (id_evaluador <> id_usuario_evaluado) -- (eso no se permite hacer, por eso ponemos el trigger)
);

-- tabla favoritos
create table if not exists favoritos (
    id_usuario int unsigned not null,
    id_servicio int unsigned not null,
    fecha_agregacion datetime not null default current_timestamp,
    primary key (id_usuario, id_servicio),
    foreign key (id_usuario) references usuarios(id_usuario) on delete cascade,
    foreign key (id_servicio) references servicios(id_servicio) on delete cascade
); -- ya sea que se elimine el usuario o el servicio, eliminar la entrada correspondiente, últimas dos foreign key
`
    );
};

