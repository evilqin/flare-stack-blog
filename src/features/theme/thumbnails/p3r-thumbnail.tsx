import { ThumbnailSketch, type SketchBlock } from "./thumbnail-sketch";

const BLOCKS: ReadonlyArray<SketchBlock> = [
  // Dark Hour hero: a wide banner with the wordmark block, then the bar.
  [0, 0, 160, 50, "banner", 0],
  [12, 9, 70, 5, "text", 2],
  [12, 17, 40, 3, "accent", 1],
  [12, 23, 54, 3, "text", 1.5],
  // The narrow left column and the wide reading column.
  [12, 42, 38, 50, "surface"],
  [23, 49, 16, 16, "accent", 8],
  [20, 69, 22, 2, "text", 1.5],
  [56, 42, 92, 24, "surface"],
  [62, 47, 46, 4, "text", 2],
  [62, 55, 66, 2, "text", 1.5],
  [56, 70, 92, 24, "surface"],
  [62, 75, 52, 4, "text", 2],
  [62, 83, 60, 2, "text", 1.5],
];

/** 「P3R」: a Dark Hour hero over the classic card columns. */
export function P3RThumbnail() {
  return <ThumbnailSketch blocks={BLOCKS} />;
}
