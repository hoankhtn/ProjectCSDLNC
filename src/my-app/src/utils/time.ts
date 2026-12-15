export interface TimeBarPosition {
  left: number;
  width: number;
}

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function getTimeBarPosition(openTime: string, closeTime: string): TimeBarPosition {
  const openMinutes = toMinutes(openTime);
  const closeMinutes = toMinutes(closeTime);

  return {
    left: (openMinutes / 1440) * 100,
    width: ((closeMinutes - openMinutes) / 1440) * 100,
  };
}
