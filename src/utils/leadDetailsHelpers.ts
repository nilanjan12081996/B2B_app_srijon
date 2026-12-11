// @ts-nocheck

export const safeParse = (val: any, fallback: any = null) => {
  if (val === null || val === undefined || val === '') return fallback;
  let current = val;
  let tries = 0;
  while (typeof current === 'string' && tries < 3) {
    try {
      current = JSON.parse(current);
      tries++;
    } catch {
      return fallback;
    }
  }
  return current && typeof current === 'object' ? current : fallback;
};

export const round2 = (val: any): number => {
  const num = parseFloat(val);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
};

export const formatDecimalCurrency = (val: any): string => {
  if (val === null || val === undefined || val === '') return '0.00';
  const num = parseFloat(val);
  if (!Number.isFinite(num)) return String(val);
  return round2(num).toFixed(2);
};

export const ceilAmount = (val: any): number => {
  const num = parseFloat(val);
  if (!Number.isFinite(num)) return 0;
  const normalized = Number(num.toFixed(4));
  const ceiled = Math.ceil(normalized);
  return ceiled === 0 ? 0 : ceiled;
};

export const formatRoundedCurrency = (val: any): string => {
  if (val === null || val === undefined || val === '') return '0.00';
  const num = parseFloat(val);
  if (!Number.isFinite(num)) return String(val);
  return ceilAmount(num).toFixed(2);
};

export const computeRoundedTotals = (
  rawBase: any,
  rawDiscount: any = 0,
  cgstPercent: number = 2.5,
  sgstPercent: number = 2.5
) => {
  const basePrice = round2(rawBase);
  const discountAmount = round2(rawDiscount);
  const taxableAmount = Math.max(0, round2(basePrice - discountAmount));
  const cgstAmount = round2(taxableAmount * (cgstPercent / 100));
  const sgstAmount = round2(taxableAmount * (sgstPercent / 100));
  const totalTax = round2(cgstAmount + sgstAmount);
  const grandTotal = ceilAmount(
    Math.max(0, basePrice + totalTax - discountAmount)
  );

  return {
    basePrice,
    discountAmount,
    cgstAmount,
    sgstAmount,
    totalTax,
    grandTotal,
  };
};

export const isBhutanTourGuide = (act: any): boolean => {
  if (!act) return false;
  const name = String(
    act?.activityName || act?.title || act?.name || ''
  ).toLowerCase();
  const type = String(
    act?.activityType || act?.activity_type || ''
  ).toLowerCase();
  return (
    (name.includes('tour guide') ||
      type.includes('tour guide') ||
      name.includes('guide') ||
      type.includes('guide')) &&
    (name.includes('bhutan') ||
      name.includes('bhatan') ||
      name.includes('bhootan') ||
      type.includes('bhutan') ||
      type.includes('bhatan'))
  );
};

export const getBhutanGuideCount = (adult: any = 0, kid: any = 0): number => {
  const pax = (Number(adult) || 0) + (Number(kid) || 0);
  if (pax <= 0) return 1;
  if (pax <= 12) return 1;
  if (pax <= 36) return 2;
  return 2 + Math.ceil((pax - 36) / 12);
};

export const calcActivityPrice = (act: any): number => {
  if (!act) return 0;
  const adult = Math.max(1, parseInt(act.adult, 10) || parseInt(act.quantity, 10) || 1);
  const kid = Math.max(0, parseInt(act.kid, 10) || 0);
  const infant = Math.max(0, parseInt(act.infant, 10) || 0);

  const actPrice = parseFloat(act.activityPrice ?? act.price ?? act.adultFee ?? 0) || 0;
  const kidPrice = parseFloat(act.kidPrice ?? act.kidFee ?? 0) || 0;
  const infantPrice = parseFloat(act.infantPrice ?? act.infantFee ?? 0) || 0;
  const guideFee = parseFloat(act.guideCharges ?? act.guideFee ?? 0) || 0;

  if (isBhutanTourGuide(act)) {
    const guideCount = getBhutanGuideCount(adult, kid);
    const baseGuideFee =
      guideFee > 0 ? guideFee : actPrice > 0 ? actPrice : 2500;
    const extraAdultFee = guideFee > 0 ? actPrice : 0;
    return (
      guideCount * baseGuideFee +
      adult * extraAdultFee +
      kid * kidPrice +
      infant * infantPrice
    );
  }

  return (
    (actPrice + guideFee) * adult + kidPrice * kid + infantPrice * infant
  );
};

export const computeHotelRoomsMatrixTotals = (rooms: any[] = []) => {
  if (!Array.isArray(rooms) || rooms.length === 0) {
    return {
      roomTotal: 0,
      mealTotal: 0,
      grossTotal: 0,
      discountTotal: 0,
      increaseTotal: 0,
      netTotal: 0,
    };
  }
  let roomTotal = 0;
  let mealTotal = 0;
  let discountTotal = 0;
  let increaseTotal = 0;
  rooms.forEach((r: any) => {
    const baseRent =
      (parseFloat(r?.roomBasePrice || 0) || 0) *
      (parseInt(r?.quantity || 1, 10) || 1);
    const childStay = parseFloat(r?.totalChildRoomPrice || 0) || 0;
    const infantStay = parseFloat(r?.totalInfantRoomPrice || 0) || 0;
    const extraBed = parseFloat(r?.totalExtraBedPrice || 0) || 0;
    const meal = parseFloat(r?.totalMealPrice || 0) || 0;
    const roomDisc = Math.max(0, parseFloat(r?.roomDiscount || 0) || 0);
    const roomInc = Math.max(0, parseFloat(r?.roomIncrease || 0) || 0);
    roomTotal += baseRent + childStay + infantStay + extraBed;
    mealTotal += meal;
    discountTotal += roomDisc;
    increaseTotal += roomInc;
  });
  const grossTotal = roomTotal + mealTotal;
  return {
    roomTotal,
    mealTotal,
    grossTotal,
    discountTotal,
    increaseTotal,
    netTotal: Math.max(0, grossTotal - discountTotal + increaseTotal),
  };
};

export const getVehicleGrossPrice = (v: any): number => {
  if (!v) return 0;
  const costUnit = v.isFullCar
    ? Number(v.vehicleBasePrice || 0)
    : (Array.isArray(v.selectedSeats) ? v.selectedSeats : []).reduce(
        (s: number, x: any) => s + Number(x?.activeSeatPrice || 0),
        0
      );
  const supplements =
    Number(v.driverAllowance || 0) +
    Number(v.tollTax || 0) +
    Number(v.parkingCharge || 0);
  const computed = (costUnit + supplements) * (Number(v.quantity || 1) || 1);
  if (computed > 0) return computed;
  return Math.max(
    0,
    parseFloat(v.vehicleTotalRate || v.vehicleBasePrice || v.price || 0) || 0
  );
};

export const computeVehicleFleetTotals = (vehicles: any[] = []) => {
  if (!Array.isArray(vehicles) || vehicles.length === 0) {
    return { grossTotal: 0, discountTotal: 0, increaseTotal: 0, netTotal: 0 };
  }
  let grossTotal = 0;
  let discountTotal = 0;
  let increaseTotal = 0;
  vehicles.forEach((v: any) => {
    grossTotal += getVehicleGrossPrice(v);
    discountTotal += Math.max(0, parseFloat(v?.vehicleDiscount || 0) || 0);
    increaseTotal += Math.max(0, parseFloat(v?.vehicleIncrease || 0) || 0);
  });
  return {
    grossTotal,
    discountTotal,
    increaseTotal,
    netTotal: Math.max(0, grossTotal - discountTotal + increaseTotal),
  };
};

export const computeActivitiesListTotals = (activities: any[] = []) => {
  if (!Array.isArray(activities) || activities.length === 0) {
    return { grossTotal: 0, discountTotal: 0, increaseTotal: 0, netTotal: 0 };
  }
  let grossTotal = 0;
  let discountTotal = 0;
  let increaseTotal = 0;
  activities.forEach((a: any) => {
    grossTotal += calcActivityPrice(a);
    discountTotal += Math.max(0, parseFloat(a?.activityDiscount || 0) || 0);
    increaseTotal += Math.max(0, parseFloat(a?.activityIncrease || 0) || 0);
  });
  return {
    grossTotal,
    discountTotal,
    increaseTotal,
    netTotal: Math.max(0, grossTotal - discountTotal + increaseTotal),
  };
};

export const computeItineraryRowTotals = (row: any) => {
  if (!row) {
    return {
      isHotel: false,
      isTransport: false,
      isActivity: false,
      grossTotal: 0,
      discountTotal: 0,
      increaseTotal: 0,
      netTotal: 0,
      transportNet: 0,
      activityNet: 0,
    };
  }
  const hasRoomsMatrix =
    Array.isArray(row.savedRoomsMatrix) && row.savedRoomsMatrix.length > 0;
  const str = String(row.type || row.item || row.name || '').toLowerCase();
  const isTransport =
    !hasRoomsMatrix &&
    (str.includes('transport') ||
      str.includes('car') ||
      str.includes('vehicle') ||
      (Array.isArray(row.savedVehiclesFleet) &&
        row.savedVehiclesFleet.length > 0));
  const isHotel =
    hasRoomsMatrix ||
    (!isTransport &&
      (str.includes('hotel') ||
        str.includes('stay') ||
        str.includes('resort') ||
        str.includes('camp') ||
        str.includes('homestay') ||
        (Array.isArray(row.hotels) && row.hotels.length > 0)));
  const isActivity = !isHotel && !isTransport;

  if (isHotel && hasRoomsMatrix) {
    const t = computeHotelRoomsMatrixTotals(row.savedRoomsMatrix);
    return {
      isHotel: true,
      isTransport: false,
      isActivity: false,
      grossTotal: t.grossTotal,
      discountTotal: t.discountTotal,
      increaseTotal: t.increaseTotal,
      netTotal: t.netTotal,
      transportNet: 0,
      activityNet: 0,
    };
  }

  if (isHotel) {
    const grossTotal =
      (parseFloat(row.price || 0) || 0) + (parseFloat(row.mealPrice || 0) || 0);
    const discountTotal = Math.max(0, parseFloat(row.roomDiscount || 0) || 0);
    const increaseTotal = Math.max(0, parseFloat(row.roomIncrease || 0) || 0);
    return {
      isHotel: true,
      isTransport: false,
      isActivity: false,
      grossTotal,
      discountTotal,
      increaseTotal,
      netTotal: Math.max(0, grossTotal - discountTotal + increaseTotal),
      transportNet: 0,
      activityNet: 0,
    };
  }

  if (isTransport) {
    const parts = Array.isArray(row.particulars) ? row.particulars : [];
    const actGross =
      parseFloat(
        row.activityPrice !== undefined ? row.activityPrice : parts[3] || 0
      ) || 0;
    const hasFleet =
      Array.isArray(row.savedVehiclesFleet) &&
      row.savedVehiclesFleet.length > 0;
    const fleetTotals = hasFleet
      ? computeVehicleFleetTotals(row.savedVehiclesFleet)
      : null;
    const transGross =
      row.transportPrice !== undefined
        ? parseFloat(row.transportPrice) || 0
        : hasFleet
        ? parseFloat(row.price || 0) || fleetTotals!.grossTotal
        : Math.max(0, (parseFloat(row.price || 0) || 0) - actGross);
    const transDiscount = fleetTotals
      ? fleetTotals.discountTotal
      : Math.max(0, parseFloat(row.transportDiscount || 0) || 0);
    const transIncrease = fleetTotals
      ? fleetTotals.increaseTotal
      : Math.max(0, parseFloat(row.transportIncrease || 0) || 0);
    const hasActs =
      Array.isArray(row.savedActivities) && row.savedActivities.length > 0;
    const actTotalsSec = hasActs
      ? computeActivitiesListTotals(row.savedActivities)
      : null;
    const actDiscount = actTotalsSec
      ? actTotalsSec.discountTotal
      : Math.max(0, parseFloat(row.activityDiscount || 0) || 0);
    const actIncrease = actTotalsSec
      ? actTotalsSec.increaseTotal
      : Math.max(0, parseFloat(row.activityIncrease || 0) || 0);
    const mealExtra = parseFloat(row.mealPrice || 0) || 0;
    const transportNet = Math.max(0, transGross - transDiscount + transIncrease);
    const activityNet = Math.max(0, actGross - actDiscount + actIncrease);
    const grossTotal = transGross + actGross + mealExtra;
    const discountTotal = transDiscount + actDiscount;
    const increaseTotal = transIncrease + actIncrease;
    return {
      isHotel: false,
      isTransport: true,
      isActivity: false,
      grossTotal,
      discountTotal,
      increaseTotal,
      netTotal: transportNet + activityNet + mealExtra,
      transportNet,
      activityNet,
    };
  }

  const hasActs =
    Array.isArray(row.savedActivities) && row.savedActivities.length > 0;
  const actTotals = hasActs
    ? computeActivitiesListTotals(row.savedActivities)
    : null;
  const grossTotal =
    (parseFloat(row.price || 0) || (actTotals ? actTotals.grossTotal : 0)) +
    (parseFloat(row.mealPrice || 0) || 0);
  const discountTotal = actTotals
    ? actTotals.discountTotal
    : Math.max(0, parseFloat(row.activityDiscount || 0) || 0);
  const increaseTotal = actTotals
    ? actTotals.increaseTotal
    : Math.max(0, parseFloat(row.activityIncrease || 0) || 0);
  const netTotal = Math.max(0, grossTotal - discountTotal + increaseTotal);
  return {
    isHotel: false,
    isTransport: false,
    isActivity,
    grossTotal,
    discountTotal,
    increaseTotal,
    netTotal,
    transportNet: 0,
    activityNet: netTotal,
  };
};

export const findApprovedProposal = (leadProposals: any): any | null => {
  if (!Array.isArray(leadProposals) || leadProposals.length === 0) return null;
  const sorted = [...leadProposals].sort(
    (a, b) => Number(b?.id || 0) - Number(a?.id || 0)
  );
  return (
    sorted.find(
      (p) => String(p?.isApproved || '').trim().toUpperCase() === 'A'
    ) || null
  );
};

export const findApprovedProposalOrQuotation = (
  leadProposals: any,
  leadQuotations?: any
): any | null => {
  return (
    findApprovedProposal(leadProposals) || findApprovedProposal(leadQuotations)
  );
};

export const normalizeItiPaxItems = (raw: any): any[] => {
  let parsed = raw;
  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return [];
    }
  }
  if (Array.isArray(parsed)) return parsed;
  if (parsed?.itiPaxItems && Array.isArray(parsed.itiPaxItems)) {
    return parsed.itiPaxItems;
  }
  if (parsed?.items?.itiPaxItems && Array.isArray(parsed.items.itiPaxItems)) {
    return parsed.items.itiPaxItems;
  }
  if (Array.isArray(parsed?.items)) return parsed.items;
  if (parsed && typeof parsed === 'object') {
    const numericKeys = Object.keys(parsed).filter((k) => !isNaN(Number(k)));
    if (numericKeys.length > 0) {
      return numericKeys
        .sort((a, b) => Number(a) - Number(b))
        .map((k) => parsed[k]);
    }
  }
  return [];
};

export const extractApprovedProposalData = (
  proposal: any,
  fallbackBookingDetails?: any
) => {
  if (!proposal) {
    return {
      items: [] as any[],
      discount: 0,
      ratesTitle: '',
      discountRemark: '',
      startDate: '',
      endDate: '',
      pax: null as { adults: number; kids: number; infants: number } | null,
    };
  }

  const rawItems = normalizeItiPaxItems(proposal.totalJSON);
  const healedItems = rawItems.map((item: any) => {
    const healed = { ...item };
    if (
      !healed.id &&
      healed.type === 'hotel' &&
      healed.savedRoomsMatrix?.length > 0
    ) {
      healed.id = healed.savedRoomsMatrix[0].hmId;
    }
    if (typeof healed.day === 'string') {
      const num = parseInt(healed.day.replace(/\D/g, ''), 10);
      if (!isNaN(num)) healed.day = num;
    }
    return healed;
  });

  const rawStart =
    proposal.pTStartDate ||
    proposal.start_date ||
    fallbackBookingDetails?.startDate ||
    '';
  const rawEnd =
    proposal.pTEndDate ||
    proposal.end_date ||
    fallbackBookingDetails?.endDate ||
    '';

  let parsedRates: any = proposal.totalJSON;
  if (typeof parsedRates === 'string') {
    try {
      parsedRates = JSON.parse(parsedRates);
    } catch {
      parsedRates = null;
    }
  }

  let pax: { adults: number; kids: number; infants: number } | null = null;
  let parsedPax: any = proposal.pPax ?? proposal.pax ?? parsedRates?.paxCounts;
  try {
    while (typeof parsedPax === 'string') {
      parsedPax = JSON.parse(parsedPax);
    }
  } catch {}

  if (parsedPax && typeof parsedPax === 'object') {
    const adults =
      parseInt(
        parsedPax.adultCount ?? parsedPax.adult ?? parsedPax.adults ?? 0,
        10
      ) || 0;
    const kids =
      parseInt(
        parsedPax.kidCount ??
          parsedPax.kid ??
          parsedPax.child ??
          parsedPax.children ??
          0,
        10
      ) || 0;
    const infants =
      parseInt(
        parsedPax.infantCount ?? parsedPax.infant ?? parsedPax.infants ?? 0,
        10
      ) || 0;
    pax = { adults, kids, infants };
  }

  return {
    items: healedItems,
    discount: Number(proposal.pDiscount || 0),
    ratesTitle: String(proposal.pTitle || ''),
    discountRemark: String(proposal.pRemarks || ''),
    startDate: rawStart ? String(rawStart).split('T')[0] : '',
    endDate: rawEnd ? String(rawEnd).split('T')[0] : '',
    pax,
  };
};

/* ============================================================================
 * CONFIRM REQUIREMENT DAY & CITY PRICE HELPERS (matching CRM EmptyDayAddActions)
 * ============================================================================ */

export const hasValidRowCity = (cityVal: any): boolean => {
  const trimmed = String(cityVal ?? '').trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  return (
    trimmed !== '-' &&
    lower !== 'n/a' &&
    lower !== 'null' &&
    lower !== 'undefined'
  );
};

const parseDateString = (raw: any): Date | null => {
  if (!raw) return null;
  const base = String(raw).split('T')[0].trim();
  if (!base) return null;

  let year = 0;
  let month = 0;
  let day = 0;

  if (base.includes('/')) {
    const parts = base.split('/');
    if (parts.length !== 3) return null;
    if (parts[2].length === 4) {
      day = Number(parts[0]);
      month = Number(parts[1]);
      year = Number(parts[2]);
    } else {
      year = Number(parts[0]);
      month = Number(parts[1]);
      day = Number(parts[2]);
    }
  } else if (base.includes('-')) {
    const parts = base.split('-');
    if (parts.length !== 3) return null;
    if (parts[0].length === 4) {
      year = Number(parts[0]);
      month = Number(parts[1]);
      day = Number(parts[2]);
    } else {
      day = Number(parts[0]);
      month = Number(parts[1]);
      year = Number(parts[2]);
    }
  } else {
    return null;
  }

  if (!year || !month || !day) return null;
  const d = new Date(year, month - 1, day);
  return isNaN(d.getTime()) ? null : d;
};

const formatYMD = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export interface ExtraConfirmDayEntry {
  day: number;
  date?: string;
  city?: string;
}

export const resolveConfirmDayDate = (
  day: number | string,
  dayItems: any[] = [],
  itinerary: any[] = [],
  potentialDayPrices: Record<number, any> = {},
  potentialDetails?: any,
  extraDays: ExtraConfirmDayEntry[] = []
): string => {
  const dayNum = Number(day) || 1;

  const directItemDate =
    dayItems.find((i: any) => i?.parsed?.booking_date)?.parsed?.booking_date ||
    dayItems.find((i: any) => i?.booking_date)?.booking_date ||
    dayItems.find((i: any) => i?.parsed?.date)?.parsed?.date;

  const parsedDirect = parseDateString(directItemDate);
  if (parsedDirect) return formatYMD(parsedDirect);

  const extraEntryDate = (extraDays || []).find(
    (e) => Number(e?.day) === dayNum
  )?.date;
  const parsedExtra = parseDateString(extraEntryDate);
  if (parsedExtra) return formatYMD(parsedExtra);

  const parsedPotDate = parseDateString(potentialDayPrices[dayNum]?.date);
  if (parsedPotDate) return formatYMD(parsedPotDate);

  for (const item of itinerary || []) {
    const refDate = parseDateString(
      item?.parsed?.booking_date || item?.booking_date || item?.parsed?.date
    );
    const refDay = Number(item?.parsed?.day || item?.day);
    if (refDate && refDay) {
      const shifted = new Date(refDate);
      shifted.setDate(shifted.getDate() + (dayNum - refDay));
      return formatYMD(shifted);
    }
  }

  const tripStartRaw =
    potentialDetails?.pTStartDate ||
    potentialDetails?.startDate ||
    potentialDetails?.start_date ||
    potentialDetails?.checkIn;
  const tripStart = parseDateString(tripStartRaw);
  if (tripStart) {
    const shifted = new Date(tripStart);
    shifted.setDate(shifted.getDate() + (dayNum - 1));
    return formatYMD(shifted);
  }

  return '';
};

const appendUniqueCity = (list: string[] = [], candidate: any): string[] => {
  if (!hasValidRowCity(candidate)) return list;
  const trimmed = String(candidate).trim();
  const lower = trimmed.toLowerCase();
  if (list.some((c) => c.toLowerCase() === lower)) return list;
  return [...list, trimmed];
};

const mergeCityArrays = (
  a?: string[],
  b?: string[],
  singleA?: string,
  singleB?: string
): string[] => {
  let out: string[] = [];
  (a || []).forEach((c) => {
    out = appendUniqueCity(out, c);
  });
  (b || []).forEach((c) => {
    out = appendUniqueCity(out, c);
  });
  out = appendUniqueCity(out, singleA);
  out = appendUniqueCity(out, singleB);
  return out;
};

export const extractPotItemsFromRecord = (record: any): any[] => {
  if (!record?.totalJSON) return [];
  try {
    const parsed =
      typeof record.totalJSON === 'string'
        ? JSON.parse(record.totalJSON)
        : record.totalJSON;
    let potItems =
      parsed?.itiPaxItems ||
      parsed?.items?.itiPaxItems ||
      parsed?.items ||
      (Array.isArray(parsed) ? parsed : []);
    if (typeof potItems === 'string') {
      try {
        potItems = JSON.parse(potItems);
      } catch {}
    }
    if (
      !Array.isArray(potItems) &&
      typeof potItems === 'object' &&
      potItems !== null
    ) {
      potItems = Object.values(potItems);
    }
    return Array.isArray(potItems) ? potItems : [];
  } catch {
    return [];
  }
};

export const parseConfirmDayMeta = (
  totalJsonRaw: any
): {
  inactiveDays: number[];
  extraDays: ExtraConfirmDayEntry[];
  shiftCount: number;
} => {
  if (!totalJsonRaw) return { inactiveDays: [], extraDays: [], shiftCount: 0 };
  try {
    let parsed = totalJsonRaw;
    while (typeof parsed === 'string') {
      parsed = JSON.parse(parsed);
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { inactiveDays: [], extraDays: [], shiftCount: 0 };
    }
    const inactiveDays = Array.isArray(parsed.inactiveConfirmDays)
      ? Array.from(
          new Set(
            parsed.inactiveConfirmDays
              .map((d: any) => Number(d))
              .filter((d: number) => !isNaN(d) && d > 0)
          )
        ).sort((a: any, b: any) => a - b)
      : [];
    const extraDays: ExtraConfirmDayEntry[] = Array.isArray(
      parsed.extraConfirmDays
    )
      ? parsed.extraConfirmDays
          .map((e: any) => ({
            day: Number(e?.day),
            date: e?.date ? String(e.date).trim() : '',
            city: e?.city ? String(e.city).trim() : '',
          }))
          .filter((e: ExtraConfirmDayEntry) => !isNaN(e.day) && e.day > 0)
      : [];
    const shiftCount = Number(parsed.confirmDayShiftCount) || 0;
    return { inactiveDays: inactiveDays as number[], extraDays, shiftCount };
  } catch {
    return { inactiveDays: [], extraDays: [], shiftCount: 0 };
  }
};

export const computeDayPricesFromItiItems = (
  items: any[] = []
): Record<number, any> => {
  const dayPrices: Record<number, any> = {};
  if (!Array.isArray(items) || items.length === 0) return dayPrices;

  items.forEach((row: any) => {
    const day = Number(row?.day) || 1;
    if (!dayPrices[day]) {
      dayPrices[day] = {
        base: 0,
        meal: 0,
        transport: 0,
        activity: 0,
        date: row?.date || '',
        city: hasValidRowCity(row?.city) ? String(row.city).trim() : '',
        cities: [],
        hotelCities: [],
        transportCities: [],
        activityCities: [],
        byCity: {} as Record<
          string,
          {
            city: string;
            base: number;
            meal: number;
            transport: number;
            activity: number;
          }
        >,
      };
    }

    const rowCity = hasValidRowCity(row?.city) ? String(row.city).trim() : '';
    const cityKey = rowCity ? rowCity.toLowerCase() : '';
    const ensureCityEntry = () => {
      if (!cityKey) return null;
      if (!dayPrices[day].byCity[cityKey]) {
        dayPrices[day].byCity[cityKey] = {
          city: rowCity,
          base: 0,
          meal: 0,
          transport: 0,
          activity: 0,
        };
      }
      return dayPrices[day].byCity[cityKey];
    };
    if (rowCity) {
      dayPrices[day].cities = appendUniqueCity(dayPrices[day].cities, rowCity);
      if (!dayPrices[day].city) dayPrices[day].city = rowCity;
    }
    if (!dayPrices[day].date && row?.date) {
      dayPrices[day].date = row.date;
    }

    const itemStr = String(
      row?.type || row?.item || row?.name || ''
    ).toLowerCase();
    const isHotel =
      itemStr.includes('hotel') ||
      itemStr.includes('resort') ||
      itemStr.includes('camp') ||
      itemStr.includes('homestay') ||
      !!row?.hotels ||
      !!row?.savedRoomsMatrix?.length;
    const isTransport =
      !isHotel &&
      (itemStr.includes('transport') ||
        itemStr.includes('car') ||
        itemStr.includes('vehicle') ||
        !!row?.savedVehiclesFleet?.length);
    const isActivity =
      !isHotel &&
      !isTransport &&
      (itemStr.includes('activity') ||
        itemStr.includes('riding') ||
        !!row?.activities ||
        !!row?.savedActivities?.length);

    if (isHotel) {
      dayPrices[day].hasHotel = true;
      if (rowCity) {
        dayPrices[day].hotelCity = rowCity;
        dayPrices[day].hotelCities = appendUniqueCity(
          dayPrices[day].hotelCities,
          rowCity
        );
      }
      let addBase = 0;
      let addMeal = 0;
      if (row?.savedRoomsMatrix?.length > 0) {
        const { roomTotal, mealTotal, discountTotal, increaseTotal } =
          computeHotelRoomsMatrixTotals(row.savedRoomsMatrix);
        addBase = Math.max(0, roomTotal - discountTotal + increaseTotal);
        addMeal = mealTotal;
      } else {
        addBase = Math.max(
          0,
          (parseFloat(row?.price || 0) || 0) -
            Math.max(0, parseFloat(row?.roomDiscount || 0) || 0) +
            Math.max(0, parseFloat(row?.roomIncrease || 0) || 0)
        );
        addMeal = parseFloat(row?.mealPrice || 0) || 0;
      }
      dayPrices[day].base += addBase;
      dayPrices[day].meal += addMeal;
      const cEntry = ensureCityEntry();
      if (cEntry) {
        cEntry.base += addBase;
        cEntry.meal += addMeal;
      }
    } else if (isTransport) {
      dayPrices[day].hasTransport = true;
      if (rowCity) {
        dayPrices[day].transportCity = rowCity;
        dayPrices[day].transportCities = appendUniqueCity(
          dayPrices[day].transportCities,
          rowCity
        );
      }
      const t = computeItineraryRowTotals(row);
      dayPrices[day].transport += t.transportNet;
      if (t.activityNet > 0) dayPrices[day].activity += t.activityNet;
      const cEntry = ensureCityEntry();
      if (cEntry) {
        cEntry.transport += t.transportNet;
        if (t.activityNet > 0) cEntry.activity += t.activityNet;
      }
    } else if (isActivity) {
      dayPrices[day].hasActivity = true;
      if (rowCity) {
        dayPrices[day].activityCity = rowCity;
        dayPrices[day].activityCities = appendUniqueCity(
          dayPrices[day].activityCities,
          rowCity
        );
      }
      const addAct = computeItineraryRowTotals(row).activityNet;
      dayPrices[day].activity += addAct;
      const cEntry = ensureCityEntry();
      if (cEntry) {
        cEntry.activity += addAct;
      }
    }
  });

  return dayPrices;
};

export const getSectionCityList = (
  sectionItems: any[] = [],
  potentialDayEntry?: any,
  category?: 'hotel' | 'transport' | 'activity'
): string[] => {
  let out: string[] = [];
  (sectionItems || []).forEach((item: any) => {
    out = appendUniqueCity(out, item?.city_name);
    out = appendUniqueCity(out, item?.parsed?.city);
  });

  const potCities =
    category === 'hotel'
      ? mergeCityArrays(
          potentialDayEntry?.hotelCities,
          [],
          potentialDayEntry?.hotelCity
        )
      : category === 'transport'
      ? mergeCityArrays(
          potentialDayEntry?.transportCities,
          [],
          potentialDayEntry?.transportCity
        )
      : category === 'activity'
      ? mergeCityArrays(
          potentialDayEntry?.activityCities,
          [],
          potentialDayEntry?.activityCity
        )
      : mergeCityArrays(potentialDayEntry?.cities, [], potentialDayEntry?.city);

  return mergeCityArrays(out, potCities);
};

export interface SectionCityCard {
  cityName: string;
  cardKey: string;
  items: any[];
  potPrices: any;
}

export const buildSectionCityCards = (
  sectionItems: any[] = [],
  potentialDayEntry?: any,
  category?: 'hotel' | 'transport' | 'activity'
): SectionCityCard[] => {
  const cities = getSectionCityList(sectionItems, potentialDayEntry, category);
  const hasSectionFromPot =
    category === 'hotel'
      ? !!(
          potentialDayEntry?.hasHotel ||
          potentialDayEntry?.hotelCity ||
          (potentialDayEntry?.hotelCities?.length || 0) > 0 ||
          (potentialDayEntry?.base || 0) > 0
        )
      : category === 'transport'
      ? !!(
          potentialDayEntry?.hasTransport ||
          potentialDayEntry?.transportCity ||
          (potentialDayEntry?.transportCities?.length || 0) > 0 ||
          (potentialDayEntry?.transport || 0) > 0
        )
      : !!(
          potentialDayEntry?.hasActivity ||
          potentialDayEntry?.activityCity ||
          (potentialDayEntry?.activityCities?.length || 0) > 0 ||
          (potentialDayEntry?.activity || 0) > 0
        );

  if (sectionItems.length === 0 && !hasSectionFromPot) {
    return [];
  }

  if (cities.length === 0) {
    return [
      {
        cityName: '',
        cardKey: 'default',
        items: sectionItems,
        potPrices: potentialDayEntry,
      },
    ];
  }

  if (cities.length === 1) {
    const onlyCity = cities[0];
    const lower = onlyCity.toLowerCase();
    const cityPot = potentialDayEntry?.byCity?.[lower];
    return [
      {
        cityName: onlyCity,
        cardKey: lower,
        items: sectionItems,
        potPrices: cityPot
          ? { ...potentialDayEntry, ...cityPot }
          : potentialDayEntry,
      },
    ];
  }

  return cities.map((cityName, idx) => {
    const lower = cityName.toLowerCase();
    const matched = sectionItems.filter(
      (i: any) =>
        String(i?.city_name || i?.parsed?.city || '')
          .trim()
          .toLowerCase() === lower
    );
    const unlabelled =
      idx === 0
        ? sectionItems.filter(
            (i: any) =>
              !hasValidRowCity(i?.city_name) && !hasValidRowCity(i?.parsed?.city)
          )
        : [];
    const cityPot = potentialDayEntry?.byCity?.[lower];
    return {
      cityName,
      cardKey: lower,
      items: [...matched, ...unlabelled],
      potPrices: cityPot
        ? { date: potentialDayEntry?.date, ...cityPot }
        : undefined,
    };
  });
};

export const getSectionDisplayCities = (
  sectionItems: any[] = [],
  potentialDayEntry?: any,
  category?: 'hotel' | 'transport' | 'activity'
): string => {
  const list = getSectionCityList(sectionItems, potentialDayEntry, category);
  return list.join(', ');
};

export const getDayHeaderCities = (
  dayItems: any[] = [],
  potentialDayEntry?: any
): string => {
  let out: string[] = [];
  (dayItems || []).forEach((item: any) => {
    out = appendUniqueCity(out, item?.city_name);
    out = appendUniqueCity(out, item?.parsed?.city);
  });
  out = mergeCityArrays(
    out,
    [
      ...(potentialDayEntry?.cities || []),
      ...(potentialDayEntry?.hotelCities || []),
      ...(potentialDayEntry?.transportCities || []),
      ...(potentialDayEntry?.activityCities || []),
    ],
    potentialDayEntry?.city,
    potentialDayEntry?.hotelCity
  );
  out = appendUniqueCity(out, potentialDayEntry?.transportCity);
  out = appendUniqueCity(out, potentialDayEntry?.activityCity);
  return out.join(', ');
};
