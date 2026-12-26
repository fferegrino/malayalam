import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { ML_FONT, syllableColor, useColors } from '@/lib/theme';

const ML_RUN = /([ഀ-ൿ◌‌‍]+)/;

// Text in the Malayalam font.
export function Ml({ style, children }: { style?: StyleProp<TextStyle>; children: ReactNode }) {
  const c = useColors();
  return <Text style={[{ fontFamily: ML_FONT, color: c.ink }, style]}>{children}</Text>;
}

// A word with each syllable (akshara) in its own colour, cycling through the palette.
export function SyllableText({ aksharas, style }: { aksharas: { text: string }[]; style?: StyleProp<TextStyle> }) {
  const c = useColors();
  return (
    <Ml style={style}>
      {aksharas.map((ak, i) => <Text key={i} style={{ color: syllableColor(c, i) }}>{ak.text}</Text>)}
    </Ml>
  );
}

// Explanatory text with Malayalam runs switched to the Malayalam font (index.html mlWrap).
export function MixedText({ text, style, mlStyle }: { text: string; style?: StyleProp<TextStyle>; mlStyle?: StyleProp<TextStyle> }) {
  const c = useColors();
  return (
    <Text style={style}>
      {text.split(ML_RUN).map((s, i) =>
        i % 2 ? <Text key={i} style={[{ fontFamily: ML_FONT, color: c.ink, fontSize: 16 }, mlStyle]}>{s}</Text> : s,
      )}
    </Text>
  );
}

export function Pill({ label, onPress, on, ml, style }: { label: string; onPress(): void; on?: boolean; ml?: boolean; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        s.pill,
        { borderColor: on || pressed ? c.accent : c.line, backgroundColor: on ? c.accent : c.panel },
        style,
      ]}
    >
      <Text style={[{ color: on ? '#fff' : c.ink, fontSize: ml ? 17 : 14 }, ml && { fontFamily: ML_FONT }]}>{label}</Text>
    </Pressable>
  );
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return <View style={[s.panel, { backgroundColor: c.panel, borderColor: c.line }, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  const c = useColors();
  return <Text style={[s.title, { color: c.muted }]}>{children}</Text>;
}

const s = StyleSheet.create({
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  panel: { borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 14 },
  title: { fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 14, marginBottom: 6 },
});
