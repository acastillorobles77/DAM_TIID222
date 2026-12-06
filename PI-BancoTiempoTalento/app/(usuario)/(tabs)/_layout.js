import { Tabs, useGlobalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function TabsLayoutUsuario() {
    const { id, nombre } = useGlobalSearchParams();

    return (
        <Tabs>
            <Tabs.Screen
                name="inicio"
                options={{
                    title: "Inicio",
                    href: { pathname: "/(usuario)/(tabs)/inicio", params: { id, nombre } },
                    tabBarIcon: ({ color, size }) => (<Ionicons name="home-outline" color={"blue"} size={20} />),
                    headerShown: false
                }}
            />
            {/*<Tabs.Screen
                name="categorias"
                options={{
                    title: "Categorías",
                    href: { pathname: "/(usuario)/(tabs)/categorias", params: { id, nombre } },
                    tabBarIcon: ({ color, size }) => (<Ionicons name="apps-outline" color={"blue"} size={20} />),
                    headerShown: true
                }}
            /> */}
            <Tabs.Screen
                name="historial"
                options={{
                    title: "Historial",
                    href: { pathname: "/(usuario)/(tabs)/historial", params: { id, nombre } },
                    tabBarIcon: ({ color, size }) => (<Ionicons name="time-outline" color={"blue"} size={20} />),
                    headerShown: true
                }}
            />
            <Tabs.Screen
                name="perfil"
                options={{
                    title: "Perfil del usuario",
                    href: { pathname: "/(usuario)/(tabs)/perfil", params: { id, nombre } },
                    tabBarIcon: ({ color, size }) => (<Ionicons name="person-outline" color={"blue"} size={20} />),
                    headerShown: true
                }}
            />
        </Tabs>
    );
}
