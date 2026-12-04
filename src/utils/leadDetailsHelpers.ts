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
