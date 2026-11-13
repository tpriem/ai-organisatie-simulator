import { ImageResponse } from "next/og";
import { Pictogram } from "@/lib/pictogram";

// Het pictogram voor wie de site op het beginscherm van een telefoon of tablet zet.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(<Pictogram maat={180} rond={false} />, { ...size });
}
