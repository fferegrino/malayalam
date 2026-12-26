import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { WordCard } from '@/components/WordCard';
import { Pill } from '@/components/ui';
import M, { type Word } from '@/lib/malayalam';
import { useSettings } from '@/lib/settings';
import { useColors } from '@/lib/theme';

// The explorer's syllable-by-syllable explanation for one word or phrase,
// opened from the dictionary.
export default function WordScreen() {
  const c = useColors();
  const { setText } = useSettings();
  const { text = '' } = useLocalSearchParams<{ text: string }>();
  const words = useMemo(() => M.analyze(text).items.filter((i): i is Word => i.type === 'word'), [text]);

  return (
    <>
      <Stack.Screen options={{ title: text }} />
      <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={s.page}>
        <View style={s.row}>
          <Pill label="Open in Explore" onPress={() => { setText(text); router.navigate('/explore'); }} />
        </View>
        {words.map((w, i) => <WordCard key={i + w.text} word={w} />)}
      </ScrollView>
    </>
  );
}

const s = StyleSheet.create({
  page: { padding: 16, paddingBottom: 60, maxWidth: 1100, width: '100%', alignSelf: 'center' },
  row: { flexDirection: 'row', marginBottom: 12 },
});
