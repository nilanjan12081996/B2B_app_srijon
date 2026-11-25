import { inr } from '../../components/helpers';

export const formatInrDecimal = (n: number | null | undefined) => {
  const num = Number(n);
  if (n == null || isNaN(num) || num <= 0) return '₹0.00';
  const fixed = num.toFixed(2);
  const [intPart, decPart] = fixed.split('.');
  return `${inr(Number(intPart))}.${decPart}`;
};

export const decodeHtmlEntities = (str: string) =>
  str
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&rdquo;|&ldquo;/gi, '"')
    .replace(/&ndash;|&mdash;/gi, '–')
    .replace(/&bull;/gi, '•')
    .replace(/&#8377;|&rupee;/gi, '₹');

export const stripHtmlText = (html?: string | null) => {
  if (!html) return '';
  return decodeHtmlEntities(String(html))
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

export const calculateHotelFamilyRate = (
  adultCount: number,
  childCount: number,
  infantCount: number,
  roomConfig: {
    maxAdult: number;
    maxChild: number;
    maxInfant: number;
    minRoomRent: number;
    minExtraBed: number;
    minChildCharge: number;
    minInfantCharge: number;
  }
) => {
  const {
    maxAdult,
    maxChild,
    maxInfant,
    minRoomRent,
    minExtraBed,
    minChildCharge,
    minInfantCharge,
  } = roomConfig;
  let totalCharge = 0;
  let aCount = adultCount;
  let cCount = childCount;
  let iCount = infantCount;

  while (aCount > 0 || cCount > 0 || iCount > 0) {
    const roomAdults = Math.min(aCount, maxAdult);
    const roomChildren = Math.min(cCount, maxChild);
    const roomInfants = Math.min(iCount, maxInfant);

    aCount -= roomAdults;
    cCount -= roomChildren;
    iCount -= roomInfants;

    if (roomAdults === 1 && roomChildren <= 0 && roomInfants <= 0) {
      totalCharge += minExtraBed;
    } else {
      totalCharge +=
        (roomAdults > 0 ? minRoomRent : 0) +
        roomChildren * minChildCharge +
        roomInfants * minInfantCharge;
    }
  }
  return totalCharge;
};

export const parseDayPlanArray = (plan: any): any[] => {
  try {
    if (typeof plan === 'string') return JSON.parse(plan || '[]');
    if (Array.isArray(plan)) return plan;
    return [];
  } catch {
    return [];
  }
};

export const computePackageBasePriceTotal = ({
  itineraryDetails,
  season,
  guests,
  fallbackHotels = [],
  fallbackTransports = [],
  fallbackActivities = [],
}: {
  itineraryDetails: any[];
  season?: string;
  guests: number;
  fallbackHotels?: any[];
  fallbackTransports?: any[];
  fallbackActivities?: any[];
}) => {
  if (!itineraryDetails || itineraryDetails.length === 0) return 0;

  const hotelList = itineraryDetails.flatMap((d: any) => d.hotelDetails || []);
  const transportList = itineraryDetails.flatMap(
    (d: any) => d.transportDetails || []
  );
  const activityList = itineraryDetails.flatMap(
    (d: any) => d.activityDetails || []
  );
  const trainList = itineraryDetails.flatMap((d: any) => d.trainDetails || []);
  const cruiseList = itineraryDetails.flatMap(
    (d: any) => d.cruiseDetails || []
  );
  const flightList = itineraryDetails.flatMap(
    (d: any) => d.flightDetails || []
  );

  const getTransport = (id: any) =>
    transportList.find((x: any) => Number(x.id) === Number(id)) ||
    fallbackTransports.find((x: any) => Number(x.id) === Number(id));
  const getHotel = (id: any) =>
    hotelList.find((x: any) => Number(x.id) === Number(id)) ||
    fallbackHotels.find((x: any) => Number(x.id) === Number(id));
  const getActivity = (id: any) =>
    activityList.find((x: any) => Number(x.id) === Number(id)) ||
    fallbackActivities.find((x: any) => Number(x.id) === Number(id));
  const getTrain = (id: any) =>
    trainList.find((x: any) => Number(x.id) === Number(id));
  const getCruise = (id: any) =>
    cruiseList.find((x: any) => Number(x.id) === Number(id));
  const getFlight = (id: any) =>
    flightList.find((x: any) => Number(x.id) === Number(id));

  const aCount = Math.max(guests, 1);
  const kCount = 0;
  const iCount = 0;
  const tCount = aCount + kCount;
  let totalRate = 0;

  itineraryDetails.forEach((day: any) => {
    const planArray = parseDayPlanArray(day.plan);
    let totalDayRate = 0;

    const tourGuidesBhutanTotalCostPerVehicle = planArray
      .filter((p: any) => {
        if (p.field === 'activity') {
          const a = getActivity(p.id);
          if (a?.activityType === 'Tour Guide Bhutan') return true;
        }
        return false;
      })
      .reduce(
        (sum: number, plan: any) =>
          sum + Number(getActivity(plan.id)?.guideFee || 0),
        0
      );

    planArray.forEach((p: any) => {
      const seasonCheck = p.seasonStr
        ? p.seasonStr
        : season === 'On-season'
        ? 'Season'
        : 'OffSeason';
      const type = p.field;

      if (type === 'hotel') {
        const isAcSelected = String(p.isAC) === 'true' || p.isAC === 'Y';
        const toggle = isAcSelected ? '' : 'Non';
        const h = getHotel(p.id);
        let price = 0;
        let mealPrice = 0;

        if (h) {
          const roomConfig = {
            maxAdult: Number(h?.maxAdult) || 2,
            maxChild: Number(h?.maxChild) || 1,
            maxInfant: Number(h?.maxInfant) || 1,
            minRoomRent:
              Number(h?.['minRoomRent' + seasonCheck + toggle + 'AC']) || 0,
            minExtraBed:
              Number(h?.['minExtraBed' + seasonCheck + toggle + 'AC']) || 0,
            minChildCharge:
              Number(h?.['minChildCharge' + seasonCheck + toggle + 'AC']) || 0,
            minInfantCharge:
              Number(h?.['minInfantCharge' + seasonCheck + toggle + 'AC']) || 0,
          };
          price = calculateHotelFamilyRate(aCount, kCount, iCount, roomConfig);

          if (p.mealPlan === 'AP') {
            mealPrice +=
              Number(h?.minBreakfastCharge || 0) +
              Number(h?.minLunchCharge || 0) +
              Number(h?.minDinnerCharge || 0);
          } else if (p.mealPlan === 'MAP') {
            mealPrice +=
              Number(h?.minBreakfastCharge || 0) +
              (Number(h?.minLunchCharge || 0) + Number(h?.minDinnerCharge || 0)) / 2;
          } else if (p.mealPlan === 'CP') {
            mealPrice += Number(h?.minBreakfastCharge || 0);
          }
        }

        totalDayRate += price + mealPrice * tCount;
      } else if (type === 'transport') {
        const isAcSelected = String(p.isAC) === 'true' || p.isAC === 'Y';
        const toggle = isAcSelected ? '' : 'Non';
        const t = getTransport(p.id);
        let price = tourGuidesBhutanTotalCostPerVehicle || 0;

        if (t) {
          const unitPrice = Number(
            t?.['price' + seasonCheck + toggle + 'AC'] || 0
          );
          const seats = Number(t?.noOfseat) || 1;
          if (t?.chargeType === 'vehicle') {
            const vehicles = Math.floor(tCount / seats) + Number(!!(tCount % seats));
            price += unitPrice * vehicles;
          } else {
            price += unitPrice * tCount;
          }
        }
        totalDayRate += price;
      } else if (type === 'activity') {
        const a = getActivity(p.id);
        const price =
          Number(a?.adultFee || 0) * aCount +
          Number(a?.kidFee || 0) * kCount +
          Number(a?.infantFee || 0) * iCount;
        totalDayRate += price;
      } else if (type === 'train') {
        const t = getTrain(p.id);
        const price = Number(t?.[`price${p.seatType || '3A'}`] || 0) * tCount;
        totalDayRate += price;
      } else if (type === 'cruise') {
        const c = getCruise(p.id);
        const price = Number(c?.price || 0) * tCount;
        totalDayRate += price;
      } else if (type === 'flight') {
        const f = getFlight(p.id);
        const price = Number(f?.price || 0) * tCount;
        totalDayRate += price;
      }
    });

    totalRate += totalDayRate;
  });

  return totalRate;
};

export const extractPaxPerPersonFallback = (paxRaw: any): number => {
  if (!paxRaw) return 0;
  try {
    const pax = typeof paxRaw === 'string' ? JSON.parse(paxRaw) : paxRaw;
    if (Array.isArray(pax)) {
      let paxTC: (string | number)[] = [0, 0, 0, 0];
      if (pax.length > 4 && pax[4] != null) {
        if (Array.isArray(pax[4])) {
          paxTC = pax[4];
        } else if (typeof pax[4] === 'string') {
          paxTC = pax[4].split(',');
        } else {
          paxTC = String(pax[4]).split(',');
        }
      }
      const p1 = Number(pax[1]) || 0;
      const p2 = Number(pax[2]) || 0;
      const ptc = Number(paxTC[1]) || 0;
      if (p1 > 0 || ptc > 0) {
        return Math.round((4 * p1 + p2 + ptc) / 8);
      }
    }
  } catch {
    return 0;
  }
  return 0;
};

