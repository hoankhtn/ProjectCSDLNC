import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { AppError } from "./errors";

const N = 16384, R = 8, P = 1;

// ---------- Mat khau (scrypt, khong luu mat khau goc) ----------
function scryptAsync(pw: string, salt: Buffer, len: number): Promise<Buffer> {
  return new Promise((res, rej) => scryptCb(pw, salt, len, { N, r: R, p: P }, (e, k) => (e ? rej(e) : res(k))));
}

export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(pw, salt, 32);
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(pw: string, stored: string): Promise<boolean> {
  const [alg, n, r, p, salt, hash] = stored.split("$");
  if (alg !== "scrypt" || !salt || !hash || Number(n) !== N || Number(r) !== R || Number(p) !== P) return false;
  const key = await scryptAsync(pw, Buffer.from(salt, "base64"), 32);
  const want = Buffer.from(hash, "base64");
  return key.length === want.length && timingSafeEqual(key, want);
}

export function checkPasswordPolicy(pw: string) {
  if (pw.length < 8 || pw.length > 100) throw new AppError("Mật khẩu phải từ 8 đến 100 ký tự.");
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) throw new AppError("Mật khẩu phải có cả chữ và số.");
}

export function randomPassword(): string {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const b = randomBytes(10);
  let s = "";
  for (const x of b) s += a[x % a.length];
  return s + "7";
}

