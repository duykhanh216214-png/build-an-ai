export type Kind = "power" | "lan";
function lead(id: string, kind: Kind, length: number, price: number) {
  const power = kind === "power";
  return {
    id,
    kind,
    length,
    price,
    brand: "Aera",
    tier: 0 as const,
    type: "Dây Garage" as const,
    simulated: true,
    color: power ? "#ffac54" : "#48cfec",
    name: (power ? "Dây điện" : "Ethernet") + (length > 2 ? " dài" : " ngắn"),
    spec:
      length +
      " m · " +
      (power ? "IEC C13 → ổ nguồn" : "RJ45 → Router / Switch"),
  };
}
export const leads = [
  lead("ac2", "power", 2, 6),
  lead("ac12", "power", 12, 19),
  lead("lan2", "lan", 2, 4),
  lead("lan12", "lan", 12, 14),
];
export const cable = (sku: string) => leads.find((x) => x.id === sku);
