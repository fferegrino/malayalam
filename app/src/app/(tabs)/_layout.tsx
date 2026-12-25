import { Tabs } from 'expo-router';
import { Text, type ColorValue } from 'react-native';
import { useColors } from '@/lib/theme';

const icon = (glyph: string) => function TabIcon({ color }: { color: ColorValue }) {
  return <Text style={{ fontSize: 20, color }}>{glyph}</Text>;
};

export default function TabLayout() {
  const c = useColors();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { backgroundColor: c.panel, borderTopColor: c.line },
        headerStyle: { backgroundColor: c.panel },
        headerTintColor: c.ink,
        sceneStyle: { backgroundColor: c.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Explore', tabBarIcon: icon('🔍') }} />
      <Tabs.Screen name="dictionary" options={{ title: 'Dictionary', tabBarIcon: icon('📖') }} />
      <Tabs.Screen name="alphabet" options={{ title: 'Alphabet', tabBarIcon: icon('അ') }} />
      <Tabs.Screen name="write" options={{ title: 'Write', tabBarIcon: icon('✍️') }} />
    </Tabs>
  );
}
