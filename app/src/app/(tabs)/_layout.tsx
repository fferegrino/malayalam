import { router, Tabs } from 'expo-router';
import { type FC, useEffect } from 'react';
import { type ColorValue, Platform, Settings } from 'react-native';
import type { SvgProps } from 'react-native-svg';
import { useColors } from '@/lib/theme';
import Alphabet from '../../../assets/tab-icons/alphabet.svg';
import AlphabetFilled from '../../../assets/tab-icons/alphabet-filled.svg';
import Dictionary from '../../../assets/tab-icons/dictionary.svg';
import DictionaryFilled from '../../../assets/tab-icons/dictionary-filled.svg';
import Explain from '../../../assets/tab-icons/explain.svg';
import ExplainFilled from '../../../assets/tab-icons/explain-filled.svg';

// Each tab has an outline icon and a filled one for when it is selected. The
// SVGs draw in currentColor, which is set to the tab bar's tint here.
const icon = (Outline: FC<SvgProps>, Filled: FC<SvgProps>) =>
  function TabIcon({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) {
    const Icon = focused ? Filled : Outline;
    return <Icon width={size} height={size} color={color as string} />;
  };

// App Store screenshots: `xcrun simctl launch <device> feregrino.no.malayalam -route /alphabet`
// opens that route. Launch arguments land in NSUserDefaults, which Settings reads.
// Deep links can't be used for this, since iOS asks "Open in…?" first.
function useLaunchRoute() {
  useEffect(() => {
    const route = Platform.OS === 'ios' ? Settings.get('route') : undefined;
    if (typeof route === 'string' && route.startsWith('/')) setTimeout(() => router.navigate(route as never), 0);
  }, []);
}

export default function TabLayout() {
  const c = useColors();
  useLaunchRoute();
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
      <Tabs.Screen name="index" options={{ title: 'Dictionary', tabBarIcon: icon(Dictionary, DictionaryFilled) }} />
      <Tabs.Screen name="explain" options={{ title: 'Explain', tabBarIcon: icon(Explain, ExplainFilled) }} />
      <Tabs.Screen name="alphabet" options={{ title: 'Alphabet', tabBarIcon: icon(Alphabet, AlphabetFilled) }} />
    </Tabs>
  );
}
