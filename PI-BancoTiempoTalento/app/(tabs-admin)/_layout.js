import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function TabsLayoutAdmin() {
    return (
        <Tabs>
            <Tabs.Screen
                name="inicio"
                options={{
                    title: "Inicio",
                    tabBarIcon: ({ color, size }) => (<Ionicons name="home-outline" color={"blue"} size={25} />)
                }}
            />
        </Tabs>
    );
}