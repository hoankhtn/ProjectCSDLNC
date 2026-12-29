// Tao tai khoan QUAN LY dau tien (va tuy chon vai PT/hoi vien mau) trong SQL Server.
// Dung:  npm run seed:accounts -- --user quanly --name "Quan tri he thong" [--password MatKhau123] [--sample 3]
// Can chay data/02_TaiKhoan_NhatKy.sql truoc. Doc ket noi tu .env.local.
import { randomBytes, scryptSync } from "node:crypto";
import sql from "mssql";

const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > -1 ? process.argv[i + 1] : d; };
const hash = (pw) => {
  const salt = randomBytes(16);
  return `scrypt$16384$8$1$${salt.toString("base64")}$${scryptSync(pw, salt, 32, { N: 16384, r: 8, p: 1 }).toString("base64")}`;
};
const gen = () => { const a = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"; return [...randomBytes(10)].map((x) => a[x % a.length]).join("") + "7"; };

const cfg = process.env.DB_CONNECTION_STRING || {
  server: process.env.DB_SERVER, port: Number(process.env.DB_PORT ?? 1433), user: process.env.DB_USER, password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME ?? "FitLifeHub", options: { encrypt: process.env.DB_ENCRYPT === "true", trustServerCertificate: process.env.DB_TRUST_CERT !== "false" },
};
if (!process.env.DB_CONNECTION_STRING && !process.env.DB_SERVER) { console.error("Chua cau hinh DB_SERVER trong .env.local"); process.exit(1); }

const pool = await new sql.ConnectionPool(cfg).connect();
const out = [];
async function add(ten, vaiTro, hoTen, maNV, maHV, pw) {
  const mk = pw ?? gen();
  try {
    await pool.request().input("t", ten).input("h", hash(mk)).input("v", vaiTro).input("n", sql.NVarChar(100), hoTen).input("nv", sql.Int, maNV).input("hv", sql.Int, maHV)
      .query("INSERT dbo.TAI_KHOAN(TenDangNhap, MatKhauHash, VaiTro, HoTen, MaNV, MaHV) VALUES (@t,@h,@v,@n,@nv,@hv)");
    out.push([ten, vaiTro, mk]);
  } catch (e) { console.warn(`Bo qua ${ten}: ${e.message.includes("UX_TK_") ? "da ton tai" : e.message}`); }
}

await add(arg("user", "bangiamdoc"), "BanGiamDoc", arg("name", "Ban giám đốc"), null, null, arg("password"));
const n = Number(arg("sample", "0"));
if (n > 0) {
  const ql = await pool.request().query(`SELECT TOP (1) MaNV, HoTen FROM dbo.NHAN_VIEN WHERE ChucVu LIKE N'Quan ly%' AND TrangThai = N'Dang lam' ORDER BY MaNV`);
  for (const r of ql.recordset) await add(`qlcn${r.MaNV}`, "QuanLyCN", r.HoTen, r.MaNV, null);
  const lt = await pool.request().query(`SELECT TOP (1) MaNV, HoTen FROM dbo.NHAN_VIEN WHERE ChucVu LIKE N'Le tan%' AND TrangThai = N'Dang lam' ORDER BY MaNV`);
  for (const r of lt.recordset) await add(`letan${r.MaNV}`, "LeTan", r.HoTen, r.MaNV, null);
  const bh = await pool.request().query(`SELECT TOP (1) MaNV, HoTen FROM dbo.NHAN_VIEN WHERE ChucVu LIKE N'%ban hang%' AND TrangThai = N'Dang lam' ORDER BY MaNV`);
  for (const r of bh.recordset) await add(`banhang${r.MaNV}`, "BanHang", r.HoTen, r.MaNV, null);
  const pts = await pool.request().query(`SELECT TOP (${n}) MaNV, HoTen FROM dbo.NHAN_VIEN WHERE ChucVu LIKE N'PT%' AND TrangThai = N'Dang lam' ORDER BY MaNV`);
  for (const r of pts.recordset) await add(`pt${r.MaNV}`, "PT", r.HoTen, r.MaNV, null);
  const hvs = await pool.request().query(`SELECT TOP (${n}) MaHV, HoTen FROM dbo.HOI_VIEN ORDER BY MaHV`);
  for (const r of hvs.recordset) await add(`hv${r.MaHV}`, "HoiVien", r.HoTen, null, r.MaHV);
}
await pool.close();
console.log("\nTai khoan da tao (LUU LAI MAT KHAU, se khong hien thi lai):");
for (const [t, v, m] of out) console.log(`  ${v.padEnd(8)} ${t.padEnd(12)} ${m}`);
