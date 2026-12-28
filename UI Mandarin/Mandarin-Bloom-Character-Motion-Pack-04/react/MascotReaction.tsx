import { MotionPreset, type MandarinBloomMotion } from "./MotionPreset";

type Reaction = "success" | "retry" | "streak" | "welcome" | "celebrate";

const reactions: Record<Reaction, { src: string; motion: MandarinBloomMotion; alt: string }> = {
  success: { src: "/assets/mandarin-bloom/stickers/mb-mascot-correct.svg", motion: "bounce", alt: "Mascot celebrates a correct answer" },
  retry: { src: "/assets/mandarin-bloom/stickers/mb-mascot-wrong.svg", motion: "wiggle", alt: "Mascot encourages another try" },
  streak: { src: "/assets/mandarin-bloom/stickers/mb-mascot-streak.svg", motion: "glow", alt: "Mascot celebrates a study streak" },
  welcome: { src: "/assets/mandarin-bloom/stickers/mb-mascot-welcome.svg", motion: "wave", alt: "Mascot welcomes the learner" },
  celebrate: { src: "/assets/mandarin-bloom/stickers/mb-mascot-celebrate.svg", motion: "tada", alt: "Mascot celebrates" },
};

export function MascotReaction({ reaction, size = 112 }: { reaction: Reaction; size?: number }) {
  const item = reactions[reaction];
  return (
    <MotionPreset motion={item.motion} aria-live="polite">
      <img src={item.src} width={size} height={size} alt={item.alt} loading="lazy" />
    </MotionPreset>
  );
}
