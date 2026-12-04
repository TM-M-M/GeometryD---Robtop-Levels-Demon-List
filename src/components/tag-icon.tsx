import {
  Award,
  Brain,
  CircleHelp,
  Clock3,
  Clock6,
  Clock9,
  Crown,
  Eye,
  EyeOff,
  Gem,
  Hourglass,
  ImageOff,
  MousePointer,
  MousePointerClick,
  Rabbit,
  Shuffle,
  Smile,
  Star,
  Tag,
  ThumbsDown,
  ThumbsUp,
  Timer,
  TriangleAlert,
  Turtle,
  type LucideIcon,
} from "lucide-react";

// The symbol shown in front of each tag; a tag without one here gets the plain tag symbol.
const tagIcons: Record<string, LucideIcon> = {
  "fast paced": Rabbit,
  "slow paced": Turtle,
  "high cps": MousePointerClick,
  "low cps": MousePointer,
  memory: Brain,
  shorter: Timer,
  short: Clock3,
  "medium length": Clock6,
  long: Clock9,
  "xl+": Hourglass,
  "good gameplay": ThumbsUp,
  "bad gameplay": ThumbsDown,
  "hard to sightread": EyeOff,
  "easy to sightread": Eye,
  confusing: CircleHelp,
  "awkward gameplay": Shuffle,
  "easy level": Smile,
  "flash warning": TriangleAlert,
  "low quality": ImageOff,
  "high quality": Gem,
  "award winning": Award,
  featured: Star,
  "top level": Crown,
};

export function TagIcon({ name }: { name: string }) {
  const Icon = tagIcons[name.toLowerCase()] ?? Tag;
  return <Icon aria-hidden="true" />;
}
