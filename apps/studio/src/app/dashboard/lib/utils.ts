export function matchesDateRange(dateStr: string, range: string): boolean {
  if (range === "all") return true;
  if (!dateStr) return true;

  const date = new Date(dateStr);

  if (isNaN(date.getTime())) return true;

  const now = Date.now();
  const DAY = 86400000; // 24 * 60 * 60 * 1000

  switch (range) {
    case "7d":
      return date.getTime() >= now - 7 * DAY;
    case "30d":
      return date.getTime() >= now - 30 * DAY;
    case "90d":
      return date.getTime() >= now - 90 * DAY;
    case "6m":
      return date.getTime() >= now - 180 * DAY;
    case "1y":
      return date.getTime() >= now - 365 * DAY;
    case "older":
      return date.getTime() < now - 365 * DAY;
    default:
      return true;
  }
}