import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function TabsLayoutUsuario() {
    return (
        <Tabs>
            <Tabs.Screen
                name="inicio"
                options={{
                    title: "Inicio",
                    tabBarIcon: ({ color, size }) => (<Ionicons name="home-outline" color={"blue"} size={20} />),
                    headerShown: false
                }}
            />
            <Tabs.Screen
                name="categorias"
                options={{
                    title: "Categorías",
                    tabBarIcon: ({ color, size }) => (<Ionicons name="apps-outline" color={"blue"} size={20} />),
                    headerShown: false
                }}
            />
            <Tabs.Screen
                name="historial"
                options={{
                    title: "Historial",
                    tabBarIcon: ({ color, size }) => (<Ionicons name="time-outline" color={"blue"} size={20} />),
                    headerShown: false
                }}
            />
            <Tabs.Screen
                name="perfil"
                options={{
                    title: "Perfil",
                    tabBarIcon: ({ color, size }) => (<Ionicons name="person-outline" color={"blue"} size={20} />),
                    headerShown: false
                }}
            />
        </Tabs>
    );
}
