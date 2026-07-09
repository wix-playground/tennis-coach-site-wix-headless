const PENDING_BOOKING_SELECTION_KEY = "tennis-coach.pending-booking-selection";

export interface PendingBookingSelection {
  serviceId?: string;
  date?: string;
  slotTime?: string;
}

type PendingBookingSelectionPatch = {
  [Key in keyof PendingBookingSelection]?: PendingBookingSelection[Key] | null;
};

export function getPendingBookingSelection(): PendingBookingSelection {
  if (!isStorageAvailable()) return {};

  try {
    const data = localStorage.getItem(PENDING_BOOKING_SELECTION_KEY);
    if (!data) return {};

    const parsed = JSON.parse(data) as PendingBookingSelection;

    return {
      ...(typeof parsed.serviceId === "string" && parsed.serviceId ? { serviceId: parsed.serviceId } : {}),
      ...(typeof parsed.date === "string" && parsed.date ? { date: parsed.date } : {}),
      ...(typeof parsed.slotTime === "string" && parsed.slotTime ? { slotTime: parsed.slotTime } : {}),
    };
  } catch {
    return {};
  }
}

export function savePendingBookingSelection(patch: PendingBookingSelectionPatch): void {
  if (!isStorageAvailable()) return;

  try {
    const nextSelection: PendingBookingSelection = {
      ...getPendingBookingSelection(),
    };

    Object.entries(patch).forEach(([key, value]) => {
      const selectionKey = key as keyof PendingBookingSelection;
      if (typeof value === "string" && value) {
        nextSelection[selectionKey] = value;
      } else {
        delete nextSelection[selectionKey];
      }
    });

    if (Object.keys(nextSelection).length === 0) {
      localStorage.removeItem(PENDING_BOOKING_SELECTION_KEY);
      return;
    }

    localStorage.setItem(PENDING_BOOKING_SELECTION_KEY, JSON.stringify(nextSelection));
  } catch {
    // Ignore storage failures; they should not block browsing or booking.
  }
}

export function clearPendingBookingSelection(): void {
  if (!isStorageAvailable()) return;

  try {
    localStorage.removeItem(PENDING_BOOKING_SELECTION_KEY);
  } catch {
    // Ignore storage failures; booking completion should continue.
  }
}

export function getDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string | undefined): Date | null {
  if (!dateKey) return null;

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;

  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));

  return getDateKey(date) === dateKey ? date : null;
}

function isStorageAvailable(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}
