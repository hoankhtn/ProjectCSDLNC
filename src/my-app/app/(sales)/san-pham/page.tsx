import { connection } from "next/server";
import { PageHead } from "@/components/PageHead";
import { money } from "@/lib/format";
import { getInventory, getMe } from "@/lib/server/sales";

export default async function ProductsPage() {
  await connection(); // luôn render theo từng yêu cầu, không đụng DB lúc build
  const [me, { items }] = await Promise.all([getMe(), getInventory()]);
  return (
    <>
      <PageHead eyebrow="Sản phẩm bán lẻ · Danh mục tại chi nhánh" title="Sản phẩm" chip={me.chiNhanh.label} />
      <div className="card">
        <table>
          <thead><tr><th>Mã SP</th><th>Tên sản phẩm</th><th>Loại</th><th className="r">Giá bán</th></tr></thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.maSP}><td>{i.code}</td><td className="strong">{i.ten}</td><td>{i.loai}</td><td className="r nowrap">{money(i.giaBan)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
