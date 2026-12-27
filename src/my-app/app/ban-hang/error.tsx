"use client";

export default function SalesError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="card empty">
      <p>{error.message || "Có lỗi xảy ra khi tải dữ liệu."}</p>
      <button className="btn outline" style={{ marginTop: 14 }} onClick={reset}>Thử lại</button>
    </div>
  );
}
