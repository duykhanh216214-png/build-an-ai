import type { Game } from "../Core/Game";
import { mounts } from "./outlets";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
const caseGeo = new RoundedBoxGeometry(0.156, 0.151, 0.063, 3, 0.014);
export function Face({ on = false }: { on?: boolean }) {
  return (
    <>
      <mesh geometry={caseGeo} position-z={-0.041}>
        <meshStandardMaterial color="#ced3db" roughness={0.43} />
      </mesh>
      <mesh position-z={-0.012} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.054, 0.054, 0.009, 32]} />
        <meshStandardMaterial color="#263343" />
      </mesh>
      {[-1, 1].map((i) => (
        <group key={i}>
          <mesh position={[i * 0.018, 0.004, -0.006]}>
            <boxGeometry args={[0.009, 0.026, 0.006]} />
            <meshStandardMaterial color="#070d15" />
          </mesh>
          <mesh position={[i * 0.059, 0.056, -0.009]}>
            <sphereGeometry args={[0.004, 8, 6]} />
            <meshStandardMaterial color="#444b54" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, -0.061, -0.009]}>
        <boxGeometry args={[0.038, 0.006, 0.004]} />
        <meshBasicMaterial color={on ? "#75ffbd" : "#ffac39"} />
      </mesh>
    </>
  );
}
export function Sockets({ game: g }: { game: Game }) {
  const ws = g.data.workshop!;
  return (
    <>
      {mounts.map((m) => {
        const active = ws.extra?.includes(m.id),
          hover = g.hands.slot === m.id;
        if (!active && !g.hands.fitting) return null;
        return (
          <group key={m.id} position={m.at} rotation-y={m.yaw}>
            {active && (
              <>
                <mesh position-z={-0.098}>
                  <boxGeometry args={[0.18, 0.185, 0.065]} />
                  <meshStandardMaterial color="#222b39" metalness={0.48} />
                </mesh>
                {m.id === -6 && (
                  <group position-z={-0.115}>
                    <mesh position-y={-0.606}>
                      <boxGeometry args={[0.091, 1.38, 0.054]} />
                      <meshStandardMaterial color="#293341" metalness={0.48} />
                    </mesh>
                    <mesh position={[0, -0.615, 0.029]}>
                      <boxGeometry args={[0.019, 1.11, 0.004]} />
                      <meshStandardMaterial color="#ff9e37" />
                    </mesh>
                    <mesh position-y={-1.266}>
                      <boxGeometry args={[0.204, 0.045, 0.157]} />
                      <meshStandardMaterial color="#232833" />
                    </mesh>
                  </group>
                )}
                {ws.wires.some(
                  (w) =>
                    w.connected && w.port === m.id && w.sku.startsWith("ac"),
                ) && (
                  <mesh position-z={0.014}>
                    <boxGeometry args={[0.06, 0.056, 0.05]} />
                    <meshStandardMaterial color="#242830" />
                  </mesh>
                )}
              </>
            )}
            {active ? (
              <Face on={g.data.rooms.garage.breaker} />
            ) : (
              <mesh renderOrder={10}>
                <ringGeometry args={[0.085, 0.109, 40]} />
                <meshBasicMaterial
                  color={hover ? "#61ffc2" : "#ffa732"}
                  transparent
                  depthTest={false}
                />
              </mesh>
            )}
          </group>
        );
      })}
    </>
  );
}
