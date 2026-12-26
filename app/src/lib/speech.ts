import * as Speech from 'expo-speech';
import { useEffect, useState } from 'react';
import { Linking } from 'react-native';

// Uses the device's own text-to-speech when it has a Malayalam voice
// (expo-speech wraps AVSpeechSynthesizer, Android TTS and Web Speech).
// Otherwise falls back to Google Translate, like the website.
export function useMalayalamVoice() {
  const [voice, setVoice] = useState<Speech.Voice | null>(null);
  useEffect(() => {
    Speech.getAvailableVoicesAsync()
      .then((vs) => setVoice(vs.find((v) => v.language?.toLowerCase().startsWith('ml')) ?? null))
      .catch(() => {});
  }, []);
  return voice;
}

export function speak(text: string, voice: Speech.Voice | null) {
  if (voice) {
    Speech.stop();
    Speech.speak(text, { language: voice.language, voice: voice.identifier, rate: 0.8 });
  } else {
    Linking.openURL('https://translate.google.com/?sl=ml&tl=en&op=translate&text=' + encodeURIComponent(text));
  }
}
