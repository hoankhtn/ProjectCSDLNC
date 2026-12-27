import { connection } from "next/server";
import { InventoryTable } from "@/components/InventoryTable";
import { PageHead } from "@/components/PageHead";
import { getInventory, getMe } from "@/lib/server/sales";

export default async function InventoryPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await connection(); // luôn render theo từng yêu cầu, không đụng DB lúc build
  const { q } = await searchParams;
  const [me, { items, summary }] = await Promise.all([getMe(), getInventory()]);

  return (
    <>
      <PageHead eyebrow="Sản phẩm bán lẻ · Số lượng tồn tại chi nhánh" title="Tồn kho chi nhánh" chip={me.chiNhanh.label} />
      <div className="grid-3">
        <div className="card"><div className="label">Mặt hàng</div><div className="big">{summary.matHang}</div></div>
        <div className="card"><div className="label">Sắp hết hàng</div><div className="big warn">{summary.sapHet}</div></div>
        <div className="card"><div className="label">Hết hàng</div><div className="big bad">{summary.het}</div></div>
      </div>
      <InventoryTable items={items} initialQuery={q ?? ""} />
    </>
  );
}
