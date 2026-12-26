import { useDeferredValue, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { WordCard } from '@/components/WordCard';
import { Panel, Pill, SyllableText } from '@/components/ui';
import M, { type Item, type Word } from '@/lib/malayalam';
import { useSettings } from '@/lib/settings';
import { speak, useMalayalamVoice } from '@/lib/speech';
import { ML_FONT, useColors } from '@/lib/theme';

const EXAMPLES = ['ക്ലിന്റ്', 'മലയാളം', 'നമസ്കാരം', 'എന്റെ പേര്', 'കേരളം', 'കോഴിക്കോട്', 'ടിക്കറ്റ്', 'ലക്ഷ്മി', 'ക്രിസ്മസ്', 'നന്ദി', 'സുഖമാണോ?'];

export default function Explore() {
  const c = useColors();
  const { lang, setLang, text, setText } = useSettings();
  const [latin, setLatin] = useState('');
  const voice = useMalayalamVoice();

  const deferred = useDeferredValue(text);
  const r = useMemo(() => M.analyze(deferred), [deferred]);
  const words = r.items.filter((i): i is Word => i.type === 'word');
  const showSummary = words.length > 1 || r.items.some((i) => i.type === 'digit');

  const input = [s.input, { borderColor: c.line, backgroundColor: c.panel, color: c.ink }];

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      <View style={s.row}>
        <Text style={{ color: c.muted, fontSize: 13 }}>Pronunciation guide:</Text>
        <Pill label="English" on={lang === 'en'} onPress={() => setLang('en')} />
        <Pill label="Español" on={lang === 'es'} onPress={() => setLang('es')} />
      </View>

      <Text style={[s.label, { color: c.muted }]}>No Malayalam keyboard? Type it in Manglish:</Text>
      <TextInput
        value={latin}
        onChangeText={(v) => { setLatin(v); setText(M.fromLatin(v)); }}
        placeholder="malayaaLam"
        placeholderTextColor={c.muted}
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        style={[input, { fontSize: 17 }]}
      />

      <TextInput
        value={text}
        onChangeText={(v) => { setLatin(''); setText(v); }}
        placeholder="ക്ലിന്റ്"
        placeholderTextColor={c.muted}
        multiline
        spellCheck={false}
        autoCorrect={false}
        accessibilityLabel="Malayalam text"
        style={[input, s.ml]}
      />

      <View style={[s.row, { marginBottom: 18 }]}>
        <Text style={{ color: c.muted, fontSize: 13 }}>Try:</Text>
        {EXAMPLES.map((w) => <Pill key={w} label={w} ml onPress={() => { setLatin(''); setText(w); }} />)}
      </View>

      {!words.length && (
        <Panel><Text style={{ color: c.muted, textAlign: 'center', padding: 20 }}>
          {text.trim() ? 'No Malayalam letters found.' : 'Type or paste some Malayalam above.'}
        </Text></Panel>
      )}

      {showSummary && (
        <Panel>
          <Text style={{ fontFamily: ML_FONT, fontSize: 22, color: c.ink }}>
            {trimItems(r.items).map((it, i) => it.type === 'word'
              ? <SyllableText key={i} aksharas={it.aksharas} />
              : <Text key={i}>{it.text}</Text>)}
          </Text>
          {lang === 'es' && <Row k="Suena como" v={r.es.trim()} />}
          <Row k="Casual" v={r.casual.trim()} />
          <Row k="ISO 15919" v={r.iso.trim()} />
          <Row k="IPA (approx.)" v={`/${r.ipa.trim()}/`} />
          <View style={{ flexDirection: 'row', marginTop: 8 }}>
            <Pill label={voice ? '🔊 Listen' : '🔊 Hear it'} onPress={() => speak(text.trim(), voice)} />
          </View>
        </Panel>
      )}

      {words.length > 0 && <Legend />}
      {words.map((w, i) => <WordCard key={i + w.text} word={w} />)}

      <Text style={[s.footer, { color: c.muted }]}>
        Transliteration follows ISO 15919. “Casual” is the informal Manglish spelling people use in chats.
        IPA is approximate: real pronunciation varies by region and speaker. This tool spells sounds; it does not translate meanings.
      </Text>
    </ScrollView>
  );
}

// Drop whitespace-only items at either end, like text.trim().
function trimItems(items: Item[]): Item[] {
  let a = 0, b = items.length;
  while (a < b && items[a].type === 'other' && !items[a].text.trim()) a++;
  while (b > a && items[b - 1].type === 'other' && !items[b - 1].text.trim()) b--;
  return items.slice(a, b);
}

function Row({ k, v }: { k: string; v: string }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', gap: 12, marginTop: 6 }}>
      <Text style={{ color: c.muted, fontSize: 13, width: 92 }}>{k}</Text>
      <Text style={{ color: c.ink, fontSize: 16, flex: 1 }}>{v}</Text>
    </View>
  );
}

function Legend() {
  const c = useColors();
  const { lang } = useSettings();
  const items: [string, string][] = [
    [c.consonant, 'letter (consonant / vowel)'], [c.vsign, 'vowel sign'], [c.virama, 'virama ്'],
    [c.chillu, 'chillu'], [c.mod, 'ം ഃ modifiers'],
  ];
  return (
    <View style={[s.row, { marginBottom: 12 }]}>
      {items.map(([color, label]) => (
        <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: color }} />
          <Text style={{ color: c.muted, fontSize: 13 }}>{label}</Text>
        </View>
      ))}
      <Text style={{ color: c.muted, fontSize: 13 }}>
        {lang === 'es'
          ? '“(u)” = la ŭ final muy corta. Vocales dobles (aa, ii, oo) = vocales largas; ṭ ḍ ṇ ḷ = lengua doblada hacia atrás.'
          : '“(u)” = the faint final ŭ.'}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  page: { padding: 16, paddingBottom: 60, maxWidth: 1100, width: '100%', alignSelf: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 },
  label: { fontSize: 13, marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 10 },
  ml: { fontFamily: ML_FONT, fontSize: 24, minHeight: 90, textAlignVertical: 'top' },
  footer: { fontSize: 13, lineHeight: 19, marginTop: 24 },
});
