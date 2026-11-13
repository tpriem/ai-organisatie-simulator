// Alles achter de inlog: een eigen titel in het tabblad, en niet voor zoekmachines.
export const metadata = { title: "Adviseursomgeving", robots: { index: false, follow: false } };

export default function Layout({ children }) {
  return children;
}
