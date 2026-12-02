import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  StatusBar,
  Image,
  Modal,
  StyleSheet,
  Alert,
  Switch,
  BackHandler,
  ActivityIndicator,
  TextInput,
  KeyboardAvoidingView,
  Keyboard,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { WebView } from 'react-native-webview';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../store';
import {
  fetchTransportDetailsById,
  fetchReviewsByProperty,
  fetchPropertyRatingSummary,
  checkReviewEligibility,
  submitReview,
  fetchAllCities,
} from '../../slice/tourSlice';
import { FILE_PATH, getProfilePicUrl } from '../../utils/axiosConfig';
import { getVendorDocuments, getVendorProfile } from '../../slice/authSlice';
import { navigate as rootNavigate } from '../../utils/navigationRef';
import { MenuSheet } from './sheets/MenuSheet';
import {
  InputField,
  PickerField,
  PrimaryButton,
  Suggestions,
} from './components/FieldComponents';
import { shadow } from './components/theme';

/* ────────────────────────────────────────────────────────────────────────────
 * THEME & DATA CONSTANTS
 * ──────────────────────────────────────────────────────────────────────────── */
const C = {
  primary: '#C9531D',
  primarySoft: '#FDEBDD',
  primaryTint: '#FDE6D5',
  bg: '#FFF9F3',
  header: '#FFFDFA',
  surface: '#FFFFFF',
  field: '#FFFBF7',
  border: '#EFE3D7',
  borderSoft: '#F1E8DE',
  text: '#26211C',
  textSoft: '#4B443D',
  muted: '#7A7168',
  faint: '#A29A91',
  disabledBg: '#F2EDE6',
  disabledText: '#8C8478',
  danger: '#E5484D',
};

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const DAYS_OF_WEEK = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const MAP_HTML = `
<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body, iframe { width: 100%; height: 100%; border: 0; overflow: hidden; }
    </style>
  </head>
  <body>
    <iframe
      src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3642.2011100822037!2d88.2555848!3d24.094422100000003!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39f97d7a72034f09%3A0xf4395d84deb96c47!2sSingdha%20Srijon%20Tours%20Private%20Limited!5e0!3m2!1sen!2sin!4v1794974629784!5m2!1sen!2sin"
      allowfullscreen=""
      loading="lazy"
      referrerpolicy="strict-origin-when-cross-origin">
    </iframe>
  </body>
</html>
`;

// Helper to get display name for a seat (seatNumber, or fallback to seatName/tSeatName)
const getSeatDisplayName = (seat: any, fallback?: number | string): string => {
  if (!seat) return typeof fallback === 'number' ? `seat${fallback + 1}` : (fallback || 'NA');
  const seatNo = seat.seatNumber ?? seat.seatNo ?? seat.seat_no ?? seat.seat_number;
  if (
    seatNo !== null &&
    seatNo !== undefined &&
    String(seatNo).trim() !== '' &&
    String(seatNo).trim().toLowerCase() !== 'null' &&
    String(seatNo).trim().toLowerCase() !== 'undefined'
  ) {
    return String(seatNo).trim();
  }
  const seatName = seat.tSeatName ?? seat.seatName ?? seat.seat_name ?? seat.name;
  if (
    seatName !== null &&
    seatName !== undefined &&
    String(seatName).trim() !== '' &&
    String(seatName).trim().toLowerCase() !== 'null' &&
    String(seatName).trim().toLowerCase() !== 'undefined'
  ) {
    return String(seatName).trim();
  }
  return typeof fallback === 'number' ? `seat${fallback + 1}` : (fallback || 'NA');
};

interface CarDetailsProps {
  navigation?: any;
  route?: any;
  onNavigate?: (screen: string) => void;
}

export default function CarDetails({ navigation, route, onNavigate }: CarDetailsProps) {
  const dispatch = useDispatch();
  const {
    transportDetails,
    isTransportDetailsLoading,
    reviewsData,
    ratingSummary,
    eligibilityData,
    isSubmittingReview,
    allCity,
    isCitiesLoading,
  } = useSelector((state: RootState) => state.tour);
  const res = transportDetails?.data;

  // Fetch all cities for dynamic From/To search dropdowns
  useEffect(() => {
    dispatch(fetchAllCities() as any);
  }, [dispatch]);

  // Logged-in user for header & drawer
  const { user, profilePicture } = useSelector((state: any) => state.auth);
  const [imgLoadFailed, setImgLoadFailed] = useState(false);

  useEffect(() => {
    setImgLoadFailed(false);
  }, [profilePicture]);

  useEffect(() => {
    if (!user) {
      dispatch(getVendorProfile() as any);
    }
    if (!profilePicture) {
      dispatch(getVendorDocuments() as any);
    }
  }, [dispatch, user, profilePicture]);

  const userName = (
    user?.agencyName ||
    user?.vName ||
    user?.sName ||
    user?.fullName ||
    user?.name ||
    'Partner User'
  ).trim();

  const userId = (
    user?.vUserName ||
    user?.sUserName ||
    user?.clientId ||
    user?.userName ||
    ''
  ).trim();

  const rawPic =
    profilePicture ||
    user?.profilePicture ||
    user?.cProfilePicture ||
    user?.vProfilePicture;

  const profilePicUri =
    rawPic && !imgLoadFailed ? getProfilePicUrl(rawPic) : null;

  const profileSource = profilePicUri
    ? { uri: profilePicUri }
    : require('../../assets/images/myprofile.jpg');

  // Support car from route params if clicked from listing
  const routeParams = route?.params || {};
  const routeCar = routeParams.car;
  const rawRouteCar = routeCar?.raw || {};
  const transportId = routeParams.id || rawRouteCar?.id || routeCar?.id;
  const routeId = routeParams.routeId || rawRouteCar?.routeId || rawRouteCar?.route_id;
  const isBusParam = routeParams.isBus || routeParams.type === 'bus';

  // Navigation Drawer & View States
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedCarForSeats, setSelectedCarForSeats] = useState<any | null>(null);

  // Dynamic current date
  const today = useMemo(() => {
    const now = new Date();
    return {
      day: now.getDate(),
      month: now.getMonth(),
      year: now.getFullYear(),
      formatted: `${String(now.getDate()).padStart(2, '0')} ${MONTHS_SHORT[now.getMonth()]}, ${now.getFullYear()}`,
    };
  }, []);

  // Check if a given year/month/day is in the past
  const isPastDate = useCallback(
    (year: number, month: number, day: number): boolean => {
      if (year < today.year) return true;
      if (year === today.year && month < today.month) return true;
      if (year === today.year && month === today.month && day < today.day) return true;
      return false;
    },
    [today]
  );

  // Search Form States
  const [fromLocation, setFromLocation] = useState(rawRouteCar.departure || '');
  const [toLocation, setToLocation] = useState(rawRouteCar.destination || '');

  // Dynamic city list for From & To auto-complete (from allCity API, matching HomeScreen CarsTab/BusesTab)
  const citySuggestions = useMemo(() => {
    const defaultCities = [
      'Siliguri',
      'Gangtok',
      'Darjeeling',
      'Bagdogra Airport',
      'Kalimpong',
      'Pelling',
      'Lachung',
      'Kolkata',
    ];
    if (allCity && allCity.length > 0) {
      const names = allCity
        .map((c: any) => (c.cityName || c.name || '').trim())
        .filter(Boolean);
      return Array.from(new Set([...names, ...defaultCities]));
    }
    return defaultCities;
  }, [allCity]);

  const [focused, setFocused] = useState<string | null>(null);
  const blurTimer = useRef<any>(null);
  const focus = (k: string) => {
    if (blurTimer.current) {
      clearTimeout(blurTimer.current);
      blurTimer.current = null;
    }
    setFocused(k);
  };
  const blur = (k: string) => {
    if (blurTimer.current) clearTimeout(blurTimer.current);
    blurTimer.current = setTimeout(() => {
      setFocused(f => (f === k ? null : f));
    }, 250);
  };

  const swapLocations = () => {
    const temp = fromLocation;
    setFromLocation(toLocation);
    setToLocation(temp);
    setBoardingPoint(toLocation);
    setDroppingPoint(temp);
  };

  const [selectedDate, setSelectedDate] = useState(() => {
    const candidate = routeParams.journeyDate || rawRouteCar.journeyDate;
    if (candidate) {
      try {
        const parsed = new Date(candidate);
        const startOfToday = new Date(today.year, today.month, today.day);
        if (!isNaN(parsed.getTime()) && parsed >= startOfToday) {
          return {
            day: parsed.getDate(),
            month: parsed.getMonth(),
            year: parsed.getFullYear(),
          };
        }
      } catch (e) { }
    }
    return {
      day: today.day,
      month: today.month,
      year: today.year,
    };
  });

  const [journeyDate, setJourneyDate] = useState(() => {
    const candidate = routeParams.journeyDate || rawRouteCar.journeyDate;
    if (candidate) {
      try {
        const parsed = new Date(candidate);
        const startOfToday = new Date(today.year, today.month, today.day);
        if (!isNaN(parsed.getTime()) && parsed >= startOfToday) {
          return candidate;
        }
      } catch (e) { }
    }
    return today.formatted;
  });

  // Calendar Modal States
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [calMonth, setCalMonth] = useState(today.month);
  const [calYear, setCalYear] = useState(today.year);
  const [selectedDay, setSelectedDay] = useState(today.day);

  // Filter Cars States
  const [selectedFilter, setSelectedFilter] = useState<string | null>(null);
  const [showAllFilters, setShowAllFilters] = useState(false);

  // Seat Selection States
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [bookFullCar, setBookFullCar] = useState(false);
  const [boardingPoint, setBoardingPoint] = useState(rawRouteCar.departure || 'NA');
  const [droppingPoint, setDroppingPoint] = useState(rawRouteCar.destination || 'NA');
  const [selectedBoarding, setSelectedBoarding] = useState(true);
  const [selectedDropping, setSelectedDropping] = useState(true);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [galleryModalOpen, setGalleryModalOpen] = useState(false);
  const [mainImgFailed, setMainImgFailed] = useState(false);

  // Review states
  const [rateModal, setRateModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');

  // Fetch transport details & reviews when transportId / routeId is available
  useEffect(() => {
    if (transportId) {
      dispatch(fetchTransportDetailsById({ id: transportId, routeId }) as any);
      dispatch(
        fetchReviewsByProperty({
          property_id: transportId,
          property_type: 'transport',
        }) as any,
      );
      dispatch(
        fetchPropertyRatingSummary({
          property_id: transportId,
          property_type: 'transport',
        }) as any,
      );
      dispatch(
        checkReviewEligibility({
          property_id: transportId,
          property_type: 'transport',
        }) as any,
      );
    }
  }, [transportId, routeId, dispatch]);

  // Synchronize locations from API response
  useEffect(() => {
    if (res?.departure) {
      setFromLocation(res.departure);
      setBoardingPoint(res.departure);
    }
    if (res?.destination) {
      setToLocation(res.destination);
      setDroppingPoint(res.destination);
    }
  }, [res]);

  // Hardware Back Handler
  useEffect(() => {
    const onBackPress = () => {
      if (rateModal) {
        setRateModal(false);
        return true;
      }
      if (galleryModalOpen) {
        setGalleryModalOpen(false);
        return true;
      }
      if (calendarVisible) {
        setCalendarVisible(false);
        return true;
      }
      if (menuOpen) {
        setMenuOpen(false);
        return true;
      }
      if (selectedCarForSeats) {
        setSelectedCarForSeats(null);
        return true;
      }
      if (navigation?.canGoBack?.()) {
        navigation.goBack();
        return true;
      }
      return false;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [galleryModalOpen, calendarVisible, menuOpen, selectedCarForSeats, navigation]);

  // Attributes & Pricing
  const isAc = (res?.isAC || rawRouteCar.isAC) === 'Y' || (res?.isAC || rawRouteCar.isAC) === 'B';
  const totalSeats = Number(res?.noOfseat || rawRouteCar.noOfseat) || (isBusParam ? 26 : 4);
  const isBus = isBusParam || totalSeats > 12;

  const carTotalPrice = isAc
    ? Number(res?.applicableFare?.priceAC || res?.priceSeasonAC || rawRouteCar.priceSeasonAC || 0)
    : Number(res?.applicableFare?.priceNonAC || res?.priceSeasonNonAC || rawRouteCar.priceSeasonNonAC || 0);

  const fallbackSeatPrice = carTotalPrice > 0 ? carTotalPrice / totalSeats : 0;

  // Gallery resolution
  const resolvedGallery = useMemo(() => {
    let parsed: any[] = [];
    if (res?.transportImage) {
      try {
        parsed = typeof res.transportImage === 'string' ? JSON.parse(res.transportImage) : res.transportImage;
        if (typeof parsed === 'string') parsed = JSON.parse(parsed);
      } catch (e) {
        parsed = [];
      }
    }
    if (!Array.isArray(parsed)) parsed = [];

    const mainImg = res?.mainImg || rawRouteCar?.mainImg;
    let mainUrl: string | null = null;
    if (mainImg) {
      mainUrl = mainImg.startsWith('http') ? mainImg : `${FILE_PATH}transport/${mainImg}`;
    } else if (
      routeCar?.image &&
      !routeCar.image.includes('unsplash.com') &&
      !routeCar.image.includes('picsum.photos')
    ) {
      mainUrl = routeCar.image;
    }

    const subImages = parsed
      .map((img: any) => {
        const name = img?.name || img;
        if (!name) return null;
        return name.startsWith('http') ? name : `${FILE_PATH}transport/images/${name}`;
      })
      .filter((u): u is string => Boolean(u && !u.includes('unsplash.com') && !u.includes('picsum.photos')));

    return [mainUrl, ...subImages].filter((u): u is string => Boolean(u && !u.includes('unsplash.com') && !u.includes('picsum.photos')));
  }, [res, rawRouteCar, routeCar]);

  // Car Inventory: strictly the vehicle the user entered into (NO demo cars)
  const inventory = useMemo(() => {
    const mainImg = res?.mainImg || rawRouteCar?.mainImg;
    let mainUrl: string | null = null;
    if (mainImg) {
      mainUrl = mainImg.startsWith('http') ? mainImg : `${FILE_PATH}transport/${mainImg}`;
    } else if (
      routeCar?.image &&
      !routeCar.image.includes('unsplash.com') &&
      !routeCar.image.includes('picsum.photos')
    ) {
      mainUrl = routeCar.image;
    }

    const depTime = res?.departureTime || rawRouteCar?.departureTime;
    const arrTime = res?.arrivalTime || rawRouteCar?.arrivalTime;
    const timeSlot = (depTime && arrTime) ? `${depTime} - ${arrTime}` : (depTime || arrTime || 'NA');

    const clickedCar = {
      id: String(transportId || routeCar?.id || 'vehicle'),
      name: res?.transportName || routeCar?.title || rawRouteCar?.transportName || 'NA',
      category: isBus ? 'Bus' : (res?.transportType || rawRouteCar?.transportType || 'Car'),
      timeSlot: timeSlot,
      fuel: res?.fuelType || rawRouteCar?.fuelType ? String(res?.fuelType || rawRouteCar?.fuelType).trim() : 'NA',
      seats: totalSeats ? `${totalSeats} Seats` : 'NA',
      body: isBus ? 'Bus' : (res?.transportType || rawRouteCar?.transportType || 'NA'),
      ac: isAc ? 'AC' : 'Non-AC',
      price: carTotalPrice > 0
        ? `₹${carTotalPrice.toLocaleString('en-IN')}`
        : (routeCar?.price ? (typeof routeCar.price === 'number' ? `₹${routeCar.price.toLocaleString('en-IN')}` : routeCar.price) : 'NA'),
      routeFrom: res?.departure || rawRouteCar?.departure || 'NA',
      routeTo: res?.destination || rawRouteCar?.destination || 'NA',
      image: mainUrl,
      gallery: resolvedGallery,
      isBus: isBus,
      raw: res || rawRouteCar,
    };

    return [clickedCar];
  }, [res, rawRouteCar, routeCar, transportId, isBus, totalSeats, isAc, carTotalPrice, resolvedGallery]);

  // Displayed Cars: only clicked vehicle
  const displayedCars = inventory;

  // Route Seats from API
  const routeSeats = useMemo(() => {
    let list: any[] = [];
    if (Array.isArray(res?.seats) && res.seats.length > 0) {
      list = res.seats;
    } else if (Array.isArray(res?.allRoutes) && res.allRoutes.length > 0) {
      const matched = routeId
        ? res.allRoutes.find((r: any) => String(r.id) === String(routeId))
        : res.allRoutes[0];
      list = matched?.seats || res.allRoutes[0]?.seats || [];
    }
    if (list.length > 0 && routeId) {
      const filtered = list.filter((s: any) => String(s.routeId) === String(routeId));
      if (filtered.length > 0) return filtered;
    }
    return list;
  }, [res?.seats, res?.allRoutes, routeId]);

  const getSeatFare = useCallback((seatId: string) => {
    if (routeSeats.length > 0) {
      const found = routeSeats.find((s: any) =>
        String(s.id) === String(seatId) ||
        String(s.seatNo) === String(seatId) ||
        String(s.seatNumber) === String(seatId) ||
        String(s.tSeatName) === String(seatId)
      );
      if (found) {
        const fare = isAc
          ? Number(found.applicableFare?.priceAC || found.tSeatDefaultPriceAc || 0)
          : Number(found.applicableFare?.priceNonAC || found.tSeatDefaultPriceNonAc || 0);
        if (fare > 0) return fare;
      }
    }
    return Math.round(fallbackSeatPrice * 100) / 100;
  }, [routeSeats, isAc, fallbackSeatPrice]);

  // RedBus-style realistic vehicle seating layout (Car & Bus)
  const vehicleLayout = useMemo(() => {
    let seatsList: any[] = [];
    if (routeSeats.length > 0) {
      seatsList = [...routeSeats];
    } else {
      const total = totalSeats > 0 ? totalSeats : (isBus ? 26 : 4);
      for (let i = 1; i <= total; i++) {
        seatsList.push({
          id: `seat${i}`,
          seatNumber: null,
          tSeatName: `seat${i}`,
          price: fallbackSeatPrice,
        });
      }
    }

    if (isBus) {
      const total = seatsList.length;
      let lastRowCount = 5;
      if (total % 4 === 2) lastRowCount = 6;
      else if (total % 4 === 1) lastRowCount = 5;
      else if (total % 4 === 0) lastRowCount = 4;
      else lastRowCount = Math.min(5, total);
      if (total < 6) lastRowCount = total;

      const frontCount = Math.max(0, total - lastRowCount);
      const frontSeats = seatsList.slice(0, frontCount);
      const backSeats = seatsList.slice(frontCount);

      const busFrontRows: Array<{ left: any[]; right: any[] }> = [];
      const numFrontRows = Math.ceil(frontSeats.length / 4);
      for (let r = 0; r < numFrontRows; r++) {
        const slice = frontSeats.slice(r * 4, r * 4 + 4);
        busFrontRows.push({
          left: slice.slice(0, 2),
          right: slice.slice(2, 4),
        });
      }

      return {
        isBus: true,
        busFrontRows,
        busBackRow: backSeats,
        allSeats: seatsList,
        frontPassengerSeat: null,
        carMiddleRows: [] as any[][],
        carBackRow: [] as any[],
      };
    } else {
      // Car layout: Driver on right, Co-Driver on left, Back bench across rear
      const total = seatsList.length;
      if (total <= 4) {
        return {
          isBus: false,
          frontPassengerSeat: seatsList[0] || null,
          carMiddleRows: [] as any[][],
          carBackRow: seatsList.slice(1),
          allSeats: seatsList,
          busFrontRows: [] as any[],
          busBackRow: [] as any[],
        };
      } else {
        return {
          isBus: false,
          frontPassengerSeat: seatsList[0] || null,
          carMiddleRows: [[seatsList[1], seatsList[2]].filter(Boolean)],
          carBackRow: seatsList.slice(3),
          allSeats: seatsList,
          busFrontRows: [] as any[],
          busBackRow: [] as any[],
        };
      }
    }
  }, [routeSeats, isBus, totalSeats, fallbackSeatPrice]);

  const allAvailableSeatIds = useMemo(() => {
    const ids: string[] = [];
    vehicleLayout.allSeats.forEach(seat => {
      const isBooked = seat.status === 'Booked' || seat.isActive === 'N';
      if (!isBooked) {
        ids.push(String(seat.id ?? seat.seatNo ?? ''));
      }
    });
    return ids;
  }, [vehicleLayout]);

  const calculatedFare = useMemo(() => {
    if (bookFullCar) {
      return carTotalPrice > 0 ? carTotalPrice : (fallbackSeatPrice * (vehicleLayout.allSeats.length || totalSeats));
    }
    if (selectedSeats.length === 0) return 0;
    return selectedSeats.reduce((sum, seatId) => sum + getSeatFare(seatId), 0);
  }, [bookFullCar, selectedSeats, carTotalPrice, fallbackSeatPrice, totalSeats, getSeatFare, vehicleLayout]);

  const handleBookFullCarChange = (val: boolean) => {
    setBookFullCar(val);
    if (val) {
      setSelectedSeats([...allAvailableSeatIds]);
    } else {
      setSelectedSeats([]);
    }
  };

  const toggleSeatSelection = (seatId: string) => {
    if (selectedSeats.includes(seatId)) {
      const next = selectedSeats.filter(s => s !== seatId);
      setSelectedSeats(next);
      if (bookFullCar) setBookFullCar(false);
    } else {
      const next = [...selectedSeats, seatId];
      setSelectedSeats(next);
      if (allAvailableSeatIds.length > 0 && next.length === allAvailableSeatIds.length) {
        setBookFullCar(true);
      }
    }
  };

  const renderSeatButton = (seat: any, fallbackIndex?: number, isCompact: boolean = false) => {
    if (!seat) {
      return (
        <View
          key={`empty-${fallbackIndex}`}
          style={isCompact ? seatStyles.seatPlaceholderCompact : seatStyles.seatPlaceholderNormal}
        />
      );
    }
    const seatKey = String(seat.id ?? seat.tSeatName ?? `seat-${fallbackIndex}`);
    const isSelected = selectedSeats.includes(seatKey);
    const seatFare = getSeatFare(seatKey);
    const displayName = getSeatDisplayName(seat, fallbackIndex);
    const isBooked = seat.status === 'Booked' || seat.isActive === 'N';

    return (
      <TouchableOpacity
        key={seatKey}
        disabled={isBooked}
        onPress={() => toggleSeatSelection(seatKey)}
        activeOpacity={0.8}
        style={[
          seatStyles.seatCard,
          isCompact ? seatStyles.seatCardCompact : seatStyles.seatCardNormal,
          isBooked
            ? seatStyles.seatCardBooked
            : isSelected
              ? seatStyles.seatCardSelected
              : seatStyles.seatCardAvailable,
        ]}
      >
        <MaterialCommunityIcons
          name="seat-recline-extra"
          size={isCompact ? 18 : 22}
          color={
            isBooked
              ? '#9ca3af'
              : isSelected
                ? '#ea580c'
                : '#16a34a'
          }
        />
        <Text
          numberOfLines={1}
          style={[
            seatStyles.seatNumberText,
            isCompact && seatStyles.seatNumberTextCompact,
            isSelected && seatStyles.seatNumberTextSelected,
            isBooked && seatStyles.seatNumberTextBooked,
          ]}
        >
          {displayName}
        </Text>
        <Text
          numberOfLines={1}
          style={[
            seatStyles.seatFareText,
            isCompact && seatStyles.seatFareTextCompact,
            isSelected && seatStyles.seatFareTextSelected,
            isBooked && seatStyles.seatFareTextBooked,
          ]}
        >
          ₹{seatFare.toFixed(2)}
        </Text>
      </TouchableOpacity>
    );
  };

  // Calendar Helpers
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(calYear, calMonth, 1).getDay();
  const canPrevMonth =
    calYear > today.year || (calYear === today.year && calMonth > today.month);

  const handlePrevMonth = () => {
    if (!canPrevMonth) return;
    if (calMonth === 0) {
      setCalMonth(11);
      setCalYear(y => y - 1);
    } else {
      setCalMonth(m => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (calMonth === 11) {
      setCalMonth(0);
      setCalYear(y => y + 1);
    } else {
      setCalMonth(m => m + 1);
    }
  };

  const handleSelectDate = (day: number) => {
    if (isPastDate(calYear, calMonth, day)) return;
    setSelectedDate({ day, month: calMonth, year: calYear });
    setSelectedDay(day);
    const formattedDay = String(day).padStart(2, '0');
    setJourneyDate(`${formattedDay} ${MONTHS_SHORT[calMonth]}, ${calYear}`);
    setCalendarVisible(false);
  };

  // ───────── REVIEW HELPERS & HANDLERS ─────────
  const getRatingText = (val: number | string) => {
    const num = parseFloat(String(val));
    if (isNaN(num) || num <= 0) return 'No Rating';
    if (num >= 4.5) return 'Excellent';
    if (num >= 4.0) return 'Very Good';
    if (num >= 3.0) return 'Average';
    if (num >= 2.0) return 'Poor';
    return 'Bad';
  };

  const formatReviewDate = (d?: string) => {
    if (!d) return '';
    try {
      const dt = new Date(d);
      if (isNaN(dt.getTime())) return '';
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${dt.getDate()} ${months[dt.getMonth()]} ${dt.getFullYear()}`;
    } catch (e) {
      return '';
    }
  };

  const handleReviewSubmit = async () => {
    if (!reviewRating) {
      Alert.alert('Required', 'Please select a star rating.');
      return;
    }
    const payload = {
      property_id: transportId,
      property_type: 'transport',
      star: reviewRating,
      comment: reviewComment,
    };

    try {
      await dispatch(submitReview(payload) as any).unwrap();
      Alert.alert('Success', 'Review submitted successfully!');
      setRateModal(false);
      setReviewRating(0);
      setReviewComment('');
      dispatch(
        fetchReviewsByProperty({
          property_id: transportId,
          property_type: 'transport',
        }) as any,
      );
      dispatch(
        fetchPropertyRatingSummary({
          property_id: transportId,
          property_type: 'transport',
        }) as any,
      );
      dispatch(
        checkReviewEligibility({
          property_id: transportId,
          property_type: 'transport',
        }) as any,
      );
    } catch (error: any) {
      Alert.alert('Review Failed', error || 'Failed to submit review.');
    }
  };

  const renderReviewsSection = () => {
    const totalRatings = Number(ratingSummary?.totalReviews) || 0;
    const avgRating =
      totalRatings > 0
        ? parseFloat(String(ratingSummary?.averageRating || 0)).toFixed(1)
        : '0.0';

    return (
      <View className="mt-5 mb-4">
        {/* Rating Summary Card */}
        {ratingSummary && totalRatings > 0 ? (
          <View className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm mb-4">
            <Text className="text-base font-black text-[#1e2530] mb-3">
              Rating & Overview
            </Text>
            <View className="flex-row items-center mb-4">
              <View className="bg-[#ea580c] px-4 py-2.5 rounded-2xl items-center justify-center mr-4 shadow-sm">
                <Text className="text-white text-2xl font-black">
                  {avgRating}
                </Text>
                <View className="flex-row items-center mt-0.5">
                  <Ionicons name="star" size={10} color="#ffffff" />
                  <Text className="text-white text-[9px] font-bold ml-0.5">/ 5</Text>
                </View>
              </View>
              <View className="flex-1">
                <Text className="text-sm font-extrabold text-[#ea580c]">
                  {getRatingText(avgRating)}
                </Text>
                <Text className="text-xs font-semibold text-gray-400 mt-0.5">
                  Based on {totalRatings} {totalRatings === 1 ? 'Rating' : 'Ratings'}
                </Text>
              </View>
            </View>

            <View className="h-[1px] bg-gray-100 mb-3" />

            {/* Breakdown bars */}
            <View>
              {[5, 4, 3, 2, 1].map(star => {
                const count = Number(
                  ratingSummary?.breakdown?.[star] ??
                  ratingSummary?.breakdown?.[String(star)] ??
                  0
                );
                const percentage = totalRatings > 0 ? Math.round((count / totalRatings) * 100) : 0;
                return (
                  <View key={star} className="flex-row items-center my-1">
                    <Text className="w-16 text-[11px] font-semibold text-gray-500">
                      {getRatingText(star)}
                    </Text>
                    <View className="flex-1 h-2 bg-orange-100 rounded-full overflow-hidden mx-2.5">
                      <View
                        className="h-full bg-[#ea580c] rounded-full"
                        style={{ width: `${percentage}%` }}
                      />
                    </View>
                    <Text className="w-8 text-right text-[11px] font-bold text-gray-500">
                      {percentage}%
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* Guest Reviews Card */}
        <View className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-base font-black text-[#1e2530]">
              {reviewsData?.totalReviews > 0
                ? `${reviewsData.totalReviews} Guest Reviews`
                : 'Guest Reviews'}
            </Text>
            {eligibilityData?.eligible && (
              <TouchableOpacity
                onPress={() => setRateModal(true)}
                activeOpacity={0.8}
                className="bg-[#fff3eb] border border-[#fed7aa] px-3 py-1.5 rounded-xl flex-row items-center"
              >
                <Feather name="edit-3" size={12} color="#ea580c" style={{ marginRight: 4 }} />
                <Text className="text-xs font-extrabold text-[#ea580c]">
                  Write Review
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {reviewsData?.reviews && reviewsData.reviews.length > 0 ? (
            <View>
              {reviewsData.reviews.map((rev: any, index: number) => {
                const starCount = Math.max(1, Math.min(5, Number(rev.star) || 5));
                return (
                  <View
                    key={rev.id || index}
                    className={`py-3.5 ${index !== reviewsData.reviews.length - 1
                      ? 'border-b border-gray-100'
                      : ''
                      }`}
                  >
                    <View className="flex-row items-center justify-between mb-1">
                      <View className="flex-row items-center">
                        <View className="w-7 h-7 rounded-full bg-[#fff3eb] items-center justify-center mr-2">
                          <Text className="text-xs font-black text-[#ea580c]">
                            {(rev.customerName || 'G').charAt(0).toUpperCase()}
                          </Text>
                        </View>
                        <Text className="text-xs font-black text-[#1e2530]">
                          {rev.customerName || 'Guest User'}
                        </Text>
                      </View>
                      <Text className="text-[10px] font-semibold text-gray-400">
                        {formatReviewDate(rev.created_at || rev.createdAt)}
                      </Text>
                    </View>

                    {/* Stars */}
                    <View className="flex-row items-center mb-1.5 ml-9">
                      {[1, 2, 3, 4, 5].map(s => (
                        <Ionicons
                          key={s}
                          name={s <= starCount ? 'star' : 'star-outline'}
                          size={13}
                          color={s <= starCount ? '#f59e0b' : '#d1d5db'}
                          style={{ marginRight: 2 }}
                        />
                      ))}
                    </View>

                    {/* Comment */}
                    {rev.comment ? (
                      <Text className="text-xs font-medium text-gray-600 ml-9 leading-relaxed">
                        {rev.comment}
                      </Text>
                    ) : null}
                  </View>
                );
              })}

              {eligibilityData?.eligible && (
                <TouchableOpacity
                  onPress={() => setRateModal(true)}
                  activeOpacity={0.85}
                  className="mt-4 bg-[#ea580c] px-5 py-2.5 rounded-xl flex-row items-center justify-center self-start shadow-sm"
                >
                  <Feather name="edit-3" size={13} color="#ffffff" style={{ marginRight: 6 }} />
                  <Text className="text-xs font-extrabold text-white">
                    Write a Review
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View className="items-center py-6">
              <View className="w-12 h-12 rounded-2xl bg-orange-50 items-center justify-center mb-3">
                <Ionicons name="chatbubble-ellipses-outline" size={24} color="#ea580c" />
              </View>
              <Text className="text-xs font-bold text-gray-500">
                No reviews yet
              </Text>
              <Text className="text-[11px] text-gray-400 mt-1 text-center px-4">
                {eligibilityData?.eligible
                  ? 'You have booked this transport! Tap below to leave the first review.'
                  : 'Be the first to leave a review after completing your journey.'}
              </Text>

              {eligibilityData?.eligible && (
                <TouchableOpacity
                  onPress={() => setRateModal(true)}
                  activeOpacity={0.85}
                  className="mt-4 bg-[#ea580c] px-5 py-2.5 rounded-xl flex-row items-center shadow-sm"
                >
                  <Feather name="edit-3" size={14} color="#ffffff" style={{ marginRight: 6 }} />
                  <Text className="text-xs font-extrabold text-white">
                    Write a Review
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar
        barStyle="dark-content"
        {...({ backgroundColor: C.header } as any)}
      />

      {/* ───────── HEADER ───────── */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          {navigation?.canGoBack?.() && (
            <TouchableOpacity
              activeOpacity={0.8}
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                backgroundColor: '#fff',
                borderWidth: 1,
                borderColor: '#e5e7eb',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 10,
              }}
              onPress={() => {
                if (selectedCarForSeats) {
                  setSelectedCarForSeats(null);
                } else {
                  navigation.goBack();
                }
              }}
            >
              <Feather name="arrow-left" size={18} color={C.text} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            activeOpacity={0.8}
            style={{ flexDirection: 'row', alignItems: 'center' }}
            onPress={() => setMenuOpen(true)}
          >
            <View style={styles.avatarContainer}>
              <Image
                source={profileSource}
                style={styles.avatarImg}
                resizeMode="cover"
                onError={() => setImgLoadFailed(true)}
              />
            </View>
            <View style={styles.userTextContainer}>
              <Text style={styles.brandName} numberOfLines={1}>
                {userName}
              </Text>
              <Text style={styles.brandSub} numberOfLines={1}>
                {userId ? `ID: ${userId}` : 'PARTNER'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.menuBtn}
          onPress={() => setMenuOpen(true)}
        >
          <Feather name="menu" size={18} color={C.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled={true}
        keyboardShouldPersistTaps="handled"
      >
        {/* ───────── SEARCH FORM CARD ───────── */}
        {!selectedCarForSeats && (
          <View style={styles.searchCard}>
            <View>
              <InputField
                icon="location-outline"
                label="From"
                placeholder="Starting location"
                value={fromLocation}
                onChangeText={txt => {
                  setFromLocation(txt);
                  setBoardingPoint(txt);
                }}
                onFocus={() => focus('from')}
                onBlur={() => blur('from')}
              />
              {focused === 'from' && (
                <Suggestions
                  query={fromLocation}
                  suggestions={citySuggestions}
                  onPick={p => {
                    if (blurTimer.current) clearTimeout(blurTimer.current);
                    setFromLocation(p);
                    setBoardingPoint(p);
                    setFocused(null);
                    Keyboard.dismiss();
                  }}
                />
              )}

              {/* Swap button anchored cleanly between From & To */}
              <View style={styles.swapAnchor}>
                <TouchableOpacity
                  style={styles.swapBtn}
                  onPress={swapLocations}
                  activeOpacity={0.8}
                >
                  <Ionicons name="swap-vertical" size={18} color={C.primary} />
                </TouchableOpacity>
              </View>

              <InputField
                icon="navigate-outline"
                label="To"
                placeholder="Destination location"
                value={toLocation}
                onChangeText={txt => {
                  setToLocation(txt);
                  setDroppingPoint(txt);
                }}
                onFocus={() => focus('to')}
                onBlur={() => blur('to')}
              />
              {focused === 'to' && (
                <Suggestions
                  query={toLocation}
                  suggestions={citySuggestions}
                  onPick={p => {
                    if (blurTimer.current) clearTimeout(blurTimer.current);
                    setToLocation(p);
                    setDroppingPoint(p);
                    setFocused(null);
                    Keyboard.dismiss();
                  }}
                />
              )}
            </View>

            <PickerField
              icon="calendar-outline"
              label="Journey date"
              value={journeyDate}
              onPress={() => {
                setFocused(null);
                Keyboard.dismiss();
                if (
                  selectedDate.year < today.year ||
                  (selectedDate.year === today.year && selectedDate.month < today.month)
                ) {
                  setCalMonth(today.month);
                  setCalYear(today.year);
                } else {
                  setCalMonth(selectedDate.month);
                  setCalYear(selectedDate.year);
                }
                setCalendarVisible(true);
              }}
            />

            <PrimaryButton
              label={isBus ? 'Search buses' : 'Search cars'}
              onPress={() => {
                setFocused(null);
                Keyboard.dismiss();
                setSelectedCarForSeats(null);
                if (navigation) {
                  navigation.navigate('Home', {
                    tab: isBus ? 'buses' : 'cars',
                    targetTab: isBus ? 'buses' : 'cars',
                    from: fromLocation,
                    to: toLocation,
                    searchDestination: toLocation || fromLocation,
                    searchTs: Date.now(),
                  });
                } else if (onNavigate) {
                  onNavigate('Home');
                }
              }}
            />
          </View>
        )}

        {/* ───────── CONDITIONAL RENDER: SEAT SELECTION VIEW ───────── */}
        {selectedCarForSeats ? (
          <View key="seat-selection-view" className="mb-6">
            {/* Back Button */}
            <TouchableOpacity
              onPress={() => setSelectedCarForSeats(null)}
              className="flex-row items-center bg-white border border-gray-200 rounded-2xl px-4 py-2.5 self-start mb-4 shadow-sm"
              activeOpacity={0.8}
            >
              <Ionicons
                name="arrow-back"
                size={14}
                color={C.primary}
                style={{ marginRight: 6 }}
              />
              <Text className="text-xs font-bold text-[#C9531D]">
                Back to Cars
              </Text>
            </TouchableOpacity>

            {/* Route Subheader Tag */}
            <View className="bg-white rounded-2xl p-3.5 border border-gray-100 shadow-sm mb-4 flex-row items-center justify-between">
              <View className="flex-row items-center">
                <Ionicons
                  name="git-commit-outline"
                  size={18}
                  color={C.primary}
                  style={{ marginRight: 8 }}
                />
                <Text className="text-xs font-black text-[#1e2530]">
                  {selectedCarForSeats.routeFrom} →{' '}
                  {selectedCarForSeats.routeTo}
                </Text>
              </View>
              <View className="flex-row items-center bg-orange-50 px-2.5 py-1 rounded-xl">
                <Feather
                  name="calendar"
                  size={12}
                  color={C.primary}
                  style={{ marginRight: 4 }}
                />
                <Text className="text-[10px] font-bold text-[#C9531D]">
                  {journeyDate}
                </Text>
              </View>
            </View>

            {/* Car Details & Image Card */}
            <View className="bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-sm mb-4">
              <View className="relative">
                {selectedCarForSeats?.image && !mainImgFailed ? (
                  <Image
                    source={{ uri: selectedCarForSeats.image }}
                    className="w-full h-52 bg-gray-200"
                    resizeMode="cover"
                    onError={() => setMainImgFailed(true)}
                  />
                ) : (
                  <View className="w-full h-52 bg-[#f3f4f6] items-center justify-center border-b border-gray-100">
                    <Feather name="image" size={44} color="#9ca3af" />
                    <Text className="text-xs font-extrabold text-gray-500 mt-2">
                      No Image Available
                    </Text>
                  </View>
                )}

                <View className="absolute top-3 left-3 bg-white/90 px-3 py-1 rounded-lg shadow-sm">
                  <Text className="text-[10px] font-black text-[#1e2530] uppercase">
                    PRIVATE TRANSFER
                  </Text>
                </View>

                {selectedCarForSeats?.gallery && selectedCarForSeats.gallery.length > 0 && (
                  <TouchableOpacity
                    onPress={() => setGalleryModalOpen(true)}
                    activeOpacity={0.85}
                    className="absolute bottom-3 right-3 bg-white/95 px-3.5 py-2 rounded-xl flex-row items-center shadow-md"
                  >
                    <Ionicons
                      name="images-outline"
                      size={14}
                      color={C.primary}
                      style={{ marginRight: 5 }}
                    />
                    <Text className="text-xs font-extrabold text-[#1e2530]">
                      Show all photos
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              <View className="p-4">
                <Text className="text-lg font-black text-[#1e2530] mb-2">
                  {selectedCarForSeats.name}
                </Text>
                <View className="flex-row items-center space-x-4">
                  <View className="flex-row items-center">
                    <Ionicons
                      name="time-outline"
                      size={14}
                      color={C.muted}
                      style={{ marginRight: 4 }}
                    />
                    <Text className="text-xs font-semibold text-gray-500">
                      Start: {selectedCarForSeats.timeSlot.split(' - ')[0]}
                    </Text>
                  </View>
                  <View className="flex-row items-center">
                    <Ionicons
                      name="car-outline"
                      size={14}
                      color={C.muted}
                      style={{ marginRight: 4 }}
                    />
                    <Text className="text-xs font-semibold text-gray-500">
                      {selectedCarForSeats.seats}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Boarding & Dropping Points Card */}
            <View className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm mb-4">
              <View className="flex-row justify-between items-center mb-4">
                <Text className="text-sm font-black text-[#1e2530]">
                  Boarding & dropping points
                </Text>
                <View className="bg-gray-100 px-2.5 py-1 rounded-lg">
                  <Text className="text-[10px] font-bold text-gray-600">
                    3h trip
                  </Text>
                </View>
              </View>

              <View className="space-y-4">
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setSelectedBoarding(prev => !prev)}
                  className="flex-row justify-between items-center py-1"
                >
                  <View className="flex-row items-center flex-1">
                    <View className="w-3.5 h-3.5 rounded-full border-2 border-orange-500 items-center justify-center mr-3">
                      <View className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                    </View>
                    <View className="flex-1">
                      <Text className="text-[10px] font-bold text-gray-400 uppercase">
                        BOARDING
                      </Text>
                      <Text className="text-xs font-extrabold text-[#1e2530]" numberOfLines={1}>
                        {boardingPoint}
                      </Text>
                    </View>
                  </View>
                  <View className="flex-row items-center space-x-3">
                    <Text className="text-xs font-bold text-[#1e2530] mr-2">
                      {selectedCarForSeats?.timeSlot?.split(' - ')[0] || '08:00'}
                    </Text>
                    <View
                      className={`w-5 h-5 rounded-full border-2 items-center justify-center ${selectedBoarding
                        ? 'border-orange-500 bg-orange-50'
                        : 'border-gray-300 bg-transparent'
                        }`}
                    >
                      {selectedBoarding && (
                        <View className="w-2.5 h-2.5 rounded-full bg-orange-600" />
                      )}
                    </View>
                  </View>
                </TouchableOpacity>

                <View className="ml-1.5 h-6 border-l-2 border-dashed border-gray-200" />

                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setSelectedDropping(prev => !prev)}
                  className="flex-row justify-between items-center py-1"
                >
                  <View className="flex-row items-center flex-1">
                    <View className="w-3.5 h-3.5 rounded-full border-2 border-orange-500 items-center justify-center mr-3">
                      <View className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                    </View>
                    <View className="flex-1">
                      <Text className="text-[10px] font-bold text-gray-400 uppercase">
                        DROPPING
                      </Text>
                      <Text className="text-xs font-extrabold text-[#1e2530]" numberOfLines={1}>
                        {droppingPoint}
                      </Text>
                    </View>
                  </View>
                  <View className="flex-row items-center space-x-3">
                    <Text className="text-xs font-bold text-[#1e2530] mr-2">
                      {selectedCarForSeats?.timeSlot?.split(' - ')[1] || '11:00'}
                    </Text>
                    <View
                      className={`w-5 h-5 rounded-full border-2 items-center justify-center ${selectedDropping
                        ? 'border-orange-500 bg-orange-50'
                        : 'border-gray-300 bg-transparent'
                        }`}
                    >
                      {selectedDropping && (
                        <View className="w-2.5 h-2.5 rounded-full bg-orange-600" />
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              </View>
            </View>

            {/* Select Your Seat Section */}
            <View className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm mb-4">
              <View className="flex-row justify-between items-center mb-1">
                <Text className="text-sm font-black text-[#1e2530]">
                  Select Your Seat
                </Text>
              </View>
              <Text className="text-xs text-gray-400 mb-4 font-medium">
                {totalSeats} seats · Tap a seat to select
              </Text>

              {/* Book Full Vehicle Switch */}
              <View className="flex-row items-center justify-between bg-gray-50 p-3.5 rounded-2xl border border-gray-100 mb-5">
                <Text className="text-xs font-extrabold text-[#1e2530]">
                  {isBus ? 'Book Full Bus' : 'Book Full Car'}
                </Text>
                <Switch
                  value={bookFullCar}
                  onValueChange={handleBookFullCarChange}
                  trackColor={{ false: '#d1d5db', true: '#fdba74' }}
                  thumbColor={bookFullCar ? '#ea580c' : '#f4f3f4'}
                />
              </View>

              {/* RedBus-Style Realistic Vehicle Seat Layout Container */}
              <View style={seatStyles.vehicleOuterShell}>
                {vehicleLayout.isBus ? (
                  /* ===================== BUS LAYOUT ===================== */
                  <View style={{ width: '100%' }}>
                    {/* Bus Front Cabin: Door (Left), Windshield Indicator (Center), Driver with Steering Wheel (Right) */}
                    <View style={seatStyles.vehicleCabinHeader}>
                      <View style={seatStyles.entryDoorBox}>
                        <MaterialCommunityIcons name="door-open" size={22} color="#64748b" />
                        <Text style={seatStyles.entryDoorText}>GATE</Text>
                      </View>
                      <View style={seatStyles.frontIndicatorWrap}>
                        <View style={seatStyles.frontIndicatorBar} />
                        <Text style={seatStyles.frontIndicatorText}>FRONT</Text>
                      </View>
                      <View style={seatStyles.driverCabinBox}>
                        <View style={seatStyles.steeringCircle}>
                          <MaterialCommunityIcons name="steering" size={22} color="#475569" />
                        </View>
                        <Text style={seatStyles.driverLabelText}>Driver</Text>
                      </View>
                    </View>

                    {/* Bus Regular Rows (2 seats Left, Walking Aisle, 2 seats Right) */}
                    <View style={{ width: '100%' }}>
                      {vehicleLayout.busFrontRows?.map((row, rIdx) => {
                        const baseIdx = rIdx * 4;
                        return (
                          <View key={rIdx} style={seatStyles.busRowContainer}>
                            {/* Left 2 seats */}
                            <View style={seatStyles.busSeatGroup}>
                              {renderSeatButton(row.left[0], baseIdx)}
                              {renderSeatButton(row.left[1], baseIdx + 1)}
                            </View>

                            {/* Center Walking Aisle with subtle track */}
                            <View style={seatStyles.aisleContainer}>
                              <View style={seatStyles.aisleTrackLine} />
                            </View>

                            {/* Right 2 seats */}
                            <View style={seatStyles.busSeatGroup}>
                              {renderSeatButton(row.right[0], baseIdx + 2)}
                              {renderSeatButton(row.right[1], baseIdx + 3)}
                            </View>
                          </View>
                        );
                      })}
                    </View>

                    {/* Bus Back Row ("bus er pichoner seat" - continuous rear row of 5-6 seats) */}
                    {vehicleLayout.busBackRow && vehicleLayout.busBackRow.length > 0 && (
                      <View style={seatStyles.backRowSection}>
                        <View style={seatStyles.backRowDividerRow}>
                          <View style={seatStyles.backRowDividerLine} />
                          <Text style={seatStyles.backRowBadgeText}>REAR SEATS (BACK ROW)</Text>
                          <View style={seatStyles.backRowDividerLine} />
                        </View>
                        <View style={seatStyles.busBackRowContainer}>
                          {vehicleLayout.busBackRow.map((seat, bIdx) => {
                            const frontTotal = (vehicleLayout.busFrontRows?.length || 0) * 4;
                            return renderSeatButton(seat, frontTotal + bIdx, true);
                          })}
                        </View>
                      </View>
                    )}
                  </View>
                ) : (
                  /* ===================== CAR LAYOUT ===================== */
                  <View style={seatStyles.carBodyContainer}>
                    {/* Car Front Dash */}
                    <View style={seatStyles.frontIndicatorWrap}>
                      <View style={seatStyles.frontIndicatorBar} />
                      <Text style={seatStyles.frontIndicatorText}>FRONT</Text>
                    </View>

                    {/* Front Row: Co-Driver Seat on Left, Console Center, Driver with Steering Wheel on Right */}
                    <View style={seatStyles.carFrontRow}>
                      <View style={seatStyles.carFrontSeatWrap}>
                        <Text style={seatStyles.seatRowSubtitle}>Co-Driver</Text>
                        {renderSeatButton(vehicleLayout.frontPassengerSeat, 0)}
                      </View>

                      <View style={seatStyles.carCenterConsole}>
                        <MaterialCommunityIcons name="car-shift-pattern" size={22} color="#94a3b8" />
                      </View>

                      <View style={seatStyles.carFrontSeatWrap}>
                        <Text style={seatStyles.seatRowSubtitle}>Driver</Text>
                        <View style={seatStyles.driverCabinBox}>
                          <View style={seatStyles.steeringCircle}>
                            <MaterialCommunityIcons name="steering" size={24} color="#475569" />
                          </View>
                          <Text style={seatStyles.driverLabelText}>Driver</Text>
                        </View>
                      </View>
                    </View>

                    {/* Car Middle Row (for 6-7 seater MUV like Innova) */}
                    {vehicleLayout.carMiddleRows && vehicleLayout.carMiddleRows.length > 0 && (
                      <View style={seatStyles.carMiddleSection}>
                        <Text style={seatStyles.seatRowSubtitle}>Middle Row</Text>
                        {vehicleLayout.carMiddleRows.map((mRow, mrIdx) => (
                          <View key={mrIdx} style={seatStyles.carMiddleRow}>
                            {renderSeatButton(mRow[0], mrIdx * 2 + 1)}
                            <View style={seatStyles.aisleContainer}>
                              <View style={seatStyles.aisleTrackLine} />
                            </View>
                            {renderSeatButton(mRow[1], mrIdx * 2 + 2)}
                          </View>
                        ))}
                      </View>
                    )}

                    {/* Car Back Row ("car er pichoner seat" - rear passenger bench) */}
                    {vehicleLayout.carBackRow && vehicleLayout.carBackRow.length > 0 && (
                      <View style={seatStyles.carBackRowSection}>
                        <View style={seatStyles.backRowDividerRow}>
                          <View style={seatStyles.backRowDividerLine} />
                          <Text style={seatStyles.backRowBadgeText}>REAR SEATS (BACK ROW)</Text>
                          <View style={seatStyles.backRowDividerLine} />
                        </View>
                        <View style={seatStyles.carBackRowBench}>
                          {vehicleLayout.carBackRow.map((seat, bIdx) => {
                            const offset = (vehicleLayout.carMiddleRows?.length ? 3 : 1) + bIdx;
                            return renderSeatButton(
                              seat,
                              offset,
                              vehicleLayout.carBackRow.length > 3,
                            );
                          })}
                        </View>
                      </View>
                    )}
                  </View>
                )}
              </View>

              {/* Selection Summary Badge */}
              <View className="bg-orange-50 rounded-2xl p-3.5 border border-orange-100 flex-row items-center">
                <Ionicons
                  name="checkmark-circle"
                  size={18}
                  color={C.primary}
                  style={{ marginRight: 8 }}
                />
                <Text className="text-xs font-extrabold text-[#ea580c]">
                  {selectedSeats.length} seats selected • Total: ₹
                  {calculatedFare.toFixed(2)}
                </Text>
              </View>
            </View>

            {/* Seat Guide with Light Background Boxes & Centered Car Seat Icons */}
            <View className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm mb-6">
              <Text className="text-sm font-black text-[#1e2530] mb-3">
                Seat guide
              </Text>
              <View className="space-y-3">
                {[
                  {
                    label: 'Available',
                    bg: 'bg-green-50 border border-green-200',
                    color: '#16a34a',
                  },
                  {
                    label: 'Selected by you',
                    bg: 'bg-orange-50 border border-orange-200',
                    color: '#ea580c',
                  },
                  {
                    label: 'Already Booked',
                    bg: 'bg-gray-100 border border-gray-200',
                    color: '#6b7280',
                  },
                  {
                    label: 'Reserved for women',
                    bg: 'bg-pink-50 border border-pink-200',
                    color: '#db2777',
                  },
                  {
                    label: 'Reserved for men',
                    bg: 'bg-blue-50 border border-blue-200',
                    color: '#2563eb',
                  },
                ].map((item, idx) => (
                  <View key={idx} className="flex-row items-center py-1">
                    <View
                      className={`w-10 h-10 rounded-2xl items-center justify-center mr-3.5 ${item.bg}`}
                    >
                      <MaterialCommunityIcons
                        name="car-seat"
                        size={20}
                        color={item.color}
                      />
                    </View>
                    <Text className="text-xs font-semibold text-[#1e2530]">
                      {item.label}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Reviews Section inside Seat Selection */}
            {renderReviewsSection()}
          </View>
        ) : (
          /* ───────── DEFAULT VIEW: VEHICLE LISTING ───────── */
          <View key="vehicle-listing-view">
            {/* Vehicle Card */}
            <View className="mb-5">
              {displayedCars.map(car => (
                <View
                  key={car.id}
                  className="bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-sm mb-4"
                >
                  {car.image ? (
                    <Image
                      source={{ uri: car.image }}
                      className="w-full h-44 bg-gray-200"
                      resizeMode="cover"
                    />
                  ) : (
                    <View className="w-full h-44 bg-[#f3f4f6] items-center justify-center">
                      <Feather name="image" size={36} color="#9ca3af" />
                      <Text className="text-xs font-extrabold text-gray-500 mt-1.5">
                        No Image Available
                      </Text>
                    </View>
                  )}
                  <View className="p-4">
                    <View className="bg-[#fff3eb] px-2.5 py-1 rounded-lg self-start mb-2">
                      <Text className="text-[10px] font-extrabold text-[#ea580c]">
                        {car.timeSlot}
                      </Text>
                    </View>
                    <Text className="text-base font-black text-[#1e2530] mb-1">
                      {car.name}
                    </Text>
                    <Text className="text-[11px] font-semibold text-gray-400 mb-1">
                      Fuel Type: {car.fuel}
                    </Text>
                    <Text className="text-[11px] font-bold text-gray-500 mb-3">
                      {car.seats} · {car.body} · {car.ac}
                    </Text>

                    <View className="flex-row items-center justify-between pt-3 border-t border-gray-100">
                      <View>
                        <Text className="text-[10px] font-semibold text-gray-400">
                          Starting from
                        </Text>
                        <Text className="text-base font-black text-[#c2410c]">
                          {car.price}
                        </Text>
                      </View>

                      <TouchableOpacity
                        onPress={() => setSelectedCarForSeats(car)}
                        activeOpacity={0.8}
                        className="bg-[#fff3eb] border border-[#fed7aa] px-4 py-2.5 rounded-xl flex-row items-center"
                      >
                        <Text className="text-xs font-extrabold text-[#c2410c] mr-1">
                          View Seats
                        </Text>
                        <Feather
                          name="arrow-up-right"
                          size={14}
                          color="#c2410c"
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))}
            </View>

            {/* Location Map */}
            <View className="bg-white rounded-3xl overflow-hidden border border-gray-200 shadow-sm h-64">
              <WebView
                originWhitelist={['*']}
                source={{ html: MAP_HTML }}
                style={{ flex: 1 }}
                scrollEnabled={false}
                javaScriptEnabled={true}
                domStorageEnabled={true}
              />
            </View>

            {/* Reviews Section in default view */}
            {renderReviewsSection()}
          </View>
        )}
      </ScrollView>

      {/* ───────── STICKY BOTTOM CHECKOUT BAR ───────── */}
      {selectedCarForSeats ? (
        <View
          key="sticky-checkout-bar"
          className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-6 py-4 flex-row items-center justify-between shadow-2xl"
        >
          <View>
            <TouchableOpacity
              onPress={() => setShowBreakdown(!showBreakdown)}
              className="flex-row items-center"
            >
              <Text className="text-xs font-bold text-gray-500 mr-1">
                View breakdown
              </Text>
              <Ionicons
                name={showBreakdown ? 'chevron-down' : 'chevron-up'}
                size={12}
                color="#6b7280"
              />
            </TouchableOpacity>
            <Text className="text-lg font-black text-[#1e2530]">
              ₹{calculatedFare.toFixed(2)}
            </Text>
            <Text className="text-[10px] font-bold text-gray-400">
              {selectedSeats.length} seats · Fare total
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => {
              if (selectedSeats.length === 0) {
                Alert.alert(
                  'Select Seats',
                  'Please select at least one seat to proceed with booking.',
                );
                return;
              }
              if (!selectedBoarding) {
                Alert.alert('Boarding Point', 'Please select a boarding point.');
                return;
              }
              if (!selectedDropping) {
                Alert.alert('Dropping Point', 'Please select a dropping point.');
                return;
              }
              // Map selected seat keys (IDs) to display names (seatNumber or tSeatName)
              const selectedSeatLabels = selectedSeats.map((key, idx) => {
                const found = vehicleLayout.allSeats.find((s: any) =>
                  String(s.id) === key ||
                  String(s.seatNo) === key ||
                  String(s.seatNumber) === key ||
                  String(s.tSeatName) === key
                );
                return found ? getSeatDisplayName(found, idx) : key;
              });

              navigation.navigate('CarBooking', {
                serviceType: isBus ? 'Bus' : 'Car',
                transportId: transportId,
                routeId: routeId,
                transportData: selectedCarForSeats,
                selectedSeats: selectedSeatLabels,
                selectedSeatIds: selectedSeats,
                totalFare: calculatedFare,
                seatPrice: fallbackSeatPrice,
                journeyDate: journeyDate,
                boardingPoint: boardingPoint,
                droppingPoint: droppingPoint,
                departureTime:
                  selectedCarForSeats?.timeSlot?.split(' - ')[0] || '08:00',
                arrivalTime:
                  selectedCarForSeats?.timeSlot?.split(' - ')[1] || '11:00',
                isBus: isBus,
              });
            }}
            activeOpacity={0.85}
            className="bg-[#c2410c] px-8 py-3.5 rounded-2xl flex-row items-center shadow-md"
          >
            <Text className="text-xs font-extrabold text-white tracking-wide mr-2">
              Book Now
            </Text>
            <Feather name="arrow-right" size={14} color="#ffffff" />
          </TouchableOpacity>
        </View>
      ) : null}

      {/* ───────── GALLERY MODAL ───────── */}
      <Modal
        visible={galleryModalOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setGalleryModalOpen(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.96)' }}>
          {/* Top Bar with Header and Close Button */}
          <View
            style={{
              paddingTop:
                Platform.OS === 'android'
                  ? Math.max(StatusBar.currentHeight ?? 0, 36) + 12
                  : 16,
              paddingHorizontal: 20,
              paddingBottom: 16,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              zIndex: 99999,
              elevation: 25,
            }}
          >
            <View>
              <Text style={{ color: '#ffffff', fontSize: 18, fontWeight: '800' }}>
                Car Gallery
              </Text>
              <Text style={{ color: '#9ca3af', fontSize: 11, fontWeight: '600' }}>
                {selectedCarForSeats?.gallery?.length || 0} Photos available
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => setGalleryModalOpen(false)}
              activeOpacity={0.7}
              hitSlop={{ top: 25, bottom: 25, left: 25, right: 25 }}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: 'rgba(255,255,255,0.25)',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 100000,
                elevation: 30,
              }}
            >
              <Ionicons name="close" size={26} color="#ffffff" />
            </TouchableOpacity>
          </View>

          {/* Carousel */}
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            {selectedCarForSeats?.gallery && selectedCarForSeats.gallery.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ alignItems: 'center', paddingHorizontal: 16 }}
              >
                {selectedCarForSeats.gallery.map(
                  (imgUri: string, idx: number) => (
                    <View key={idx} style={{ marginHorizontal: 8 }}>
                      <Image
                        source={{ uri: imgUri }}
                        style={{
                          width: 310,
                          height: 260,
                          borderRadius: 24,
                          backgroundColor: '#1f2937',
                        }}
                        resizeMode="cover"
                      />
                    </View>
                  ),
                )}
              </ScrollView>
            ) : (
              <View style={{ alignItems: 'center', justifyContent: 'center', height: 260 }}>
                <Feather name="image" size={48} color="#9ca3af" />
                <Text style={{ color: '#9ca3af', fontSize: 13, fontWeight: '700', marginTop: 10 }}>
                  No Image Available
                </Text>
              </View>
            )}
          </View>

          {/* Bottom helper */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setGalleryModalOpen(false)}
            style={{ paddingBottom: 24, alignItems: 'center' }}
          >
            <Text style={{ color: '#9ca3af', fontSize: 12, fontWeight: '600' }}>
              Tap anywhere or close to return
            </Text>
          </TouchableOpacity>
        </SafeAreaView>
      </Modal>

      {/* ───────── CALENDAR MODAL ───────── */}
      <Modal
        visible={calendarVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setCalendarVisible(false)}
      >
        <View className="flex-1 bg-black/50 items-center justify-center px-4">
          <View className="bg-white rounded-3xl p-5 w-full max-w-md shadow-2xl">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-base font-black text-[#1e2530]">
                Select Journey Date
              </Text>
              <TouchableOpacity
                onPress={() => setCalendarVisible(false)}
                className="p-1.5 bg-gray-100 rounded-full"
              >
                <Ionicons name="close" size={16} color="#1e2530" />
              </TouchableOpacity>
            </View>

            <View className="flex-row items-center justify-between bg-[#fffbf7] border border-orange-100 rounded-2xl px-3 py-2.5 mb-3">
              <TouchableOpacity
                disabled={!canPrevMonth}
                onPress={handlePrevMonth}
                className="p-1"
                style={{ opacity: canPrevMonth ? 1 : 0.25 }}
              >
                <Ionicons
                  name="chevron-back"
                  size={18}
                  color={canPrevMonth ? C.primary : '#9ca3af'}
                />
              </TouchableOpacity>
              <Text className="text-xs font-black text-[#1e2530]">
                {MONTHS_SHORT[calMonth]} {calYear}
              </Text>
              <TouchableOpacity
                onPress={handleNextMonth}
                className="p-1"
              >
                <Ionicons name="chevron-forward" size={18} color={C.primary} />
              </TouchableOpacity>
            </View>

            <View className="flex-row justify-between mb-2">
              {DAYS_OF_WEEK.map((d, i) => (
                <View key={i} className="w-[14%] items-center">
                  <Text className="text-[10px] font-bold text-gray-400">
                    {d}
                  </Text>
                </View>
              ))}
            </View>

            <View className="flex-row flex-wrap mb-3">
              {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                <View key={`empty-${i}`} className="w-[14%] h-9" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const day = idx + 1;
                const isPast = isPastDate(calYear, calMonth, day);
                const isSelected =
                  !isPast &&
                  day === selectedDate.day &&
                  calMonth === selectedDate.month &&
                  calYear === selectedDate.year;
                return (
                  <TouchableOpacity
                    key={day}
                    disabled={isPast}
                    onPress={() => handleSelectDate(day)}
                    className={`w-[14%] h-9 items-center justify-center rounded-xl my-0.5 ${isSelected
                      ? 'bg-[#ea580c]'
                      : isPast
                        ? 'bg-transparent opacity-25'
                        : 'bg-transparent'
                      }`}
                  >
                    <Text
                      className={`text-xs ${isSelected
                        ? 'font-black text-white'
                        : isPast
                          ? 'font-medium text-gray-300'
                          : 'font-semibold text-[#1e2530]'
                        }`}
                    >
                      {day}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>

      {/* ───────── WRITE REVIEW MODAL ───────── */}
      <Modal
        visible={rateModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {
          if (!isSubmittingReview) {
            setRateModal(false);
          }
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <View className="flex-1 bg-black/60 items-center justify-center px-4">
            <View className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl">
              <View className="flex-row items-center justify-between mb-4">
                <Text className="text-base font-black text-[#1e2530]">
                  Write a Review
                </Text>
                <TouchableOpacity
                  disabled={isSubmittingReview}
                  onPress={() => {
                    setRateModal(false);
                    setReviewRating(0);
                    setReviewComment('');
                  }}
                  className="p-1.5 bg-gray-100 rounded-full"
                >
                  <Ionicons name="close" size={16} color="#1e2530" />
                </TouchableOpacity>
              </View>

              {/* Star Rating Selector */}
              <View className="items-center py-2 mb-3">
                <Text className="text-xs font-bold text-gray-400 mb-2">
                  Select your rating
                </Text>
                <View className="flex-row items-center justify-center">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <TouchableOpacity
                      key={star}
                      disabled={isSubmittingReview}
                      onPress={() => setReviewRating(star)}
                      activeOpacity={0.7}
                      className="p-1.5"
                    >
                      <Ionicons
                        name={star <= reviewRating ? 'star' : 'star-outline'}
                        size={32}
                        color={star <= reviewRating ? '#f59e0b' : '#d1d5db'}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
                {reviewRating > 0 && (
                  <Text className="text-xs font-black text-[#ea580c] mt-1.5">
                    {getRatingText(reviewRating)} ({reviewRating} / 5)
                  </Text>
                )}
              </View>

              {/* Comment Input */}
              <View className="mb-4">
                <Text className="text-xs font-bold text-gray-500 mb-1.5">
                  Your Experience
                </Text>
                <TextInput
                  value={reviewComment}
                  onChangeText={setReviewComment}
                  placeholder="Write your experience..."
                  placeholderTextColor="#9ca3af"
                  multiline={true}
                  numberOfLines={4}
                  textAlignVertical="top"
                  editable={!isSubmittingReview}
                  className="w-full bg-[#fffbf7] border border-gray-200 rounded-2xl p-3.5 text-xs font-medium text-[#1e2530] min-h-[90px]"
                />
              </View>

              {/* Action Buttons */}
              <View className="flex-row items-center gap-3">
                <TouchableOpacity
                  disabled={isSubmittingReview}
                  onPress={handleReviewSubmit}
                  activeOpacity={0.85}
                  className="flex-1 bg-[#ea580c] py-3.5 rounded-2xl items-center justify-center shadow-md"
                >
                  {isSubmittingReview ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text className="text-xs font-extrabold text-white">
                      Submit Review
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={isSubmittingReview}
                  onPress={() => {
                    setRateModal(false);
                    setReviewRating(0);
                    setReviewComment('');
                  }}
                  activeOpacity={0.8}
                  className="px-5 py-3.5 bg-gray-100 rounded-2xl items-center justify-center"
                >
                  <Text className="text-xs font-bold text-gray-600">
                    Cancel
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ───────── MENU SHEET ───────── */}
      <MenuSheet
        key="menu-sheet"
        visible={menuOpen}
        favCount={0}
        onClose={() => setMenuOpen(false)}
        onSaved={() => {
          setMenuOpen(false);
          if (navigation?.navigate) {
            navigation.navigate('MyTrips');
          } else {
            rootNavigate('MyTrips', undefined);
          }
        }}
        onProfile={() => {
          setMenuOpen(false);
          if (navigation?.navigate) {
            navigation.navigate('MyProfile');
          } else {
            rootNavigate('MyProfile', undefined);
          }
        }}
        onUtility={() => {
          setMenuOpen(false);
          if (navigation?.navigate) {
            navigation.navigate('Utility');
          } else {
            rootNavigate('Utility', undefined);
          }
        }}
        navigation={navigation}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.header },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop:
      Platform.OS === 'android' ? Math.max(StatusBar.currentHeight ?? 0, 36) + 14 : 14,
    paddingBottom: 14,
    backgroundColor: C.header,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center' },
  avatarContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#fed7aa',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  userTextContainer: {
    justifyContent: 'center',
    maxWidth: 200,
  },
  logoBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  brandName: { fontSize: 16, fontWeight: '800', color: C.text },
  brandSub: {
    fontSize: 10.5,
    letterSpacing: 0.6,
    color: C.muted,
    marginTop: 2,
  },
  menuBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchCard: {
    backgroundColor: '#fff',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    gap: 12,
    marginBottom: 20,
    marginTop: 4,
    ...shadow,
  },
  swapAnchor: {
    height: 12,
    position: 'relative',
    zIndex: 10,
  },
  swapBtn: {
    position: 'absolute',
    right: 40,
    top: -11,
    zIndex: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.border,
    elevation: 4,
  },
});

const seatStyles = StyleSheet.create({
  vehicleOuterShell: {
    backgroundColor: '#fffdfa',
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    paddingVertical: 16,
    marginBottom: 16,
    width: '100%',
  },
  vehicleCabinHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
    paddingHorizontal: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  entryDoorBox: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 50,
  },
  entryDoorText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#94a3b8',
    marginTop: 2,
    letterSpacing: 0.5,
  },
  frontIndicatorWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  frontIndicatorBar: {
    width: 50,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#cbd5e1',
    marginBottom: 4,
  },
  frontIndicatorText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 1.5,
  },
  driverCabinBox: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 60,
  },
  steeringCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: '#94a3b8',
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverLabelText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748b',
    marginTop: 3,
  },
  busRowContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  busSeatGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  aisleContainer: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aisleTrackLine: {
    width: 1,
    height: 54,
    borderRightWidth: 1,
    borderColor: '#cbd5e1',
    borderStyle: 'dashed',
  },
  backRowSection: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  backRowDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  backRowDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#e2e8f0',
  },
  backRowBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 1,
    marginHorizontal: 10,
  },
  busBackRowContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 2,
  },
  seatCard: {
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  seatCardNormal: {
    width: 58,
    height: 68,
    paddingVertical: 4,
    paddingHorizontal: 3,
  },
  seatCardCompact: {
    flex: 1,
    minWidth: 44,
    height: 64,
    paddingVertical: 3,
    paddingHorizontal: 2,
  },
  seatPlaceholderNormal: {
    width: 58,
    height: 68,
  },
  seatPlaceholderCompact: {
    flex: 1,
    minWidth: 44,
    height: 64,
  },
  seatCardAvailable: {
    backgroundColor: '#ffffff',
    borderColor: '#86efac',
    shadowColor: '#16a34a',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  seatCardSelected: {
    backgroundColor: '#fff7ed',
    borderColor: '#ea580c',
    shadowColor: '#ea580c',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  seatCardBooked: {
    backgroundColor: '#f3f4f6',
    borderColor: '#e5e7eb',
    opacity: 0.6,
  },
  seatNumberText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#1e2530',
    marginTop: 2,
  },
  seatNumberTextCompact: {
    fontSize: 9.5,
    marginTop: 1,
  },
  seatNumberTextSelected: {
    color: '#c2410c',
  },
  seatNumberTextBooked: {
    color: '#9ca3af',
    textDecorationLine: 'line-through',
  },
  seatFareText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#16a34a',
    marginTop: 1,
  },
  seatFareTextCompact: {
    fontSize: 8.5,
    marginTop: 0.5,
  },
  seatFareTextSelected: {
    color: '#ea580c',
    fontWeight: '900',
  },
  seatFareTextBooked: {
    color: '#9ca3af',
  },
  carBodyContainer: {
    width: '100%',
    paddingHorizontal: 4,
  },
  carFrontRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginVertical: 14,
    paddingHorizontal: 12,
  },
  carFrontSeatWrap: {
    alignItems: 'center',
    width: 76,
  },
  carCenterConsole: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatRowSubtitle: {
    fontSize: 9,
    fontWeight: '800',
    color: '#94a3b8',
    marginBottom: 6,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  carMiddleSection: {
    marginVertical: 10,
    alignItems: 'center',
  },
  carMiddleRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 20,
    marginTop: 6,
  },
  carBackRowSection: {
    marginTop: 14,
    paddingTop: 10,
  },
  carBackRowBench: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#fafaf9',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e7e5e4',
    paddingVertical: 10,
    paddingHorizontal: 8,
    gap: 8,
  },
});