import { Stack } from 'expo-router';

export default function TabsLayoutAdmin() {
    return (
        <Stack>
            <Stack.Screen name="inicio" options={{ title: 'Panel de Administrador' }} />
            <Stack.Screen name="administrarserviciosaprovacion" options={{ title: 'Administrar servicios' }} />
            <Stack.Screen name="estadisticas" options={{ title: 'Estadísticas de la plataforma' }} />
            <Stack.Screen name="gestionarcategorias" options={{ title: 'Gestionar categorías' }} />
            <Stack.Screen name="registrarcategoria" options={{ title: 'Registrar categoría' }} />
            <Stack.Screen name="gestionarusuarios" options={{ title: 'Gestionar usuarios' }} />
            <Stack.Screen name="modificardatosusuario" options={{ title: "Modificar datos" }} />
        </Stack>
    );
}