import { Sockets } from "./Sockets";
import { memo, useMemo, useLayoutEffect, useRef } from "react";
import { Curve, Vector3, InstancedMesh, Object3D, Color } from "three";
import {
  Cable,
  RotateCw,
  Move3d,
  Undo2,
  Unplug,
  X,
  Network,
  Zap,
  ShoppingCart,
  Focus,
} from "lucide-react";
import type { Game } from "../Core/Game";
import { BuilderTower } from "../Fleet/BuilderTower";
import { cable, leads, type Kind } from "./items";
import { portCount, network, blocked } from "../Infrastructure/room";
import { home } from "./geometry";
import { live } from "./system";
import {
  targets,
  inlet,
  outlet,
  portName,
  route,
  physical,
  support,
  type Wire,
  type Pose,
} from "./geometry";
import "./style.css";
const color = (k: Kind) => (k === "power" ? "#ff9524" : "#19d5fa");
const kinds: Kind[] = ["power", "lan"];
class Centreline extends Curve<Vector3> {
  constructor(public points: Vector3[]) {
    super();
  }
  getPoint(t: number, target = new Vector3()) {
    const n = t * (this.points.length - 1),
      i = Math.min(Math.floor(n), this.points.length - 2);
    return target.copy(this.points[i]).lerp(this.points[i + 1], n - i);
  }
  override getPointAt(t: number, target?: Vector3) {
    return this.getPoint(t, target);
  }
}
function Cord({
  points,
  tint,
  highlight = false,
}: {
  points: Vector3[];
  tint: string;
  highlight?: boolean;
}) {
  const path = useMemo(() => new Centreline(points), [points]);
  if (points.length < 2) return null;
  return (
    <mesh renderOrder={2}>
      <tubeGeometry
        args={[path, points.length - 1, highlight ? 0.015 : 0.009, 7, false]}
      />
      <meshStandardMaterial
        color={tint}
        roughness={0.54}
        emissive={tint}
        emissiveIntensity={highlight ? 0.65 : 0.12}
      />
    </mesh>
  );
}
const Link = memo(function Link({
  w,
  p,
  selected,
}: {
  w: Wire;
  p: Pose;
  selected: boolean;
}) {
  const k = cable(w.sku)!.kind;
  const points = useMemo(
    () => route(p, k, w.via, outlet(w.port, k)),
    [p, w, k],
  );
  return (
    <Cord
      points={points}
      tint={selected ? "#ffffff" : color(k)}
      highlight={selected}
    />
  );
});
type Socket = {
  at: Vector3;
  yaw: number;
  k: Kind;
  source: boolean;
  key: string;
};
function SocketBank({ sockets }: { sockets: Socket[] }) {
  const bodies = useRef<InstancedMesh>(null),
    caps = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const body = bodies.current!,
      cap = caps.current!,
      m = new Object3D();
    sockets.forEach(({ at, yaw, k, source }, i) => {
      m.position.copy(at);
      m.rotation.y = yaw;
      m.translateZ(source ? -0.04 : -0.026);
      m.scale.set(0.083, 0.049, source ? 0.106 : 0.071);
      m.updateMatrix();
      body.setMatrixAt(i, m.matrix);
      m.position.copy(at);
      m.position.y += 0.027;
      m.scale.set(0.059, 0.009, 0.037);
      m.updateMatrix();
      cap.setMatrixAt(i, m.matrix);
      cap.setColorAt(i, new Color(color(k)));
    });
    body.instanceMatrix.needsUpdate = cap.instanceMatrix.needsUpdate = true;
    if (cap.instanceColor) cap.instanceColor.needsUpdate = true;
    body.computeBoundingSphere();
    cap.computeBoundingSphere();
  }, [sockets]);
  return (
    <>
      <instancedMesh ref={bodies} args={[undefined, undefined, sockets.length]}>
        <boxGeometry />
        <meshStandardMaterial color="#222d3b" metalness={0.45} />
      </instancedMesh>
      <instancedMesh ref={caps} args={[undefined, undefined, sockets.length]}>
        <boxGeometry />
        <meshBasicMaterial />
      </instancedMesh>
    </>
  );
}
export function Cabling({ game: g }: { game: Game }) {
  const d = g.data,
    ws = d.workshop!,
    e = g.overview.editor,
    active = g.tab === "fleet" && e.active;
  const p = e.ghost,
    x = d.fleet.byId[d.fleet.activeId],
    tint = e.error ? "#ff4656" : "#41ffc0";
  const rack = active && p ? support(d, p.support) : undefined;
  const sockets = useMemo(() => {
    const list: Socket[] = [];
    for (const k of kinds) {
      for (const i of targets(d, k).filter((n) => k !== "power" || n > -4))
        list.push({
          at: outlet(i, k),
          yaw:
            i < 0
              ? -Math.PI / 2
              : i
                ? ((Math.floor((i - 1) / 12) % 2 ? -1 : 1) * Math.PI) / 2
                : 0,
          k,
          source: false,
          key: String(i),
        });
      for (const [id, q] of Object.entries(ws.places))
        if (q.state === "placed")
          list.push({ at: inlet(q, k), yaw: q.yaw, k, source: true, key: id });
    }
    return list;
  }, [ws.places, d.fleet.bays, d.rooms.garage.hub, ws.extra]);
  const kind = e.wire && cable(e.wire.sku)?.kind;
  const occupied = new Set(
    ws.wires
      .filter(
        (w) =>
          w.connected && w.id !== e.wire?.id && cable(w.sku)?.kind === kind,
      )
      .map((w) => w.port),
  );
  return (
    <>
      <Sockets game={g} />
      <SocketBank sockets={sockets} />
      {active &&
        sockets.map(
          ({ key, source, at, k }) =>
            k === kind &&
            (source
              ? e.mode === "start" && key === x?.id
              : e.mode === "route" && !occupied.has(Number(key))) && (
              <mesh
                key={key + k + source}
                position={[at.x, at.y + 0.046, at.z]}
                rotation-x={-Math.PI / 2}
                renderOrder={12}
              >
                <ringGeometry args={[0.058, 0.079, 32]} />
                <meshBasicMaterial
                  color={color(k)}
                  transparent
                  opacity={0.98}
                  depthTest={false}
                />
              </mesh>
            ),
        )}
      {ws.wires.map(
        (w) =>
          w.connected &&
          w.id !== g.hands.wire?.id &&
          (!active || w.id !== e.wire?.id) && (
            <Link
              key={w.id}
              w={w}
              p={ws.places[w.pc]}
              selected={active && w.id === e.selected}
            />
          ),
      )}
      {active && (
        <>
          {p && x && (
            <>
              {rack && p.support >= 0 && (
                <mesh
                  position={rack
                    .getCenter(new Vector3())
                    .add(new Vector3(0, 0.008, 0))}
                  rotation-x={-Math.PI / 2}
                >
                  <planeGeometry
                    args={[rack.max.x - rack.min.x, rack.max.z - rack.min.z]}
                  />
                  <meshBasicMaterial
                    color="#26e4ff"
                    transparent
                    opacity={0.26}
                  />
                </mesh>
              )}
              <group position={[p.x, p.y + 0.012, p.z]} rotation-y={p.yaw}>
                <mesh renderOrder={10}>
                  <boxGeometry args={[0.664, 0.01, 0.36]} />
                  <meshBasicMaterial
                    color={tint}
                    transparent
                    opacity={0.52}
                    depthTest={false}
                  />
                </mesh>
                <mesh position-y={0.32} renderOrder={11}>
                  <boxGeometry args={[0.665, 0.637, 0.362]} />
                  <meshBasicMaterial
                    color={tint}
                    transparent
                    opacity={0.18}
                    depthTest={false}
                  />
                </mesh>
                <mesh position-z={0.22} rotation-x={-Math.PI / 2}>
                  <circleGeometry args={[0.05, 3]} />
                  <meshBasicMaterial color={tint} />
                </mesh>
              </group>
              {d.pc.mounted.frame && (
                <group position-y={0.038}>
                  <BuilderTower desk={x} game={g} bay={physical(p)} pc={d.pc} />
                </group>
              )}
            </>
          )}
          {e.wire && (
            <>
              <Cord
                points={e.preview}
                tint={e.error ? tint : color(cable(e.wire.sku)!.kind)}
                highlight
              />
              {e.wire.via.map((v, i) => (
                <mesh key={i} position={v}>
                  <sphereGeometry args={[0.035, 10, 8]} />
                  <meshBasicMaterial color="white" />
                </mesh>
              ))}
            </>
          )}
        </>
      )}
    </>
  );
}
export function BuildPanel({ game: g }: { game: Game }) {
  const d = g.data,
    r = d.rooms.garage,
    ws = d.workshop!,
    id = d.fleet.activeId,
    x = d.fleet.byId[id],
    e = g.overview.editor;
  const selected = ws.wires.find((w) => w.id === e.selected),
    w = e.wire ?? selected,
    l = w && cable(w.sku),
    moving = e.mode === "move";
  const change = (fn: () => void) => () => {
    fn();
    g.refresh();
  };
  const update = (fn: () => void) => {
    fn();
    e.calculate(g);
    g.refresh();
  };
  const connections = kinds
    .map((k) => live(d, id, k))
    .filter((a): a is Wire => !!a);
  const floor = (n: number) =>
    n < 0 ? "Sàn" : n === 0 ? "Bàn làm việc" : "Kệ " + (n + 1);
  return (
    <div className="build20">
      <aside>
        <header>
          <strong>Bố trí Garage</strong>
          <button aria-label="Về quản lý" onClick={change(() => e.close(g))}>
            <X />
          </button>
        </header>
        {x && (
          <>
            <div className="line20">
              <strong>{x.name}</strong>
              <button
                title="Đưa máy vào giữa"
                onClick={change(() => e.home(g))}
              >
                <Focus />
              </button>
            </div>
            <div className="line20">
              <span>
                <Zap />
                {blocked(r, id) || "Có điện"}
              </span>
              <span>
                <Network />
                {network(r, 0, id).internet ? "Đã nối" : "Mất mạng"}
              </span>
            </div>
          </>
        )}
        {e.mode === "select" && (
          <>
            {x ? (
              <>
                <button
                  className="primary20"
                  onClick={change(() => e.carry(g))}
                >
                  <Move3d />
                  Cầm PC
                </button>
                <small>
                  {floor(ws.places[id].support)} ·{" "}
                  {Math.round((ws.places[id].yaw * 180) / Math.PI)}°
                </small>
                <h4>Kết nối · {connections.length}/2</h4>
                {connections.map((a) => {
                  const t = cable(a.sku)!;
                  return (
                    <button
                      key={a.id}
                      className="wire20"
                      aria-pressed={selected === a}
                      onClick={change(() => e.choose(g, a))}
                    >
                      <Cable color={color(t.kind)} />
                      <span>
                        #{a.id} · {portName(a.port, t.kind)}
                        <small>
                          {t.name} · {a.length.toFixed(2)} / {t.length} m
                        </small>
                      </span>
                    </button>
                  );
                })}
                {selected && (
                  <div className="line20">
                    <button onClick={change(() => e.revise(g, selected))}>
                      Sửa tuyến
                    </button>
                    <button onClick={change(() => e.remove(g, selected))}>
                      <Unplug />
                      Tháo dây
                    </button>
                  </div>
                )}
                <h4>
                  Kho dây · {r.cables.length}/{portCount(r)} LAN
                </h4>
                {leads.map((t) => (
                  <button
                    key={t.id}
                    className="wire20"
                    disabled={!d.stock[t.id]}
                    onClick={change(() => e.take(g, t.id))}
                  >
                    <Cable color={color(t.kind)} />
                    {t.name} · {t.length} m<b>×{d.stock[t.id] ?? 0}</b>
                  </button>
                ))}
                <button onClick={() => g.show("shop")}>
                  <ShoppingCart />
                  Mua dây
                </button>
              </>
            ) : (
              <p>Tạo PC trước khi bố trí.</p>
            )}
          </>
        )}
        {e.mode === "confirm" && (
          <>
            <p>
              Cầm máy sẽ tháo{" "}
              {connections
                .map((a) => cable(a.sku)!.name + " #" + a.id)
                .join(", ")}{" "}
              và trả dây về kho. Máy mất điện sẽ tắt. Khi hủy, bạn cần tự nối
              lại dây.
            </p>
            <button className="primary20" onClick={change(() => e.raise(g))}>
              Tháo dây và cầm
            </button>
          </>
        )}
        {moving && (
          <>
            <h4>Mặt đỡ</h4>
            <select
              aria-label="Mặt đỡ"
              value={e.support}
              onChange={(ev) =>
                update(() => {
                  e.support = +ev.target.value;
                  const b = support(d, e.support);
                  if (e.support >= 0) {
                    b.getCenter(e.target);
                    e.target.y = 0;
                    e.pointer.copy(e.target);
                    if (e.support > 0) e.yaw = home(e.support).yaw;
                  }
                })
              }
            >
              {Array.from({ length: d.fleet.bays + 1 }, (_, n) => (
                <option key={n} value={n - 1}>
                  {floor(n - 1)}
                </option>
              ))}
            </select>
            <button onClick={change(() => e.rotate(g))}>
              <RotateCw />
              Xoay 15° · R
            </button>
            <small>
              {e.ghost &&
                [e.ghost.x, e.ghost.y, e.ghost.z]
                  .map((n) => n.toFixed(2))
                  .join("  /  ")}{" "}
              m
            </small>
            <p>Di chuột để đặt. Nhấp trái hoặc Enter để xác nhận.</p>
          </>
        )}
        {e.wire && l && (
          <>
            <h4>
              {l.name} #{e.wire.id}
            </h4>
            <strong>
              {e.length.toFixed(2)} / {l.length} m
            </strong>
            <progress max={l.length} value={e.length} />
            <small>
              {l.length >= e.length ? "Còn" : "Thiếu"}{" "}
              {Math.abs(l.length - e.length).toFixed(2)} m
            </small>
            <p>
              {e.mode === "start"
                ? "Nhấp cổng sáng trên PC"
                : e.edit >= 0
                  ? "Nhấp vị trí mới cho điểm rẽ"
                  : e.mode === "route"
                    ? "Nhấp để thêm điểm rẽ hoặc chọn cổng sáng."
                    : portName(e.wire.port, l.kind)}
            </p>
            {e.mode !== "start" && (
              <>
                <button
                  onClick={change(() => {
                    e.target.set(3.37, 0, 2.62);
                    e.zoom = 36;
                  })}
                >
                  Tới tủ điện và mạng
                </button>
                <label>
                  Cao độ · {e.height.toFixed(2)} m
                  <input
                    aria-label="Cao độ"
                    type="range"
                    min=".018"
                    max="2.96"
                    step=".01"
                    value={e.height}
                    onChange={(ev) => {
                      e.height = +ev.target.value;
                      g.refresh();
                    }}
                  />
                </label>
                <button onClick={change(() => (e.height = 0.018))}>
                  Đi sát sàn
                </button>
                {e.wire.via.map((_, i) => (
                  <div className="line20" key={i}>
                    <button onClick={change(() => (e.edit = i))}>
                      Dời điểm {i + 1}
                    </button>
                    <button
                      onClick={() =>
                        update(() => {
                          e.edit = -1;
                          e.wire!.via.splice(i, 1);
                        })
                      }
                    >
                      Xóa
                    </button>
                  </div>
                ))}
                {e.mode === "end" && (
                  <>
                    <button
                      onClick={change(() => {
                        e.wire!.port = -1;
                        e.mode = "route";
                        e.edit = -1;
                      })}
                    >
                      Kéo tiếp / đổi cổng
                    </button>
                    <button
                      className="primary20"
                      disabled={!!e.error || e.edit >= 0}
                      onClick={change(() => e.confirm(g))}
                    >
                      Xác nhận nối
                    </button>
                  </>
                )}
              </>
            )}
          </>
        )}
        {e.mode !== "select" && (
          <button onClick={change(() => e.cancel(g))}>
            <Undo2 />
            Hủy · Esc
          </button>
        )}
      </aside>
      <footer className={e.error || e.msg ? "invalid20" : ""}>
        {e.msg ||
          e.error ||
          (moving
            ? "Có thể đặt"
            : e.mode === "start"
              ? l?.kind === "power"
                ? "Nguồn · cam"
                : "RJ45 · xanh"
              : e.mode === "route"
                ? "Chọn điểm rẽ hoặc ổ đích"
                : "Chọn PC hoặc dây")}
        <small>Kéo chuột phải để di chuyển · Cuộn để zoom</small>
      </footer>
    </div>
  );
}
