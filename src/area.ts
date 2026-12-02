import { AREAS, DEFAULT_AREA, type Area } from "./domain/types";

/* The area picked last time (Priority page, task dialog). Remembered in this browser only. */
const AREA_KEY = "focus-list.area";

export function readArea(): Area {
  try {
    const saved = localStorage.getItem(AREA_KEY);
    return AREAS.find((a) => a === saved) ?? DEFAULT_AREA;
  } catch {
    return DEFAULT_AREA;
  }
}

export function saveArea(area: Area): void {
  try {
    localStorage.setItem(AREA_KEY, area);
  } catch {
    /* no storage: the choice lasts until reload */
  }
}
