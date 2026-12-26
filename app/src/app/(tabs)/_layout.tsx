import { Tabs } from 'expo-router';
import type { FC } from 'react';
import type { ColorValue } from 'react-native';
import type { SvgProps } from 'react-native-svg';
import { useColors } from '@/lib/theme';
import Alphabet from '../../../assets/tab-icons/alphabet.svg';
import AlphabetFilled from '../../../assets/tab-icons/alphabet-filled.svg';
import Dictionary from '../../../assets/tab-icons/dictionary.svg';
import DictionaryFilled from '../../../assets/tab-icons/dictionary-filled.svg';
import Explore from '../../../assets/tab-icons/explore.svg';
import ExploreFilled from '../../../assets/tab-icons/explore-filled.svg';

// Each tab has an outline icon and a filled one for when it is selected. The
// SVGs draw in currentColor, which is set to the tab bar's tint here.
const icon = (Outline: FC<SvgProps>, Filled: FC<SvgProps>) =>
  function TabIcon({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) {
    const Icon = focused ? Filled : Outline;
    return <Icon width={size} height={size} color={color as string} />;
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
      <Tabs.Screen name="index" options={{ title: 'Dictionary', tabBarIcon: icon(Dictionary, DictionaryFilled) }} />
      <Tabs.Screen name="explore" options={{ title: 'Explore', tabBarIcon: icon(Explore, ExploreFilled) }} />
      <Tabs.Screen name="alphabet" options={{ title: 'Alphabet', tabBarIcon: icon(Alphabet, AlphabetFilled) }} />
    </Tabs>
  );
}
