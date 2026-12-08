import Image from "next/image";

// Het logo van House of Digital. Op de lichte ondergrond de donkere versie; met `licht` de witte, voor
// op de donkere balk bovenaan.
export default function HodLogo({ className = "h-6", licht = false, priority = false }) {
  return <Image src={licht ? "/hod-logo-white.png" : "/hod-logo-dark.png"} alt="House of Digital" width={800} height={400} priority={priority} className={`${className} w-auto`} />;
}
