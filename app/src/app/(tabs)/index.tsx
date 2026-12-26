import { router, useLocalSearchParams } from 'expo-router';
import { memo, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ml, Pill } from '@/components/ui';
import { useDictionary, type Entry } from '@/lib/dictionary';
import M from '@/lib/malayalam';
import { say, useSettings, type Lang } from '@/lib/settings';
import { useColors } from '@/lib/theme';

const SUGGESTIONS = ['water', 'house', 'mother', 'eat', 'happy', 'beautiful', 'thank', 'friend'];
const MATCH_LABEL: Record<Entry['match'], string> = { exact: '', prefix: '', synonym: 'related', phrase: 'phrase' };

export default function DictionaryScreen() {
  const c = useColors();
  const { lang } = useSettings();
  const { dict, error } = useDictionary();
  const params = useLocalSearchParams<{ q?: string }>();
  const [query, setQuery] = useState(params.q ?? '');  // /dictionary?q=water
  // A link to ?q= while the tab is already open replaces the search too.
  useEffect(() => { if (params.q != null) setQuery(params.q); }, [params.q]);
  const q = useDeferredValue(query);
  const results = useMemo(() => (dict && q.trim() ? dict.search(q, 40) : []), [dict, q]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={[s.top, { borderColor: c.line, backgroundColor: c.panel }]}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search an English word…"
          placeholderTextColor={c.muted}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          style={[s.input, { borderColor: c.line, backgroundColor: c.bg, color: c.ink }]}
        />
      </View>

      {!dict && !error && (
        <View style={s.center}><ActivityIndicator color={c.accent} /><Text style={{ color: c.muted, marginTop: 8 }}>Loading the dictionary…</Text></View>
      )}
      {error && <View style={s.center}><Text style={{ color: c.muted }}>The dictionary could not be loaded.</Text></View>}

      {dict && (
        <FlatList
          data={results}
          keyExtractor={(e) => String(e.id)}
          renderItem={({ item }) => <EntryCard entry={item} lang={lang} />}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={s.list}
          ListEmptyComponent={
            <View>
              {q.trim() ? (
                <Text style={{ color: c.muted, textAlign: 'center', padding: 24 }}>No entries for “{q.trim()}”.</Text>
              ) : (
                <>
                  <Text style={{ color: c.muted, marginBottom: 8 }}>
                    {dict.size.toLocaleString()} English words with their Malayalam equivalents. Tap a Malayalam word to see how it is written and pronounced.
                  </Text>
                  <View style={s.row}>
                    {SUGGESTIONS.map((w) => <Pill key={w} label={w} onPress={() => setQuery(w)} />)}
                  </View>
                </>
              )}
            </View>
          }
          ListFooterComponent={
            <Text style={[s.credit, { color: c.muted }]} onPress={() => Linking.openURL(dict.url)}>
              Dictionary: {dict.source} by E.K. Kurup, from Olam (olam.in), {dict.licence}. Lists are shortened.
            </Text>
          }
        />
      )}
    </View>
  );
}

const EntryCard = memo(function EntryCard({ entry, lang }: { entry: Entry; lang: Lang }) {
  const c = useColors();
  const tag = MATCH_LABEL[entry.match];
  return (
    <View style={[s.card, { backgroundColor: c.panel, borderColor: c.line }]}>
      <View style={s.headRow}>
        <Text style={[s.head, { color: c.ink }]}>{entry.head}</Text>
        {!!tag && <Text style={[s.tag, { color: c.muted, borderColor: c.line }]}>{tag}</Text>}
      </View>
      {entry.senses.map((sense, si) => (
        <View key={si} style={{ marginTop: 8 }}>
          <Text style={[s.pos, { color: c.accent }]}>{sense.pos}</Text>
          {sense.ml.map((group, gi) => (
            <View key={gi} style={{ marginTop: 4 }}>
              {sense.en[gi] && (
                <Text style={{ color: c.muted, fontSize: 13 }} numberOfLines={1}>{sense.en[gi].join(', ')}</Text>
              )}
              <View style={[s.row, { marginTop: 4 }]}>
                {group.map((w) => <MlWord key={w} word={w} lang={lang} />)}
              </View>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
});

// A Malayalam word with its pronunciation underneath; tapping it opens the
// syllable-by-syllable explanation.
function MlWord({ word, lang }: { word: string; lang: Lang }) {
  const c = useColors();
  const sound = useMemo(() => say(lang, M.analyze(word)).trim(), [word, lang]);
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/word/[text]', params: { text: word } })}
      style={({ pressed }) => [s.word, { borderColor: pressed ? c.accent : c.line, backgroundColor: c.bg }]}
    >
      <Ml style={{ fontSize: 19, lineHeight: 30 }}>{word}</Ml>
      <Text style={{ color: c.muted, fontSize: 12 }}>{sound}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  top: { padding: 12, borderBottomWidth: 1 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 17, maxWidth: 1100, width: '100%', alignSelf: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 12, paddingBottom: 40, maxWidth: 1100, width: '100%', alignSelf: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 12 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  head: { fontSize: 20, fontWeight: '700' },
  tag: { fontSize: 11, borderWidth: 1, borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1 },
  pos: { fontSize: 12, fontStyle: 'italic' },
  word: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, alignItems: 'center' },
  credit: { fontSize: 12, textAlign: 'center', marginTop: 12, textDecorationLine: 'underline' },
});
