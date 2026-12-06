import { router, Stack } from 'expo-router';
import { useEffect } from 'react';

export default function RootLayout() {
    useEffect(
        () => { router.replace("/login") }
        , []);
    // Mandar al login al apenas abrir la aplicación
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="login" />
            <Stack.Screen name="registro" />
        </Stack>
    );
}