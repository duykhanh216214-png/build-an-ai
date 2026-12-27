import type { Member, Pose } from "./protocol";

// Ordered WebSocket messages. A roster is sent before the first frame for that
// roster, including after join, leave or block. No UUIDs or profiles per tick.
// The stride is 20 bytes. World X/Z and yaw retain float precision. Jump height
// and speed are in millimetres (and mm/s), input ACKs are unsigned counters.
export const stride = 20;
export function pack(poses: Pose[]) {
  const out = new Uint8Array(poses.length * stride);
  const data = new DataView(out.buffer);
  for (let i = 0; i < poses.length; i++) {
    const p = poses[i],
      offset = i * stride;
    data.setFloat32(offset, p.x, true);
    data.setFloat32(offset + 4, p.z, true);
    data.setFloat32(offset + 8, p.yaw, true);
    data.setUint16(offset + 12, Math.round(p.y * 1000), true);
    data.setUint16(offset + 14, Math.round(p.speed * 1000), true);
    data.setUint32(offset + 16, p.seq, true);
  }
  return out;
}
export function unpack(frame: Uint8Array, members: Member[]): Pose[] {
  if (frame.byteLength !== members.length * stride) throw Error("Không khớp danh sách người chơi");
  const data = new DataView(frame.buffer, frame.byteOffset, frame.byteLength);
  return members.map(({ id }, i) => {
    const off = i * stride;
    return {
      id,
      x: data.getFloat32(off, true),
      z: data.getFloat32(off + 4, true),
      yaw: data.getFloat32(off + 8, true),
      y: data.getUint16(off + 12, true) / 1000,
      speed: data.getUint16(off + 14, true) / 1000,
      seq: data.getUint32(off + 16, true),
    };
  });
}
