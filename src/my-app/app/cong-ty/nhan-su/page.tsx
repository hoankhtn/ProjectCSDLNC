"use client";
import { useState } from "react";
import { api, useApi, useDebounced } from "@/lib/client";
import type { BangLuongRow, ChiNhanh, DoiChieuNS1e, LichSuCongTac, LichSuLuong, NhanVien, TinhLuongKetQua } from "@/lib/types";
import { CHUC_VU_LABEL, CHUC_VU_LIST, fmtDate, fmtMoney, todayLocal } from "@/lib/util";
import { Alert, Empty, Label, Modal, PageHead } from "@/components/ui";
import { useToast } from "@/components/toast";

type Tab = "ds" | "congTac" | "luong";
type DetailResp = {
  nhanVien: NhanVien;
  lichSuCongTac: LichSuCongTac[];
  lichSuLuong: LichSuLuong[];
  traCuuNgay: string | null;
  taiNgay: { maCN: number; tenCN: string; chucVu: string | null } | null;
};
type PayrollResp = { thang: number; nam: number; rows: BangLuongRow[]; doiChieu: DoiChieuNS1e | null };

export default function NhanSuPage() {
  const toast = useToast();
  const [curY, curM] = todayLocal().split("-").map(Number);
  const [tab, setTab] = useState<Tab>("ds");
  const { data: branches } = useApi<ChiNhanh[]>("/api/chi-nhanh");

  // Tab 1: Danh sach nhan vien
  const [fCn, setFCn] = useState("");
  const [fCv, setFCv] = useState("");
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const qs = new URLSearchParams({ ...(fCn ? { maCN: fCn } : {}), ...(fCv ? { chucVu: fCv } : {}), ...(dq ? { q: dq } : {}) });
  const { data: list, loading, reload } = useApi<NhanVien[]>(`/api/nhan-su?${qs}`);

  // Chi tiet & Lich su dieu chuyen / luong
  const [selId, setSelId] = useState<number | null>(null);
  const [lookupDate, setLookupDate] = useState(todayLocal());
  const { data: detail, reload: reloadDetail } = useApi<DetailResp>(selId ? `/api/nhan-su/${selId}?ngay=${lookupDate}` : null);

  // Dieu chuyen modal
  const [dcOpen, setDcOpen] = useState(false);
  const [dcCn, setDcCn] = useState(1);
  const [dcNgay, setDcNgay] = useState(todayLocal());
  const [dcCv, setDcCv] = useState("");
  const [dcErr, setDcErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [nvOpen, setNvOpen] = useState(false);
  const [nvEditing, setNvEditing] = useState<NhanVien | null>(null);
  const [nvForm, setNvForm] = useState({ hoTen: "", sdt: "", maCN: 1, chucVu: "Nhan vien ban hang", ngayVaoLam: todayLocal(), trangThai: "Dang lam", luongCoBan: 9000000 });
  const [nvErr, setNvErr] = useState<string | null>(null);

  // Cap nhat luong modal
  const [lgOpen, setLgOpen] = useState(false);
  const [lgMuc, setLgMuc] = useState(0);
  const [lgNgay, setLgNgay] = useState(todayLocal());
  const [lgErr, setLgErr] = useState<string | null>(null);

  // Tab 2: PT tai chi nhanh ngay t (NS1c)
  const [ns1cCn, setNs1cCn] = useState(1);
  const [ns1cNgay, setNs1cNgay] = useState(todayLocal());
  const { data: ptTaiNgay } = useApi<{ maNV: number; hoTen: string; chucVu: string | null; ngayBatDau: string; ngayKetThuc: string | null }[]>(
    tab === "congTac" ? `/api/nhan-su?mode=ptTaiNgay&maCN=${ns1cCn}&ngay=${ns1cNgay}` : null,
  );

  // Tab 3: Tinh luong & Hoa hong thang
  const [thang, setThang] = useState(curM);
  const [nam, setNam] = useState(curY);
  const [pCn, setPCn] = useState("");
  const pQs = new URLSearchParams({ thang: String(thang), nam: String(nam), ...(pCn ? { maCN: pCn } : {}) });
  const { data: payroll, reload: reloadPayroll } = useApi<PayrollResp>(tab === "luong" ? `/api/nhan-su/tinh-luong?${pQs}` : null);
  const [runRes, setRunRes] = useState<TinhLuongKetQua | null>(null);

  async function doTransfer() {
    if (!selId) return;
    setBusy(true); setDcErr(null);
    try {
      await api("/api/nhan-su/dieu-chuyen", { method: "POST", json: { maNV: selId, maCNMoi: dcCn, ngayChuyen: dcNgay, chucVuMoi: dcCv || null } });
      toast("ok", "Đã điều chuyển nhân viên (đóng giai đoạn cũ, mở giai đoạn mới).");
      setDcOpen(false);
      reload(); reloadDetail();
    } catch (e) { setDcErr((e as Error).message); }
    finally { setBusy(false); }
  }

  async function doSalary() {
    if (!selId) return;
    setBusy(true); setLgErr(null);
    try {
      await api("/api/nhan-su/luong", { method: "POST", json: { maNV: selId, mucLuongMoi: lgMuc, ngayHieuLuc: lgNgay } });
      toast("ok", "Đã cập nhật mức lương mới và giữ lịch sử.");
      setLgOpen(false);
      reload(); reloadDetail();
    } catch (e) { setLgErr((e as Error).message); }
    finally { setBusy(false); }
  }

  async function saveEmployee() {
    setBusy(true); setNvErr(null);
    try {
      if (nvEditing) {
        await api(`/api/nhan-su/${nvEditing.maNV}`, { method: "PATCH", json: nvForm });
        toast("ok", "Đã cập nhật nhân viên.");
      } else {
        await api("/api/nhan-su", { method: "POST", json: nvForm });
        toast("ok", "Đã thêm nhân viên.");
      }
      setNvOpen(false); reload(); reloadDetail();
    } catch (e) { setNvErr((e as Error).message); }
    finally { setBusy(false); }
  }

  async function deleteEmployee() {
    if (!selId || !detail) return;
    if (!confirm(`Xóa nhân viên "${detail.nhanVien.hoTen}"?`)) return;
    try {
      await api(`/api/nhan-su/${selId}`, { method: "DELETE" });
      toast("ok", "Đã xóa nhân viên.");
      setSelId(null); reload();
    } catch (e) { toast("err", (e as Error).message); }
  }

  async function runPayroll() {
    setBusy(true);
    try {
      const r = await api<TinhLuongKetQua>("/api/nhan-su/tinh-luong", { method: "POST", json: { thang, nam } });
      setRunRes(r);
      toast("ok", `Tính lương ${thang}/${nam} xong trong ${r.elapsedMs} ms.`);
      reloadPayroll();
    } catch (e) { toast("err", (e as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHead
        title="Nhân sự toàn hệ thống, Điều chuyển & Hoa hồng"
        sub="Giải quyết Vấn đề 5: LICH_SU_CONG_TAC, LICH_SU_LUONG, sp_DieuChuyenNhanVien, sp_CapNhatLuong, sp_TinhLuongThang (tách đúng chi nhánh & chính sách tại ngày tập)."
        right={<button className="btn btn-gold" onClick={() => { setNvEditing(null); setNvForm({ hoTen: "", sdt: "", maCN: branches?.[0]?.maCN ?? 1, chucVu: "Nhan vien ban hang", ngayVaoLam: todayLocal(), trangThai: "Dang lam", luongCoBan: 9000000 }); setNvErr(null); setNvOpen(true); }}>+ Thêm nhân viên</button>}
      />

      <div className="inline-flex rounded-md border border-line bg-paper p-0.5" role="tablist">
        {([
          ["ds", "Hồ sơ, điều chuyển & lương"],
          ["congTac", "Tra cứu PT tại ngày t (NS1c)"],
          ["luong", "Tính lương & hoa hồng tháng"],
        ] as [Tab, string][]).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`rounded px-4 py-1.5 text-sm font-semibold ${tab === k ? "bg-ink text-gold-bright" : "text-muted hover:text-ink"}`}>{l}</button>
        ))}
      </div>

      {tab === "ds" && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <section className="panel overflow-hidden">
            <div className="flex flex-wrap gap-2 border-b border-line p-4">
              <input className="field max-w-48" placeholder="Tên, SĐT, mã NV…" value={q} onChange={(e) => setQ(e.target.value)} />
              <select className="field !w-44" value={fCn} onChange={(e) => setFCn(e.target.value)}>
                <option value="">Mọi chi nhánh</option>
                {branches?.map((b) => <option key={b.maCN} value={b.maCN}>{b.tenCN.replace("FitLife Hub - ", "")}</option>)}
              </select>
              <select className="field !w-44" value={fCv} onChange={(e) => setFCv(e.target.value)}>
                <option value="">Mọi chức vụ</option>
                {CHUC_VU_LIST.map((cv) => <option key={cv} value={cv}>{CHUC_VU_LABEL[cv]}</option>)}
              </select>
            </div>
            <div className="max-h-[560px] overflow-auto">
              <table className="w-full min-w-[540px] text-sm">
                <thead>
                  <tr>
                    <th className="th">Nhân viên</th>
                    <th className="th">Chức vụ</th>
                    <th className="th">Chi nhánh hiện tại</th>
                    <th className="th text-right">Lương CB</th>
                  </tr>
                </thead>
                <tbody>
                  {list?.map((n) => (
                    <tr key={n.maNV} onClick={() => setSelId(n.maNV)}
                      className={`cursor-pointer ${selId === n.maNV ? "bg-gold-wash" : "hover:bg-gold-wash/40"}`}>
                      <td className="td font-semibold text-ink">{n.hoTen}<div className="text-xs font-normal text-muted num">#{n.maNV} · {n.sdt}</div></td>
                      <td className="td text-xs">{CHUC_VU_LABEL[n.chucVu ?? ""] ?? n.chucVu}</td>
                      <td className="td text-xs text-muted">{n.tenCN.replace("FitLife Hub - ", "")}</td>
                      <td className="td text-right num font-semibold">{fmtMoney(n.luongCoBan)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!loading && list?.length === 0 && <Empty>Không tìm thấy nhân viên.</Empty>}
          </section>

          <section className="panel space-y-5 p-5">
            {!selId || !detail ? (
              <Empty>Chọn một nhân viên bên trái để xem lịch sử công tác, lịch sử lương, điều chuyển hoặc cập nhật lương.</Empty>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line pb-4">
                  <div>
                    <h2 className="text-lg font-extrabold text-ink">{detail.nhanVien.hoTen}</h2>
                    <div className="text-xs text-muted num">
                      #{detail.nhanVien.maNV} · {CHUC_VU_LABEL[detail.nhanVien.chucVu ?? ""] ?? detail.nhanVien.chucVu} · {detail.nhanVien.tenCN}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button className="btn btn-line !px-3 !py-1.5 !text-xs" onClick={() => { setNvEditing(detail.nhanVien); setNvForm({ hoTen: detail.nhanVien.hoTen, sdt: detail.nhanVien.sdt ?? "", maCN: detail.nhanVien.maCN, chucVu: detail.nhanVien.chucVu ?? "", ngayVaoLam: detail.nhanVien.ngayVaoLam, trangThai: detail.nhanVien.trangThai, luongCoBan: detail.nhanVien.luongCoBan }); setNvErr(null); setNvOpen(true); }}>
                      Sửa
                    </button>
                    <button className="btn btn-danger !px-3 !py-1.5 !text-xs" onClick={deleteEmployee}>Xóa</button>
                    <button className="btn btn-gold !px-3 !py-1.5 !text-xs" onClick={() => { setDcCn(detail.nhanVien.maCN); setDcCv(detail.nhanVien.chucVu ?? ""); setDcErr(null); setDcOpen(true); }}>
                      Điều chuyển
                    </button>
                    <button className="btn btn-ink !px-3 !py-1.5 !text-xs" onClick={() => { setLgMuc(detail.nhanVien.luongCoBan + 500000); setLgErr(null); setLgOpen(true); }}>
                      Cập nhật lương
                    </button>
                  </div>
                </div>

                {/* Tra cuu fn_ChiNhanhTaiThoiDiem */}
                <div className="rounded-md border border-gold/40 bg-gold-wash/60 p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-ink">fn_ChiNhanhTaiThoiDiem</span>
                    <input type="date" className="field !w-auto !py-0.5 text-xs" value={lookupDate} onChange={(e) => setLookupDate(e.target.value || todayLocal())} />
                  </div>
                  <div className="mt-2 text-sm text-ink">
                    {detail.taiNgay ? <>Ngày <b className="num">{fmtDate(lookupDate)}</b> thuộc: <b>{detail.taiNgay.tenCN}</b> ({detail.taiNgay.chucVu})</> : "Không có giai đoạn công tác vào ngày này."}
                  </div>
                </div>

                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Lịch sử công tác (LICH_SU_CONG_TAC)</h3>
                  <ul className="space-y-1.5 text-xs">
                    {detail.lichSuCongTac.map((c, i) => (
                      <li key={i} className={`flex items-center justify-between rounded border px-3 py-2 ${!c.ngayKetThuc ? "border-gold bg-gold-wash/50 font-semibold" : "border-line"}`}>
                        <span>{c.tenCN.replace("FitLife Hub - ", "")} · {c.chucVu}</span>
                        <span className="num text-muted">{fmtDate(c.ngayBatDau)} → {c.ngayKetThuc ? fmtDate(c.ngayKetThuc) : <b className="text-good">Hiện tại</b>}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Lịch sử lương (LICH_SU_LUONG)</h3>
                  <ul className="space-y-1.5 text-xs">
                    {detail.lichSuLuong.map((l, i) => (
                      <li key={i} className={`flex items-center justify-between rounded border px-3 py-2 ${!l.ngayHetHieuLuc ? "border-gold bg-gold-wash/50 font-semibold" : "border-line"}`}>
                        <span className="num font-bold text-ink">{fmtMoney(l.mucLuong)}</span>
                        <span className="num text-muted">{fmtDate(l.ngayHieuLuc)} → {l.ngayHetHieuLuc ? fmtDate(l.ngayHetHieuLuc) : <b className="text-good">Hiện hành</b>}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {tab === "congTac" && (
        <section className="panel space-y-4 p-5">
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <Label htmlFor="ns1c-cn">Chi nhánh</Label>
              <select id="ns1c-cn" className="field w-56" value={ns1cCn} onChange={(e) => setNs1cCn(Number(e.target.value))}>
                {branches?.map((b) => <option key={b.maCN} value={b.maCN}>{b.tenCN}</option>)}
              </select>
            </div>
            <div>
              <Label htmlFor="ns1c-ngay">Tại ngày lịch sử</Label>
              <input id="ns1c-ngay" type="date" className="field" value={ns1cNgay} onChange={(e) => setNs1cNgay(e.target.value || todayLocal())} />
            </div>
            <p className="pb-2 text-xs text-muted">Sử dụng index <code>IX_LSCT_MACN_THOIGIAN (MaCN, NgayBatDau)</code>.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead><tr><th className="th">Mã NV</th><th className="th">Họ tên PT</th><th className="th">Chức vụ</th><th className="th">Giai đoạn công tác</th></tr></thead>
              <tbody>
                {ptTaiNgay?.map((p) => (
                  <tr key={p.maNV} className="hover:bg-gold-wash/40">
                    <td className="td num text-muted">#{p.maNV}</td>
                    <td className="td font-semibold text-ink">{p.hoTen}</td>
                    <td className="td">{p.chucVu}</td>
                    <td className="td num text-muted">{fmtDate(p.ngayBatDau)} → {p.ngayKetThuc ? fmtDate(p.ngayKetThuc) : "Hiện tại"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {ptTaiNgay?.length === 0 && <Empty>Không có PT nào công tác tại chi nhánh này vào ngày đã chọn.</Empty>}
        </section>
      )}

      {tab === "luong" && (
        <div className="space-y-5">
          <section className="panel flex flex-wrap items-end justify-between gap-4 p-5">
            <div className="flex flex-wrap items-end gap-3">
              <div><Label htmlFor="p-m">Tháng</Label><select id="p-m" className="field w-24 num" value={thang} onChange={(e) => setThang(Number(e.target.value))}>{Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={m}>T{m}</option>)}</select></div>
              <div><Label htmlFor="p-y">Năm</Label><input id="p-y" type="number" className="field w-28 num" value={nam} onChange={(e) => setNam(Number(e.target.value))} /></div>
              <div>
                <Label htmlFor="p-cn">Lọc chi nhánh</Label>
                <select id="p-cn" className="field w-48" value={pCn} onChange={(e) => setPCn(e.target.value)}>
                  <option value="">Toàn hệ thống</option>
                  {branches?.map((b) => <option key={b.maCN} value={b.maCN}>{b.tenCN.replace("FitLife Hub - ", "")}</option>)}
                </select>
              </div>
            </div>
            <button className="btn btn-gold" disabled={busy} onClick={runPayroll}>{busy ? "Đang tính…" : `Chạy sp_TinhLuongThang(${thang}, ${nam})`}</button>
          </section>

          {runRes && (
            <Alert kind="ok" title={`Đã tính lương & hoa hồng tháng ${runRes.thang}/${runRes.nam} (${runRes.elapsedMs} ms)`}>
              <b>{runRes.soBangLuong}</b> bảng lương · <b>{runRes.soDongHoaHong}</b> dòng chi tiết hoa hồng · <b>{runRes.tongBuoiPT}</b> buổi PT hoàn thành · Tổng hoa hồng <b>{fmtMoney(runRes.tongHoaHong)}</b>.
            </Alert>
          )}

          {/* Minh chung NS1e: so sanh thiet ke cu vs thiet ke moi */}
          {payroll?.doiChieu && (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="panel border-t-[3px] border-t-gold-bright p-4">
                <div className="text-2xl font-extrabold text-ink num">{payroll.doiChieu.tongBuoi}</div>
                <div className="text-xs text-muted">Buổi PT hoàn thành T{thang}/{nam}</div>
              </div>
              <div className="panel border-t-[3px] border-t-danger p-4">
                <div className="text-2xl font-extrabold text-danger num">{payroll.doiChieu.saiThietKeCu} ({payroll.doiChieu.tyLeSaiCu}%)</div>
                <div className="text-xs text-muted">Gán sai CN nếu dùng thiết kế cũ (NHAN_VIEN.MaCN)</div>
              </div>
              <div className="panel border-t-[3px] border-t-good p-4">
                <div className="text-2xl font-extrabold text-good num">{payroll.doiChieu.saiThietKeMoi}</div>
                <div className="text-xs text-muted">Gán sai CN theo thiết kế mới (LICH_SU_CONG_TAC)</div>
              </div>
            </div>
          )}

          <section className="panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-sm">
                <thead>
                  <tr>
                    <th className="th">Nhân viên</th>
                    <th className="th">Chức vụ</th>
                    <th className="th text-right">Lương cơ bản</th>
                    <th className="th">Chi tiết hoa hồng (tách theo CN &amp; chính sách ngày tập)</th>
                    <th className="th text-right">Hoa hồng</th>
                    <th className="th text-right">Thực lãnh</th>
                  </tr>
                </thead>
                <tbody>
                  {payroll?.rows.map((r) => (
                    <tr key={r.maNV} className="hover:bg-gold-wash/40">
                      <td className="td font-semibold text-ink">{r.hoTen}<div className="text-xs font-normal text-muted num">#{r.maNV}</div></td>
                      <td className="td text-xs">{CHUC_VU_LABEL[r.chucVu ?? ""] ?? r.chucVu}</td>
                      <td className="td text-right num">{fmtMoney(r.luongCoBan)}</td>
                      <td className="td text-xs">
                        {r.chiTietHoaHong.length === 0 ? <span className="text-muted">—</span> : (
                          <div className="space-y-0.5">
                            {r.chiTietHoaHong.map((c, idx) => (
                              <div key={idx} className="num">
                                <b>{c.tenCN.replace("FitLife Hub - ", "")}</b> · CS#{c.maChinhSach}: {c.soBuoi} buổi × {fmtMoney(c.donGia)} = <b>{fmtMoney(c.thanhTien)}</b>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="td text-right font-semibold text-gold-deep num">{fmtMoney(r.tongHoaHong)}</td>
                      <td className="td text-right font-extrabold text-ink num">{fmtMoney(r.tongThucLanh)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {payroll?.rows.length === 0 && <Empty>Chưa có bảng lương cho tháng {thang}/{nam}. Hãy bấm nút <b>Chạy sp_TinhLuongThang</b> ở trên.</Empty>}
          </section>
        </div>
      )}

      {nvOpen && (
        <Modal title={nvEditing ? "Sửa nhân viên" : "Thêm nhân viên"} onClose={() => setNvOpen(false)}>
          <div className="space-y-4">
            <div><Label htmlFor="nv-ho-ten">Họ tên</Label><input id="nv-ho-ten" className="field" value={nvForm.hoTen} onChange={(e) => setNvForm({ ...nvForm, hoTen: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label htmlFor="nv-sdt">SĐT</Label><input id="nv-sdt" className="field" value={nvForm.sdt} onChange={(e) => setNvForm({ ...nvForm, sdt: e.target.value })} /></div>
              <div><Label htmlFor="nv-cn">Chi nhánh</Label><select id="nv-cn" className="field" value={nvForm.maCN} onChange={(e) => setNvForm({ ...nvForm, maCN: Number(e.target.value) })}>{branches?.map((b) => <option key={b.maCN} value={b.maCN}>{b.tenCN}</option>)}</select></div>
              <div><Label htmlFor="nv-cv">Chức vụ</Label><select id="nv-cv" className="field" value={nvForm.chucVu} onChange={(e) => setNvForm({ ...nvForm, chucVu: e.target.value })}>{CHUC_VU_LIST.map((cv) => <option key={cv} value={cv}>{CHUC_VU_LABEL[cv]}</option>)}</select></div>
              <div><Label htmlFor="nv-trang-thai">Trạng thái</Label><select id="nv-trang-thai" className="field" value={nvForm.trangThai} onChange={(e) => setNvForm({ ...nvForm, trangThai: e.target.value })}><option value="Dang lam">Đang làm</option><option value="Nghi viec">Nghỉ việc</option></select></div>
              <div><Label htmlFor="nv-ngay">Ngày vào làm</Label><input id="nv-ngay" type="date" className="field" value={nvForm.ngayVaoLam} onChange={(e) => setNvForm({ ...nvForm, ngayVaoLam: e.target.value })} /></div>
              <div><Label htmlFor="nv-luong">Lương cơ bản</Label><input id="nv-luong" type="number" min={0} step={100000} className="field num" value={nvForm.luongCoBan} onChange={(e) => setNvForm({ ...nvForm, luongCoBan: Number(e.target.value) })} /></div>
            </div>
            {nvErr && <Alert kind="err">{nvErr}</Alert>}
            <div className="flex justify-end gap-2"><button className="btn btn-line" onClick={() => setNvOpen(false)}>Hủy</button><button className="btn btn-gold" disabled={busy || nvForm.hoTen.trim().length < 2} onClick={saveEmployee}>{busy ? "Đang lưu…" : "Lưu nhân viên"}</button></div>
          </div>
        </Modal>
      )}

      {dcOpen && detail && (
        <Modal title={`Điều chuyển ${detail.nhanVien.hoTen}`} onClose={() => setDcOpen(false)}>
          <div className="space-y-4">
            <Alert kind="info">Thủ tục <code>sp_DieuChuyenNhanVien</code> sẽ đóng giai đoạn cũ vào ngày hôm trước và mở giai đoạn mới từ ngày điều chuyển trong cùng 1 transaction.</Alert>
            <div>
              <Label htmlFor="dc-cn">Chi nhánh mới</Label>
              <select id="dc-cn" className="field" value={dcCn} onChange={(e) => setDcCn(Number(e.target.value))}>
                {branches?.map((b) => <option key={b.maCN} value={b.maCN}>{b.tenCN}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label htmlFor="dc-ngay">Ngày điều chuyển</Label><input id="dc-ngay" type="date" className="field" value={dcNgay} onChange={(e) => setDcNgay(e.target.value)} /></div>
              <div>
                <Label htmlFor="dc-cv">Chức vụ mới</Label>
                <select id="dc-cv" className="field" value={dcCv} onChange={(e) => setDcCv(e.target.value)}>
                  {CHUC_VU_LIST.map((cv) => <option key={cv} value={cv}>{CHUC_VU_LABEL[cv]}</option>)}
                </select>
              </div>
            </div>
            {dcErr && <Alert kind="err">{dcErr}</Alert>}
            <div className="flex justify-end gap-2">
              <button className="btn btn-line" onClick={() => setDcOpen(false)}>Hủy</button>
              <button className="btn btn-gold" disabled={busy} onClick={doTransfer}>Xác nhận điều chuyển</button>
            </div>
          </div>
        </Modal>
      )}

      {lgOpen && detail && (
        <Modal title={`Cập nhật lương ${detail.nhanVien.hoTen}`} onClose={() => setLgOpen(false)}>
          <div className="space-y-4">
            <Alert kind="info">Thủ tục <code>sp_CapNhatLuong</code> giữ lại toàn bộ lịch sử mức lương cũ để tính lại lương các kỳ trước luôn chính xác.</Alert>
            <div><Label htmlFor="lg-muc">Mức lương cơ bản mới (₫)</Label><input id="lg-muc" type="number" step={100000} className="field num" value={lgMuc} onChange={(e) => setLgMuc(Number(e.target.value))} /></div>
            <div><Label htmlFor="lg-ngay">Ngày hiệu lực</Label><input id="lg-ngay" type="date" className="field" value={lgNgay} onChange={(e) => setLgNgay(e.target.value)} /></div>
            {lgErr && <Alert kind="err">{lgErr}</Alert>}
            <div className="flex justify-end gap-2">
              <button className="btn btn-line" onClick={() => setLgOpen(false)}>Hủy</button>
              <button className="btn btn-gold" disabled={busy} onClick={doSalary}>Lưu mức lương mới</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
