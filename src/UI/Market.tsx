import { Search, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import {
  Cpu,
  ShoppingBag,
  Boxes,
  Truck,
  Wallet,
  X,
  Plus,
  Minus,
  ShoppingCart,
  PackageCheck,
  PackageOpen,
  Check,
} from "lucide-react";
import type { Game, Tab } from "../Core/Game";
import { currency } from "../Economy/wallet";
import { salePrice } from "../Fleet/actions";
import { selected } from "../Fleet/model";
import { destinations, issue } from "../Assembly/system";
import {
  goods as catalog,
  details,
  tiers,
  count,
  total,
  lines,
  type Goods as Part,
} from "../Shop/catalog";
import { ready, transit } from "../Shop/orders";
import { Hardware } from "./Hardware";
import { drop } from "../Environment/layout";
import "./market.css";
const tabs = [
  ["shop", "Cửa hàng", ShoppingBag, "B"],
  ["inventory", "Kho đồ", Boxes, "I"],
  ["orders", "Đơn hàng", Truck, "O"],
] as const;
const money = currency.format;
export function Market({ game: g }: { game: Game }) {
  const [type, filter] = useState("Tất cả");
  const {
    tab,
    cart,
    data: { cash, orders, stock, taken },
  } = g;
  const shop = tab === "shop";
  const items = shop ? catalog : catalog.filter((p) => stock[p.id]);
  const [grade, setGrade] = useState(""),
    [brand, setBrand] = useState(""),
    [available, only] = useState(false);
  const [sell, confirm] = useState("");
  const fit = (p: Part) => {
    if (p.type === "Dây Garage") return "";
    if (p.type === "Tản phụ" && g.data.pc.mounted.cooler)
      return "Tháo tản CPU trước";
    const errors = destinations(p).map((slot) =>
      issue({ ...g.data.pc, open: true }, p, slot),
    );
    return errors.every(Boolean) ? errors[0] : "";
  };
  const [query, search] = useState("");
  const [sort, order] = useState("base");
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replaceAll("đ", "d");
  const list = items.filter(
    (p) =>
      (type === "Tất cả" || type === p.type) &&
      (!grade || grade === tiers[p.tier]) &&
      (!brand || brand === p.brand) &&
      (!available || !fit(p)) &&
      norm([p.name, p.type, p.brand, p.spec, ...details(p)].join(" ")).includes(
        norm(query.trim()),
      ),
  );
  if (sort !== "base")
    list.sort((a, b) =>
      sort === "stock"
        ? (stock[b.id] ?? 0) - (stock[a.id] ?? 0)
        : sort === "low"
          ? a.price - b.price
          : b.price - a.price,
    );

  const cost = total(cart);
  const pending = orders.filter((o) => !o.received);
  const held = [
    taken.shelf ? "Hộp carton" : "",
    taken.crate ? "Hộp linh kiện" : "",
  ].filter(Boolean);
  function navigate(t: Tab) {
    filter("Tất cả");
    g.show(t);
  }
  function change(p: Part, by: number) {
    const q = (cart[p.id] ?? 0) + by;
    if (q <= 0) delete cart[p.id];
    else cart[p.id] = q;
    g.refresh();
  }
  const preview = g.catalogView.product;
  if (preview)
    return (
      <div className="productView" role="dialog" aria-label="Xem linh kiện">
        <div className="glass productCard">
          <div>
            <small>
              {preview.type} · {money(preview.price)}
            </small>
            <h2>{preview.name}</h2>
            {preview.spec}
            <div className="spec9">
              <b>
                {preview.brand} · {tiers[preview.tier]}
              </b>
              {details(preview).map((line) => (
                <div key={line}>{line}</div>
              ))}
              <div>
                {preview.simulated
                  ? "Sản phẩm giả lập"
                  : "Thông số tham khảo · giá và hiệu năng mô phỏng"}
              </div>
              <strong>
                {selected(g.data)?.name} · {fit(preview) || "Có vị trí phù hợp"}
              </strong>
            </div>
            <div className="data03">
              <span>
                Trong kho <b>{stock[preview.id] ?? 0}</b>
              </span>
              {"watts" in preview && (
                <span>
                  Công suất <b>{preview.watts} W</b>
                </span>
              )}
            </div>
          </div>
          <button
            onClick={() => {
              g.catalogView.close();
              g.refresh();
            }}
          >
            Quay lại <kbd>Esc</kbd>
          </button>
        </div>
        <div className="productActions glass">
          <button onClick={() => g.catalogView.preview(preview)}>
            <RotateCcw size={16} />
            Đặt lại góc
          </button>
          {shop && (
            <button onClick={() => change(preview, 1)}>
              <ShoppingCart size={17} />
              Thêm vào giỏ · {cart[preview.id] ?? 0}
            </button>
          )}
        </div>
        <footer className="glass">
          Kéo để xoay · Chuột phải để dịch · Cuộn để zoom
        </footer>
      </div>
    );
  return (
    <div className="market" role="dialog" aria-modal aria-label="Linh kiện PC">
      <div className="terminal">
        <nav>
          <span className="storeLogo">
            <Cpu size={32} /> AERA
          </span>
          {tabs.map(([t, name, Icon, k]) => (
            <button
              key={t}
              onClick={() => navigate(t)}
              aria-pressed={tab === t}
            >
              <Icon size={19} />
              {name}
              <kbd>{k}</kbd>
              {t === "orders" && pending.length > 0 && <b>{pending.length}</b>}
            </button>
          ))}
          <strong>
            <Wallet size={20} />
            {money(cash)}
          </strong>
          <button aria-label="Đóng" onClick={() => g.show(null)}>
            <X size={22} />
          </button>
        </nav>
        {g.saveFailed && (
          <div role="alert">
            Trình duyệt không cho lưu dữ liệu. Tiến trình chỉ được giữ trong
            phiên này.
          </div>
        )}
        {tab === "orders" ? (
          <div className="orders scroll">
            <h2>Đơn hàng</h2>
            {!orders.length ? (
              <div className="empty">
                <Truck />
                Chưa có đơn hàng
                <button onClick={() => navigate("shop")}>Đến cửa hàng</button>
              </div>
            ) : (
              orders
                .slice()
                .reverse()
                .map((o) => (
                  <div className="order" key={o.id}>
                    <div className="row">
                      <b>Đơn #{String(o.id).padStart(3, "0")}</b>
                      <strong>
                        {o.received ? (
                          <>
                            <Check />
                            Đã nhập kho
                          </>
                        ) : ready(o) ? (
                          <>
                            <PackageCheck />
                            Đã đến Garage
                          </>
                        ) : (
                          <>
                            <Truck />
                            Đang giao · {o.seconds}s
                          </>
                        )}
                      </strong>
                    </div>
                    {!o.received && (
                      <>
                        <progress max={transit} value={transit - o.seconds} />
                        <p>
                          {ready(o)
                            ? "Đến cửa cạnh bàn làm việc, nhìn xuống kiện có băng xanh và nhấn E để nhận hàng."
                            : o.seconds === 1 &&
                                drop.distanceToPoint(g.position) < 0.43
                              ? "Lùi khỏi cửa để nhận hàng."
                              : "Giao miễn phí đến cửa Garage."}
                        </p>
                      </>
                    )}
                    {lines(o.items).map((p) => (
                      <div className="row line" key={p.id}>
                        <Hardware part={p} />
                        {p.name} × {p.qty}
                        <b>{money(p.price * p.qty)}</b>
                      </div>
                    ))}
                    <div className="row paid">
                      Đã thanh toán<strong>{money(o.paid)}</strong>
                    </div>
                  </div>
                ))
            )}
          </div>
        ) : (
          <div className={shop ? "browse shop" : "browse"}>
            <div className="scroll catalog" key={tab}>
              <div className="row">
                <h2>{shop ? "Linh kiện PC" : "Kho đồ"}</h2>
                <small>
                  {shop
                    ? list.length + " sản phẩm"
                    : count(stock) + " linh kiện"}
                </small>
              </div>
              {!!items.length && (
                <div className="search03">
                  <label>
                    <Search size={18} />
                    <input
                      type="search"
                      aria-label="Tìm linh kiện"
                      placeholder="Tên, socket, chuẩn RAM…"
                      value={query}
                      onChange={(e) => search(e.target.value)}
                    />
                  </label>
                  <select
                    aria-label="Thương hiệu"
                    value={brand}
                    onChange={(e) => {
                      setBrand(e.target.value);
                      e.target.blur();
                    }}
                  >
                    <option value="">Thương hiệu</option>
                    {[...new Set(items.map((p) => p.brand))].map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Phân khúc"
                    value={grade}
                    onChange={(e) => {
                      setGrade(e.target.value);
                      e.target.blur();
                    }}
                  >
                    <option value="">Phân khúc</option>
                    {tiers.map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                  <SlidersHorizontal size={16} />
                  <select
                    aria-label="Sắp xếp"
                    value={sort}
                    onKeyDown={(e) => {
                      if (e.key !== "Escape") e.stopPropagation();
                    }}
                    onChange={(e) => {
                      order(e.target.value);
                      e.target.blur();
                    }}
                  >
                    <option value="base">Mặc định</option>
                    <option value="low">Giá tăng dần</option>
                    <option value="high">Giá giảm dần</option>
                    <option value="stock">Tồn kho nhiều</option>
                  </select>
                </div>
              )}
              {!shop && !!items.length && (
                <div className="overview03">
                  <span>
                    Loại sản phẩm <b>{items.length}</b>
                  </span>
                  <span>
                    Giá trị kho <b>{money(total(stock))}</b>
                  </span>
                </div>
              )}
              {!!items.length && (
                <div className="filters">
                  <button
                    aria-pressed={available}
                    onClick={() => only(!available)}
                  >
                    Vừa khe trống
                  </button>
                  {["Tất cả", ...new Set(items.map((p) => p.type))].map((t) => (
                    <button
                      key={t}
                      aria-pressed={type === t}
                      onClick={() => filter(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}
              {!!items.length && !list.length && (
                <div className="empty">
                  Không tìm thấy linh kiện
                  <button
                    onClick={() => {
                      filter("Tất cả");
                      search("");
                      setGrade("");
                      setBrand("");
                      only(false);
                    }}
                  >
                    Xóa bộ lọc
                  </button>
                </div>
              )}
              {!items.length && (
                <div className="empty">
                  <PackageOpen />
                  Kho chưa có linh kiện
                  <button
                    onClick={() => navigate(pending.length ? "orders" : "shop")}
                  >
                    {pending.length ? "Kiểm tra đơn hàng" : "Đến cửa hàng"}
                  </button>
                </div>
              )}
              <div className={shop ? "parts" : "parts bins"}>
                {list.map((p) => (
                  <div key={p.id} className="part">
                    <button
                      title={
                        p.type === "Dây Garage"
                          ? shop
                            ? p.kind === "power"
                              ? stock[p.id]
                                ? "Cầm dây"
                                : "Thêm vào giỏ"
                              : "Bố trí Garage"
                            : "Cầm dây"
                          : "Xem 3D " + p.name
                      }
                      onClick={() => {
                        if (p.type === "Dây Garage") {
                          if (p.kind === "power") {
                            if (stock[p.id]) g.hands.power(g, p.id);
                            else change(p, 1);
                            return;
                          }
                          const wire = g.data.workshop?.wires.find(
                            (w) => !w.connected && w.sku === p.id,
                          );
                          if (!shop && wire) {
                            g.view.setFocus(null);
                            g.show(null);
                            g.hands.take(wire);
                            g.refresh();
                          } else {
                            g.show("fleet");
                            g.overview.begin(g, p.id);
                          }
                          return;
                        }
                        g.catalogView.preview(p);
                        g.refresh();
                      }}
                      className="visual"
                      style={{
                        background:
                          "radial-gradient(ellipse at center," +
                          p.color +
                          "28,transparent 74%)",
                      }}
                    >
                      <Hardware part={p} />
                      <b>
                        {p.type === "Dây Garage"
                          ? shop
                            ? p.kind === "power"
                              ? stock[p.id]
                                ? "Cầm dây"
                                : "Thêm"
                              : "Garage"
                            : "Cầm dây"
                          : "3D"}
                      </b>
                    </button>
                    <small style={{ color: p.color }}>
                      {p.type} · {tiers[p.tier]}
                    </small>
                    <h3>{p.name}</h3>
                    <p>
                      {p.spec}
                      {p.type === "Dây Garage" && (
                        <>
                          <br />
                          Kho ×{stock[p.id] ?? 0} · Đang dùng ×
                          {g.data.workshop?.wires.filter(
                            (w) => w.connected && w.sku === p.id,
                          ).length ?? 0}
                        </>
                      )}
                    </p>
                    <div className="brand9">
                      {p.brand} · {p.simulated ? "Giả lập" : "Tham khảo"}
                    </div>
                    <div className="row">
                      {shop ? (
                        <>
                          <strong>{money(p.price)}</strong>
                          <button
                            aria-label={"Thêm " + p.name}
                            onClick={() => change(p, 1)}
                          >
                            <Plus size={17} />
                            {cart[p.id] || "Thêm"}
                          </button>
                        </>
                      ) : (
                        <strong>Số lượng × {stock[p.id]}</strong>
                      )}
                    </div>
                    {!shop && (
                      <button
                        className="sell9"
                        onBlur={() => confirm("")}
                        onClick={() => {
                          if (sell === p.id) {
                            g.command({ type: "sell", part: p.id });
                            confirm("");
                          } else confirm(p.id);
                        }}
                      >
                        {sell === p.id ? "Xác nhận bán 1" : "Bán 1"} ·{" "}
                        {money(salePrice(p.id))}
                      </button>
                    )}
                    {!shop && g.view.focus === "desk" && (
                      <button
                        className="toBench"
                        onClick={() => {
                          g.show(null);
                          g.bench.choose(g, p.id);
                        }}
                      >
                        Cầm tại bàn
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {!shop && held.length > 0 && (
                <div className="held">Đang cầm · {held.join(" · ")}</div>
              )}
            </div>
            {shop && (
              <div className="cart">
                <div className="row">
                  <ShoppingCart size={20} />
                  <h3>Giỏ hàng</h3>
                  <small>{count(cart)}</small>
                </div>
                <div className="scroll">
                  {!cost && (
                    <div className="empty">
                      <ShoppingBag />
                      Giỏ hàng trống
                    </div>
                  )}
                  {lines(cart).map((p) => (
                    <div className="cartLine" key={p.id}>
                      <div className="row">
                        <b>{p.name}</b>
                        <b>{money(p.qty * p.price)}</b>
                      </div>
                      <div className="row">
                        <button
                          aria-label={"Giảm " + p.name}
                          onClick={() => change(p, -1)}
                        >
                          <Minus size={14} />
                        </button>
                        {p.qty}
                        <button
                          aria-label={"Tăng " + p.name}
                          onClick={() => change(p, 1)}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="summary">
                  <p>
                    <Truck size={16} />
                    Giao miễn phí · {transit} giây
                  </p>
                  <div className="row">
                    Tổng cộng<strong>{money(cost)}</strong>
                  </div>
                  {cost > cash && (
                    <p role="alert">Thiếu {money(cost - cash)}</p>
                  )}
                  <button
                    data-poor={cost > cash}
                    disabled={!cost || cost > cash}
                    onClick={g.buy}
                  >
                    Đặt hàng
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
