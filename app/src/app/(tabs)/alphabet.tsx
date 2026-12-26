import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ml, Pill, SectionTitle } from '@/components/ui';
import M from '@/lib/malayalam';
import { say, useSettings } from '@/lib/settings';
import { useColors } from '@/lib/theme';

// vowel signs and marks to combine with the selected consonant (ൗ is the modern au)
const COMBO_MARKS = ['', 'ാ', 'ി', 'ീ', 'ു', 'ൂ', 'ൃ', 'െ', 'േ', 'ൈ', 'ൊ', 'ോ', 'ൗ', 'ം', 'ഃ', '്'];
const GROUP_NAMES: Record<string, string> = {
  velar: 'Velar (back of mouth)', palatal: 'Palatal', retroflex: 'Retroflex (tongue curled back)',
  dental: 'Dental (tongue on teeth)', labial: 'Labial (lips)', approximant: 'Approximants',
  sibilant: 'Sibilants & h', dravidian: 'Dravidian specials', archaic: 'Archaic',
};

export default function Alphabet() {
  const c = useColors();
  const { lang, text, setText } = useSettings();
  const [selected, setSelected] = useState('ക');
  const add = (s: string) => setText(text + s);

  const groups = useMemo(() => {
    const g: Record<string, typeof M.CONSONANT_ROWS> = {};
    M.CONSONANT_ROWS.forEach((row) => { (g[row[5]] = g[row[5]] || []).push(row); });
    return g;
  }, []);

  const combos = COMBO_MARKS.map((m) => {
    const s = selected + m;
    const ak = (M.analyze(s).items[0] as { aksharas: { iso: string; casual: string; es: string }[] }).aksharas[0];
    return { s, iso: ak.iso, sub: say(lang, ak) };
  });

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={[s.bar, { backgroundColor: c.panel, borderColor: c.line }]}>
        <Ml style={{ fontSize: 22, flex: 1 }} >{text || ' '}</Ml>
        {!!text && <Pill label="⌫" onPress={() => setText(Array.from(text).slice(0, -1).join(''))} />}
        <Pill label="Explore →" onPress={() => router.navigate('/explore')} />
      </View>
      <ScrollView contentContainerStyle={s.page}>
        <Text style={{ color: c.muted, fontSize: 14 }}>
          Tap a vowel or sign to add it to your text. Tap a consonant to see it combined with every vowel.
        </Text>

        <SectionTitle>Vowels — letter, and its sign on {selected}</SectionTitle>
        <View style={s.grid}>
          {M.VOWEL_ROWS.map(([v, sign, iso]) => <Cell key={v} g={v} sub={selected + (sign || '')} label={iso} onPress={() => add(v)} />)}
        </View>

        {Object.entries(GROUP_NAMES).map(([g, name]) => (
          <View key={g}>
            <SectionTitle>{name}</SectionTitle>
            <View style={s.grid}>
              {groups[g].map(([ch, iso]) => (
                <Cell key={ch} g={ch} label={iso + 'a'} sel={ch === selected} onPress={() => setSelected(ch)} />
              ))}
            </View>
            {M.CONSONANTS[selected].group === g && (
              <View style={[s.combos, { backgroundColor: c.accentSoft, borderColor: c.accent }]}>
                <Text style={{ color: c.ink, marginBottom: 8 }}>
                  <Ml style={{ fontSize: 20 }}>{selected}</Ml> + vowels — tap one to add it
                </Text>
                <View style={s.grid}>
                  {combos.map((x) => <Cell key={x.s} g={x.s} label={x.iso} small={x.sub} onPress={() => add(x.s)} />)}
                </View>
              </View>
            )}
          </View>
        ))}

        <SectionTitle>Chillus (pure consonants)</SectionTitle>
        <View style={s.grid}>
          {Object.values(M.CHILLUS).map((ch) => <Cell key={ch.ch} g={ch.ch} sub={ch.base + '്'} label={ch.iso} onPress={() => add(ch.ch)} />)}
        </View>

        <SectionTitle>Other signs</SectionTitle>
        <View style={s.grid}>
          <Cell g="്" label="virama" onPress={() => add('്')} />
          {Object.entries(M.MODIFIERS).filter(([k]) => k !== 'ഀ').map(([k, m]) => (
            <Cell key={k} g={k} sub={m.iso} label={m.name} onPress={() => add(k)} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function Cell({ g, sub, label, small, sel, onPress }: { g: string; sub?: string; label: string; small?: string; sel?: boolean; onPress(): void }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [s.cell, {
        backgroundColor: sel ? c.accentSoft : c.panel,
        borderColor: sel || pressed ? c.accent : c.line,
      }]}
    >
      <Ml style={s.cellGlyph}>{g}</Ml>
      {!!sub && <Ml style={{ fontSize: 14, color: c.muted }}>{sub}</Ml>}
      <Text style={{ fontSize: 12, fontWeight: '600', color: c.ink, textAlign: 'center' }} numberOfLines={2}>{label}</Text>
      {!!small && <Text style={{ fontSize: 11, color: c.muted }}>{small}</Text>}
    </Pressable>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1 },
  page: { padding: 16, paddingBottom: 60, maxWidth: 1100, width: '100%', alignSelf: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cell: { width: 66, borderWidth: 1, borderRadius: 8, paddingVertical: 6, paddingHorizontal: 2, alignItems: 'center' },
  cellGlyph: { fontSize: 26, lineHeight: 40 },
  combos: { borderWidth: 1, borderRadius: 10, padding: 10, marginTop: 10 },
});
