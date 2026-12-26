import { NotoSansMalayalam_400Regular, NotoSansMalayalam_700Bold, useFonts } from '@expo-google-fonts/noto-sans-malayalam';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SettingsProvider } from '@/lib/settings';
import { ML_FONT, useColors } from '@/lib/theme';

export default function RootLayout() {
  const c = useColors();
  const [loaded, error] = useFonts({ NotoSansMalayalam_400Regular, NotoSansMalayalam_700Bold });
  // If the font fails to load, carry on with the system Malayalam font.
  if (!loaded && !error) return null;
  return (
    <SettingsProvider>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.panel },
          headerTintColor: c.ink,
          contentStyle: { backgroundColor: c.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Back' }} />
        <Stack.Screen name="word/[text]" options={{ headerTitleStyle: { fontFamily: ML_FONT } }} />
      </Stack>
    </SettingsProvider>
  );
}
