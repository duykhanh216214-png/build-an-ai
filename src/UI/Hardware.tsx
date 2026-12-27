import type { Goods as Part } from "../Shop/catalog";
export function Hardware({ part }: { part: Part }) {
  if (part.type === "Dây Garage")
    return (
      <svg
        viewBox="0 0 160 100"
        className="hardware"
        fill="none"
        stroke={part.color}
        strokeWidth="5"
      >
        {[0, 1, 2, 3].map((i) => (
          <ellipse key={i} cx="79" cy={43 + i * 6} rx="43" ry="24" />
        ))}
        <path d="M36 61Q38 88 10 65M121 43Q122 13 148 27" />
        <path strokeWidth="11" stroke="#8c9dae" d="M7 69l10 -12M144 33l8 -14" />
      </svg>
    );
  return (
    <img
      loading="lazy"
      className="hardware"
      src={"./catalog/" + part.id + ".webp"}
      alt=""
      draggable={false}
    />
  );
}
