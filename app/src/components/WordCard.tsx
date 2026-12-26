import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Akshara, DescribedPart, Word } from '@/lib/malayalam';
import { hintOf, say, useSettings } from '@/lib/settings';
import { kindColor, syllableColor, useColors } from '@/lib/theme';
import { speak, useMalayalamVoice } from '@/lib/speech';
import { Ml, MixedText, Pill, SyllableText } from './ui';

export function WordCard({ word }: { word: Word }) {
  const c = useColors();
  const { lang } = useSettings();
  const voice = useMalayalamVoice();
  return (
    <View style={[s.word, { backgroundColor: c.panel, borderColor: c.line }]}>
      <View style={[s.head, { borderColor: c.line }]}>
        <SyllableText aksharas={word.aksharas} style={s.headGlyph} />
        <View style={{ flexShrink: 1 }}>
          <Text style={[s.headSay, { color: c.ink }]}>{say(lang, word)}</Text>
          <Text style={{ color: c.muted, fontSize: 13 }}>
            {lang === 'es' ? `Manglish ${word.casual} · ` : ''}ISO {word.iso} · IPA /{word.ipa}/
          </Text>
          {word.aksharas.length > 1 && <Ml style={{ color: c.muted, fontSize: 16 }}>{word.syllables}</Ml>}
        </View>
        <View style={s.actions}>
          <Pill label={voice ? '🔊 Listen' : '🔊 Hear it'} onPress={() => speak(word.text, voice)} />
        </View>
      </View>
      {word.aksharas.map((ak, i) => <AksharaView key={i} ak={ak} color={syllableColor(c, i)} />)}
    </View>
  );
}

function AksharaView({ ak, color }: { ak: Akshara; color: string }) {
  const c = useColors();
  const { lang } = useSettings();
  const [open, setOpen] = useState(lang === 'es');
  const hints = ak.described.filter((d) => hintOf(lang, d) && ['consonant', 'vowel', 'vsign', 'chillu'].includes(d.kind));
  const tips = lang === 'es' ? ak.tips.es : [];
  const label = (d: DescribedPart) => (lang === 'es' && d.es ? d.es : d.label);

  return (
    <View style={[s.ak, { borderColor: c.line }]}>
      <View style={s.akTop}>
        <Ml style={[s.akGlyph, { color }]}>{ak.text}</Ml>
        <View>
          <Text style={[s.akSay, { color: c.ink }]}>{say(lang, ak)}</Text>
          <Text style={{ color: c.muted, fontSize: 13 }}>ISO {ak.iso} · IPA /{ak.ipa}/</Text>
        </View>
      </View>

      {ak.steps.length > 1 && (
        <Text style={s.steps}>
          {ak.steps.map((st, i) => (
            <Text key={i}>
              {i > 0 && <Text style={{ color: c.muted, fontSize: 14 }}>{'  →  '}</Text>}
              <Ml style={{ fontSize: 22, color: i === ak.steps.length - 1 ? c.ink : c.muted }}>{st}</Ml>
            </Text>
          ))}
        </Text>
      )}

      <View style={s.parts}>
        {ak.described.map((d, i) => (
          <View key={i} style={s.partRow}>
            {i > 0 && <Text style={{ color: c.muted, marginHorizontal: 2 }}>+</Text>}
            <View style={[s.pt, { borderColor: c.line, borderLeftColor: kindColor(c, d.kind) }]}>
              <Ml style={s.ptGlyph}>{d.display || ' '}</Ml>
              <Text style={[s.ptLabel, { color: c.ink }]}>{d.label}</Text>
              <Text style={{ color: c.muted, fontSize: 11 }}>{d.role}</Text>
            </View>
          </View>
        ))}
      </View>

      {ak.notes.map((n, i) => (
        <MixedText key={i} text={'• ' + n} style={[s.note, { color: c.muted }]} />
      ))}

      {(hints.length > 0 || tips.length > 0) && (
        <View style={{ marginTop: 6 }}>
          <Pressable onPress={() => setOpen(!open)}>
            <Text style={{ color: c.accent, fontSize: 13 }}>
              {open ? '▾ ' : '▸ '}{lang === 'es' ? 'Cómo se pronuncia' : 'How to say the sounds'}
            </Text>
          </Pressable>
          {open && hints.map((d, i) => (
            <MixedText key={i} style={[s.note, { color: c.muted }]}
              text={`${d.display} ${label(d)} /${d.sound}/ — ${hintOf(lang, d)}`} />
          ))}
          {open && tips.map((t, i) => <MixedText key={'t' + i} style={[s.note, { color: c.muted }]} text={t} />)}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  word: { borderWidth: 1, borderRadius: 12, marginBottom: 16, overflow: 'hidden' },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14, padding: 14, borderBottomWidth: 1 },
  headGlyph: { fontSize: 38, lineHeight: 56 },
  headSay: { fontSize: 20, fontWeight: '700' },
  actions: { marginLeft: 'auto', flexDirection: 'row', gap: 6 },
  ak: { padding: 14, borderTopWidth: StyleSheet.hairlineWidth },
  akTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  akGlyph: { fontSize: 48, lineHeight: 70, minWidth: 64, textAlign: 'center' },
  akSay: { fontSize: 20, fontWeight: '700' },
  steps: { marginVertical: 6 },
  parts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4, marginVertical: 8 },
  partRow: { flexDirection: 'row', alignItems: 'center' },
  pt: { borderWidth: 1, borderLeftWidth: 4, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, minWidth: 64, alignItems: 'center' },
  ptGlyph: { fontSize: 26, lineHeight: 40 },
  ptLabel: { fontSize: 13, fontWeight: '600' },
  note: { fontSize: 13.5, lineHeight: 20, marginTop: 3 },
});
