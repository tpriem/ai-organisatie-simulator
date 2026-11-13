// Het pictogram van de site: drie oplopende staven op het verloop van violet naar cyaan, de kleuren van
// de knoppen. Eén tekening voor het tabblad (32 px) en voor het beginscherm van een telefoon (180 px).
export function Pictogram({ maat, rond = true }) {
  const staaf = (hoogte) => ({
    width: maat * 0.16,
    height: maat * hoogte,
    marginLeft: maat * 0.04,
    marginRight: maat * 0.04,
    borderRadius: maat * 0.05,
    backgroundColor: "#ffffff",
  });
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        paddingBottom: maat * 0.2,
        borderRadius: rond ? maat * 0.22 : 0,
        backgroundImage: "linear-gradient(135deg, #7b4feb, #3ed5ff)",
      }}
    >
      <div style={staaf(0.24)} />
      <div style={staaf(0.4)} />
      <div style={staaf(0.58)} />
    </div>
  );
}
