import { Stack } from "expo-router";

export default function StackUsuario() {
    return (
        <Stack>
            <Stack.Screen name="aprender" options={{ title: "Aprender" }} />
            <Stack.Screen name="administrarservicios" options={{ title: "Administrar mis servicios" }} />
            <Stack.Screen name="categorias" options={{ title: 'Categorías' }} />
            <Stack.Screen name="registrarservicio" options={{ title: "Registrar servicio nuevo" }} />
        </Stack>
    );
}
