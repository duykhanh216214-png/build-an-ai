import type { GameDataService } from "../Online/GameDataService";
import type { Intent } from "../Online/protocol";
import { Peers, Explorer, LocalAvatar } from "../Online/scene";
import { epochs } from "../AI/training";
import { cycles } from "../Companion/statistics";
import { ready as canEvolve } from "../Companion/generation";
import { profile } from "../Fleet/model";
import { preference } from "../Data/preferences";
import { AudioManager } from "../Audio/manager";
import { Hands } from "../Workshop/hands";
import { Carry } from "../Workshop/Carry";
import { restoreWorkshop } from "../Workshop/system";
import { bounds } from "../Workshop/geometry";
import { Cabling, BuildPanel } from "../Workshop/View";
import { reconcile } from "../Business/contracts";
import { Resolution } from "./resolution";
import { Studio } from "../Camera/studio";
import { StudioLights } from "../Assembly/StudioLights";
import { settle } from "../Companion/manager";
import { Overview } from "../Fleet/orbit";
import { Racks } from "../Fleet/Racks";
import { FleetPanel } from "../Fleet/Panel";
import { operate } from "../Fleet/actions";
import { current, selected, at, choose } from "../Fleet/model";
import { Terminals } from "../Fleet/runtime";
import { rackCollisions } from "../Fleet/layout";
import { Monitor } from "../Power/Monitor";
import { useState, useMemo, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Vector3, PCFShadowMap, PerspectiveCamera } from "three";
import { Movement } from "../Player/movement";
import { FirstPerson } from "../Camera/firstPerson";
import { InteractionManager } from "../Interaction/manager";
import { Garage, Delivery } from "../Environment/Garage";
import { Hud } from "../UI/Hud";
import { initial, load, save } from "../Data/game";
import { drop } from "../Environment/layout";
import { checkout, collect, ready, tick } from "../Shop/orders";
import { count, type Items } from "../Shop/catalog";
import { Bench } from "../Assembly/bench";
import { Workbench } from "../Assembly/Workbench";
import { Market } from "../UI/Market";
import { Infrastructure, Indicator } from "../Infrastructure/Panel";
export type Tab = "fleet" | "infrastructure" | "shop" | "inventory" | "orders";

function create(refresh: () => void, online?: GameDataService) {
  if (!online && import.meta.env.MODE !== "legacy-test") throw Error("Online session required");
  const file = online?.state ?? load(),
    loaded = file.workshop ? file : restoreWorkshop(file),
    restored = online ? loaded : settle(loaded, Date.now());
  const offline = Math.round((restored.cash - loaded.cash) * 100) / 100;
  let last = loaded;
  const terminals = new Terminals(),
    studio = new Studio();
  function theme() {
    const x = selected(game.data);
    if (x) {
      studio.graphite = x.graphite ?? studio.graphite;
      studio.rgb = x.rgb ?? studio.rgb;
    }
  }
  const start = online?.latest.get(online.profile.id);
  const game = {
    online,
    buying: false,
    submit(action: Intent, done?: () => void, failed?: (msg: string) => void): Promise<boolean> {
      if (!online) return Promise.resolve(false);
      return online.command(
        action,
        () => {
          done?.();
          game.refresh();
        },
        (msg) => {
          game.overview.message = msg;
          game.bench.error = msg;
          game.supply.message = msg;
          game.supply.failed = true;
          failed?.(msg);
          game.refresh();
        },
      );
    },
    position: start ? new Vector3(start.x, 0, start.z) : new Vector3(0, 0, 2.32),
    view: new FirstPerson(),
    movement: new Movement(),
    bench: new Bench(),
    studio,
    overview: new Overview(),
    hands: new Hands(),
    audio: new AudioManager(),
    terminals,
    catalogView: new Studio(),
    get supply() {
      return terminals.at(current(game.data)).supply;
    },
    get os() {
      return terminals.at(current(game.data)).os;
    },
    get personal() {
      return terminals.at(current(game.data)).personal;
    },
    manager: new InteractionManager(),
    keys: new Set<string>(),
    elapsed: (restored.minutes - initial.minutes) * 6,
    data: restored,
    tab: null as Tab | null,
    cart: {} as Items,
    notice: offline > 0 ? "Thu nhập ngoại tuyến +$" + offline.toFixed(2) : "",
    noticeUntil: Date.now() + 6500,
    saveFailed: false,
    get delivered() {
      return online?.visiting ? online.delivered : game.data.orders.some(ready);
    },
    notify(message: string) {
      game.audio.play(
        /không đủ tiền|thiếu tiền/i.test(message) ? "poor" : "notice",
        undefined,
        0.26,
      );
      game.notice = message;
      game.noticeUntil = Date.now() + 3600;
    },
    command(cmd: Parameters<typeof operate>[1]): boolean | Promise<boolean> {
      if (online)
        return game.submit({ kind: "fleet", cmd }, () => {
          game.overview.message = "";
          if (cmd.type === "sell") game.audio.play("cash");
        });
      const result = operate(game.data, cmd);
      game.data = result.data;
      if (result.error) game.audio.play(/tiền/.test(result.error) ? "poor" : "error");
      else if (cmd.type === "sell") game.audio.play("cash");
      game.overview.message = result.error;
      game.os.revision++;
      game.refresh();
      return !result.error;
    },
    desktop() {
      if (game.os.volume(game)?.percent !== 100) return;
      game.keys.clear();
      game.movement.stop();
      game.studio.close();
      game.bench.reset();
      game.view.setFocus("desk");
      game.supply.reset();
      game.supply.panel = true;
      game.view.monitor = true;
      game.os.bios = false;
      game.os.windows.home();
      game.os.revision++;
      game.tab = null;

      if (document.pointerLockElement === game.canvas) document.exitPointerLock?.();
      game.refresh();
    },
    builder(monitor = false) {
      if (!selected(game.data)) {
        game.show("fleet");
        return;
      }
      game.keys.clear();
      game.movement.stop();
      game.view.setFocus("desk");
      game.studio.close();
      game.bench.reset();
      game.supply.reset();
      game.tab = null;

      if (monitor) {
        game.supply.panel = true;
        game.view.monitor = game.data.pc.boot.stage !== "off";
      }
      if (document.pointerLockElement === game.canvas) document.exitPointerLock?.();
      game.refresh();
    },
    show(tab: Tab | null) {
      if (game.hands.busy) game.hands.cancel(game);
      if (game.overview.editor.active) game.overview.editor.close(game);
      if (tab === "fleet") {
        game.studio.close();
        game.bench.reset();
        game.bench.busy = 0;
        game.bench.inserting = undefined;
        game.supply.reset();
        game.view.setFocus(null);
        game.manager.active = null;
        game.overview.list = false;

        game.overview.message = "";
        game.overview.home(game);
      }
      game.welcome = false;
      game.catalogView.close();
      game.tab = tab;
      game.bench.hover = undefined;
      game.bench.onCanvas = false;
      game.keys.clear();
      game.movement.stop();
      if (tab) {
        if (document.pointerLockElement === game.canvas) document.exitPointerLock?.();
      } else game.lock();
      game.refresh();
    },
    buy() {
      if (online) {
        if (game.buying) return;
        game.buying = true;
        void game
          .submit({ kind: "buy", cart: { ...game.cart } }, () => {
            game.cart = {};
            game.show("orders");
          })
          .finally(() => {
            game.buying = false;
          });
        return;
      }
      const next = checkout(game.data, game.cart);
      if (next === game.data) return;
      game.data = next;
      game.cart = {};
      game.show("orders");
    },
    resolution: new Resolution(),
    quality: (() => {
      try {
        return [0.75, 1, 1.5, 0].find((v) => v === preference("quality")) ?? 1.5;
      } catch {
        return 1.5;
      }
    })(),
    welcome: true,
    hints: (() => {
      try {
        return preference("hints") !== false;
      } catch {
        return true;
      }
    })(),
    paused: false,
    locked: false,
    canvas: null as HTMLCanvasElement | null,
    refresh() {
      const before = online ? last.business : game.data.business;
      if (!online) game.data = reconcile(game.data);
      if (online) {
        online.inMenu = !!(game.tab || game.paused || game.view.focus || game.welcome);
        if (last !== game.data) {
          const prev = profile(last),
            next = profile(game.data);
          if (prev && next && prev.id === next.id) {
            if (!canEvolve(prev) && canEvolve(next))
              game.personal.flash(game, "Gen " + (next.gen + 1) + " đã sẵn sàng · EVOLVE");
            else if (cycles(next) > cycles(prev))
              game.personal.flash(game, "Hoàn thành chu kỳ " + cycles(next));
          }
          if (current(last) === current(game.data)) {
            const stage = game.data.pc.boot.stage;
            if (last.pc.boot.stage === "post" && stage !== "off" && stage !== "post") {
              if (game.view.focus === "desk" && game.supply.panel) game.view.monitor = true;
              game.supply.message =
                stage === "fault" ? "POST dừng · Kiểm tra ổ lưu trữ" : "POST thành công";
              game.supply.failed = stage === "fault";
            }
            const drive = game.data.pc.boot.drive,
              key = drive && game.data.pc.mounted[drive];
            if (
              key &&
              game.data.os.volumes[key]?.lab?.job?.scores.length === epochs &&
              last.os.volumes[key]?.lab?.job?.scores.length !== epochs
            )
              game.notify("AI Lab · Huấn luyện hoàn tất");
          }
          game.os.revision++;
        }
      }
      if (game.data.business !== before) {
        game.os.revision++;
        const mail = game.data.business.mail[0];
        if (before.serial && mail && mail.id !== before.mail[0]?.id)
          game.notify("Aurora Mail · " + mail.title);
      }
      if (
        game.view.focus !== "desk" ||
        game.supply.panel ||
        game.view.monitor ||
        game.bench.held ||
        !game.data.pc.mounted.frame
      )
        game.studio.close();
      if (game.studio.solo && !game.data.pc.mounted[game.studio.solo]) game.studio.solo = undefined;
      if (current(last) !== current(game.data)) {
        game.bench.reset();
        game.supply.reset();
        game.view.monitor = false;
        theme();
      }
      const active = selected(game.data);
      if (!online && active && (active.graphite !== studio.graphite || active.rgb !== studio.rgb)) {
        const f = game.data.fleet;
        game.data = {
          ...game.data,
          fleet: {
            ...f,
            byId: {
              ...f.byId,
              [active.id]: {
                ...active,
                rgb: studio.rgb,
                graphite: studio.graphite,
              },
            },
          },
        };
      }
      if (
        last.fleet.bays !== game.data.fleet.bays &&
        rackCollisions(game.data.fleet.bays).some((b) => b.distanceToPoint(game.position) < 0.4)
      ) {
        game.position.set(0, 0, 2.32);
      }
      if (current(last) === current(game.data) && last.pc.boot !== game.data.pc.boot) {
        if (!online) {
          const current = game.data;
          const now = Date.now();
          const prior =
            current.rooms !== last.rooms
              ? current
              : settle({ ...current, pc: last.pc }, now, game.paused);
          game.data = settle({ ...prior, pc: current.pc }, now);
        }
        if (game.data.pc.boot.stage === "off") {
          if (last.pc.boot.psu && !game.data.pc.boot.psu) {
            game.view.monitor = false;
            game.os.reset();
            game.supply.seconds = 0;
          }
        }
      }
      if (last !== game.data) {
        terminals.sync(game.data);
        if (!online) game.saveFailed = !save(game.data);
        last = game.data;
      }
      game.audio.observe(game);
      refresh();
    },
    lock() {
      if (game.welcome) {
        game.welcome = false;
        refresh();
      }
      const el = game.canvas ?? document.querySelector("main canvas");
      if (
        online?.overlay ||
        !el?.requestPointerLock ||
        game.paused ||
        game.tab ||
        game.view.focus === "desk" ||
        document.pointerLockElement === el
      )
        return;
      // Browsers can refuse automatic lock until a trusted click.
      try {
        el.requestPointerLock()?.catch(() => {});
      } catch {}
    },
    pause(paused: boolean) {
      if (!online) game.personal.tick(game, game.paused);
      else online.pulse(paused, !!game.tab, game.os.bios);
      game.welcome = false;
      game.paused = paused;
      game.keys.clear();
      game.movement.stop();
      if (paused) {
        if (document.pointerLockElement === game.canvas) document.exitPointerLock?.();
      } else game.lock();
      refresh();
    },
  };
  theme();
  terminals.at(current(restored));
  terminals.sync(restored);
  return game;
}
export type Game = ReturnType<typeof create>;
function Controller({ game }: { game: Game }) {
  const { keys, view, movement, manager, refresh } = game;
  const canvas = useThree((s) => s.gl.domElement);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const state = game.data;
  useEffect(() => {
    gl.shadowMap.needsUpdate = true;
  }, [gl, state.pc, state.taken, state.open, game.delivered, game.view.focus]);
  useEffect(() => {
    game.canvas = canvas;
    const releaseAudio = game.audio.bind(game, camera);
    game.locked = document.pointerLockElement === canvas;
    const unbindOrbit = game.overview.bind(canvas, game, camera);
    const unbindProduct = game.catalogView.bind(canvas, game, camera);
    const unbind = game.studio.bind(canvas, game, camera as PerspectiveCamera);
    const flush = () => {
      if (!game.online) game.personal.tick(game, game.paused);
      else void game.online.flushSettings();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", flush);
    game.refresh();
    const timer = window.setInterval(() => {
      if (game.online) {
        if (!document.hidden && !game.online.overlay)
          game.online.pulse(game.paused, !!game.tab || game.catalogView.active, game.os.bios);
        if (game.notice && Date.now() >= game.noticeUntil) {
          game.notice = "";
          refresh();
        }
        if (game.personal.message && Date.now() >= game.personal.until) {
          game.personal.message = "";
          game.os.revision++;
        }
        return;
      }
      if (game.paused || document.hidden) return;
      game.personal.tick(game);
      const prior = game.data;
      game.data = game.terminals.background(game.data, !!game.tab);
      const data = tick(game.data, drop.distanceToPoint(game.position) < 0.43);
      if (game.notice && Date.now() >= game.noticeUntil) {
        game.notice = "";
        refresh();
      }
      if (data !== game.data || game.data !== prior) {
        game.data = data;
        refresh();
      }
    }, 1000);
    function lockChanged() {
      if (game.online?.overlay) {
        game.locked = false;
        keys.clear();
        movement.stop();
        return;
      }
      const previous = game.locked;
      game.locked = document.pointerLockElement === canvas;
      if ((game.paused || game.tab) && game.locked) document.exitPointerLock();
      if (previous && !game.locked && !game.paused && !game.tab && view.focus !== "desk")
        game.pause(true);
      else refresh();
    }
    function down(e: KeyboardEvent) {
      if (game.online?.overlay) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
        if (e.code === "Escape") e.target.blur();
        return;
      }
      if (!game.paused && !game.tab && view.monitor && !game.os.bios && game.os.windows.key(e)) {
        e.preventDefault();
        game.os.revision++;
        game.refresh();
        return;
      }
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "Escape") {
        e.preventDefault();
        if (game.catalogView.active) {
          game.catalogView.close();
          game.refresh();
        } else if (game.tab) game.show(null);
        else game.pause(!game.paused);
        return;
      }
      if (game.paused) return;
      if (game.welcome && ["Enter", "Space", "KeyW", "KeyS", "KeyD", "KeyA"].includes(e.code)) {
        game.lock();
        if (e.code === "Enter" || e.code === "Space") return;
      }
      const h = game.hands;
      if (!game.tab && !view.focus && !game.welcome) {
        if (e.code === "KeyQ" && h.busy) {
          h.cancel(game);
          game.refresh();
          return;
        }
        if (h.action) return;
        if (e.code === "KeyR" && h.pc) {
          game.audio.play("rotate");
          h.yaw += ((e.shiftKey ? -1 : 1) * Math.PI) / 12;
          return;
        }
        if (e.code === "KeyZ" && h.wire) {
          h.wire.via.pop();
          game.refresh();
          return;
        }
        if ((e.code === "KeyF" && (h.hint || h.busy)) || (e.code === "KeyE" && h.busy)) {
          h.press(game, e.code === "KeyF");
          game.refresh();
          return;
        }
      }
      const tab = (
        {
          KeyM: "fleet",
          KeyH: "infrastructure",
          KeyB: "shop",
          KeyI: "inventory",
          KeyO: "orders",
        } as const
      )[e.code as "KeyB" | "KeyI" | "KeyO"];
      if (tab) {
        game.show(game.tab === tab ? null : tab);
        return;
      }
      if (game.tab) return;
      if (view.focus === "desk") {
        if (["KeyQ", "KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code)) {
          game.supply.leave(game);
        } else {
          if (e.code === "KeyZ" && !game.supply.panel && !view.monitor) {
            if (game.studio.active) {
              game.studio.close();
              refresh();
            } else game.studio.focus(game);
            return;
          }
          if (game.studio.active && e.code === "KeyR") {
            game.studio.focus(game);
            return;
          }
          if (game.studio.active && e.code === "KeyE" && !game.bench.hover) {
            game.studio.close();
            refresh();
            return;
          }
          if (e.code === "F2") e.preventDefault();
          if (game.supply.key(game, e.code)) return;
          game.bench.update(game, camera);
          game.bench.key(game, e.code);
        }
        return;
      }
      keys.add(e.code);
      if (e.code === "Space") {
        e.preventDefault();
        if (!view.movingToStation) movement.jump();
      }
      if (e.code === "KeyE" && movement.height === 0 && (view.focus || !view.movingToStation)) {
        if (manager.active === "machine" && !view.focus) {
          const x = at(game.data, manager.bay);
          if (x && game.online) {
            void game.submit({ kind: "fleet", cmd: { type: "select", id: x.id } }, () =>
              game.show("fleet"),
            );
            return;
          }
          if (x) game.data = choose(game.data, x.id);
          game.show("fleet");
          return;
        }
        if (manager.active === "desk" && !view.focus) {
          const x = at(game.data, 0);
          if (!x) {
            game.show("fleet");
            return;
          }
          if (game.online && x.id !== current(game.data)) {
            void game.submit({ kind: "fleet", cmd: { type: "select", id: x.id } }, () => {
              game.builder();
              if (game.data.pc.mounted.frame) game.studio.focus(game);
            });
            return;
          }
          if (!game.online) game.data = choose(game.data, x.id);
        }
        if (manager.active === "service" && !view.focus) {
          game.show("infrastructure");
          return;
        }
        if (manager.active === "delivery" && !view.focus) {
          const before = count(game.data.stock);
          if (game.online) {
            void game.submit({ kind: "collect" }, () => {
              manager.active = null;
              game.notify("Đã nhập kho " + (count(game.data.stock) - before) + " linh kiện");
            });
            return;
          }
          game.data = collect(game.data);
          manager.active = null;
          game.notify("Đã nhập kho " + (count(game.data.stock) - before) + " linh kiện");
          refresh();
          return;
        }
        const [data, target] = manager.interact(game.data, view.focus);
        if (game.online) {
          if (data.lamp !== game.data.lamp) void game.submit({ kind: "lamp" });
          if (data.open !== game.data.open) void game.submit({ kind: "crate" });
          game.online.emote("work");
        } else game.data = data;
        if (target !== view.focus) {
          view.setFocus(target);
          if (target === "desk") {
            game.bench.reset();
            if (game.data.pc.mounted.frame) game.studio.focus(game);
            if (document.pointerLockElement === canvas) document.exitPointerLock();
          }
          manager.active = null;
          movement.stop();
          keys.clear();
        }
        refresh();
      }
      if (e.code === "KeyF" && view.focus) {
        if (game.online) {
          if (view.focus === "shelf" || view.focus === "crate")
            void game.submit({ kind: "take", target: view.focus });
        } else game.data = manager.take(game.data, view.focus);
        refresh();
      }
      if (view.focus && ["KeyQ", "KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code)) {
        view.setFocus(null);
        refresh();
      }
    }
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    function blur() {
      if (!game.paused && !game.tab) game.pause(true);
    }
    function look(e: MouseEvent) {
      if (game.online?.overlay) return;
      if (view.focus === "desk") {
        game.bench.onCanvas =
          !game.studio.active && !game.paused && !game.tab && e.target === canvas;
        game.bench.pointer.set(
          (2 * e.clientX) / window.innerWidth - 1,
          1 - (2 * e.clientY) / window.innerHeight,
        );
        return;
      }
      if (
        !game.paused &&
        !game.tab &&
        (document.pointerLockElement === canvas || (e.target === canvas && e.buttons === 1))
      )
        view.look(e.movementX, e.movementY);
    }
    function wheel(e: WheelEvent) {
      if (game.online?.overlay || game.paused || game.welcome) return;
      if (game.catalogView.active) {
        game.catalogView.zoom(e.deltaY);
        return;
      }
      if (e.target === canvas && game.studio.active && !game.paused && !game.tab) {
        game.studio.zoom(e.deltaY);
        return;
      }
      if (!game.tab && view.focus !== "desk" && !game.hands.busy && !game.hands.action)
        view.scroll(e);
    }
    document.addEventListener("pointerlockchange", lockChanged);
    document.addEventListener("mousemove", look);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    function click() {
      if (
        game.locked &&
        !game.welcome &&
        !game.paused &&
        !game.tab &&
        !view.focus &&
        (game.hands.busy || game.hands.hint)
      ) {
        game.hands.press(game);
        game.refresh();
        return;
      }

      if (
        !game.welcome &&
        !game.paused &&
        !game.tab &&
        !view.focus &&
        manager.active === "machine"
      ) {
        const x = at(game.data, manager.bay);
        if (x && game.online) {
          void game.submit({ kind: "fleet", cmd: { type: "select", id: x.id } }, () =>
            game.show("fleet"),
          );
          return;
        }
        if (x) game.data = choose(game.data, x.id);
        game.show("fleet");
      } else game.lock();
    }
    canvas.addEventListener("click", click);
    canvas.addEventListener("wheel", wheel);

    return () => {
      document.removeEventListener("pointerlockchange", lockChanged);
      document.removeEventListener("mousemove", look);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      canvas.removeEventListener("click", click);
      unbindOrbit();
      canvas.removeEventListener("wheel", wheel);
      clearInterval(timer);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", flush);
      unbindProduct();
      unbind();
      releaseAudio();
      game.canvas = null;
    };
  }, [game, canvas, camera]);
  useFrame(({ camera }, delta) => {
    game.audio.update(game, camera);
    const online = game.online;
    if (online) {
      online.inMenu = !!(game.tab || game.paused || view.focus || game.welcome);
      const idle = online.overlay || online.inMenu || view.movingToStation;
      online.move(keys, view.yaw, game.position, movement, Math.min(delta, 0.1), idle);
      if (online.overlay) {
        keys.clear();
        movement.stop();
        return;
      }
    }
    if (
      game.resolution.step(delta, game.quality === 0, game.paused || !!game.tab || document.hidden)
    )
      refresh();
    const cam = camera as PerspectiveCamera;
    if (game.tab === "fleet") {
      view.follow.suspend();
      game.overview.update(game, cam);
      return;
    }
    if (cam.view?.enabled) cam.clearViewOffset();
    if (game.catalogView.active) {
      view.follow.suspend();
      game.catalogView.update(camera as PerspectiveCamera, Math.min(0.1, delta));
      return;
    }
    if (game.paused || game.tab) return;
    const dt = Math.min(0.1, delta);
    if (!online) game.elapsed += dt;
    game.terminals.at(current(game.data)).stamp = performance.now();
    game.supply.tick(game, Math.min(delta, 0.5));
    if (!view.movingToStation)
      movement.move(
        game.position,
        keys,
        view.yaw,
        dt,
        game.delivered,
        game.data.fleet.bays,
        Object.values(game.data.workshop!.places)
          .filter((p) => p.support < 0 && (!online || p.state !== "held"))
          .map(bounds),
      );
    if (game.studio.active) {
      view.update(camera as PerspectiveCamera, game.position, movement.height, dt);
      game.studio.update(camera as PerspectiveCamera, dt);
    } else {
      camera.up.set(0, 1, 0);
      if (camera.near !== 0.035) {
        camera.near = 0.035;
        camera.updateProjectionMatrix();
      }
      view.update(camera as PerspectiveCamera, game.position, movement.height, dt);
    }
    const hands = game.hands;
    hands.advance(game, delta);
    hands.scan(game, camera);
    const status = [
      hands.hint,
      hands.error,
      hands.distance.toFixed(2),
      hands.wire?.port,
      hands.wire?.pc,
    ].join("|");
    if (hands.dirty !== status) {
      hands.dirty = status;
      refresh();
    }
    const priorBay = manager.bay,
      previous = manager.active,
      minutes = online ? game.data.minutes : initial.minutes + Math.floor(game.elapsed / 6);
    if (!view.movingToStation && movement.height === 0)
      manager.scan(
        camera,
        game.delivered,
        game.data.fleet.bays === 1 &&
          !!game.data.pc.mounted.frame &&
          game.data.workshop!.places.main?.support === 0,
        game.data.fleet.bays,
        game.data,
      );
    else manager.active = null;
    if (game.welcome || hands.busy || hands.action || game.studio.active || view.movingToStation)
      view.follow.suspend();
    else view.follow.update(cam, dt, game.data, game.delivered);
    if (manager.bay !== priorBay || manager.active !== previous || game.data.minutes !== minutes) {
      if (!online) game.data = { ...game.data, minutes };
      refresh();
    }
  }, -1);
  return (
    <LocalAvatar service={game.online} position={game.position} movement={movement} view={view} />
  );
}
import "../UI/builder.css";
import "../UI/theme.css";
import "../UI/polish.css";
export default function App({ online }: { online?: GameDataService }) {
  const [, set] = useState(0);
  const game = useMemo(() => create(() => set((i) => i + 1), online), [online]);
  const guest = online?.visiting;
  useEffect(() => {
    if (!online) return;
    online.onSave = (state) => {
      game.data = state;
      game.refresh();
    };
    online.onError = (message) => {
      game.notify(message);
      game.refresh();
    };
    if (online.state !== game.data) online.onSave(online.state);
    const held = Object.entries(game.data.workshop!.places).find(([, p]) => p.state === "held");
    if (!guest && held) {
      game.hands.pc = held[0];
      game.hands.yaw = held[1].yaw;
    }
    return () => {
      online.onSave = undefined;
      online.onError = undefined;
    };
  }, [game, guest, online]);

  return (
    <main
      onClick={(e) => {
        // The canvas is mounted before the 3D assets and their effect listeners.
        if (!guest && !game.canvas && game.welcome && e.target instanceof HTMLCanvasElement)
          game.lock();
      }}
    >
      <Canvas
        frameloop={
          game.paused || (game.tab && game.tab !== "fleet" && !game.catalogView.active)
            ? "demand"
            : "always"
        }
        shadows={{ type: PCFShadowMap }}
        dpr={[0.5, game.quality || game.resolution.cap]}
        camera={{ near: 0.035, far: 32, fov: 68 }}
        gl={{ antialias: true }}
        onCreated={({ gl }) => {
          gl.shadowMap.autoUpdate = false;
          gl.shadowMap.needsUpdate = true;
        }}
      >
        <group visible={!game.studio.active && !game.catalogView.active}>
          <Garage {...game.data} />
          {game.delivered && <Delivery />}
          <Monitor game={game} />
          {online && <Peers service={online} />}
          <Cabling game={game} />
          {(game.data.fleet.bays > 1 ||
            game.tab === "fleet" ||
            !!game.data.pc.mounted.frame ||
            game.data.workshop?.places.main?.support !== 0) && <Racks game={game} />}
        </group>
        {guest && online ? (
          <Explorer service={online} />
        ) : (
          <>
            <StudioLights game={game} />
            <Controller game={game} />
            <Workbench game={game} />
            <Carry game={game} />
          </>
        )}
      </Canvas>
      {guest ? null : game.tab === "fleet" ? (
        game.overview.editor.active ? (
          <BuildPanel game={game} />
        ) : (
          <FleetPanel game={game} />
        )
      ) : game.tab === "infrastructure" ? (
        <Infrastructure game={game} />
      ) : game.tab ? (
        <Market key={game.tab} game={game} />
      ) : (
        <>
          <Hud game={game} pause={() => game.pause(!game.paused)} />
          {!game.welcome && !game.paused && <Indicator game={game} />}
        </>
      )}
    </main>
  );
}
