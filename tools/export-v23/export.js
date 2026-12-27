// Serve on the old origin. This utility never transmits or modifies a save.
const note = document.querySelector("#status"),
  button = document.querySelector("button");
try {
  const raw = localStorage.getItem("build-an-ai.garage.v2");
  if (!raw)
    note.textContent =
      "Không tìm thấy save v23. Hãy dùng đúng địa chỉ, trình duyệt và hồ sơ đã chơi.";
  else {
    JSON.parse(raw);
    note.textContent =
      "Đã tìm thấy bản lưu trên thiết bị. Bạn có thể tải một bản sao, bản gốc vẫn được giữ.";
    button.disabled = false;
    button.onclick = () => {
      const url = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
      const a = document.createElement("a");
      a.download = "build-an-ai-v23.json";
      a.href = url;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    };
  }
} catch {
  note.textContent = "Không thể đọc bản lưu. Hãy giữ nguyên dữ liệu trình duyệt để kiểm tra.";
}
