import { availabilityCalendar, bookings, extendedBookings, services } from "@wix/bookings";
import { TIME_FORMAT } from "./constants";
import { formatDisplayDate } from "./date-utils";

export interface BookingService {
  id: string;
  name: string;
  description: string;
  price: string;
  duration: string;
}

export interface BookingData {
  name?: string;
  email?: string;
  phone?: string;
  trainingLocation: string;
  notes?: string;
  serviceId?: string;
  serviceName?: string;
  servicePrice?: string;
  serviceDuration?: string;
  date?: string;
  time?: string;
  displayDate?: string;
  displayTime?: string;
}

export interface TimeSlot {
  time: string;
  display: string;
  available: boolean;
  entity: any;
}

export interface MemberBookingSummary {
  id: string;
  revision: string;
  serviceId: string;
  serviceName: string;
  servicePrice: string;
  serviceDuration: string;
  status: string;
  startDate: string;
  displayDate: string;
  displayTime: string;
  memberId?: string;
  name: string;
  email: string;
  phone: string;
  trainingLocation: string;
  notes: string;
  allowedActions: {
    cancel: boolean;
    reschedule: boolean;
  };
  cancellationFeeStatus?: string;
}

interface WixService {
  _id: string;
  id?: string;
  name: string;
  [key: string]: any;
}

interface WixBookingResponse {
  booking?: {
    _id?: string | null;
    id?: string | null;
  };
  [key: string]: any;
}

export async function getServices(): Promise<WixService[]> {
  try {
    const { items } = await services.queryServices().find();
    return items as WixService[];
  } catch (error) {
    console.error("Error fetching services:", error);
    throw error;
  }
}

export async function getBookableServices(): Promise<BookingService[]> {
  const availableServices = await getServices();

  return availableServices
    .filter((service) => !service.hidden && service.onlineBooking?.enabled !== false)
    .map(mapWixService)
    .filter((service) => Boolean(service.id));
}

export async function getAvailableSlots(
  date: Date,
  serviceId: string
): Promise<TimeSlot[]> {
  try {
    if (!serviceId) {
      throw new Error("No service selected");
    }

    const tomorrow = new Date(date);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const availability = await availabilityCalendar.queryAvailability(
      {
        filter: {
          serviceId: [serviceId],
          startDate: date.toISOString(),
          endDate: tomorrow.toISOString(),
        },
      },
      { timezone: getBookingTimeZone() }
    );

    const now = Date.now();

    return (availability.availabilityEntries || [])
      .map((item) => {
        const startDate = item.slot?.startDate || "";
        const slotStart = new Date(startDate);
        const slotStartTime = slotStart.getTime();

        if (!Number.isFinite(slotStartTime) || slotStartTime <= now) {
          return null;
        }

        return {
          time: startDate,
          display: Intl.DateTimeFormat("en-US", TIME_FORMAT).format(slotStart),
          available: Boolean(item.bookable),
          entity: item,
        };
      })
      .filter((slot): slot is TimeSlot => Boolean(slot));
  } catch (error) {
    console.error("Error fetching available slots:", error);
    throw error;
  }
}

function getBookingTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

export async function createBooking(
  bookingData: BookingData,
  selectedSlot: TimeSlot
): Promise<WixBookingResponse> {
  try {
    const [firstName, ...lastNameParts] = (bookingData.name || "").trim().split(" ");
    const lastName = lastNameParts.join(" ");

    return await bookings.createBooking({
      bookedEntity: selectedSlot.entity,
      totalParticipants: 1,
      contactDetails: {
        firstName: firstName || undefined,
        lastName,
        fullAddress: {
          addressLine: bookingData.trainingLocation,
        },
        email: bookingData.email,
        phone: bookingData.phone,
      },
      additionalFields: bookingData.notes
        ? [
            {
              _id: "notes",
              value: bookingData.notes,
            },
          ]
        : [],
    } as any);
  } catch (error) {
    console.error("Error creating booking:", error);
    throw error;
  }
}

export async function listUpcomingMemberBookings(memberId: string): Promise<MemberBookingSummary[]> {
  const now = new Date();

  return (await listExtendedBookings({
    filter: {
      startDate: { $gte: now.toISOString() },
    },
    sort: [{ fieldName: "startDate", order: "ASC" }],
  }))
    .map(mapExtendedBooking)
    .filter((booking) => {
      const status = booking.status.toUpperCase();
      return (
        booking.memberId === memberId &&
        new Date(booking.startDate).getTime() >= now.getTime() &&
        status !== "CANCELED" &&
        status !== "DECLINED"
      );
    });
}

export async function getMemberBooking(
  bookingId: string,
  memberId: string
): Promise<MemberBookingSummary | null> {
  const [extendedBooking] = await listExtendedBookings({
    filter: { id: bookingId },
    limit: 1,
  });
  const booking = extendedBooking ? mapExtendedBooking(extendedBooking) : null;
  return booking?.memberId === memberId ? booking : null;
}

export async function cancelMemberBooking(booking: MemberBookingSummary): Promise<void> {
  await bookings.cancelBooking(booking.id, {
    revision: booking.revision,
  } as any);
}

export async function rescheduleMemberBooking(
  booking: MemberBookingSummary,
  selectedSlot: TimeSlot
): Promise<void> {
  const slot = selectedSlot.entity?.slot || selectedSlot.entity?.bookableSlot || selectedSlot.entity;
  await bookings.rescheduleBooking(booking.id, slot, {
    revision: booking.revision,
  } as any);
}

function mapWixService(service: WixService): BookingService {
  return {
    id: getServiceId(service),
    name: service.name,
    description: service.description || "",
    price: formatServicePrice(service),
    duration: formatServiceDuration(service),
  };
}

interface ExtendedBookingsQueryOptions {
  filter?: Record<string, any>;
  sort?: Array<{ fieldName: string; order: "ASC" | "DESC" }>;
  limit?: number;
}

async function listExtendedBookings(options: ExtendedBookingsQueryOptions = {}): Promise<any[]> {
  const pageLimit = options.limit || 100;
  const items: any[] = [];
  let cursor: string | undefined;

  do {
    const query = cursor
      ? {
          cursorPaging: {
            limit: Math.min(pageLimit - items.length, 100),
            cursor,
          },
        }
      : {
          filter: options.filter,
          sort: options.sort,
          cursorPaging: {
            limit: Math.min(pageLimit, 100),
          },
        };

    const response = await extendedBookings.queryExtendedBookings(
      query as any,
      {
        withBookingAllowedActions: true,
        withBookingFeeDetails: true,
      } as any
    );

    items.push(...((response.extendedBookings || []) as any[]));
    cursor = response.pagingMetadata?.cursors?.next || undefined;
  } while (cursor && items.length < pageLimit);

  return items.slice(0, pageLimit);
}

function getServiceId(service: WixService): string {
  return service._id || service.id || "";
}

function formatServiceDuration(service: WixService): string {
  const minutes =
    service.schedule?.availabilityConstraints?.sessionDurations?.[0] ||
    service.schedule?.availabilityConstraints?.durations?.[0]?.minutes;

  return minutes ? `${minutes} minutes` : "";
}

function formatServicePrice(service: WixService): string {
  if (service.payment?.rateType === "NO_FEE") {
    return "Free";
  }

  const price = service.payment?.fixed?.price;
  if (!price?.value) {
    return "Pay in person";
  }

  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: price.currency || "USD",
    maximumFractionDigits: Number(price.value) % 1 === 0 ? 0 : 2,
  }).format(Number(price.value));
}

function mapExtendedBooking(extendedBooking: any): MemberBookingSummary {
  const booking = extendedBooking.booking || {};
  const slot = booking.bookedEntity?.slot || {};
  const startDate = slot.startDate || booking.startDate || "";
  const contact = booking.contactDetails || {};
  const serviceName =
    slot.serviceName ||
    booking.bookedEntity?.schedule?.name ||
    extendedBooking.service?.name ||
    "Tennis session";
  const serviceId = slot.serviceId || booking.bookedEntity?.schedule?.scheduleId || "";
  const date = startDate ? new Date(startDate) : new Date();

  return {
    id: booking._id || booking.id || "",
    revision: booking.revision || "",
    serviceId,
    serviceName,
    servicePrice: extendedBooking.order?.totalPrice?.formattedAmount || "Pay in person",
    serviceDuration: slot.duration ? formatMinutes(Number(slot.duration)) : "",
    status: booking.status || "",
    startDate,
    displayDate: formatDisplayDate(date),
    displayTime: Intl.DateTimeFormat("en-US", TIME_FORMAT).format(date),
    memberId: booking.createdBy?.memberId,
    name: [contact.firstName, contact.lastName].filter(Boolean).join(" ") || "Member",
    email: contact.email || "",
    phone: contact.phone || "",
    trainingLocation: contact.fullAddress?.addressLine || "",
    notes: getNotes(booking),
    allowedActions: {
      cancel: Boolean(extendedBooking.allowedActions?.cancel),
      reschedule: Boolean(extendedBooking.allowedActions?.reschedule),
    },
    cancellationFeeStatus: extendedBooking.bookingFeeDetails?.cancellationFeeStatus,
  };
}

function getNotes(booking: any): string {
  const fields = booking.additionalFields || [];
  const notes = fields.find((field: any) => field._id === "notes" || field.label === "Notes");
  return notes?.value || "";
}

function formatMinutes(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) {
    return "";
  }

  if (minutes < 60) {
    return `${minutes} min`;
  }

  const hours = minutes / 60;
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)} hr`;
}
