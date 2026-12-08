import AppKop from "@/components/AppKop";

// Alles achter de inlog: een eigen titel in het tabblad, niet voor zoekmachines, en op elk scherm
// dezelfde balk bovenaan.
export const metadata = { title: "Adviseursomgeving", robots: { index: false, follow: false } };

export default function Layout({ children }) {
  return (
    <>
      <AppKop />
      {children}
    </>
  );
}
