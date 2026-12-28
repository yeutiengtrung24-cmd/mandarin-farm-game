import React from 'react';
import { Volume2 } from 'lucide-react';
import { Button } from '@client/src/components/ui/button';
import { useSpeech } from '@client/src/hooks/useSpeech';
import { cn } from '@/lib/utils';

interface SpeakButtonProps {
  text: string;
  rate?: number;
  className?: string;
  label?: string;
}

export const SpeakButton: React.FC<SpeakButtonProps> = ({
  text,
  rate,
  className,
  label,
}) => {
  const { speak, speakingText } = useSpeech();
  const active = speakingText === text;

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label ?? `Nghe phát âm ${text}`}
      onClick={() => speak(text, { rate })}
      className={cn(
        'btn-soft-paper h-10 w-10 shrink-0',
        active && 'border-el-accent bg-el-accent-soft',
        className,
      )}
    >
      <Volume2 className={cn('h-4 w-4', active && 'animate-pulse-soft')} />
    </Button>
  );
};

export default SpeakButton;
