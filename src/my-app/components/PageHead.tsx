export function Chips({ label }: { label: string }) {
  return (
    <div className="chips">
      <span className="chip">{label}</span>
      <span className="chip muted">Dữ liệu minh họa</span>
    </div>
  );
}

export function PageHead({ eyebrow, title, chip }: { eyebrow: string; title: string; chip: string }) {
  return (
    <div className="page-head">
      <div className="eyebrow">{eyebrow}</div>
      <h1>{title}</h1>
      <Chips label={chip} />
    </div>
  );
}
