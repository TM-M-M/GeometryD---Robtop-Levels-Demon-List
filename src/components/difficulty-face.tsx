import auto from "@/assets/difficulties/auto.png.asset.json";
import easy from "@/assets/difficulties/easy.png.asset.json";
import hard from "@/assets/difficulties/hard.png.asset.json";
import harder from "@/assets/difficulties/harder.png.asset.json";
import insane from "@/assets/difficulties/insane.png.asset.json";
import normal from "@/assets/difficulties/normal.png.asset.json";
import demonEasy from "@/assets/difficulties/demon-easy.png.asset.json";
import demonExtreme from "@/assets/difficulties/demon-extreme.png.asset.json";
import demonHard from "@/assets/difficulties/demon-hard.png.asset.json";
import demonInsane from "@/assets/difficulties/demon-insane.png.asset.json";
import demonMedium from "@/assets/difficulties/demon-medium.png.asset.json";
import type { Difficulty } from "@/lib/content";

const difficultyFaces: Record<Difficulty, string> = {
  Auto: auto.url,
  Easy: easy.url,
  Normal: normal.url,
  Hard: hard.url,
  Harder: harder.url,
  Insane: insane.url,
  "Easy Demon": demonEasy.url,
  "Medium Demon": demonMedium.url,
  "Hard Demon": demonHard.url,
  "Insane Demon": demonInsane.url,
  "Extreme Demon": demonExtreme.url,
};

export function DifficultyFace({ difficulty }: { difficulty: Difficulty }) {
  return (
    <img
      className="difficulty-face"
      src={difficultyFaces[difficulty]}
      alt={difficulty}
      title={difficulty}
    />
  );
}
