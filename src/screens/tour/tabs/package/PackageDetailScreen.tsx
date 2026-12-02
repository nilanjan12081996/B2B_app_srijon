import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch, useSelector } from 'react-redux';
import { performLogout } from '../../../../slice/authSlice';
import {
  fetchPackageDetails,
} from '../../../../slice/tourSlice';
import { RootState } from '../../../../store';
import {
  BottomSheet,
  InputField,
  PickerField,
  Suggestions,
} from '../../components/FieldComponents';
import { Header } from '../../components/Header';
import { BottomNavBar } from '../../components/BottomNavBar';
import { fmtDate, inr } from '../../components/helpers';
import { C, shadow } from '../../components/theme';
import { CalendarSheet } from '../../sheets/CalendarSheet';
import { MenuSheet } from '../../sheets/MenuSheet';
import { StepperSheet } from '../../sheets/StepperSheet';

type ExploreKey = 'itinerary' | 'inclusion' | 'cancellation' | 'exclusion';

const formatInrDecimal = (n: number | null | undefined) => {
  const num = Number(n);
  if (n == null || isNaN(num) || num <= 0) return '₹0.00';
  const fixed = num.toFixed(2);
  const [intPart, decPart] = fixed.split('.');
  return `${inr(Number(intPart))}.${decPart}`;
};

const formatDuration = (meta?: string) => {
  if (!meta) return '0 nights · 1 day';
  const match = meta.match(/(\d+)\s*nights?\s*(\d+)\s*days?/i);
  if (match) {
    return `${match[1]} nights · ${match[2]} days`;
  }
  return meta.toLowerCase();
};

const decodeHtmlEntities = (str: string) =>
  str
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&rdquo;|&ldquo;/gi, '"')
    .replace(/&ndash;|&mdash;/gi, '-')
    .replace(/&bull;/gi, '•')
    .replace(/&#8377;|&rupee;/gi, '₹');

const stripHtmlText = (html?: string | null) => {
  if (!html) return '';
  return decodeHtmlEntities(String(html))
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const htmlToLines = (html?: string | null): string[] => {
  if (!html) return [];
  const formatted = String(html)
    .replace(/<\/(td|th)\s*>\s*<(td|th)[^>]*>/gi, ' — ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|li|h[1-6]|tr|div)\s*>/gi, '\n')
    .replace(/<[^>]*>/g, '');

  return decodeHtmlEntities(formatted)
    .split('\n')
    .map(line => line.replace(/\s+/g, ' ').trim())
    .filter(
      line =>
        line.length > 0 &&
        line.toLowerCase() !== 'more details' &&
        line.toLowerCase() !== 'inclusions' &&
        line.toLowerCase() !== 'exclusions'
    );
};

const calculateHotelFamilyRate = (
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

const EXPLORE_CARDS_META: Array<{
  key: ExploreKey;
  title: string;
  subtitle: string;
  lib: 'mci' | 'feather';
  icon: string;
}> = [
    {
      key: 'itinerary',
      title: 'Itinerary',
      subtitle: 'Your day-wise plan',
      lib: 'mci',
      icon: 'routes',
    },
    {
      key: 'inclusion',
      title: 'Inclusion',
      subtitle: "What's included",
      lib: 'feather',
      icon: 'check-circle',
    },
    {
      key: 'cancellation',
      title: 'Cancellation',
      subtitle: 'Terms & policies',
      lib: 'feather',
      icon: 'file-text',
    },
    {
      key: 'exclusion',
      title: 'Exclusion',
      subtitle: "What's not included",
      lib: 'feather',
      icon: 'minus-circle',
    },
  ];

export default function PackageDetailScreen({ navigation, route }: any) {
  const dispatch = useDispatch();
  const {
    allCity,
    itineraryData,
    isPackageDetailsLoading,
    packageDetailsError,
    hotelsList,
    transportsList,
    activitiesList,
  } = useSelector((state: RootState) => state.tour);

  const item = route?.params?.item;
  const packageId = item?.id;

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
  const [activeExplore, setActiveExplore] = useState<ExploreKey | null>(null);

  useEffect(() => {
    if (packageId) {
      dispatch(fetchPackageDetails(packageId) as any);
    }
  }, [dispatch, packageId]);

  const isCorrectData = useMemo(
    () =>
      !!itineraryData &&
      packageId != null &&
      Number(itineraryData.id) === Number(packageId),
    [itineraryData, packageId]
  );

  const activeDetails = isCorrectData ? itineraryData : null;

  const itineraryDetails = useMemo(
    () => (Array.isArray(activeDetails?.dayDetails) ? activeDetails.dayDetails : []),
    [activeDetails]
  );

  useEffect(() => {
    const days = Number(activeDetails?.totalDays) || itineraryDetails.length;
    if (days > 0) {
      setCheckOut(new Date(checkIn.getTime() + days * 86400000));
    }
  }, [activeDetails?.totalDays, itineraryDetails.length, checkIn]);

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
    () => itineraryDetails.flatMap((day: any) => day.hotelDetails || []),
    [itineraryDetails]
  );
  const transportList = useMemo(
    () => itineraryDetails.flatMap((day: any) => day.transportDetails || []),
    [itineraryDetails]
  );
  const activityList = useMemo(
    () => itineraryDetails.flatMap((day: any) => day.activityDetails || []),
    [itineraryDetails]
  );
  const trainList = useMemo(
    () => itineraryDetails.flatMap((day: any) => day.trainDetails || []),
    [itineraryDetails]
  );
  const cruiseList = useMemo(
    () => itineraryDetails.flatMap((day: any) => day.cruiseDetails || []),
    [itineraryDetails]
  );
  const flightList = useMemo(
    () => itineraryDetails.flatMap((day: any) => day.flightDetails || []),
    [itineraryDetails]
  );

  const basePriceTotal = useMemo(() => {
    if (!itineraryDetails || itineraryDetails.length === 0) return 0;

    const getTransport = (id: any) =>
      transportList.find((x: any) => Number(x.id) === Number(id)) ||
      transportsList.find((x: any) => Number(x.id) === Number(id));
    const getHotel = (id: any) =>
      hotelList.find((x: any) => Number(x.id) === Number(id)) ||
      hotelsList.find((x: any) => Number(x.id) === Number(id));
    const getActivity = (id: any) =>
      activityList.find((x: any) => Number(x.id) === Number(id)) ||
      activitiesList.find((x: any) => Number(x.id) === Number(id));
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
      let planArray: any[] = [];
      try {
        planArray =
          typeof day.plan === 'string'
            ? JSON.parse(day.plan || '[]')
            : Array.isArray(day.plan)
              ? day.plan
              : [];
      } catch {
        planArray = [];
      }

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
          : activeDetails?.season === 'On-season'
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
            const unitPrice = Number(t?.['price' + seasonCheck + toggle + 'AC'] || 0);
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
  }, [
    itineraryDetails,
    guests,
    activeDetails,
    hotelList,
    transportList,
    activityList,
    trainList,
    cruiseList,
    flightList,
    hotelsList,
    transportsList,
    activitiesList,
  ]);

  const paxPerPersonFallback = useMemo(() => {
    if (!activeDetails?.pax) return 0;
    try {
      const pax =
        typeof activeDetails.pax === 'string'
          ? JSON.parse(activeDetails.pax)
          : activeDetails.pax;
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
  }, [activeDetails]);

  const totalGuestsCalc = Math.max(guests, 1);

  const { finalTotalCost, finalPerPersonCost } = useMemo(() => {
    if (basePriceTotal > 0) {
      return {
        finalTotalCost: basePriceTotal,
        finalPerPersonCost: basePriceTotal / totalGuestsCalc,
      };
    }

    const fallbackPerPerson =
      activeDetails != null
        ? paxPerPersonFallback > 0
          ? paxPerPersonFallback
          : Number(item?.price) || 0
        : Number(item?.price) || 0;

    return {
      finalTotalCost: fallbackPerPerson * totalGuestsCalc,
      finalPerPersonCost: fallbackPerPerson,
    };
  }, [basePriceTotal, totalGuestsCalc, activeDetails, paxPerPersonFallback, item]);

  const packageTitle = activeDetails?.tourName || item?.title || 'Package Tour';

  const durationText = useMemo(() => {
    const days = Number(activeDetails?.totalDays) || itineraryDetails.length;
    if (days > 0) {
      const nights = Math.max(0, days - 1);
      return `${nights} nights · ${days} days`;
    }
    return formatDuration(item?.meta);
  }, [activeDetails, itineraryDetails.length, item?.meta]);

  const basePrice = finalPerPersonCost > 0 ? finalPerPersonCost : 0;
  const strikePrice = finalTotalCost > basePrice ? finalTotalCost : 0;

  const exploreCards = useMemo(() => {
    const itineraryPreview =
      itineraryDetails.length > 0
        ? itineraryDetails.map((day: any, idx: number) => {
          const dayNum = day.day || idx + 1;
          const title = stripHtmlText(day.title);
          const desc = stripHtmlText(day.description);
          const heading = title ? `Day ${dayNum}: ${title}` : `Day ${dayNum}`;
          return desc ? `${heading} — ${desc}` : heading;
        })
        : isPackageDetailsLoading
          ? ['Loading day-wise itinerary...']
          : ['No day-wise itinerary available.'];

    const inclusionsLines = htmlToLines(activeDetails?.inclusions);
    const exclusionLines = htmlToLines(activeDetails?.exclusions);
    const cancellationLines = htmlToLines(activeDetails?.moreDetails);

    const previews: Record<ExploreKey, string[]> = {
      itinerary: itineraryPreview,
      inclusion:
        inclusionsLines.length > 0
          ? inclusionsLines
          : isPackageDetailsLoading
            ? ['Loading inclusions...']
            : ['No inclusions available.'],
      cancellation:
        cancellationLines.length > 0
          ? cancellationLines
          : isPackageDetailsLoading
            ? ['Loading terms & policies...']
            : ['No policy details available.'],
      exclusion:
        exclusionLines.length > 0
          ? exclusionLines
          : isPackageDetailsLoading
            ? ['Loading exclusions...']
            : ['No exclusions available.'],
    };

    return EXPLORE_CARDS_META.map(meta => ({
      ...meta,
      preview: previews[meta.key],
    }));
  }, [activeDetails, itineraryDetails, isPackageDetailsLoading]);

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
        `Checking availability for ${guests} ${guests === 1 ? 'Guest' : 'Guests'
        } (${fmtDate(checkIn)} - ${fmtDate(checkOut)}).`
      );
    }
  }, [destination, guests, checkIn, checkOut, navigation]);

  const handleDownloadItinerary = useCallback(() => {
    navigation.navigate('ViewItineraryPdf', {
      packageId: packageId || activeDetails?.id,
      packageData: activeDetails || item,
      packageTitle: packageTitle,
    });
  }, [navigation, packageId, activeDetails, item, packageTitle]);

  const handleBookOnline = useCallback(() => {
    navigation.navigate('PackageBooking', {
      packageId: packageId || activeDetails?.id,
      packageData: activeDetails || item,
      customItinerary: itineraryDetails,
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
    item,
    itineraryDetails,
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

  const selectedExploreData = useMemo(
    () => exploreCards.find(c => c.key === activeExplore) || null,
    [exploreCards, activeExplore]
  );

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
          <Text style={styles.subHeaderTitle}>Package tour</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* 1. Top Search Card */}
        <View style={styles.searchCard}>
          <InputField
            icon="search-outline"
            label="Where"
            placeholder="Search destination"
            value={destination}
            onChangeText={setDestination}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 250)}
          />

          {focused && (
            <Suggestions
              query={destination}
              suggestions={cityList}
              onPick={p => {
                setDestination(p);
                setFocused(false);
                Keyboard.dismiss();
              }}
            />
          )}

          <View style={styles.row}>
            <PickerField
              style={{ flex: 1 }}
              icon="calendar-outline"
              label="Check in"
              value={fmtDate(checkIn)}
              onPress={() => setCalendarOpen(true)}
            />
            <PickerField
              style={{ flex: 1, opacity: 0.75 }}
              icon="calendar-outline"
              label="Check out"
              value={fmtDate(checkOut)}
            />
          </View>

          <PickerField
            icon="people-outline"
            label="Travellers"
            value={`${guests} ${guests === 1 ? 'Guest' : 'Guests'}`}
            onPress={() => setStepperOpen(true)}
          />

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleSearch}
            style={styles.searchBtn}
          >
            <Feather
              name="search"
              size={16}
              color="#fff"
              style={{ marginRight: 8 }}
            />
            <Text style={styles.searchBtnText}>Search</Text>
          </TouchableOpacity>
        </View>

        {/* 2. Journey Title & Duration */}
        <View style={styles.titleSection}>
          <Text style={styles.overline}>YOUR NEXT JOURNEY</Text>
          <Text style={styles.packageTitle}>{packageTitle}</Text>
          <View style={styles.durationRow}>
            <Ionicons name="calendar-outline" size={14} color={C.primary} />
            <Text style={styles.durationText}>{durationText}</Text>
          </View>
        </View>

        {/* 3. Download Itinerary Button */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleDownloadItinerary}
          style={styles.downloadBtn}
        >
          <Feather name="download" size={16} color={C.primary} />
          <Text style={styles.downloadBtnText}>Download Itinerary</Text>
        </TouchableOpacity>

        {/* 4. Price & Booking Card */}
        <View style={styles.priceCard}>
          {strikePrice > 0 ? (
            <Text style={styles.strikePrice}>
              {formatInrDecimal(strikePrice)}
            </Text>
          ) : null}

          <View style={styles.mainPriceRow}>
            <Text style={styles.mainPrice}>{formatInrDecimal(basePrice)}</Text>
            <Text style={styles.perPerson}>per person*</Text>
            {isPackageDetailsLoading && !activeDetails ? (
              <ActivityIndicator
                size="small"
                color={C.primary}
                style={{ marginLeft: 8 }}
              />
            ) : null}
          </View>

          <Text style={styles.taxNote}>
            {packageDetailsError && !activeDetails
              ? packageDetailsError
              : 'Excluding applicable taxes'}
          </Text>

          <View style={styles.cardDivider} />

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleBookOnline}
            style={styles.bookBtn}
          >
            <Feather
              name="arrow-right"
              size={16}
              color="#fff"
              style={{ marginRight: 8 }}
            />
            <Text style={styles.bookBtnText}>Book Online</Text>
          </TouchableOpacity>

          <Text style={styles.askPrompt}>Or want to ask something?</Text>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleEnquiry}
            style={styles.enquiryBtn}
          >
            <Feather
              name="message-circle"
              size={16}
              color={C.primary}
              style={{ marginRight: 8 }}
            />
            <Text style={styles.enquiryBtnText}>Enquiry</Text>
          </TouchableOpacity>
        </View>

        {/* 5. Explore Your Package 2x2 Grid */}
        <Text style={styles.exploreHeading}>Explore your package</Text>

        <View style={styles.gridRow}>
          {exploreCards.slice(0, 2).map(card => (
            <TouchableOpacity
              key={card.key}
              activeOpacity={0.8}
              onPress={() => {
                if (card.key === 'itinerary') {
                  navigation.navigate('PackageItinerary', {
                    packageId,
                    item,
                    destination,
                    checkIn: checkIn.toISOString(),
                    checkOut: checkOut.toISOString(),
                    guests,
                    title: packageTitle,
                    totalDays:
                      Number(activeDetails?.totalDays) || itineraryDetails.length,
                  });
                } else if (card.key === 'inclusion') {
                  navigation.navigate('PackageInclusion', {
                    packageId,
                    title: packageTitle,
                    totalDays:
                      Number(activeDetails?.totalDays) || itineraryDetails.length,
                  });
                } else {
                  setActiveExplore(card.key);
                }
              }}
              style={styles.exploreCard}
            >
              <View style={styles.exploreCardTop}>
                {card.lib === 'mci' ? (
                  <MaterialCommunityIcons
                    name={card.icon as any}
                    size={22}
                    color={C.primary}
                  />
                ) : (
                  <Feather
                    name={card.icon as any}
                    size={20}
                    color={C.primary}
                  />
                )}
                <Feather name="arrow-up-right" size={15} color={C.muted} />
              </View>
              <Text style={styles.exploreCardTitle}>{card.title}</Text>
              <Text style={styles.exploreCardSub}>{card.subtitle}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={[styles.gridRow, { marginTop: 12 }]}>
          {exploreCards.slice(2, 4).map(card => (
            <TouchableOpacity
              key={card.key}
              activeOpacity={0.8}
              onPress={() => {
                if (card.key === 'exclusion') {
                  navigation.navigate('PackageExclusion', {
                    packageId,
                    title: packageTitle,
                    totalDays:
                      Number(activeDetails?.totalDays) || itineraryDetails.length,
                  });
                } else if (card.key === 'cancellation') {
                  navigation.navigate('PackageCancellation', {
                    packageId,
                    title: packageTitle,
                    totalDays:
                      Number(activeDetails?.totalDays) || itineraryDetails.length,
                  });
                } else {
                  setActiveExplore(card.key);
                }
              }}
              style={styles.exploreCard}
            >
              <View style={styles.exploreCardTop}>
                <Feather
                  name={card.icon as any}
                  size={20}
                  color={C.primary}
                />
                <Feather name="arrow-up-right" size={15} color={C.muted} />
              </View>
              <Text style={styles.exploreCardTitle}>{card.title}</Text>
              <Text style={styles.exploreCardSub}>{card.subtitle}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Calendar Sheet (Check-in only; Check-out is auto-calculated from package duration) */}
      <CalendarSheet
        visible={calendarOpen}
        mode="single"
        title="Select check-in date"
        start={checkIn}
        end={checkOut}
        onApply={s => {
          setCheckIn(s);
          const days = Number(activeDetails?.totalDays) || itineraryDetails.length;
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

      {/* Explore Card Preview Sheet */}
      <BottomSheet
        visible={!!selectedExploreData}
        title={selectedExploreData?.title}
        onClose={() => setActiveExplore(null)}
      >
        {selectedExploreData && (
          <ScrollView
            style={{ maxHeight: 420 }}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.previewList}>
              {selectedExploreData.preview.map((line, i) => (
                <View key={i} style={styles.previewRow}>
                  <View style={styles.previewDot} />
                  <Text style={styles.previewText}>{line}</Text>
                </View>
              ))}
            </View>
          </ScrollView>
        )}
      </BottomSheet>

      {/* Menu Sheet */}
      <MenuSheet
        visible={menuOpen}
        favCount={0}
        onClose={() => setMenuOpen(false)}
        onSaved={() => {
          navigation.goBack();
        }}
        onProfile={() => navigation.navigate('MyProfile')}
        onLogout={handleLogout}
      />

      {/* Bottom Navigation Bar */}
      <BottomNavBar activeTab="explore" navigation={navigation} />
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
    paddingBottom: 36,
  },
  searchCard: {
    backgroundColor: '#fff',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    gap: 12,
    ...shadow,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  searchBtn: {
    height: 50,
    borderRadius: 12,
    backgroundColor: C.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: C.primary,
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  searchBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  titleSection: {
    marginTop: 22,
    paddingHorizontal: 2,
  },
  overline: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.1,
    color: C.primary,
    textTransform: 'uppercase',
  },
  packageTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: C.text,
    marginTop: 4,
    lineHeight: 28,
  },
  durationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  durationText: {
    fontSize: 13,
    color: C.muted,
    marginLeft: 6,
  },
  downloadBtn: {
    marginTop: 16,
    height: 50,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  downloadBtnText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: C.primary,
    marginLeft: 8,
  },
  priceCard: {
    marginTop: 16,
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    padding: 18,
    ...shadow,
  },
  strikePrice: {
    fontSize: 13.5,
    color: C.muted,
    textDecorationLine: 'line-through',
  },
  mainPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 2,
    flexWrap: 'wrap',
  },
  mainPrice: {
    fontSize: 28,
    fontWeight: '800',
    color: C.primary,
  },
  perPerson: {
    fontSize: 12.5,
    color: C.muted,
    marginLeft: 8,
  },
  taxNote: {
    fontSize: 12,
    color: C.muted,
    marginTop: 4,
  },
  cardDivider: {
    height: 1,
    backgroundColor: C.borderSoft,
    marginVertical: 16,
  },
  bookBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: C.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: C.primary,
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  bookBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  askPrompt: {
    fontSize: 12.5,
    color: C.muted,
    marginTop: 16,
    marginBottom: 10,
  },
  enquiryBtn: {
    height: 46,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: C.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  enquiryBtnText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: C.primary,
  },
  exploreHeading: {
    fontSize: 20,
    fontWeight: '700',
    color: C.text,
    marginTop: 24,
    marginBottom: 14,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  exploreCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
    ...shadow,
  },
  exploreCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  exploreCardTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: C.text,
    marginTop: 16,
  },
  exploreCardSub: {
    fontSize: 12,
    color: C.muted,
    marginTop: 3,
  },
  previewList: {
    paddingVertical: 6,
    gap: 12,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  previewDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.primary,
    marginTop: 7,
    marginRight: 10,
  },
  previewText: {
    flex: 1,
    fontSize: 14,
    color: C.textSoft,
    lineHeight: 20,
  },
});

