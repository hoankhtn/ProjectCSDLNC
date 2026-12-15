import { getTimeBarPosition } from "../../utils/time";

interface HoursBarProps {
  openTime: string;
  closeTime: string;
  large?: boolean;
}

export function HoursBar({ openTime, closeTime, large = false }: HoursBarProps) {
  const position = getTimeBarPosition(openTime, closeTime);
  return (
    <div className={`hours-bar-wrap ${large ? "hours-large" : ""}`}>
      <div className="hours-track" aria-label={`Mở cửa từ ${openTime} đến ${closeTime}`}>
        <span className="hours-range" style={{ left: `${position.left}%`, width: `${position.width}%` }} />
      </div>
      {large && <div className="hours-labels"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>24h</span></div>}
    </div>
  );
}
