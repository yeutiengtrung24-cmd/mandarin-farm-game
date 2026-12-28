import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

interface SpeakOptions {
  rate?: number;
}

interface UseSpeechReturn {
  speak: (text: string, options?: SpeakOptions) => void;
  stop: () => void;
  speakingText: string | null;
  supported: boolean;
}

export function useSpeech(): UseSpeechReturn {
  const supported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [speakingText, setSpeakingText] = useState<string | null>(null);

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeakingText(null);
  }, [supported]);

  const speak = useCallback(
    (text: string, options?: SpeakOptions) => {
      if (!text) return;
      if (!supported) {
        toast.error('Trình duyệt này chưa hỗ trợ đọc to. Bạn vẫn có thể học tiếp nhé.');
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'zh-CN';
        utterance.rate = options?.rate ?? 0.86;
        utterance.pitch = 1;
        const voices = window.speechSynthesis.getVoices();
        const zhVoice =
          voices.find((voice) => voice.lang === 'zh-CN') ??
          voices.find((voice) => voice.lang.startsWith('zh'));
        if (zhVoice) utterance.voice = zhVoice;
        utterance.onstart = () => setSpeakingText(text);
        utterance.onend = () => setSpeakingText(null);
        utterance.onerror = () => setSpeakingText(null);
        setSpeakingText(text);
        window.speechSynthesis.speak(utterance);
      } catch {
        setSpeakingText(null);
        toast.error('Không thể phát âm lúc này. Vui lòng thử lại.');
      }
    },
    [supported],
  );

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return { speak, stop, speakingText, supported };
}
