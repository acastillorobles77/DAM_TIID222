import { Stack } from "expo-router";

export default function StackUsuario() {
    return (
        <Stack>
            <Stack.Screen name="aprender" options={{ title: "Aprender" }} />
            <Stack.Screen name="administrarservicios" options={{ title: "Administrar mis servicios" }} />
            <Stack.Screen name="calificarservicio" options={{ title: "Calificar servicio" }} />
            <Stack.Screen name="categorias" options={{ title: 'Categorías' }} />
            <Stack.Screen name="registrarservicio" options={{ title: "Registrar servicio nuevo" }} />
            <Stack.Screen name="explorarservicios" options={{ title: "Servicios" }} />
            <Stack.Screen name="contratarservicio" options={{ title: "Contratar Servicio" }} />
            <Stack.Screen name="favoritos" options={{ title: "Favoritos" }} />
            <Stack.Screen name="modificarservicio" options={{ title: "Modificar Servicio" }} />
            <Stack.Screen name="solicitudesrecibidas" options={{ title: "Solicitudes recibidas" }} />
        </Stack>
    );
}
