import type { SVGProps } from "react";

export type MBIconName =
  | "home" | "calendar" | "book-open" | "search" | "settings"
  | "check" | "check-circle" | "star" | "heart" | "trophy"
  | "lantern" | "moon" | "bamboo" | "flower-reward" | "hanzi"
  | "pinyin" | "microphone" | "headphones" | "flashcard" | "gift";

type Props = SVGProps<SVGSVGElement> & { name: MBIconName; size?: number };
const paths: Record<MBIconName, string> = {
  home: "M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z",
  calendar: "M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18",
  "book-open": "M12 7C10 5 7 4 3 5v14c4-1 7 0 9 2 2-2 5-3 9-2V5c-4-1-7 0-9 2Z M12 7v14",
  search: "M10.8 17.6a6.8 6.8 0 1 0 0-13.6 6.8 6.8 0 0 0 0 13.6ZM16 16l5 5",
  settings: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9 7 7m10 10 2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1",
  check: "m5 12 4 4L19 6", "check-circle": "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-13.5 0 3 3 6-6",
  star: "m12 2.5 2.9 6 6.6 1-4.8 4.7 1.1 6.6-5.8-3.1-5.8 3.1 1.1-6.6-4.8-4.7 6.6-1Z",
  heart: "M20.8 8.8c0 5-8.8 11-8.8 11s-8.8-6-8.8-11A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 8.8 2.8Z",
  trophy: "M8 4h8v5a4 4 0 0 1-8 0ZM8 6H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4M12 13v5m-4 3h8",
  lantern: "M12 2v3M7 5h10l2 4-2 10H7L5 9Z M7 9h10m-7 10v2m6-2v2",
  moon: "M20.5 14A8.5 8.5 0 0 1 10 3.5 8.5 8.5 0 1 0 20.5 14Z",
  bamboo: "M6 3v18m12-18v18M6 7h4m-4 6h4m-4 6h4m4-12h4m-4 6h4m-4 6h4",
  "flower-reward": "M12 3c3-4 7 0 5 4 5-1 7 4 2 6 3 4-1 8-5 5-2 5-7 3-6-2-5 1-7-4-2-6-3-4 1-8 5-5Z M12 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  hanzi: "M5 5h14M12 3v18M5 12h14M6 20l12-16", pinyin: "M4 18c2-8 4-12 8-12s6 4 8 12M7 14h10M5 21h14",
  microphone: "M9 3h6v12H9zM5 11v2a7 7 0 0 0 14 0v-2m-7 9v2m-4 0h8",
  headphones: "M3 13v-2a9 9 0 0 1 18 0v2M3 12h4v7H5a2 2 0 0 1-2-2Zm14 0h4v5a2 2 0 0 1-2 2h-2Z",
  flashcard: "M4 3h14v17H4zM8 7h6m-6 4h5M8 21h11a2 2 0 0 0 2-2V7",
  gift: "M3 9h18v12H3zM12 9v12M3 13h18M12 9H7a2.5 2.5 0 1 1 2.5-2.5C9.5 8 12 9 12 9Zm0 0h5a2.5 2.5 0 1 0-2.5-2.5C14.5 8 12 9 12 9Z"
};

export function MandarinBloomIcon({ name, size = 24, ...props }: Props) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none"
    stroke="currentColor" strokeWidth={1.7} strokeLinecap="round"
    strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>
    <path d={paths[name]} />
  </svg>;
}
