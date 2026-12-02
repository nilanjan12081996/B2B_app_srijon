import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Keyboard,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useDispatch, useSelector } from 'react-redux';
import { performLogout } from '../../../../slice/authSlice';
import {
  fetchAllCities,
  fetchPackageDetails,
  searchActivities,
  searchHotels,
  searchTransports,
} from '../../../../slice/tourSlice';
import { RootState } from '../../../../store';
import { FILE_PATH } from '../../../../utils/axiosConfig';
import { BottomSheet } from '../../components/FieldComponents';
import { Header } from '../../components/Header';
import { fmtDate, inr } from '../../components/helpers';
import { C, shadow } from '../../components/theme';
import { CalendarSheet } from '../../sheets/CalendarSheet';
import { MenuSheet } from '../../sheets/MenuSheet';
import { StepperSheet } from '../../sheets/StepperSheet';
import { PackageTopSection } from './PackageTopSection';
import {
  computePackageBasePriceTotal,
  extractPaxPerPersonFallback,
  parseDayPlanArray,
  stripHtmlText,
} from './packageUtils';

type PlanTabKey =
  | 'plan'
  | 'transport'
  | 'hotel'
  | 'activity'
  | 'train'
  | 'flight'
  | 'cruise';

type SlideoverField = Exclude<PlanTabKey, 'plan'>;

type SlideoverState = {
  field: SlideoverField;
  dayIdx: number;
  currPlanIdx: number;
  planAction: 'Add' | 'Replace';
} | null;

type PickerState =
  | {
      type: 'ac';
      dayIdx: number;
      planIdx: number;
      current: boolean;
    }
  | {
      type: 'meal';
      dayIdx: number;
      planIdx: number;
      current: string;
    }
  | {
      type: 'seat';
      dayIdx: number;
      planIdx: number;
      current: string;
    }
  | null;

const MEAL_OPTIONS = [
  { code: 'EP', label: 'EP (Room rent only)' },
  { code: 'AP', label: 'AP (B + L + D)' },
  { code: 'MAP', label: 'MAP (B + L/D)' },
  { code: 'CP', label: 'CP (B)' },
];

const SEAT_OPTIONS = ['3A', '2A', '2S', '1A', 'CC', 'EC', 'EV', 'SL'];

const AC_FILTER_OPTIONS: Array<{ code: 'B' | 'Y' | 'N'; label: string }> = [
  { code: 'B', label: 'Both' },
  { code: 'Y', label: 'AC' },
  { code: 'N', label: 'Non AC' },
];

const formatMealLabel = (code?: string) => {
  const found = MEAL_OPTIONS.find(
    m => m.code === (code || 'EP').toUpperCase()
  );
  return found ? found.label : code || 'EP';
};

const resolveImageUrl = (thumb?: string | null, folder?: string) => {
  if (!thumb) return '';
  if (thumb.startsWith('http://') || thumb.startsWith('https://')) {
    return thumb;
  }
  let base = FILE_PATH || 'http://10.0.2.2:3001/images/';
  if (!base.endsWith('/')) base += '/';
  return folder ? `${base}${folder}/${thumb}` : `${base}${thumb}`;
};

const checkFixture = (event1?: string | null, event2?: string | null) => {
  if (!event1 || !event2) return true;
  const parts1 = String(event1).split(':').map(Number);
  const parts2 = String(event2).split(':').map(Number);
  if (
    parts1.length < 2 ||
    parts2.length < 2 ||
    isNaN(parts1[0]) ||
    isNaN(parts2[0])
  ) {
    return true;
  }
  const [hours1, minutes1 = 0] = parts1;
  const [hours2, minutes2 = 0] = parts2;
  if (hours1 < hours2) return true;
  if (hours1 > hours2) return false;
  return minutes1 <= minutes2;
};

const getAllTimes = (dayPlan: any[], index: number) => {
  let prevLastTime: string | null = null;
  let nextStartTime: string | null = null;
  if (index > 0) {
    for (let i = Math.min(index - 1, dayPlan.length - 1); i >= 0; i--) {
      if (dayPlan[i]?.lastTime != null && dayPlan[i]?.lastTime !== '') {
        prevLastTime = dayPlan[i].lastTime;
        break;
      }
    }
  }
  if (index >= 0 && index < dayPlan.length - 1) {
    for (let i = index + 1; i < dayPlan.length; i++) {
      if (dayPlan[i]?.startTime != null && dayPlan[i]?.startTime !== '') {
        nextStartTime = dayPlan[i].startTime;
        break;
      }
    }
  }
  let lastTime: string | null = null;
  for (let i = dayPlan.length - 1; i >= 0; i--) {
    if (dayPlan[i]?.lastTime != null && dayPlan[i]?.lastTime !== '') {
      lastTime = dayPlan[i].lastTime;
      break;
    }
  }
  return { prevLastTime, nextStartTime, lastTime };
};

const isTimeSlotDisabled = (
  itemStartTime: string | null | undefined,
  itemEndTime: string | null | undefined,
  dayPlan: any[],
  currPlanIdx: number
) => {
  const { prevLastTime, nextStartTime, lastTime } = getAllTimes(
    dayPlan,
    currPlanIdx
  );
  if (currPlanIdx == null || currPlanIdx === dayPlan.length) {
    return !checkFixture(lastTime, itemStartTime);
  }
  if (currPlanIdx === 0) {
    return !checkFixture(itemEndTime, nextStartTime);
  }
  return !(
    checkFixture(prevLastTime, itemStartTime) &&
    checkFixture(itemEndTime, nextStartTime)
  );
};

const ADD_BUTTONS: Array<{
  field: SlideoverField;
  label: string;
  lib: 'ion' | 'mci' | 'feather';
  icon: string;
}> = [
  { field: 'train', label: 'Add Train', lib: 'ion', icon: 'train-outline' },
  { field: 'flight', label: 'Add Flight', lib: 'ion', icon: 'airplane-outline' },
  { field: 'transport', label: 'Add Transport', lib: 'ion', icon: 'bus-outline' },
  { field: 'hotel', label: 'Add Hotel', lib: 'ion', icon: 'business-outline' },
  { field: 'activity', label: 'Add Activity', lib: 'feather', icon: 'flag' },
  { field: 'cruise', label: 'Add Cruise', lib: 'ion', icon: 'boat-outline' },
];

export default function PackageItineraryScreen({ navigation, route }: any) {
  const dispatch = useDispatch();
  const { height: windowHeight } = useWindowDimensions();
  const {
    allCity,
    itineraryData,
    isPackageDetailsLoading,
    packageDetailsError,
    hotelsList,
    transportsList,
    activitiesList,
    searchedTransportsList,
    isRouteTransportsLoading,
    searchedHotelsList,
    isRouteHotelsLoading,
    searchedActivitiesList,
    isRouteActivitiesLoading,
  } = useSelector((state: RootState) => state.tour);

  const item = route?.params?.item;
  const packageId = route?.params?.packageId ?? item?.id;

  const [destination, setDestination] = useState(
    route?.params?.destination || ''
  );
  const [focused, setFocused] = useState(false);

  const [checkIn, setCheckIn] = useState<Date>(() =>
    route?.params?.checkIn
      ? new Date(route.params.checkIn)
      : new Date(2026, 9, 28)
  );
  const [checkOut, setCheckOut] = useState<Date>(() =>
    route?.params?.checkOut
      ? new Date(route.params.checkOut)
      : new Date(2026, 10, 5)
  );
  const [guests, setGuests] = useState<number>(
    route?.params?.guests ?? 2
  );

  const [calendarOpen, setCalendarOpen] = useState(false);
  const [stepperOpen, setStepperOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activePlanTab, setActivePlanTab] = useState<PlanTabKey>('plan');
  const [pickerState, setPickerState] = useState<PickerState>(null);

  // Slideover modal state matching browser dayPlanNew
  const [activeSlideover, setActiveSlideover] = useState<SlideoverState>(null);
  const [acFilter, setAcFilter] = useState<'B' | 'Y' | 'N'>('B');
  const [mpFilter, setMpFilter] = useState<'EP' | 'AP' | 'MAP' | 'CP'>('EP');

  const [localItineraryDetails, setLocalItineraryDetails] = useState<any[]>([]);

  useEffect(() => {
    if (!allCity || allCity.length === 0) {
      dispatch(fetchAllCities() as any);
    }
  }, [dispatch, allCity]);

  useEffect(() => {
    if (
      packageId &&
      (!itineraryData || Number(itineraryData.id) !== Number(packageId))
    ) {
      dispatch(fetchPackageDetails(packageId) as any);
    }
  }, [dispatch, packageId, itineraryData]);

  const isCorrectData = useMemo(
    () =>
      !!itineraryData &&
      packageId != null &&
      Number(itineraryData.id) === Number(packageId),
    [itineraryData, packageId]
  );

  const activeDetails = isCorrectData ? itineraryData : null;
  const seasonStr =
    activeDetails?.season === 'On-season' ? 'Season' : 'OffSeason';

  useEffect(() => {
    if (activeDetails && Array.isArray(activeDetails.dayDetails)) {
      setLocalItineraryDetails(
        activeDetails.dayDetails.map((day: any) => ({
          ...day,
          plan: parseDayPlanArray(day.plan).map((p: any) => ({ ...p })),
          priceDifference: 0,
        }))
      );
    } else if (!isCorrectData) {
      setLocalItineraryDetails([]);
    }
  }, [activeDetails, isCorrectData]);

  useEffect(() => {
    const days =
      Number(activeDetails?.totalDays) || localItineraryDetails.length;
    if (days > 0) {
      setCheckOut(new Date(checkIn.getTime() + days * 86400000));
    }
  }, [activeDetails?.totalDays, localItineraryDetails.length, checkIn]);

  // API fetches for Add / Replace Slideover modals (matches dayPlanNew useEffects)
  const slideoverDay =
    activeSlideover != null
      ? localItineraryDetails[activeSlideover.dayIdx]
      : null;

  useEffect(() => {
    if (activeSlideover?.field === 'activity' && slideoverDay) {
      dispatch(
        searchActivities({
          from: slideoverDay.fromCityName,
          to: slideoverDay.toCityName,
        }) as any
      );
    }
  }, [
    activeSlideover?.field,
    activeSlideover?.dayIdx,
    slideoverDay?.fromCityName,
    slideoverDay?.toCityName,
    dispatch,
  ]);

  useEffect(() => {
    if (activeSlideover?.field === 'transport' && slideoverDay) {
      dispatch(
        searchTransports({
          from: slideoverDay.fromCityName,
          to: slideoverDay.toCityName,
          acFilter,
        }) as any
      );
    }
  }, [
    activeSlideover?.field,
    activeSlideover?.dayIdx,
    acFilter,
    slideoverDay?.fromCityName,
    slideoverDay?.toCityName,
    dispatch,
  ]);

  useEffect(() => {
    if (activeSlideover?.field === 'hotel' && slideoverDay) {
      dispatch(
        searchHotels({
          from: slideoverDay.fromCityName,
          to: slideoverDay.toCityName,
          acFilter,
          mpFilter,
        }) as any
      );
    }
  }, [
    activeSlideover?.field,
    activeSlideover?.dayIdx,
    acFilter,
    mpFilter,
    slideoverDay?.fromCityName,
    slideoverDay?.toCityName,
    dispatch,
  ]);

  const cityList = useMemo(() => {
    const defaults = [
      'Kaziranga',
      'Arunachal',
      'Gangtok',
      'Darjeeling',
      'Tawang',
      'Shillong',
      'Pelling',
      'Siliguri',
      'Kolkata',
    ];
    if (allCity && allCity.length > 0) {
      const names = allCity.map((c: any) => c.cityName).filter(Boolean);
      return Array.from(new Set([...names, ...defaults]));
    }
    return defaults;
  }, [allCity]);

  const hotelList = useMemo(
    () => localItineraryDetails.flatMap((d: any) => d.hotelDetails || []),
    [localItineraryDetails]
  );
  const transportList = useMemo(
    () => localItineraryDetails.flatMap((d: any) => d.transportDetails || []),
    [localItineraryDetails]
  );
  const activityList = useMemo(
    () => localItineraryDetails.flatMap((d: any) => d.activityDetails || []),
    [localItineraryDetails]
  );
  const trainList = useMemo(
    () => localItineraryDetails.flatMap((d: any) => d.trainDetails || []),
    [localItineraryDetails]
  );
  const cruiseList = useMemo(
    () => localItineraryDetails.flatMap((d: any) => d.cruiseDetails || []),
    [localItineraryDetails]
  );
  const flightList = useMemo(
    () => localItineraryDetails.flatMap((d: any) => d.flightDetails || []),
    [localItineraryDetails]
  );

  const getCityName = useCallback(
    (id: any) => {
      if (!id) return '';
      const c = allCity?.find((x: any) => Number(x.id) === Number(id));
      return c?.cityName || '';
    },
    [allCity]
  );

  const getTransport = useCallback(
    (id: any) =>
      transportList.find((x: any) => Number(x.id) === Number(id)) ||
      searchedTransportsList?.data?.find(
        (x: any) => Number(x.id) === Number(id)
      ) ||
      transportsList.find((x: any) => Number(x.id) === Number(id)),
    [transportList, searchedTransportsList, transportsList]
  );
  const getHotel = useCallback(
    (id: any) =>
      hotelList.find((x: any) => Number(x.id) === Number(id)) ||
      searchedHotelsList?.data?.find(
        (x: any) => Number(x.id) === Number(id)
      ) ||
      hotelsList.find((x: any) => Number(x.id) === Number(id)),
    [hotelList, searchedHotelsList, hotelsList]
  );
  const getActivity = useCallback(
    (id: any) =>
      activityList.find((x: any) => Number(x.id) === Number(id)) ||
      searchedActivitiesList?.data?.find(
        (x: any) => Number(x.id) === Number(id)
      ) ||
      activitiesList.find((x: any) => Number(x.id) === Number(id)),
    [activityList, searchedActivitiesList, activitiesList]
  );
  const getTrain = useCallback(
    (id: any) => trainList.find((x: any) => Number(x.id) === Number(id)),
    [trainList]
  );
  const getCruise = useCallback(
    (id: any) => cruiseList.find((x: any) => Number(x.id) === Number(id)),
    [cruiseList]
  );
  const getFlight = useCallback(
    (id: any) => flightList.find((x: any) => Number(x.id) === Number(id)),
    [flightList]
  );

  const getItemPrice = useCallback(
    (planItem: any, day?: any) => {
      if (!planItem) return 0;
      if (planItem.price !== undefined && planItem.price !== null) {
        return Number(planItem.price) || 0;
      }

      const itemSeason = planItem.seasonStr || seasonStr;
      let price: any = 0;

      if (planItem.field === 'hotel') {
        const obj =
          planItem.itemDetails ||
          day?.hotelDetails?.find(
            (x: any) => Number(x.id) === Number(planItem.id)
          ) ||
          getHotel(planItem.id);
        const isAc =
          String(planItem.isAC) === 'true' || planItem.isAC === 'Y';
        price = isAc
          ? obj?.applicableFare?.priceAC ||
            obj?.[`minRoomRent${itemSeason}AC`] ||
            obj?.minRoomRentSeasonAC
          : obj?.applicableFare?.priceNonAC ||
            obj?.[`minRoomRent${itemSeason}NonAC`] ||
            obj?.minRoomRentSeasonNonAC;
      } else if (planItem.field === 'transport') {
        const obj =
          planItem.itemDetails ||
          day?.transportDetails?.find(
            (x: any) => Number(x.id) === Number(planItem.id)
          ) ||
          getTransport(planItem.id);
        const isAc =
          String(planItem.isAC) === 'true' || planItem.isAC === 'Y';
        price = isAc
          ? obj?.applicableFare?.priceAC ||
            obj?.[`price${itemSeason}AC`] ||
            obj?.priceSeasonAC
          : obj?.applicableFare?.priceNonAC ||
            obj?.[`price${itemSeason}NonAC`] ||
            obj?.priceSeasonNonAC;
      } else if (planItem.field === 'activity') {
        const obj =
          planItem.itemDetails ||
          day?.activityDetails?.find(
            (x: any) => Number(x.id) === Number(planItem.id)
          ) ||
          getActivity(planItem.id);
        price = obj?.guideFee || obj?.adultFee;
      } else if (planItem.field === 'train') {
        const obj =
          planItem.itemDetails ||
          day?.trainDetails?.find(
            (x: any) => Number(x.id) === Number(planItem.id)
          ) ||
          getTrain(planItem.id);
        price = obj?.[`price${planItem.seatType || '3A'}`];
      } else if (planItem.field === 'cruise') {
        const obj =
          planItem.itemDetails ||
          day?.cruiseDetails?.find(
            (x: any) => Number(x.id) === Number(planItem.id)
          ) ||
          getCruise(planItem.id);
        price = obj?.price;
      } else if (planItem.field === 'flight') {
        const obj =
          planItem.itemDetails ||
          day?.flightDetails?.find(
            (x: any) => Number(x.id) === Number(planItem.id)
          ) ||
          getFlight(planItem.id);
        price = obj?.price;
      }

      return Number(price) || 0;
    },
    [seasonStr, getHotel, getTransport, getActivity, getTrain, getCruise, getFlight]
  );

  // Requirement counts (matches browser ToureDetails logic)
  const requirementCount = useMemo(() => {
    const counts = {
      train: 0,
      flight: 0,
      transport: 0,
      hotel: 0,
      activity: 0,
      cruise: 0,
    };
    localItineraryDetails.forEach((day: any) => {
      const planArr = parseDayPlanArray(day.plan);
      planArr.forEach((p: any) => {
        if (counts[p.field as keyof typeof counts] !== undefined) {
          counts[p.field as keyof typeof counts]++;
        }
      });
    });
    return counts;
  }, [localItineraryDetails]);

  const filterTabs = useMemo(() => {
    const list: Array<{
      key: PlanTabKey;
      label: string;
      lib: 'ion' | 'mci' | 'feather';
      icon: string;
    }> = [
      {
        key: 'plan',
        label: `${localItineraryDetails.length} Day Plan`,
        lib: 'ion',
        icon: 'calendar-outline',
      },
    ];
    if (requirementCount.transport > 0) {
      list.push({
        key: 'transport',
        label: `${requirementCount.transport} Transfer(s)`,
        lib: 'ion',
        icon: 'bus-outline',
      });
    }
    if (requirementCount.hotel > 0) {
      list.push({
        key: 'hotel',
        label: `${requirementCount.hotel} Hotel(s)`,
        lib: 'ion',
        icon: 'business-outline',
      });
    }
    if (requirementCount.activity > 0) {
      list.push({
        key: 'activity',
        label: `${requirementCount.activity} Activity(ies)`,
        lib: 'feather',
        icon: 'flag',
      });
    }
    if (requirementCount.train > 0) {
      list.push({
        key: 'train',
        label: `${requirementCount.train} Train(s)`,
        lib: 'ion',
        icon: 'train-outline',
      });
    }
    if (requirementCount.flight > 0) {
      list.push({
        key: 'flight',
        label: `${requirementCount.flight} Flight(s)`,
        lib: 'ion',
        icon: 'airplane-outline',
      });
    }
    if (requirementCount.cruise > 0) {
      list.push({
        key: 'cruise',
        label: `${requirementCount.cruise} Cruise(s)`,
        lib: 'ion',
        icon: 'boat-outline',
      });
    }
    return list;
  }, [localItineraryDetails.length, requirementCount]);

  // Price calculation matching browser ToureDetails + dayPlanNew
  const basePriceTotal = useMemo(
    () =>
      computePackageBasePriceTotal({
        itineraryDetails: activeDetails?.dayDetails || [],
        season: activeDetails?.season,
        guests,
        fallbackHotels: hotelsList,
        fallbackTransports: transportsList,
        fallbackActivities: activitiesList,
      }),
    [activeDetails, guests, hotelsList, transportsList, activitiesList]
  );

  const dynamicAddonPrice = useMemo(() => {
    const origDays = activeDetails?.dayDetails || [];
    let totalAddon = 0;
    localItineraryDetails.forEach((day: any, idx: number) => {
      if (
        day.priceDifference !== undefined &&
        day.priceDifference !== null &&
        !isNaN(Number(day.priceDifference))
      ) {
        totalAddon += Number(day.priceDifference);
      } else {
        const origDay = origDays[idx];
        const origPlan = parseDayPlanArray(origDay?.plan);
        const currPlan = parseDayPlanArray(day?.plan);
        const origTotal = origPlan.reduce(
          (acc: number, it: any) => acc + getItemPrice(it, origDay),
          0
        );
        const currTotal = currPlan.reduce(
          (acc: number, it: any) => acc + getItemPrice(it, day),
          0
        );
        totalAddon += currTotal - origTotal;
      }
    });
    return totalAddon;
  }, [localItineraryDetails, activeDetails, getItemPrice]);

  const paxPerPersonFallback = useMemo(
    () => extractPaxPerPersonFallback(activeDetails?.pax),
    [activeDetails?.pax]
  );

  const totalGuestsCalc = Math.max(guests, 1);

  const { finalTotalCost, finalPerPersonCost } = useMemo(() => {
    if (basePriceTotal > 0) {
      const total = Math.max(0, basePriceTotal + dynamicAddonPrice);
      return {
        finalTotalCost: total,
        finalPerPersonCost: total / totalGuestsCalc,
      };
    }
    const fallbackPerPerson =
      activeDetails != null
        ? paxPerPersonFallback > 0
          ? paxPerPersonFallback
          : Number(item?.price) || 0
        : Number(item?.price) || 0;
    const total = Math.max(0, fallbackPerPerson * totalGuestsCalc + dynamicAddonPrice);
    return {
      finalTotalCost: total,
      finalPerPersonCost: total / totalGuestsCalc,
    };
  }, [
    basePriceTotal,
    dynamicAddonPrice,
    totalGuestsCalc,
    activeDetails,
    paxPerPersonFallback,
    item,
  ]);

  const packageTitle =
    activeDetails?.tourName || route?.params?.title || item?.title || 'Package Tour';

  const durationText = useMemo(() => {
    const days =
      Number(activeDetails?.totalDays) ||
      Number(route?.params?.totalDays) ||
      localItineraryDetails.length;
    if (days > 0) {
      const nights = Math.max(0, days - 1);
      return `${nights} nights · ${days} days`;
    }
    return '0 nights · 1 day';
  }, [activeDetails?.totalDays, route?.params?.totalDays, localItineraryDetails.length]);

  const basePrice = finalPerPersonCost > 0 ? finalPerPersonCost : 0;
  const strikePrice = finalTotalCost > basePrice ? finalTotalCost : 0;

  const overlineSub = useMemo(() => {
    const firstCity =
      localItineraryDetails[0]?.toCityName ||
      localItineraryDetails[0]?.fromCityName ||
      '';
    return firstCity
      ? `DAY-BY-DAY PLAN · ${firstCity.toUpperCase()}`
      : 'DAY-BY-DAY PLAN';
  }, [localItineraryDetails]);

  const computeDayPriceDifference = useCallback(
    (dayIdx: number, nextPlan: any[], dayObj: any) => {
      const origDay = activeDetails?.dayDetails?.[dayIdx];
      const origPlan = parseDayPlanArray(origDay?.plan);
      const originalTotal = origPlan.reduce(
        (acc: number, it: any) => acc + getItemPrice(it, origDay),
        0
      );
      const currentTotal = nextPlan.reduce(
        (acc: number, it: any) => acc + getItemPrice(it, dayObj),
        0
      );
      return currentTotal - originalTotal;
    },
    [activeDetails, getItemPrice]
  );

  // Inline AC / Meal Plan / Seat Class selector update (matches dayPlanNew handlePlanDetails)
  const handlePlanDetails = useCallback(
    (dayIdx: number, planIdx: number, field: string, val: any) => {
      setLocalItineraryDetails(prev =>
        prev.map((d, di) => {
          if (di !== dayIdx) return d;
          const nextPlan = parseDayPlanArray(d.plan).map((p, pi) => {
            if (pi !== planIdx) return p;
            const currentItem = { ...p, [field]: val };

            let itemObj: any = currentItem.itemDetails || null;
            if (!itemObj) {
              if (currentItem.field === 'hotel') {
                itemObj = getHotel(currentItem.id);
              } else if (currentItem.field === 'transport') {
                itemObj = getTransport(currentItem.id);
              } else if (currentItem.field === 'train') {
                itemObj = getTrain(currentItem.id);
              }
            }

            if (itemObj) {
              const itemSeason = currentItem.seasonStr || seasonStr;
              if (currentItem.field === 'hotel') {
                const isAcSelected =
                  String(currentItem.isAC) === 'true' ||
                  currentItem.isAC === 'Y';
                const priceAC =
                  itemObj?.applicableFare?.priceAC ||
                  itemObj?.[`minRoomRent${itemSeason}AC`] ||
                  itemObj?.minRoomRentSeasonAC ||
                  0;
                const priceNonAC =
                  itemObj?.applicableFare?.priceNonAC ||
                  itemObj?.[`minRoomRent${itemSeason}NonAC`] ||
                  itemObj?.minRoomRentSeasonNonAC ||
                  0;
                currentItem.price = isAcSelected ? priceAC : priceNonAC;
              } else if (currentItem.field === 'transport') {
                const isAcSelected =
                  String(currentItem.isAC) === 'true' ||
                  currentItem.isAC === 'Y';
                const priceAC =
                  itemObj?.applicableFare?.priceAC ||
                  itemObj?.[`price${itemSeason}AC`] ||
                  itemObj?.priceSeasonAC ||
                  0;
                const priceNonAC =
                  itemObj?.applicableFare?.priceNonAC ||
                  itemObj?.[`price${itemSeason}NonAC`] ||
                  itemObj?.priceSeasonNonAC ||
                  0;
                currentItem.price = isAcSelected ? priceAC : priceNonAC;
              } else if (currentItem.field === 'train') {
                const sType = currentItem.seatType || '3A';
                currentItem.price = itemObj?.[`price${sType}`] || 0;
              }
            }

            return currentItem;
          });

          const priceDifference = computeDayPriceDifference(dayIdx, nextPlan, d);
          return { ...d, plan: nextPlan, priceDifference };
        })
      );
    },
    [
      getHotel,
      getTransport,
      getTrain,
      seasonStr,
      computeDayPriceDifference,
    ]
  );

  const removePlanItem = useCallback(
    (dayIdx: number, planIdx: number) => {
      Alert.alert(
        'Remove Item',
        `Are you sure you want to remove this item from Day ${dayIdx + 1}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Remove',
            style: 'destructive',
            onPress: () => {
              setLocalItineraryDetails(prev =>
                prev.map((d, di) => {
                  if (di !== dayIdx) return d;
                  const nextPlan = parseDayPlanArray(d.plan).filter(
                    (_, pi) => pi !== planIdx
                  );
                  const priceDifference = computeDayPriceDifference(
                    dayIdx,
                    nextPlan,
                    d
                  );
                  return { ...d, plan: nextPlan, priceDifference };
                })
              );
            },
          },
        ]
      );
    },
    [computeDayPriceDifference]
  );

  const handleEditPlanItem = useCallback(
    (dayIdx: number, planIdx: number, p: any) => {
      const field = p.field as SlideoverField;
      setAcFilter('B');
      setMpFilter((p.mealPlan as any) || 'EP');
      setActiveSlideover({
        field,
        dayIdx,
        currPlanIdx: planIdx,
        planAction: 'Replace',
      });
    },
    []
  );

  const handleAddToDay = useCallback(
    (dayIdx: number, field: SlideoverField) => {
      const day = localItineraryDetails[dayIdx];
      const planLen = parseDayPlanArray(day?.plan).length;
      setAcFilter('B');
      setMpFilter('EP');
      setActiveSlideover({
        field,
        dayIdx,
        currPlanIdx: planLen,
        planAction: 'Add',
      });
    },
    [localItineraryDetails]
  );

  const applySlideoverSelection = useCallback(
    (newItem: any) => {
      if (!activeSlideover) return;
      const { dayIdx, currPlanIdx, planAction } = activeSlideover;

      setLocalItineraryDetails(prev =>
        prev.map((d, di) => {
          if (di !== dayIdx) return d;
          const prevDayPlan = parseDayPlanArray(d.plan);
          let nextPlan: any[];
          if (planAction === 'Replace' && prevDayPlan[currPlanIdx]) {
            nextPlan = [...prevDayPlan];
            nextPlan[currPlanIdx] = newItem;
          } else {
            nextPlan = [...prevDayPlan, newItem];
          }
          const priceDifference = computeDayPriceDifference(
            dayIdx,
            nextPlan,
            d
          );
          return { ...d, plan: nextPlan, priceDifference };
        })
      );
      setActiveSlideover(null);
    },
    [activeSlideover, computeDayPriceDifference]
  );

  const getPriceDifferenceMeta = useCallback(
    (newPrice: any) => {
      const numericNewPrice = Number(newPrice) || 0;
      if (
        activeSlideover?.planAction === 'Replace' &&
        activeSlideover.currPlanIdx != null
      ) {
        const day = localItineraryDetails[activeSlideover.dayIdx];
        const dayPlan = parseDayPlanArray(day?.plan);
        const existingItem = dayPlan[activeSlideover.currPlanIdx];
        if (existingItem) {
          const existingPrice = getItemPrice(existingItem, day);
          const diff = numericNewPrice - existingPrice;
          if (diff > 0) {
            return {
              text: `+ ₹${diff.toFixed(2)}`,
              color: C.primary,
            };
          }
          if (diff < 0) {
            return {
              text: `- ₹${Math.abs(diff).toFixed(2)}`,
              color: '#16A34A',
            };
          }
          return {
            text: 'No Change',
            color: C.muted,
          };
        }
      }
      return {
        text: `+ ₹${numericNewPrice.toFixed(2)}`,
        color: C.primary,
      };
    },
    [activeSlideover, localItineraryDetails, getItemPrice]
  );

  const handleSearch = useCallback(() => {
    Keyboard.dismiss();
    const q = destination.trim();
    if (q) {
      navigation.navigate('Home', {
        searchDestination: q,
        targetTab: 'package',
        tab: 'package',
        searchTs: Date.now(),
        checkIn: checkIn?.toISOString(),
        checkOut: checkOut?.toISOString(),
        guests: guests,
      });
    } else {
      Alert.alert(
        'Package Search',
        `Checking availability for ${guests} ${
          guests === 1 ? 'Guest' : 'Guests'
        } (${fmtDate(checkIn)} - ${fmtDate(checkOut)}).`
      );
    }
  }, [destination, guests, checkIn, checkOut, navigation]);

  const handleDownloadItinerary = useCallback(() => {
    navigation.navigate('ViewItineraryPdf', {
      packageId: packageId || activeDetails?.id || itineraryData?.id,
      packageData: activeDetails || itineraryData,
      packageTitle: packageTitle,
    });
  }, [navigation, packageId, activeDetails, itineraryData, packageTitle]);

  const handleBookOnline = useCallback(() => {
    navigation.navigate('PackageBooking', {
      packageId: packageId || activeDetails?.id || itineraryData?.id,
      packageData: activeDetails || itineraryData,
      customItinerary: localItineraryDetails.length > 0 ? localItineraryDetails : (activeDetails?.dayDetails || []),
      finalTotalCost: finalTotalCost,
      rooms: route?.params?.rooms || [{ adults: guests, children: 0, infants: 0, pets: 0 }],
      checkIn: checkIn ? fmtDate(checkIn) : undefined,
      checkOut: checkOut ? fmtDate(checkOut) : undefined,
      destination: destination,
      guests: guests,
    });
  }, [
    navigation,
    packageId,
    activeDetails,
    itineraryData,
    localItineraryDetails,
    finalTotalCost,
    route?.params?.rooms,
    guests,
    checkIn,
    checkOut,
    destination,
  ]);

  const handleEnquiry = useCallback(() => {
    Alert.alert(
      'Enquiry',
      `Your enquiry for "${packageTitle}" has been noted. Our travel desk will reach out shortly.`
    );
  }, [packageTitle]);

  const handleLogout = useCallback(() => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: () => dispatch(performLogout() as any),
        },
      ],
      { cancelable: true }
    );
  }, [dispatch]);

  const visibleDays = useMemo(() => {
    return localItineraryDetails
      .map((day, idx) => ({ day, idx }))
      .filter(({ day }) => {
        if (activePlanTab === 'plan') return true;
        const planArr = parseDayPlanArray(day.plan);
        return planArr.some((p: any) => p.field === activePlanTab);
      });
  }, [localItineraryDetails, activePlanTab]);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />

      <Header onMenuPress={() => setMenuOpen(true)} />

      {/* Sub-header Back Bar */}
      <View style={styles.subHeader}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={8}
        >
          <Feather name="arrow-left" size={18} color={C.text} />
          <Text style={styles.subHeaderTitle}>Itinerary</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* Common Top Portion */}
        <PackageTopSection
          destination={destination}
          onChangeDestination={setDestination}
          focused={focused}
          onFocusChange={setFocused}
          cityList={cityList}
          checkIn={checkIn}
          checkOut={checkOut}
          onOpenCalendar={() => setCalendarOpen(true)}
          guests={guests}
          onOpenStepper={() => setStepperOpen(true)}
          onSearch={handleSearch}
          packageTitle={packageTitle}
          durationText={durationText}
          strikePrice={strikePrice}
          basePrice={basePrice}
          isLoading={isPackageDetailsLoading && !activeDetails}
          errorText={
            packageDetailsError && !activeDetails ? packageDetailsError : null
          }
          onDownloadItinerary={handleDownloadItinerary}
          onBookOnline={handleBookOnline}
          onEnquiry={handleEnquiry}
        />

        {/* Itinerary Section */}
        <View style={styles.itineraryHeader}>
          <Text style={styles.itineraryOverline}>{overlineSub}</Text>
          <Text style={styles.itineraryTitle}>Itinerary</Text>
          <Text style={styles.itinerarySubtitle}>
            The journey, one day at a time.
          </Text>
        </View>

        {/* Requirement Filter Pills Grid (2 columns) */}
        {filterTabs.length > 0 && (
          <View style={styles.filterGrid}>
            {filterTabs.map(tab => {
              const active = activePlanTab === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  activeOpacity={0.85}
                  onPress={() => setActivePlanTab(tab.key)}
                  style={[
                    styles.filterPill,
                    active ? styles.filterPillActive : styles.filterPillIdle,
                  ]}
                >
                  {tab.lib === 'feather' ? (
                    <Feather
                      name={tab.icon as any}
                      size={15}
                      color={active ? '#fff' : C.primary}
                    />
                  ) : (
                    <Ionicons
                      name={tab.icon as any}
                      size={16}
                      color={active ? '#fff' : C.primary}
                    />
                  )}
                  <Text
                    style={[
                      styles.filterPillText,
                      active && styles.filterPillTextActive,
                    ]}
                    numberOfLines={1}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <View style={styles.infoNoticeRow}>
          <Feather name="info" size={13} color={C.muted} />
          <Text style={styles.infoNoticeText}>
            {activePlanTab === 'plan'
              ? 'Showing day-by-day itinerary details.'
              : `Showing ${activePlanTab} items across your itinerary.`}
          </Text>
        </View>

        {/* Loading or Days List */}
        {isPackageDetailsLoading && !activeDetails ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={C.primary} />
            <Text style={styles.loadingText}>Loading day-wise itinerary...</Text>
          </View>
        ) : visibleDays.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No day-wise itinerary available.</Text>
          </View>
        ) : (
          visibleDays.map(({ day, idx }) => {
            const planArr = parseDayPlanArray(day.plan);
            const filteredPlan =
              activePlanTab === 'plan'
                ? planArr.map((p, pIdx) => ({ p, pIdx }))
                : planArr
                    .map((p, pIdx) => ({ p, pIdx }))
                    .filter(({ p }) => p.field === activePlanTab);

            const summaryParts: string[] = [];
            const tCnt = planArr.filter(p => p.field === 'transport').length;
            const hCnt = planArr.filter(p => p.field === 'hotel').length;
            const aCnt = planArr.filter(p => p.field === 'activity').length;
            const trCnt = planArr.filter(p => p.field === 'train').length;
            const flCnt = planArr.filter(p => p.field === 'flight').length;
            const crCnt = planArr.filter(p => p.field === 'cruise').length;
            if (trCnt) summaryParts.push(`${trCnt} Train(s)`);
            if (flCnt) summaryParts.push(`${flCnt} Flight(s)`);
            if (tCnt) summaryParts.push(`${tCnt} Transfer(s)`);
            if (hCnt) summaryParts.push(`${hCnt} Hotel(s)`);
            if (aCnt) summaryParts.push(`${aCnt} Activity(ies)`);
            if (crCnt) summaryParts.push(`${crCnt} Cruise(s)`);

            const dayThumbUrl = resolveImageUrl(day.thumbnail);
            const dayDesc = stripHtmlText(day.description);
            const dayTitle = stripHtmlText(day.title) || `Day ${day.day || idx + 1}`;

            return (
              <View key={day.id || idx} style={styles.dayBlock}>
                {/* Day Header Row */}
                <View style={styles.dayHeaderRow}>
                  <View style={styles.dayBadge}>
                    <Text style={styles.dayBadgeText}>
                      Day {day.day || idx + 1}
                    </Text>
                  </View>
                  {summaryParts.length > 0 ? (
                    <Text style={styles.daySummary} numberOfLines={1}>
                      {summaryParts.join(' · ')}
                    </Text>
                  ) : null}
                </View>

                {/* Day Title */}
                <Text style={styles.dayTitle}>{dayTitle}</Text>

                {/* Day Image */}
                {dayThumbUrl ? (
                  <Image
                    source={{ uri: dayThumbUrl }}
                    style={styles.dayImage}
                    resizeMode="cover"
                  />
                ) : null}

                {/* Day Description */}
                {dayDesc ? (
                  <Text style={styles.dayDesc}>{dayDesc}</Text>
                ) : null}

                {/* Plan Item Cards */}
                <View style={styles.planCardsStack}>
                  {filteredPlan.map(({ p, pIdx }) => {
                    const seasonCheck = p.seasonStr
                      ? p.seasonStr
                      : activeDetails?.season === 'On-season'
                      ? 'Season'
                      : 'OffSeason';
                    const isAcSelected =
                      String(p.isAC) === 'true' || p.isAC === 'Y';
                    const toggle = isAcSelected ? '' : 'Non';

                    if (p.field === 'transport') {
                      const t = p.itemDetails || getTransport(p.id);
                      const citySub =
                        getCityName(t?.cityId) ||
                        t?.departure ||
                        day.fromCityName ||
                        day.toCityName ||
                        '';
                      const timeStr =
                        t?.departureTime || p.startTime
                          ? `${t?.departureTime || p.startTime || ''} - ${
                              t?.arrivalTime || p.lastTime || ''
                            }`
                          : '';
                      const seats = Number(t?.noOfseat) || 4;
                      const fromRoute = t?.departure || day.fromCityName;
                      const toRoute = t?.destination || day.toCityName;
                      const descStr =
                        fromRoute && toRoute
                          ? `Travel comfortably in a private vehicle from ${fromRoute} to ${toRoute}`
                          : 'Private vehicle transfer & sightseeing as per itinerary';

                      return (
                        <View key={`tr-${pIdx}`} style={styles.itemCard}>
                          <View style={styles.itemTopRow}>
                            <View style={styles.itemIconBox}>
                              <Ionicons
                                name="car-outline"
                                size={18}
                                color={C.primary}
                              />
                            </View>
                            <View style={{ flex: 1, marginLeft: 12 }}>
                              <Text style={styles.itemTitle}>
                                {t?.transportName || 'Transfer'}
                              </Text>
                              {citySub ? (
                                <Text style={styles.itemCity}>{citySub}</Text>
                              ) : null}
                            </View>
                          </View>

                          {timeStr ? (
                            <View style={styles.itemMetaLine}>
                              <Feather name="clock" size={12} color={C.muted} />
                              <Text style={styles.itemMetaText}>{timeStr}</Text>
                            </View>
                          ) : null}

                          <Text style={styles.itemTags}>
                            {seasonCheck} | {isAcSelected ? 'AC' : 'Non AC'} |{' '}
                            {seats} Seats
                          </Text>

                          <View style={styles.itemDivider} />

                          <Text style={styles.itemBodyText}>{descStr}</Text>

                          <Text style={styles.controlLabel}>
                            Air conditioning
                          </Text>
                          <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() =>
                              setPickerState({
                                type: 'ac',
                                dayIdx: idx,
                                planIdx: pIdx,
                                current: isAcSelected,
                              })
                            }
                            style={styles.selectBox}
                          >
                            <Text style={styles.selectBoxText}>
                              {isAcSelected ? 'AC' : 'Non AC'}
                            </Text>
                            <Feather
                              name="chevron-down"
                              size={15}
                              color={C.muted}
                            />
                          </TouchableOpacity>

                          <View style={styles.itemDivider} />

                          <View style={styles.cardActionsRow}>
                            <TouchableOpacity
                              activeOpacity={0.7}
                              onPress={() => handleEditPlanItem(idx, pIdx, p)}
                              style={styles.cardActionBtn}
                            >
                              <Feather name="edit" size={14} color={C.textSoft} />
                              <Text style={styles.cardActionText}>Edit</Text>
                            </TouchableOpacity>
                            <View style={styles.actionDivider} />
                            <TouchableOpacity
                              activeOpacity={0.7}
                              onPress={() => removePlanItem(idx, pIdx)}
                              style={styles.cardActionBtn}
                            >
                              <Feather
                                name="trash-2"
                                size={14}
                                color="#C4531A"
                              />
                              <Text
                                style={[
                                  styles.cardActionText,
                                  { color: '#C4531A' },
                                ]}
                              >
                                Remove
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    }

                    if (p.field === 'hotel') {
                      const h = p.itemDetails || getHotel(p.id);
                      const hotelTitle =
                        h?.hotelName ||
                        (h?.starRating ? `${h.starRating}-Star` : 'Hotel');
                      const citySub =
                        getCityName(h?.cityId) ||
                        (h?.address ? String(h.address).split(',')[0] : '') ||
                        day.toCityName ||
                        day.fromCityName ||
                        '';
                      const extraBed =
                        Number(
                          h?.['minExtraBed' + seasonCheck + toggle + 'AC']
                        ) || 500;

                      return (
                        <View key={`ht-${pIdx}`} style={styles.itemCard}>
                          <View style={styles.itemTopRow}>
                            <View style={styles.itemIconBox}>
                              <Ionicons
                                name="bed-outline"
                                size={18}
                                color={C.primary}
                              />
                            </View>
                            <View style={{ flex: 1, marginLeft: 12 }}>
                              <Text style={styles.itemTitle}>{hotelTitle}</Text>
                              {citySub ? (
                                <Text style={styles.itemCity}>{citySub}</Text>
                              ) : null}
                            </View>
                          </View>

                          <Text style={styles.itemTags}>
                            {seasonCheck} | {isAcSelected ? 'AC' : 'Non AC'}
                          </Text>

                          {extraBed > 0 ? (
                            <View style={styles.extraBedPill}>
                              <Ionicons
                                name="bed-outline"
                                size={14}
                                color={C.primary}
                              />
                              <Text style={styles.extraBedText}>
                                Get an extra bed for {inr(extraBed)}
                              </Text>
                            </View>
                          ) : null}

                          <View style={styles.twoSelectRow}>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.controlLabel}>
                                Air conditioning
                              </Text>
                              <TouchableOpacity
                                activeOpacity={0.8}
                                onPress={() =>
                                  setPickerState({
                                    type: 'ac',
                                    dayIdx: idx,
                                    planIdx: pIdx,
                                    current: isAcSelected,
                                  })
                                }
                                style={styles.selectBox}
                              >
                                <Text
                                  style={styles.selectBoxText}
                                  numberOfLines={1}
                                >
                                  {isAcSelected ? 'AC' : 'Non AC'}
                                </Text>
                                <Feather
                                  name="chevron-down"
                                  size={14}
                                  color={C.muted}
                                />
                              </TouchableOpacity>
                            </View>

                            <View style={{ flex: 1 }}>
                              <Text style={styles.controlLabel}>Meal plan</Text>
                              <TouchableOpacity
                                activeOpacity={0.8}
                                onPress={() =>
                                  setPickerState({
                                    type: 'meal',
                                    dayIdx: idx,
                                    planIdx: pIdx,
                                    current: p.mealPlan || 'EP',
                                  })
                                }
                                style={styles.selectBox}
                              >
                                <Text
                                  style={styles.selectBoxText}
                                  numberOfLines={1}
                                >
                                  {formatMealLabel(p.mealPlan)}
                                </Text>
                                <Feather
                                  name="chevron-down"
                                  size={14}
                                  color={C.muted}
                                />
                              </TouchableOpacity>
                            </View>
                          </View>

                          <View style={styles.itemDivider} />

                          <View style={styles.cardActionsRow}>
                            <TouchableOpacity
                              activeOpacity={0.7}
                              onPress={() => handleEditPlanItem(idx, pIdx, p)}
                              style={styles.cardActionBtn}
                            >
                              <Feather name="edit" size={14} color={C.textSoft} />
                              <Text style={styles.cardActionText}>Edit</Text>
                            </TouchableOpacity>
                            <View style={styles.actionDivider} />
                            <TouchableOpacity
                              activeOpacity={0.7}
                              onPress={() => removePlanItem(idx, pIdx)}
                              style={styles.cardActionBtn}
                            >
                              <Feather
                                name="trash-2"
                                size={14}
                                color="#C4531A"
                              />
                              <Text
                                style={[
                                  styles.cardActionText,
                                  { color: '#C4531A' },
                                ]}
                              >
                                Remove
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    }

                    if (p.field === 'activity') {
                      const a = p.itemDetails || getActivity(p.id);
                      const aDesc = stripHtmlText(a?.desc);
                      const citySub =
                        getCityName(a?.cityId) || day.toCityName || '';
                      return (
                        <View key={`ac-${pIdx}`} style={styles.itemCard}>
                          <View style={styles.itemTopRow}>
                            <View style={styles.itemIconBox}>
                              <Feather name="flag" size={17} color={C.primary} />
                            </View>
                            <View style={{ flex: 1, marginLeft: 12 }}>
                              <Text style={styles.itemTitle}>
                                {a?.activityName || 'Activity'}
                              </Text>
                              {citySub ? (
                                <Text style={styles.itemCity}>{citySub}</Text>
                              ) : null}
                            </View>
                          </View>

                          {a?.duration || a?.startTime || a?.endTime ? (
                            <View style={styles.itemMetaLine}>
                              <Feather name="clock" size={12} color={C.muted} />
                              <Text style={styles.itemMetaText}>
                                {a?.duration
                                  ? `${a.duration} hours`
                                  : `${a.startTime || ''} - ${a.endTime || ''}`}
                              </Text>
                            </View>
                          ) : null}

                          {Number(a?.adultFee || 0) > 0 ? (
                            <Text style={styles.itemTags}>
                              Adult Fee: {inr(Number(a.adultFee))}
                              {Number(a?.kidFee || 0) > 0
                                ? ` · Child: ${inr(Number(a.kidFee))}`
                                : ''}
                            </Text>
                          ) : null}

                          {aDesc ? (
                            <>
                              <View style={styles.itemDivider} />
                              <Text style={styles.itemBodyText}>{aDesc}</Text>
                            </>
                          ) : null}

                          <View style={styles.itemDivider} />
                          <View style={styles.cardActionsRow}>
                            <TouchableOpacity
                              activeOpacity={0.7}
                              onPress={() => handleEditPlanItem(idx, pIdx, p)}
                              style={styles.cardActionBtn}
                            >
                              <Feather name="edit" size={14} color={C.textSoft} />
                              <Text style={styles.cardActionText}>Edit</Text>
                            </TouchableOpacity>
                            <View style={styles.actionDivider} />
                            <TouchableOpacity
                              activeOpacity={0.7}
                              onPress={() => removePlanItem(idx, pIdx)}
                              style={styles.cardActionBtn}
                            >
                              <Feather
                                name="trash-2"
                                size={14}
                                color="#C4531A"
                              />
                              <Text
                                style={[
                                  styles.cardActionText,
                                  { color: '#C4531A' },
                                ]}
                              >
                                Remove
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    }

                    // Train / Flight / Cruise
                    const extra =
                      p.itemDetails ||
                      (p.field === 'train'
                        ? getTrain(p.id)
                        : p.field === 'flight'
                        ? getFlight(p.id)
                        : getCruise(p.id));
                    const iconName =
                      p.field === 'train'
                        ? 'train-outline'
                        : p.field === 'flight'
                        ? 'airplane-outline'
                        : 'boat-outline';
                    const titleStr =
                      p.field === 'train'
                        ? extra?.trainNo || extra?.trainName || 'TRAIN'
                        : p.field === 'flight'
                        ? extra?.flightName || extra?.flightNo || 'FLIGHT'
                        : extra?.cruiseNo || 'CRUISE';
                    const routeCitySub =
                      p.field === 'cruise'
                        ? `${extra?.departure || ''} - ${extra?.destination || ''}`
                        : extra?.departureCityId || extra?.destinationCityId
                        ? `${getCityName(extra.departureCityId)} - ${getCityName(
                            extra.destinationCityId
                          )}`
                        : day.fromCityName || '';

                    return (
                      <View key={`ot-${pIdx}`} style={styles.itemCard}>
                        <View style={styles.itemTopRow}>
                          <View style={styles.itemIconBox}>
                            <Ionicons
                              name={iconName as any}
                              size={18}
                              color={C.primary}
                            />
                          </View>
                          <View style={{ flex: 1, marginLeft: 12 }}>
                            <Text style={styles.itemTitle}>{titleStr}</Text>
                            {routeCitySub && routeCitySub !== ' - ' ? (
                              <Text style={styles.itemCity}>
                                {routeCitySub}
                              </Text>
                            ) : null}
                          </View>
                        </View>

                        {extra?.departureTime || extra?.arrivalTime ? (
                          <View style={styles.itemMetaLine}>
                            <Feather name="clock" size={12} color={C.muted} />
                            <Text style={styles.itemMetaText}>
                              {extra.departureTime || ''} -{' '}
                              {extra.arrivalTime || ''}
                            </Text>
                          </View>
                        ) : null}

                        {p.field === 'train' ? (
                          <>
                            <Text style={styles.itemTags}>
                              Seat {p.seatType || '3A'}
                            </Text>
                            <View style={styles.itemDivider} />
                            <Text style={styles.controlLabel}>Seat class</Text>
                            <TouchableOpacity
                              activeOpacity={0.8}
                              onPress={() =>
                                setPickerState({
                                  type: 'seat',
                                  dayIdx: idx,
                                  planIdx: pIdx,
                                  current: p.seatType || '3A',
                                })
                              }
                              style={styles.selectBox}
                            >
                              <Text style={styles.selectBoxText}>
                                {p.seatType || '3A'}
                              </Text>
                              <Feather
                                name="chevron-down"
                                size={15}
                                color={C.muted}
                              />
                            </TouchableOpacity>
                          </>
                        ) : null}

                        <View style={styles.itemDivider} />
                        <View style={styles.cardActionsRow}>
                          <TouchableOpacity
                            activeOpacity={0.7}
                            onPress={() => handleEditPlanItem(idx, pIdx, p)}
                            style={styles.cardActionBtn}
                          >
                            <Feather name="edit" size={14} color={C.textSoft} />
                            <Text style={styles.cardActionText}>Edit</Text>
                          </TouchableOpacity>
                          <View style={styles.actionDivider} />
                          <TouchableOpacity
                            activeOpacity={0.7}
                            onPress={() => removePlanItem(idx, pIdx)}
                            style={styles.cardActionBtn}
                          >
                            <Feather
                              name="trash-2"
                              size={14}
                              color="#C4531A"
                            />
                            <Text
                              style={[
                                styles.cardActionText,
                                { color: '#C4531A' },
                              ]}
                            >
                              Remove
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })}
                </View>

                {/* ADD TO THIS DAY Grid */}
                <Text style={styles.addSectionTitle}>ADD TO THIS DAY</Text>
                <View style={styles.addGrid}>
                  {ADD_BUTTONS.map(btn => (
                    <TouchableOpacity
                      key={btn.field}
                      activeOpacity={0.8}
                      onPress={() => handleAddToDay(idx, btn.field)}
                      style={styles.addBtn}
                    >
                      {btn.lib === 'feather' ? (
                        <Feather
                          name={btn.icon as any}
                          size={14}
                          color={C.primary}
                        />
                      ) : (
                        <Ionicons
                          name={btn.icon as any}
                          size={15}
                          color={C.primary}
                        />
                      )}
                      <Text style={styles.addBtnText}>{btn.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* AC / Meal / Seat Option Sheet */}
      <BottomSheet
        visible={!!pickerState}
        title={
          pickerState?.type === 'ac'
            ? 'Air conditioning'
            : pickerState?.type === 'meal'
            ? 'Select meal plan'
            : 'Select seat class'
        }
        onClose={() => setPickerState(null)}
      >
        {pickerState?.type === 'ac' && (
          <View style={styles.optionList}>
            {[
              { val: true, label: 'AC' },
              { val: false, label: 'Non AC' },
            ].map(opt => {
              const selected = pickerState.current === opt.val;
              return (
                <TouchableOpacity
                  key={opt.label}
                  activeOpacity={0.8}
                  onPress={() => {
                    handlePlanDetails(
                      pickerState.dayIdx,
                      pickerState.planIdx,
                      'isAC',
                      opt.val
                    );
                    setPickerState(null);
                  }}
                  style={[
                    styles.optionRow,
                    selected && styles.optionRowSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.optionText,
                      selected && styles.optionTextSelected,
                    ]}
                  >
                    {opt.label}
                  </Text>
                  {selected ? (
                    <Feather name="check" size={16} color={C.primary} />
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {pickerState?.type === 'meal' && (
          <View style={styles.optionList}>
            {MEAL_OPTIONS.map(opt => {
              const selected = pickerState.current === opt.code;
              return (
                <TouchableOpacity
                  key={opt.code}
                  activeOpacity={0.8}
                  onPress={() => {
                    handlePlanDetails(
                      pickerState.dayIdx,
                      pickerState.planIdx,
                      'mealPlan',
                      opt.code
                    );
                    setPickerState(null);
                  }}
                  style={[
                    styles.optionRow,
                    selected && styles.optionRowSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.optionText,
                      selected && styles.optionTextSelected,
                    ]}
                  >
                    {opt.label}
                  </Text>
                  {selected ? (
                    <Feather name="check" size={16} color={C.primary} />
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {pickerState?.type === 'seat' && (
          <View style={styles.optionList}>
            {SEAT_OPTIONS.map(cls => {
              const selected = pickerState.current === cls;
              return (
                <TouchableOpacity
                  key={cls}
                  activeOpacity={0.8}
                  onPress={() => {
                    handlePlanDetails(
                      pickerState.dayIdx,
                      pickerState.planIdx,
                      'seatType',
                      cls
                    );
                    setPickerState(null);
                  }}
                  style={[
                    styles.optionRow,
                    selected && styles.optionRowSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.optionText,
                      selected && styles.optionTextSelected,
                    ]}
                  >
                    {cls}
                  </Text>
                  {selected ? (
                    <Feather name="check" size={16} color={C.primary} />
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </BottomSheet>

      {/* Add / Replace Slideover Sheet (Hotel / Transport / Activity / Train / Cruise / Flight) */}
      <BottomSheet
        visible={!!activeSlideover}
        title={
          activeSlideover?.field === 'hotel'
            ? 'Select Hotels'
            : activeSlideover?.field === 'transport'
            ? 'Select Transport'
            : activeSlideover?.field === 'activity'
            ? 'Select Activity'
            : activeSlideover?.field === 'train'
            ? 'Select Train'
            : activeSlideover?.field === 'cruise'
            ? 'Select Cruise'
            : activeSlideover?.field === 'flight'
            ? 'Select Flight'
            : 'Select Item'
        }
        onClose={() => setActiveSlideover(null)}
      >
        {(() => {
          if (!activeSlideover || !slideoverDay) return null;
          const sField = activeSlideover.field;
          const dayPlan = parseDayPlanArray(slideoverDay.plan);
          const { prevLastTime, nextStartTime } = getAllTimes(
            dayPlan,
            activeSlideover.currPlanIdx
          );
          const fromLabel =
            slideoverDay.fromCityName ||
            getCityName(slideoverDay.fromId) ||
            '';
          const toLabel =
            slideoverDay.toCityName || getCityName(slideoverDay.toId) || '';
          const showSlotBanner =
            sField === 'activity' ||
            sField === 'train' ||
            sField === 'cruise' ||
            sField === 'flight';

          return (
            <View>
              {/* Route & Available Slot Header */}
              <View style={styles.slideMetaBar}>
                {fromLabel || toLabel ? (
                  <View style={styles.slideRouteRow}>
                    <Ionicons
                      name="location-outline"
                      size={14}
                      color={C.primary}
                    />
                    <Text style={styles.slideRouteText}>
                      {fromLabel || 'Origin'} to {toLabel || 'Destination'}
                    </Text>
                  </View>
                ) : null}
                {showSlotBanner ? (
                  <View style={styles.slotBadge}>
                    <Feather name="clock" size={12} color={C.primary} />
                    <Text style={styles.slotBadgeText}>
                      Available Slot: {prevLastTime || '0:00'} -{' '}
                      {nextStartTime || '24:00'}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* AC Filter (Hotel & Transport) */}
              {(sField === 'hotel' || sField === 'transport') && (
                <View style={styles.filterControlsWrap}>
                  <View style={styles.filterGroup}>
                    <Text style={styles.filterGroupLabel}>
                      Air Conditioning
                    </Text>
                    <View style={styles.chipRow}>
                      {AC_FILTER_OPTIONS.map(opt => {
                        const selected = acFilter === opt.code;
                        return (
                          <TouchableOpacity
                            key={opt.code}
                            activeOpacity={0.8}
                            onPress={() => setAcFilter(opt.code)}
                            style={[
                              styles.chipBtn,
                              selected && styles.chipBtnActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.chipText,
                                selected && styles.chipTextActive,
                              ]}
                            >
                              {opt.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  {/* Meal Plan Filter (Hotel only) */}
                  {sField === 'hotel' && (
                    <View style={styles.filterGroup}>
                      <Text style={styles.filterGroupLabel}>Meal Plan</Text>
                      <View style={styles.chipRow}>
                        {MEAL_OPTIONS.map(opt => {
                          const selected = mpFilter === opt.code;
                          return (
                            <TouchableOpacity
                              key={opt.code}
                              activeOpacity={0.8}
                              onPress={() => setMpFilter(opt.code as any)}
                              style={[
                                styles.chipBtn,
                                selected && styles.chipBtnActive,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.chipText,
                                  selected && styles.chipTextActive,
                                ]}
                              >
                                {opt.label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  )}
                </View>
              )}

              {/* Scrollable List of Options */}
              <ScrollView
                showsVerticalScrollIndicator={false}
                style={{ maxHeight: windowHeight * 0.56 }}
                contentContainerStyle={styles.slideListContent}
              >
                {/* HOTEL OPTIONS */}
                {sField === 'hotel' &&
                  (isRouteHotelsLoading ? (
                    <View style={styles.slideLoadingBox}>
                      <ActivityIndicator size="small" color={C.primary} />
                      <Text style={styles.slideLoadingText}>
                        Loading Hotels...
                      </Text>
                    </View>
                  ) : searchedHotelsList?.data &&
                    searchedHotelsList.data.length > 0 ? (
                    searchedHotelsList.data.map((hItem: any) => {
                      const acPrice =
                        hItem.applicableFare?.priceAC ||
                        hItem[`minRoomRent${seasonStr}AC`] ||
                        hItem.minRoomRentSeasonAC;
                      const nonAcPrice =
                        hItem.applicableFare?.priceNonAC ||
                        hItem[`minRoomRent${seasonStr}NonAC`] ||
                        hItem.minRoomRentSeasonNonAC;

                      let isAcSelected = false;
                      if (acFilter === 'Y') isAcSelected = true;
                      else if (acFilter === 'N') isAcSelected = false;
                      else {
                        isAcSelected = !!(acPrice && Number(acPrice) > 0);
                      }

                      let finalPrice = isAcSelected ? acPrice : nonAcPrice;
                      if (!finalPrice || Number(finalPrice) === 0) {
                        finalPrice = acPrice || nonAcPrice || 0;
                        isAcSelected =
                          Number(finalPrice) === Number(acPrice) &&
                          Number(acPrice) > 0;
                      }

                      const toggleDisplay = isAcSelected ? 'AC' : 'Non AC';
                      const diffMeta = getPriceDifferenceMeta(finalPrice);
                      const thumbUrl = resolveImageUrl(hItem.mainImg, 'hotel');

                      return (
                        <TouchableOpacity
                          key={hItem.id}
                          activeOpacity={0.8}
                          style={styles.slideCard}
                          onPress={() =>
                            applySlideoverSelection({
                              id: hItem.id,
                              field: 'hotel',
                              isAC: isAcSelected,
                              mealPlan: mpFilter,
                              seasonStr,
                              startTime: null,
                              lastTime: null,
                              others: [hItem.hotelName],
                              price: Number(finalPrice) || 0,
                              itemDetails: hItem,
                            })
                          }
                        >
                          {thumbUrl ? (
                            <Image
                              source={{ uri: thumbUrl }}
                              style={styles.slideThumb}
                              resizeMode="cover"
                            />
                          ) : (
                            <View style={styles.slideThumbPlaceholder}>
                              <Ionicons
                                name="business-outline"
                                size={22}
                                color={C.primary}
                              />
                            </View>
                          )}
                          <View style={styles.slideCardBody}>
                            <Text style={styles.slideCardTitle} numberOfLines={2}>
                              {hItem.hotelName || 'Hotel'}
                            </Text>
                            <Text style={styles.slideCardSub} numberOfLines={1}>
                              {getCityName(hItem.cityId) ||
                                hItem.address?.split(',')[0] ||
                                toLabel}
                            </Text>
                            <Text style={styles.slideCardMeta}>
                              {seasonStr} | {toggleDisplay} · {mpFilter}
                            </Text>
                          </View>
                          <View style={styles.slideCardRight}>
                            <Text
                              style={[
                                styles.slideDiffText,
                                { color: diffMeta.color },
                              ]}
                            >
                              {diffMeta.text}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })
                  ) : (
                    <View style={styles.slideEmptyBox}>
                      <Ionicons
                        name="business-outline"
                        size={28}
                        color={C.faint}
                      />
                      <Text style={styles.slideEmptyText}>
                        No hotels found for the selected city
                      </Text>
                    </View>
                  ))}

                {/* TRANSPORT OPTIONS */}
                {sField === 'transport' &&
                  (isRouteTransportsLoading ? (
                    <View style={styles.slideLoadingBox}>
                      <ActivityIndicator size="small" color={C.primary} />
                      <Text style={styles.slideLoadingText}>
                        Loading Transports...
                      </Text>
                    </View>
                  ) : searchedTransportsList?.data &&
                    searchedTransportsList.data.length > 0 ? (
                    searchedTransportsList.data.map((tItem: any) => {
                      const acPrice =
                        tItem.applicableFare?.priceAC || tItem.priceSeasonAC;
                      const nonAcPrice =
                        tItem.applicableFare?.priceNonAC ||
                        tItem.priceSeasonNonAC;

                      let isAcSelected = false;
                      if (acFilter === 'Y') isAcSelected = true;
                      else if (acFilter === 'N') isAcSelected = false;
                      else {
                        isAcSelected = !!(acPrice && Number(acPrice) > 0);
                      }

                      let finalPrice = isAcSelected ? acPrice : nonAcPrice;
                      if (!finalPrice || Number(finalPrice) === 0) {
                        finalPrice = acPrice || nonAcPrice || 0;
                        isAcSelected =
                          Number(finalPrice) === Number(acPrice) &&
                          Number(acPrice) > 0;
                      }

                      const toggleDisplay = isAcSelected ? 'AC' : 'Non AC';
                      const diffMeta = getPriceDifferenceMeta(finalPrice);
                      const thumbUrl = resolveImageUrl(
                        tItem.mainImg,
                        'transport'
                      );

                      return (
                        <TouchableOpacity
                          key={tItem.id}
                          activeOpacity={0.8}
                          style={styles.slideCard}
                          onPress={() =>
                            applySlideoverSelection({
                              id: tItem.id,
                              field: 'transport',
                              isAC: isAcSelected,
                              startTime: null,
                              lastTime: null,
                              others: [tItem.transportName],
                              price: Number(finalPrice) || 0,
                              itemDetails: tItem,
                            })
                          }
                        >
                          {thumbUrl ? (
                            <Image
                              source={{ uri: thumbUrl }}
                              style={styles.slideThumb}
                              resizeMode="cover"
                            />
                          ) : (
                            <View style={styles.slideThumbPlaceholder}>
                              <Ionicons
                                name="car-outline"
                                size={22}
                                color={C.primary}
                              />
                            </View>
                          )}
                          <View style={styles.slideCardBody}>
                            <Text style={styles.slideCardTitle} numberOfLines={2}>
                              {tItem.transportName || 'Transport'}
                            </Text>
                            <Text style={styles.slideCardSub} numberOfLines={1}>
                              {tItem.departure || fromLabel} -{' '}
                              {tItem.destination || toLabel}
                            </Text>
                            {tItem.departureTime || tItem.arrivalTime ? (
                              <Text style={styles.slideCardMeta}>
                                {tItem.departureTime || ''} -{' '}
                                {tItem.arrivalTime || ''}
                              </Text>
                            ) : null}
                          </View>
                          <View style={styles.slideCardRight}>
                            <Text
                              style={[
                                styles.slideDiffText,
                                { color: diffMeta.color },
                              ]}
                            >
                              {diffMeta.text}
                            </Text>
                            <Text style={styles.slideRightSub}>
                              {toggleDisplay} | {tItem.noOfseat || 4}-seater
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })
                  ) : (
                    <View style={styles.slideEmptyBox}>
                      <Ionicons
                        name="bus-outline"
                        size={28}
                        color={C.faint}
                      />
                      <Text style={styles.slideEmptyText}>
                        No transport found for the selected route
                      </Text>
                    </View>
                  ))}

                {/* ACTIVITY OPTIONS */}
                {sField === 'activity' &&
                  (isRouteActivitiesLoading ? (
                    <View style={styles.slideLoadingBox}>
                      <ActivityIndicator size="small" color={C.primary} />
                      <Text style={styles.slideLoadingText}>
                        Searching Activities...
                      </Text>
                    </View>
                  ) : searchedActivitiesList?.data &&
                    searchedActivitiesList.data.length > 0 ? (
                    searchedActivitiesList.data.map((aItem: any) => {
                      const disabled = isTimeSlotDisabled(
                        aItem.startTime,
                        aItem.endTime,
                        dayPlan,
                        activeSlideover.currPlanIdx
                      );
                      const finalPrice = aItem.guideFee || aItem.adultFee || 0;
                      const diffMeta = getPriceDifferenceMeta(finalPrice);
                      const thumbUrl = resolveImageUrl(
                        aItem.mainImg,
                        'activity'
                      );

                      return (
                        <TouchableOpacity
                          key={aItem.id}
                          activeOpacity={0.8}
                          disabled={disabled}
                          style={[
                            styles.slideCard,
                            disabled && styles.slideCardDisabled,
                          ]}
                          onPress={() =>
                            applySlideoverSelection({
                              id: aItem.id,
                              field: 'activity',
                              startTime: aItem.startTime,
                              lastTime: aItem.endTime,
                              others: [aItem.activityName],
                              price: Number(finalPrice) || 0,
                              itemDetails: aItem,
                            })
                          }
                        >
                          {thumbUrl ? (
                            <Image
                              source={{ uri: thumbUrl }}
                              style={styles.slideThumb}
                              resizeMode="cover"
                            />
                          ) : (
                            <View style={styles.slideThumbPlaceholder}>
                              <Feather name="flag" size={20} color={C.primary} />
                            </View>
                          )}
                          <View style={styles.slideCardBody}>
                            <Text style={styles.slideCardTitle} numberOfLines={2}>
                              {aItem.activityName || 'Activity'}
                            </Text>
                            <Text style={styles.slideCardSub} numberOfLines={1}>
                              {getCityName(aItem.cityId) || toLabel}
                            </Text>
                            <Text style={styles.slideCardMeta}>
                              Kid: ₹{Number(aItem.kidFee) || 0} · Infant: ₹
                              {Number(aItem.infantFee) || 0}
                            </Text>
                          </View>
                          <View style={styles.slideCardRight}>
                            <Text
                              style={[
                                styles.slideDiffText,
                                { color: diffMeta.color },
                              ]}
                            >
                              {diffMeta.text}
                            </Text>
                            {aItem.startTime || aItem.endTime ? (
                              <View style={styles.timePill}>
                                <Text style={styles.timePillText}>
                                  {aItem.startTime} - {aItem.endTime}
                                </Text>
                              </View>
                            ) : null}
                            {disabled ? (
                              <Text style={styles.slotConflictText}>
                                Slot unavailable
                              </Text>
                            ) : null}
                          </View>
                        </TouchableOpacity>
                      );
                    })
                  ) : (
                    <View style={styles.slideEmptyBox}>
                      <Feather name="flag" size={26} color={C.faint} />
                      <Text style={styles.slideEmptyText}>
                        No activities found for the selected cities.
                      </Text>
                    </View>
                  ))}

                {/* TRAIN OPTIONS */}
                {sField === 'train' &&
                  (slideoverDay.trainDetails &&
                  slideoverDay.trainDetails.length > 0 ? (
                    slideoverDay.trainDetails.map((trItem: any) => {
                      const disabled = isTimeSlotDisabled(
                        trItem.departureTime,
                        trItem.arrivalTime,
                        dayPlan,
                        activeSlideover.currPlanIdx
                      );
                      const finalPrice =
                        trItem?.[`price${trItem.seatType || '3A'}`] || 0;
                      const diffMeta = getPriceDifferenceMeta(finalPrice);
                      const thumbUrl = resolveImageUrl(trItem.mainImg, 'train');

                      return (
                        <TouchableOpacity
                          key={trItem.id}
                          activeOpacity={0.8}
                          disabled={disabled}
                          style={[
                            styles.slideCard,
                            disabled && styles.slideCardDisabled,
                          ]}
                          onPress={() =>
                            applySlideoverSelection({
                              id: trItem.id,
                              field: 'train',
                              seatType: '3A',
                              startTime: trItem.departureTime,
                              lastTime: trItem.arrivalTime,
                              others: [trItem.trainNo],
                              price: Number(finalPrice) || 0,
                              itemDetails: trItem,
                            })
                          }
                        >
                          {thumbUrl ? (
                            <Image
                              source={{ uri: thumbUrl }}
                              style={styles.slideThumb}
                              resizeMode="cover"
                            />
                          ) : (
                            <View style={styles.slideThumbPlaceholder}>
                              <Ionicons
                                name="train-outline"
                                size={22}
                                color={C.primary}
                              />
                            </View>
                          )}
                          <View style={styles.slideCardBody}>
                            <Text style={styles.slideCardTitle} numberOfLines={2}>
                              {trItem.trainNo || trItem.trainName || 'Train'}
                            </Text>
                            <Text style={styles.slideCardSub} numberOfLines={1}>
                              {getCityName(trItem.departureCityId)} -{' '}
                              {getCityName(trItem.destinationCityId)}
                            </Text>
                          </View>
                          <View style={styles.slideCardRight}>
                            <Text
                              style={[
                                styles.slideDiffText,
                                { color: diffMeta.color },
                              ]}
                            >
                              {diffMeta.text}
                            </Text>
                            <Text style={styles.slideRightSub}>
                              {trItem.departureTime} - {trItem.arrivalTime}
                            </Text>
                            {disabled ? (
                              <Text style={styles.slotConflictText}>
                                Slot unavailable
                              </Text>
                            ) : null}
                          </View>
                        </TouchableOpacity>
                      );
                    })
                  ) : (
                    <View style={styles.slideEmptyBox}>
                      <Ionicons
                        name="train-outline"
                        size={28}
                        color={C.faint}
                      />
                      <Text style={styles.slideEmptyText}>
                        No train found for the selected city
                      </Text>
                    </View>
                  ))}

                {/* CRUISE OPTIONS */}
                {sField === 'cruise' &&
                  (slideoverDay.cruiseDetails &&
                  slideoverDay.cruiseDetails.length > 0 ? (
                    slideoverDay.cruiseDetails.map((crItem: any) => {
                      const disabled = isTimeSlotDisabled(
                        crItem.departureTime,
                        crItem.arrivalTime,
                        dayPlan,
                        activeSlideover.currPlanIdx
                      );
                      const finalPrice = crItem.price || 0;
                      const diffMeta = getPriceDifferenceMeta(finalPrice);
                      const thumbUrl = resolveImageUrl(crItem.mainImg, 'cruise');

                      return (
                        <TouchableOpacity
                          key={crItem.id}
                          activeOpacity={0.8}
                          disabled={disabled}
                          style={[
                            styles.slideCard,
                            disabled && styles.slideCardDisabled,
                          ]}
                          onPress={() =>
                            applySlideoverSelection({
                              id: crItem.id,
                              field: 'cruise',
                              startTime: crItem.departureTime,
                              lastTime: crItem.arrivalTime,
                              others: [crItem.cruiseNo],
                              price: Number(finalPrice) || 0,
                              itemDetails: crItem,
                            })
                          }
                        >
                          {thumbUrl ? (
                            <Image
                              source={{ uri: thumbUrl }}
                              style={styles.slideThumb}
                              resizeMode="cover"
                            />
                          ) : (
                            <View style={styles.slideThumbPlaceholder}>
                              <Ionicons
                                name="boat-outline"
                                size={22}
                                color={C.primary}
                              />
                            </View>
                          )}
                          <View style={styles.slideCardBody}>
                            <Text style={styles.slideCardTitle} numberOfLines={2}>
                              {crItem.cruiseNo || 'Cruise'}
                            </Text>
                            <Text style={styles.slideCardSub} numberOfLines={1}>
                              {crItem.departure} - {crItem.destination}
                            </Text>
                          </View>
                          <View style={styles.slideCardRight}>
                            <Text
                              style={[
                                styles.slideDiffText,
                                { color: diffMeta.color },
                              ]}
                            >
                              {diffMeta.text}
                            </Text>
                            <Text style={styles.slideRightSub}>
                              {crItem.departureTime} - {crItem.arrivalTime}
                            </Text>
                            {disabled ? (
                              <Text style={styles.slotConflictText}>
                                Slot unavailable
                              </Text>
                            ) : null}
                          </View>
                        </TouchableOpacity>
                      );
                    })
                  ) : (
                    <View style={styles.slideEmptyBox}>
                      <Ionicons
                        name="boat-outline"
                        size={28}
                        color={C.faint}
                      />
                      <Text style={styles.slideEmptyText}>
                        No cruise found for the selected city
                      </Text>
                    </View>
                  ))}

                {/* FLIGHT OPTIONS */}
                {sField === 'flight' &&
                  (slideoverDay.flightDetails &&
                  slideoverDay.flightDetails.length > 0 ? (
                    slideoverDay.flightDetails.map((flItem: any) => {
                      const disabled = isTimeSlotDisabled(
                        flItem.departureTime,
                        flItem.arrivalTime,
                        dayPlan,
                        activeSlideover.currPlanIdx
                      );
                      const finalPrice = flItem.price || 0;
                      const diffMeta = getPriceDifferenceMeta(finalPrice);
                      const thumbUrl = resolveImageUrl(flItem.mainImg, 'flight');

                      return (
                        <TouchableOpacity
                          key={flItem.id}
                          activeOpacity={0.8}
                          disabled={disabled}
                          style={[
                            styles.slideCard,
                            disabled && styles.slideCardDisabled,
                          ]}
                          onPress={() =>
                            applySlideoverSelection({
                              id: flItem.id,
                              field: 'flight',
                              startTime: flItem.departureTime,
                              lastTime: flItem.arrivalTime,
                              others: [flItem.flightName],
                              price: Number(finalPrice) || 0,
                              itemDetails: flItem,
                            })
                          }
                        >
                          {thumbUrl ? (
                            <Image
                              source={{ uri: thumbUrl }}
                              style={styles.slideThumb}
                              resizeMode="cover"
                            />
                          ) : (
                            <View style={styles.slideThumbPlaceholder}>
                              <Ionicons
                                name="airplane-outline"
                                size={22}
                                color={C.primary}
                              />
                            </View>
                          )}
                          <View style={styles.slideCardBody}>
                            <Text style={styles.slideCardTitle} numberOfLines={2}>
                              {flItem.flightName || flItem.flightNo || 'Flight'}
                            </Text>
                            <Text style={styles.slideCardSub} numberOfLines={1}>
                              {getCityName(flItem.departureCityId)} -{' '}
                              {getCityName(flItem.destinationCityId)}
                            </Text>
                          </View>
                          <View style={styles.slideCardRight}>
                            <Text
                              style={[
                                styles.slideDiffText,
                                { color: diffMeta.color },
                              ]}
                            >
                              {diffMeta.text}
                            </Text>
                            <Text style={styles.slideRightSub}>
                              {flItem.departureTime} - {flItem.arrivalTime}
                            </Text>
                            {disabled ? (
                              <Text style={styles.slotConflictText}>
                                Slot unavailable
                              </Text>
                            ) : null}
                          </View>
                        </TouchableOpacity>
                      );
                    })
                  ) : (
                    <View style={styles.slideEmptyBox}>
                      <Ionicons
                        name="airplane-outline"
                        size={28}
                        color={C.faint}
                      />
                      <Text style={styles.slideEmptyText}>
                        No flights found for the selected city
                      </Text>
                    </View>
                  ))}
              </ScrollView>
            </View>
          );
        })()}
      </BottomSheet>

      {/* Calendar Sheet (Check-in only) */}
      <CalendarSheet
        visible={calendarOpen}
        mode="single"
        title="Select check-in date"
        start={checkIn}
        end={checkOut}
        onApply={s => {
          setCheckIn(s);
          const days =
            Number(activeDetails?.totalDays) || localItineraryDetails.length;
          if (days > 0) {
            setCheckOut(new Date(s.getTime() + days * 86400000));
          }
          setCalendarOpen(false);
        }}
        onClose={() => setCalendarOpen(false)}
      />

      {/* Guests Stepper Sheet */}
      <StepperSheet
        visible={stepperOpen}
        kind="guests"
        value={guests}
        onChange={val => setGuests(val)}
        onClose={() => setStepperOpen(false)}
      />

      {/* Menu Sheet */}
      <MenuSheet
        visible={menuOpen}
        favCount={0}
        onClose={() => setMenuOpen(false)}
        onSaved={() => navigation.navigate('Home')}
        onProfile={() => navigation.navigate('MyProfile')}
        onLogout={handleLogout}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: C.bg,
  },
  subHeader: {
    backgroundColor: C.header,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.borderSoft,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  subHeaderTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: C.text,
    marginLeft: 12,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 40,
  },
  itineraryHeader: {
    marginTop: 26,
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  itineraryOverline: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1,
    color: C.primary,
    textTransform: 'uppercase',
  },
  itineraryTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: C.text,
    marginTop: 4,
  },
  itinerarySubtitle: {
    fontSize: 13.5,
    color: C.muted,
    marginTop: 3,
  },
  filterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  filterPill: {
    width: '48.3%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  filterPillActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  filterPillIdle: {
    backgroundColor: '#fff',
    borderColor: C.border,
  },
  filterPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: C.text,
    marginLeft: 8,
    flex: 1,
  },
  filterPillTextActive: {
    color: '#fff',
  },
  infoNoticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  infoNoticeText: {
    fontSize: 12,
    color: C.muted,
    marginLeft: 6,
  },
  loadingCard: {
    marginTop: 12,
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 28,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13.5,
    color: C.muted,
  },
  emptyCard: {
    marginTop: 12,
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13.5,
    color: C.muted,
  },
  dayBlock: {
    marginTop: 20,
  },
  dayHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  dayBadge: {
    backgroundColor: '#FCECE0',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  dayBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: C.primary,
  },
  daySummary: {
    fontSize: 11.5,
    color: C.muted,
    marginLeft: 10,
    flexShrink: 1,
  },
  dayTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: C.text,
    textTransform: 'uppercase',
    lineHeight: 23,
    marginBottom: 10,
  },
  dayImage: {
    width: '100%',
    height: 175,
    borderRadius: 14,
    backgroundColor: '#EFE7DE',
    marginBottom: 12,
  },
  dayDesc: {
    fontSize: 13.5,
    color: C.textSoft,
    lineHeight: 20,
    marginBottom: 14,
  },
  planCardsStack: {
    gap: 12,
  },
  itemCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 15,
    ...shadow,
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FDF1E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: C.text,
  },
  itemCity: {
    fontSize: 12,
    color: C.muted,
    marginTop: 2,
  },
  itemMetaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  itemMetaText: {
    fontSize: 12.5,
    color: C.textSoft,
    marginLeft: 6,
  },
  itemTags: {
    fontSize: 11.5,
    color: C.muted,
    marginTop: 8,
  },
  itemDivider: {
    height: 1,
    backgroundColor: C.borderSoft,
    marginVertical: 12,
  },
  itemBodyText: {
    fontSize: 13,
    color: C.textSoft,
    lineHeight: 19,
    marginBottom: 12,
  },
  extraBedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FDF1E6',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginTop: 10,
    marginBottom: 12,
  },
  extraBedText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: C.primary,
    marginLeft: 8,
  },
  controlLabel: {
    fontSize: 11,
    color: C.muted,
    marginBottom: 5,
  },
  twoSelectRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  selectBox: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: '#FAF7F3',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectBoxText: {
    fontSize: 13,
    fontWeight: '600',
    color: C.text,
    flex: 1,
    marginRight: 6,
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  cardActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: C.textSoft,
    marginLeft: 6,
  },
  actionDivider: {
    width: 1,
    height: 16,
    backgroundColor: C.borderSoft,
  },
  addSectionTitle: {
    fontSize: 10.5,
    fontWeight: '700',
    color: C.muted,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    marginTop: 16,
    marginBottom: 10,
  },
  addGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  addBtn: {
    width: '48.7%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FDF1E6',
    borderWidth: 1,
    borderColor: '#F3D8C2',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  addBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: C.text,
    marginLeft: 6,
  },
  optionList: {
    paddingVertical: 6,
    gap: 8,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.borderSoft,
    backgroundColor: '#fff',
  },
  optionRowSelected: {
    borderColor: C.primary,
    backgroundColor: '#FFF6EE',
  },
  optionText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: C.text,
  },
  optionTextSelected: {
    color: C.primary,
  },
  slideMetaBar: {
    marginBottom: 12,
    gap: 8,
  },
  slideRouteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  slideRouteText: {
    fontSize: 13,
    fontWeight: '600',
    color: C.textSoft,
  },
  slotBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#FDF1E6',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 6,
  },
  slotBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: C.primary,
  },
  filterControlsWrap: {
    marginBottom: 12,
    gap: 10,
  },
  filterGroup: {
    gap: 6,
  },
  filterGroupLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: C.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  chipBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: '#FAF7F3',
  },
  chipBtnActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: C.textSoft,
  },
  chipTextActive: {
    color: '#fff',
  },
  slideListContent: {
    paddingBottom: 12,
    gap: 10,
  },
  slideLoadingBox: {
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  slideLoadingText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: C.primary,
  },
  slideEmptyBox: {
    paddingVertical: 28,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: C.border,
    backgroundColor: '#FAF7F3',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  slideEmptyText: {
    fontSize: 13.5,
    color: C.muted,
    textAlign: 'center',
  },
  slideCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    padding: 10,
    gap: 12,
    ...shadow,
  },
  slideCardDisabled: {
    opacity: 0.4,
  },
  slideThumb: {
    width: 78,
    height: 60,
    borderRadius: 10,
    backgroundColor: '#EFE7DE',
  },
  slideThumbPlaceholder: {
    width: 78,
    height: 60,
    borderRadius: 10,
    backgroundColor: '#FDF1E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideCardBody: {
    flex: 1,
    gap: 2,
  },
  slideCardTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: C.text,
  },
  slideCardSub: {
    fontSize: 11.5,
    color: C.muted,
  },
  slideCardMeta: {
    fontSize: 11,
    color: C.textSoft,
    marginTop: 2,
  },
  slideCardRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    maxWidth: 112,
    gap: 4,
  },
  slideDiffText: {
    fontSize: 14,
    fontWeight: '800',
  },
  slideRightSub: {
    fontSize: 11,
    color: C.muted,
    textAlign: 'right',
  },
  timePill: {
    backgroundColor: '#F3EFEA',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  timePillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: C.textSoft,
  },
  slotConflictText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#DC2626',
  },
});

