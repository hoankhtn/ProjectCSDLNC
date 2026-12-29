"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { api, useApi } from "@/lib/client";
import type { ChiNhanh, GoiPTHoiVien, HoiVien, KhungGio, PT } from "@/lib/types";
import { fmtDate, fromMinutes, overlaps, toMinutes, todayLocal } from "@/lib/util";
import { Alert, DayRail, Label, PageHead, Picker } from "@/components/ui";
import { useToast } from "@/components/toast";

const DURATIONS = [30, 45, 60, 90];

export default function BookingForm({ fixedMember, fixedMaCN, historyHref, showRaceTest = false }: {
  fixedMember?: HoiVien;
  fixedMaCN?: number;
  historyHref: (maHV: number) => string;
  showRaceTest?: boolean;
}) {
  const toast = useToast();
  const { data: branches } = useApi<ChiNhanh[]>("/api/chi-nhanh");
  const [pickedCN, setMaCN] = useState<number | null>(fixedMaCN ?? null);
  const maCN = fixedMaCN ?? pickedCN ?? branches?.[0]?.maCN ?? null;
  const [ngay, setNgay] = useState(todayLocal());
  const [pickedHv, setHv] = useState<HoiVien | null>(null);
  const hv = fixedMember ?? pickedHv;
  const [pt, setPt] = useState<PT | null>(null);
  const [start, setStart] = useState("18:00");
  const [dur, setDur] = useState(60);
  const [busy, setBusy] = useState(false);
  const [serverErr, setServerErr] = useState<{ kind: string; text: string } | null>(null);
  const [done, setDone] = useState<{ maLH: number; text: string } | null>(null);
  const [raceResult, setRaceResult] = useState<{ ok: number; blocked: number; details: string[] } | null>(null);

  const cn = branches?.find((b) => b.maCN === maCN) ?? null;
  const open = cn?.gioMoCua ?? "05:30";
  const close = cn?.gioDongCua ?? "22:00";

  const { data: goi, loading: goiLoading } = useApi<GoiPTHoiVien[]>(hv ? `/api/hoi-vien/${hv.maHV}/goi?ngay=${ngay}` : null);
  const { data: day, reload: reloadDay } = useApi<{ pt: KhungGio[]; hoiVien: KhungGio[] }>(
    pt ? `/api/lich-hen/ngay?maPT=${pt.maPT}&ngay=${ngay}${hv ? `&maHV=${hv.maHV}` : ""}` : null,
  );

  const end = fromMinutes(toMinutes(start) + dur);
  const outOfHours = toMinutes(start) < toMinutes(open) || toMinutes(end) > toMinutes(close);
  const ptClash = useMemo(
    () => day?.pt.filter((b) =>
      b.maLH !== done?.maLH &&
      overlaps(start, end, b.gioBatDau, b.gioKetThuc),
    ) ?? [],
    [day, start, end, done],
  );
  const hvClash = useMemo(
    () => day?.hoiVien.filter((b) =>
      b.maLH !== done?.maLH &&
      b.maPT !== pt?.maPT &&
      overlaps(start, end, b.gioBatDau, b.gioKetThuc),
    ) ?? [],
    [day, start, end, done, pt],
  );
  const noPackage = !!hv && !goiLoading && goi !== null && goi.length === 0;
  const past = ngay < todayLocal();

  const freeSlots = useMemo(() => {
    if (!pt || !day) return [];
    const out: string[] = [];
    for (let m = toMinutes(open); m + dur <= toMinutes(close); m += 30) {
      const s = fromMinutes(m);
      const e = fromMinutes(m + dur);
      if (!day.pt.some((b) => overlaps(s, e, b.gioBatDau, b.gioKetThuc))) out.push(s);
    }
    return out;
  }, [pt, day, open, close, dur]);

  const canSubmit = !!(hv && pt && cn) && !busy && ptClash.length === 0 && !outOfHours && !noPackage && !past && !goiLoading;

  function resetResult() {
    setServerErr(null);
    setDone(null);
    setRaceResult(null);
  }

  async function submit() {
    if (!hv || !pt || !cn) return;
    setBusy(true);
    resetResult();
    try {
      const r = await api<{ maLH: number }>("/api/lich-hen", {
        method: "POST",
        json: { maPT: pt.maPT, maHV: hv.maHV, maCN: cn.maCN, ngay, gioBatDau: start, gioKetThuc: end },
      });
      setDone({ maLH: r.maLH, text: `${hv.hoTen} · ${pt.hoTen} · ${fmtDate(ngay)} ${start}–${end}` });
      toast("ok", `Đặt lịch thành công (mã #${r.maLH}).`);
      reloadDay();
    } catch (e) {
      const err = e as Error & { kind?: string };
      setServerErr({ kind: err.kind ?? "server", text: err.message });
      if (err.kind === "overbooking") reloadDay();
    } finally {
      setBusy(false);
    }
  }

  // Mo phong Vấn đề 2: gui 2 request dong thoi cho cung PT & khung gio
  async function testConcurrency() {
    if (!hv || !pt || !cn) return;
    setBusy(true);
    resetResult();
    const payload = { maPT: pt.maPT, maHV: hv.maHV, maCN: cn.maCN, ngay, gioBatDau: start, gioKetThuc: end };
    const calls = await Promise.allSettled([
      api<{ maLH: number }>("/api/lich-hen", { method: "POST", json: payload }),
      api<{ maLH: number }>("/api/lich-hen", { method: "POST", json: payload }),
    ]);
    let okCount = 0;
    let blockedCount = 0;
    const details: string[] = [];
    calls.forEach((c, idx) => {
      if (c.status === "fulfilled") {
        okCount++;
        details.push(`Session ${idx + 1}: THÀNH CÔNG — tạo lịch #${c.value.maLH}`);
      } else {
        blockedCount++;
        details.push(`Session ${idx + 1}: BỊ CHẶN — ${(c.reason as Error).message}`);
      }
    });
    setRaceResult({ ok: okCount, blocked: blockedCount, details });
    reloadDay();
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHead
        title="Đặt lịch tập PT 1-1"
        sub={fixedMember ? "Chọn chi nhánh, PT và khung giờ bạn muốn tập. Khung giờ đã có người đặt sẽ được đánh dấu." : "Giải quyết Vấn đề 2 (Overbooking): khóa tuần tự sp_getapplock + Filtered Unique Index + Trigger kiểm tra chồng lấn khoảng thời gian."}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <section className="panel space-y-5 p-5" aria-label="Thông tin đặt lịch">
          <div>
            <Label htmlFor="cn">Chi nhánh</Label>
            <select id="cn" className="field" disabled={Boolean(fixedMaCN)} value={maCN ?? ""} onChange={(e) => { setMaCN(Number(e.target.value)); setPt(null); resetResult(); }}>
              {branches?.map((b) => <option key={b.maCN} value={b.maCN}>{b.tenCN}</option>)}
            </select>
            {cn && <p className="mt-1 text-xs text-muted">Mở cửa {cn.gioMoCua}–{cn.gioDongCua}</p>}
          </div>
          <div>
            <Label htmlFor="ngay">Ngày tập</Label>
            <input id="ngay" type="date" className="field" min={todayLocal()} value={ngay} onChange={(e) => { setNgay(e.target.value || todayLocal()); setPt(null); resetResult(); }} />
          </div>

          {!fixedMember && (
            <Picker<HoiVien>
              label="Hội viên" placeholder="Nhập tên, SĐT hoặc mã hội viên" value={pickedHv} onChange={(v) => { setHv(v); resetResult(); }}
              urlFor={(q) => `/api/hoi-vien?q=${encodeURIComponent(q)}`} getKey={(h) => h.maHV}
              primary={(h) => h.hoTen} secondary={(h) => `#${h.maHV}${h.sdt ? " · " + h.sdt : ""}`}
            />
          )}
          {hv && (
            <div className="rounded-md border border-line bg-wash p-3 text-sm">
              {goiLoading && <span className="text-muted">Đang kiểm tra gói PT…</span>}
              {goi?.map((g) => (
                <div key={g.maHVGoi} className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate">{g.tenGoi}</span>
                  <span className="shrink-0 font-bold text-gold-deep num">còn {g.soBuoiPTConLai} buổi</span>
                </div>
              ))}
              {noPackage && <span className="font-semibold text-danger">Không có gói PT còn hiệu lực hoặc đã hết buổi vào ngày này.</span>}
            </div>
          )}

          <Picker<PT>
            label="Huấn luyện viên (PT)" placeholder="Tên hoặc mã PT tại chi nhánh" minChars={0} value={pt} onChange={(v) => { setPt(v); resetResult(); }}
            disabled={!cn} urlFor={(q) => `/api/pt?maCN=${maCN}&ngay=${ngay}&q=${encodeURIComponent(q)}`} getKey={(p) => p.maPT}
            primary={(p) => p.hoTen} secondary={(p) => `#${p.maPT}`} hint="Chỉ hiện PT đang công tác tại chi nhánh vào ngày đã chọn (theo LICH_SU_CONG_TAC)."
          />
        </section>

        <section className="panel space-y-5 p-5" aria-label="Khung giờ">
          <div className="flex flex-wrap items-end gap-4">
            <div className="w-32">
              <Label htmlFor="gio">Giờ bắt đầu</Label>
              <input id="gio" type="time" step={900} className="field num" value={start} onChange={(e) => { setStart(e.target.value || "08:00"); resetResult(); }} />
            </div>
            <div className="w-36">
              <Label htmlFor="dur">Thời lượng</Label>
              <select id="dur" className="field" value={dur} onChange={(e) => { setDur(Number(e.target.value)); resetResult(); }}>
                {DURATIONS.map((d) => <option key={d} value={d}>{d} phút</option>)}
              </select>
            </div>
            <p className="pb-2 text-sm text-muted num">Kết thúc lúc <b className="text-ink">{end}</b></p>
          </div>

          {pt ? (
            <>
              <div>
                <h2 className="mb-2 text-sm font-bold text-ink">Lịch của {pt.hoTen} ngày {fmtDate(ngay)}</h2>
                <DayRail
                  open={open} close={close} proposed={{ start, end }} conflict={ptClash.length > 0}
                  busy={(day?.pt ?? []).map((b) => ({ start: b.gioBatDau, end: b.gioKetThuc, label: b.tenHV }))}
                  mine={(day?.hoiVien ?? []).filter((b) => b.maPT !== pt.maPT).map((b) => ({ start: b.gioBatDau, end: b.gioKetThuc, label: b.tenPT }))}
                />
              </div>
              {freeSlots.length > 0 && (
                <div>
                  <h3 className="mb-2 text-xs font-semibold text-muted">Giờ còn trống ({dur} phút)</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {freeSlots.slice(0, 28).map((s) => (
                      <button key={s} type="button" onClick={() => { setStart(s); resetResult(); }}
                        className={`rounded-md border px-2.5 py-1 text-xs font-semibold num ${s === start ? "border-gold-deep bg-gold-bright text-ink" : "border-line bg-paper hover:border-gold hover:bg-gold-wash"}`}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {day && freeSlots.length === 0 && <Alert kind="warn" title="PT đã kín lịch">Không còn khung {dur} phút nào trống trong ngày này. Hãy đổi ngày hoặc chọn PT khác.</Alert>}
            </>
          ) : (
            <div className="rounded-md border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
              Chọn PT để xem lịch trong ngày và các khung giờ còn trống.
            </div>
          )}

          <div className="space-y-3" aria-live="polite">
            {ptClash.length > 0 && (
              <Alert kind="warn" title="Cảnh báo overbooking">
                {pt?.hoTen} đã có lịch {ptClash.map((b) => `${b.gioBatDau}–${b.gioKetThuc} (${b.tenHV})`).join(", ")} trùng với khung {start}–{end}. Hãy chọn khung giờ khác.
              </Alert>
            )}
            {hvClash.length > 0 && ptClash.length === 0 && (
              <Alert kind="info" title="Hội viên đã có lịch khác">
                {hv?.hoTen} đang có lịch PT lúc {hvClash.map((b) => `${b.gioBatDau}–${b.gioKetThuc}`).join(", ")} cùng ngày — kiểm tra lại trước khi đặt.
              </Alert>
            )}
            {outOfHours && <Alert kind="warn" title="Ngoài giờ mở cửa">Khung giờ phải nằm trong {open}–{close}.</Alert>}
            {past && <Alert kind="warn">Không thể đặt lịch trong quá khứ.</Alert>}
            {serverErr && (
              <Alert kind={serverErr.kind === "overbooking" ? "warn" : "err"} title={serverErr.kind === "overbooking" ? "Không thể đặt: trùng lịch" : "Không thể đặt lịch"}>
                {serverErr.text}
              </Alert>
            )}
            {done && (
              <Alert kind="ok" title={`Đặt lịch thành công · mã #${done.maLH}`}>
                {done.text}.{" "}
                <Link className="font-bold underline" href={historyHref(hv?.maHV ?? 0)}>Xem lịch sử</Link>
              </Alert>
            )}
            {raceResult && (
              <Alert kind={raceResult.ok <= 1 && raceResult.blocked >= 1 ? "ok" : "warn"} title={`Kết quả kiểm thử 2 giao dịch đồng thời: ${raceResult.ok} thành công · ${raceResult.blocked} bị chặn`}>
                <ul className="mt-1 space-y-1 font-mono text-xs">
                  {raceResult.details.map((d, i) => <li key={i}>{d}</li>)}
                </ul>
              </Alert>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <p className="text-xs text-muted">3 lớp bảo vệ: <code>sp_getapplock</code> + Filtered Unique Index + Trigger.</p>
            <div className="flex flex-wrap gap-2">
              {showRaceTest && (
                <button className="btn btn-ink" disabled={!canSubmit} onClick={testConcurrency} title="Gửi đồng thời 2 request giống hệt nhau để chứng minh chống Overbooking">
                  Test 2 request đồng thời
                </button>
              )}
              <button className="btn btn-line" onClick={() => { if (!fixedMember) setHv(null); setPt(null); resetResult(); }}>Làm mới</button>
              <button className="btn btn-gold" disabled={!canSubmit} onClick={submit}>{busy ? "Đang đặt…" : "Xác nhận đặt lịch"}</button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
