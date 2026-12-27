import { useRef, useState } from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { startOver } from "../Data/game";
import { startingCash, currency } from "../Economy/wallet";
import type { Game } from "../Core/Game";
import "./newGame.css";

export function NewGame({ game: g }: { game: Game }) {
  const modal = useRef<HTMLDialogElement>(null);
  const [failed, setFailed] = useState(false);
  function reset() {
    if(g.online){
      void g.submit({kind:"reset"},()=>window.location.reload(),()=>setFailed(true))
      return
    }
    if (!startOver(g.data)) {
      setFailed(true);
      return;
    }
    // Reload to dispose the old scene, timers, input handlers and in-memory cart.
    window.location.reload();
  }
  return (
    <>
      <button
        className="newRun"
        onClick={() => {
          setFailed(false);
          modal.current?.showModal();
        }}
      >
        <RotateCcw size={17} />
        Chơi mới
      </button>
      <dialog
        className="resetGame"
        ref={modal}
        aria-labelledby="resetTitle"
        aria-describedby="resetWarning"
        onKeyDown={(e) => e.stopPropagation()}
      >
        <TriangleAlert size={28} color="#ffac59" />
        <h2 id="resetTitle">Xóa màn chơi hiện tại?</h2>
        <p id="resetWarning">
          Bạn sẽ mất tiền, linh kiện, đơn hàng, PC, AI và các nâng cấp hạ tầng
          của màn này. Thao tác này không thể hoàn tác.
        </p>
        <div className="freshStart">
          Ngày 1　·　08:00　·　{currency.format(startingCash)}
        </div>
        <p>Cài đặt đồ họa và điều khiển được giữ lại.</p>
        {failed && (
          <p role="alert">
            Không thể tạo màn mới. Hãy kiểm tra kết nối hoặc tải lại
            trang.
          </p>
        )}
        <div className="resetActions">
          <button onClick={() => modal.current?.close()}>Hủy</button>
          <button className="eraseRun" onClick={reset}>
            Xóa và chơi mới
          </button>
        </div>
      </dialog>
    </>
  );
}
