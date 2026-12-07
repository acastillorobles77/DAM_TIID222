import { Tabs, useGlobalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function TabsLayoutSuperuser() {
    const { id } = useGlobalSearchParams();

    return (
        <Tabs>
            <Tabs.Screen
                name="inicio"
                options={{
                    title: "Inicio",
                    href: { pathname: "/(superusuario)/(tabs)/inicio", params: { id } },
                    tabBarIcon: ({ color, size }) => (<Ionicons name="home-outline" color={"blue"} size={25} />)
                }}
            />
            <Tabs.Screen
                name="administradores"
                options={{
                    title: "Administradores",
                    href: { pathname: "/(superusuario)/(tabs)/administradores", params: { id } },
                    tabBarIcon: ({ color, size }) => (<Ionicons name="shield-checkmark-outline" color={"blue"} size={25} />)
                }}
            />
        </Tabs>
    );
}