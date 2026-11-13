import { ImageResponse } from "next/og";
import { Pictogram } from "@/lib/pictogram";

// Het pictogram in het browsertabblad.
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(<Pictogram maat={32} />, { ...size });
}
