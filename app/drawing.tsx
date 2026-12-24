import Image from "next/image";

// Each drawing is a 1199×836 PNG with wide white margins. These are the bounds of
// the ink, so the dog is the same size in all of them. Update if they're redrawn.
const SHEET = { width: 1199, height: 836 };
const TOP = 205;
const HEIGHT = 450;
const INK = {
  logo: { left: 327, width: 619 },
  meh: { left: 327, width: 804 },
  sad: { left: 327, width: 777 },
};

export type DrawingName = keyof typeof INK;

export function drawingImage(name: DrawingName, scale: number) {
  return { src: `/${name}.png`, width: Math.round(SHEET.width * scale), height: Math.round(SHEET.height * scale) };
}

export function Drawing({ name, scale }: { name: DrawingName; scale: number }) {
  const { left, width } = INK[name];
  return (
    // Multiply drops the white background on a colored page.
    <div className="relative overflow-hidden mix-blend-multiply" style={{ width: width * scale, height: HEIGHT * scale }}>
      <Image
        {...drawingImage(name, scale)}
        alt=""
        loading="eager"
        className="absolute max-w-none"
        style={{ left: -left * scale, top: -TOP * scale }}
      />
    </div>
  );
}
