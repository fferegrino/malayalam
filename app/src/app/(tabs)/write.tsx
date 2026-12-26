import { StyleSheet, Text, View } from 'react-native';
import { Panel } from '@/components/ui';
import { useColors } from '@/lib/theme';

// Placeholder: the handwriting pad (write.html) is the next port. It needs a
// drawing surface (react-native-skia) and pen input (react-native-gesture-handler).
export default function Write() {
  const c = useColors();
  return (
    <View style={[s.page, { backgroundColor: c.bg }]}>
      <Panel>
        <Text style={{ color: c.ink, fontSize: 17, fontWeight: '600', marginBottom: 6 }}>Writing practice is coming</Text>
        <Text style={{ color: c.muted, fontSize: 14, lineHeight: 20 }}>
          The trace / copy / recall pad from the website will be ported here, with stylus and Apple Pencil support.
        </Text>
      </Panel>
    </View>
  );
}

const s = StyleSheet.create({ page: { flex: 1, padding: 16 } });
