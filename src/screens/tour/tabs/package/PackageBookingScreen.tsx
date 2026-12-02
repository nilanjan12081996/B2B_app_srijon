// @ts-nocheck
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useDispatch, useSelector } from 'react-redux';
import { getVendorAddress, getVendorProfile } from '../../../../slice/authSlice';
import { fetchCities, fetchCountries, fetchStates } from '../../../../slice/locationSlice';
import {
  createPortalLead,
  fetchPackageDetails,
  saveQuotationB2B,
} from '../../../../slice/tourSlice';
import { FILE_PATH } from '../../../../utils/axiosConfig';
import DobCalendarPicker, {
  formatDisplayDate,
  getAgeFromBirthDate,
} from '../../components/DobCalendarPicker';
import { Header } from '../../components/Header';
import { inr } from '../../components/helpers';
import { C, shadow } from '../../components/theme';
import { navigate as rootNavigate } from '../../../../utils/navigationRef';
import { MenuSheet } from '../../sheets/MenuSheet';
import { calculateHotelFamilyRate, parseDayPlanArray } from './packageUtils';

const resolveImageUrl = (thumb?: any, folder?: string): string => {
  if (!thumb) return '';
  let str = '';
  if (typeof thumb === 'string') {
    str = thumb.trim();
  } else if (typeof thumb === 'object') {
    str = thumb.imageName || thumb.image || thumb.url || thumb.file || '';
    if (typeof str !== 'string') return '';
    str = str.trim();
  }
  if (!str || str === 'null' || str === 'undefined' || str === '[]') return '';

  if (str.startsWith('[') || str.startsWith('{')) {
    try {
      const parsed = JSON.parse(str);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return resolveImageUrl(parsed[0], folder);
      } else if (parsed && typeof parsed === 'object') {
        return resolveImageUrl(
          parsed.imageName || parsed.image || parsed.url || parsed.file,
          folder
        );
      }
    } catch (e) {}
  }

  if (str.startsWith('http://') || str.startsWith('https://')) {
    return str;
  }
  let base = FILE_PATH || 'http://10.0.2.2:3001/images/';
  if (!base.endsWith('/')) base += '/';
  if (folder && !str.startsWith(folder + '/')) {
    return `${base}${folder}/${str}`;
  }
  return `${base}${str}`;
};

const parseCustomDate = (dateVal: any): Date | null => {
  if (!dateVal) return null;
  if (dateVal instanceof Date && !isNaN(dateVal.getTime())) return dateVal;
  if (typeof dateVal === 'number') {
    const d = new Date(dateVal);
    return isNaN(d.getTime()) ? null : d;
  }
  if (typeof dateVal !== 'string') return null;
  const str = dateVal.trim();
  if (!str || str === 'Select Date') return null;

  const monthMap: Record<string, number> = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
    january: 0, february: 1, march: 2, april: 3, june: 5,
    july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
  };

  const matchAlpha = str.match(/^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})/);
  if (matchAlpha) {
    const day = parseInt(matchAlpha[1], 10);
    const monthKey = matchAlpha[2].toLowerCase();
    const year = parseInt(matchAlpha[3], 10);
    if (monthMap[monthKey] !== undefined) {
      return new Date(year, monthMap[monthKey], day);
    }
  }

  const matchIso = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (matchIso) {
    return new Date(
      parseInt(matchIso[1], 10),
      parseInt(matchIso[2], 10) - 1,
      parseInt(matchIso[3], 10)
    );
  }

  const matchDmy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (matchDmy) {
    return new Date(
      parseInt(matchDmy[3], 10),
      parseInt(matchDmy[2], 10) - 1,
      parseInt(matchDmy[1], 10)
    );
  }

  const parsed = new Date(str);
  return isNaN(parsed.getTime()) ? null : parsed;
};

const formatDateObj = (d: Date) => {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return {
    dayName: days[d.getDay()],
    date: d.getDate(),
    monthName: months[d.getMonth()],
    year: d.getFullYear(),
  };
};

const stripHtmlToBullets = (html?: string | null) => {
  if (!html) return [];
  const clean = String(html)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/h[1-6]>/gi, '\n\n')
    .replace(/<li>\s*<strong>/gi, '<li>')
    .replace(/<\/strong>\s*<ul>\s*<li>\s*<strong>/gi, '\n- ')
    .replace(/<\/strong>\s*<\/li>\s*<\/ul>/gi, '')
    .replace(/<\/li>\s*<ul>\s*<li>/gi, '\n- ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<li>/gi, '\n• ')
    .replace(/<[^>]+>/g, '')
    .replace(/\r/g, '');

  return clean
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);
};

interface PackageBookingScreenProps {
  navigation: any;
  route: any;
}

export default function PackageBookingScreen({
  navigation,
  route,
}: PackageBookingScreenProps) {
  const dispatch = useDispatch();
  const params = route.params || {};

  const packageId = params.packageId || params.id;
  const passedPackageData = params.packageData || {};
  const passedCustomItinerary = params.customItinerary;
  const passedFinalCost = Number(params.finalTotalCost) || 0;
  const passedRooms = params.rooms || [];
  const checkInParam = params.checkIn;
  const checkOutParam = params.checkOut;

  // Redux state
  const { user, profile } = useSelector((state: any) => state.auth || {});
  const { countries, states, cities } = useSelector(
    (state: any) => state.location || {}
  );
  const {
    itineraryData,
    searchedTransportsList,
    searchedHotelsList,
    searchedActivitiesList,
    transportsList,
    hotelsList,
    activitiesList,
  } = useSelector((state: any) => state.tour || {});

  // Fetch package details if not already loaded or id mismatch
  useEffect(() => {
    if (packageId && (!itineraryData || Number(itineraryData.id) !== Number(packageId))) {
      dispatch(fetchPackageDetails(packageId) as any);
    }
  }, [dispatch, packageId, itineraryData]);

  // Combined package data
  const packageData = useMemo(() => {
    if (itineraryData && Number(itineraryData.id) === Number(packageId)) {
      return { ...passedPackageData, ...itineraryData };
    }
    return passedPackageData;
  }, [itineraryData, packageId, passedPackageData]);

  // Itinerary details (days)
  const localItineraryDetails = useMemo(() => {
    if (passedCustomItinerary && Array.isArray(passedCustomItinerary) && passedCustomItinerary.length > 0) {
      return passedCustomItinerary;
    }
    if (Array.isArray(packageData?.dayDetails) && packageData.dayDetails.length > 0) {
      return packageData.dayDetails;
    }
    return [];
  }, [passedCustomItinerary, packageData?.dayDetails]);

  // Merge dayDetails and custom itinerary into allDays and extract full detail lists
  const itineraryDetails = useMemo(() => {
    if (Array.isArray(itineraryData?.dayDetails) && itineraryData.dayDetails.length > 0) {
      return itineraryData.dayDetails;
    }
    if (Array.isArray(packageData?.dayDetails) && packageData.dayDetails.length > 0) {
      return packageData.dayDetails;
    }
    return [];
  }, [itineraryData?.dayDetails, packageData?.dayDetails]);

  const allDays = useMemo(() => {
    const baseList = itineraryDetails.length > 0 ? itineraryDetails : localItineraryDetails;
    return baseList.map((day: any, idx: number) => {
      const localDay = localItineraryDetails[idx] || {};
      const mergeDetails = (key: string) => {
        const base = day[key] || [];
        const local = localDay[key] || [];
        const baseIds = new Set(base.map((x: any) => String(x.id)));
        const extra = local.filter((x: any) => !baseIds.has(String(x.id)));
        return [...base, ...extra];
      };
      return {
        ...day,
        hotelDetails: mergeDetails('hotelDetails'),
        transportDetails: mergeDetails('transportDetails'),
        activityDetails: mergeDetails('activityDetails'),
        trainDetails: mergeDetails('trainDetails'),
        cruiseDetails: mergeDetails('cruiseDetails'),
        flightDetails: mergeDetails('flightDetails'),
      };
    });
  }, [itineraryDetails, localItineraryDetails]);

  const hotelList = useMemo(() => allDays.flatMap((day: any) => day.hotelDetails || []), [allDays]);
  const transportList = useMemo(() => allDays.flatMap((day: any) => day.transportDetails || []), [allDays]);
  const activityList = useMemo(() => allDays.flatMap((day: any) => day.activityDetails || []), [allDays]);
  const trainList = useMemo(() => allDays.flatMap((day: any) => day.trainDetails || []), [allDays]);
  const cruiseList = useMemo(() => allDays.flatMap((day: any) => day.cruiseDetails || []), [allDays]);
  const flightList = useMemo(() => allDays.flatMap((day: any) => day.flightDetails || []), [allDays]);

  const getTransport = (itemId: any) => {
    let t = transportList.find((x: any) => String(x.id) === String(itemId));
    if (!t && searchedTransportsList?.data) {
      t = searchedTransportsList.data.find((x: any) => String(x.id) === String(itemId));
    }
    if (!t && Array.isArray(searchedTransportsList)) {
      t = searchedTransportsList.find((x: any) => String(x.id) === String(itemId));
    }
    if (!t && Array.isArray(transportsList)) {
      t = transportsList.find((x: any) => String(x.id) === String(itemId));
    }
    return t;
  };

  const getHotel = (itemId: any) => {
    let h = hotelList.find((x: any) => String(x.id) === String(itemId));
    if (!h && searchedHotelsList?.data) {
      h = searchedHotelsList.data.find((x: any) => String(x.id) === String(itemId));
    }
    if (!h && Array.isArray(searchedHotelsList)) {
      h = searchedHotelsList.find((x: any) => String(x.id) === String(itemId));
    }
    if (!h && Array.isArray(hotelsList)) {
      h = hotelsList.find((x: any) => String(x.id) === String(itemId));
    }
    return h;
  };

  const getActivity = (itemId: any) => {
    let a = activityList.find((x: any) => String(x.id) === String(itemId));
    if (!a && searchedActivitiesList?.data) {
      a = searchedActivitiesList.data.find((x: any) => String(x.id) === String(itemId));
    }
    if (!a && Array.isArray(searchedActivitiesList)) {
      a = searchedActivitiesList.find((x: any) => String(x.id) === String(itemId));
    }
    if (!a && Array.isArray(activitiesList)) {
      a = activitiesList.find((x: any) => String(x.id) === String(itemId));
    }
    return a;
  };

  const getTrain = (itemId: any) => trainList.find((x: any) => String(x.id) === String(itemId));
  const getCruise = (itemId: any) => cruiseList.find((x: any) => String(x.id) === String(itemId));
  const getFlight = (itemId: any) => flightList.find((x: any) => String(x.id) === String(itemId));

  // Step state: 1 | 2 | 3
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [menuOpen, setMenuOpen] = useState(false);

  // Modals
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showCancellationModal, setShowCancellationModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [createdLeadId, setCreatedLeadId] = useState<string | number | null>(null);

  // Rooms & Guests calculation
  const rooms = useMemo(() => {
    if (passedRooms && Array.isArray(passedRooms) && passedRooms.length > 0) {
      return passedRooms;
    }
    const defaultGuests = Number(params.guests) || 2;
    return [{ adults: defaultGuests, children: 0, infants: 0, pets: 0 }];
  }, [passedRooms, params.guests]);

  const totalAdults = rooms.reduce((acc, r) => acc + (Number(r.adults) || 0), 0);
  const totalKids = rooms.reduce((acc, r) => acc + (Number(r.children) || 0), 0);
  const totalInfants = rooms.reduce((acc, r) => acc + (Number(r.infants) || 0), 0);
  const totalGuests = totalAdults + totalKids || 2;
  const totalRoomsCount = rooms.length || 1;

  // Dates calculation matching browser logic
  const startDateObj = useMemo(() => {
    const raw = checkInParam || new Date();
    const d = parseCustomDate(raw) || new Date();
    return d;
  }, [checkInParam]);

  const durationNights = Math.max(localItineraryDetails.length - 1, 0);
  const durationDays = localItineraryDetails.length || 1;

  const endDateObj = useMemo(() => {
    if (checkOutParam) {
      const d = parseCustomDate(checkOutParam);
      if (d) return d;
    }
    const end = new Date(startDateObj);
    end.setDate(end.getDate() + durationDays);
    return end;
  }, [checkOutParam, startDateObj, durationDays]);

  const fromDateFormatted = useMemo(() => formatDateObj(startDateObj), [startDateObj]);
  const toDateFormatted = useMemo(() => formatDateObj(endDateObj), [endDateObj]);

  // Price calculations matching ReviewDetails.jsx
  const basePriceForTax = passedFinalCost > 0 ? passedFinalCost : 35800 * totalGuests;
  const totalDiscountAmount = basePriceForTax * 0.1; // 10% Discount
  const priceAfterDiscount = basePriceForTax - totalDiscountAmount;

  const tourStateName = (packageData?.stateName || '').trim().toLowerCase();
  const applicableTaxRate =
    tourStateName === 'west bengal'
      ? packageData?.interStateTaxRate
      : packageData?.intraStateTaxRate;

  const { calculatedTaxAmount, totalPayableWithTax } = useMemo(() => {
    let taxAmt = 0;
    let payable = priceAfterDiscount;
    if (applicableTaxRate !== null && applicableTaxRate !== undefined && applicableTaxRate !== '') {
      const parsedRate = parseFloat(applicableTaxRate);
      if (!isNaN(parsedRate)) {
        taxAmt = (priceAfterDiscount * parsedRate) / 100;
        payable = priceAfterDiscount + taxAmt;
      }
    }
    return { calculatedTaxAmount: taxAmt, totalPayableWithTax: payable };
  }, [applicableTaxRate, priceAfterDiscount]);

  // Travellers list state initialized according to guests count
  const [travellers, setTravellers] = useState<
    Array<{ fname: string; lname: string; gender: string; dob: string; type: 'A' | 'K' }>
  >(() => {
    const list: any[] = [];
    rooms.forEach(r => {
      for (let i = 0; i < (Number(r.adults) || 0); i++) {
        list.push({ fname: '', lname: '', gender: 'Male', dob: '', type: 'A' });
      }
      for (let i = 0; i < (Number(r.children) || 0); i++) {
        list.push({ fname: '', lname: '', gender: 'Male', dob: '', type: 'K' });
      }
    });
    if (list.length === 0) {
      list.push({ fname: '', lname: '', gender: 'Male', dob: '', type: 'A' });
      list.push({ fname: '', lname: '', gender: 'Female', dob: '', type: 'A' });
    }
    return list;
  });

  // Active traveller modal
  const [activeTravellerIndex, setActiveTravellerIndex] = useState<number | null>(null);
  const [travellerForm, setTravellerForm] = useState({
    fname: '',
    lname: '',
    gender: 'Male',
    dob: '',
  });
  const [travellerDobModalVisible, setTravellerDobModalVisible] = useState(false);

  const openTravellerModal = (index: number) => {
    setActiveTravellerIndex(index);
    const existing = travellers[index];
    setTravellerForm({
      fname: existing?.fname || '',
      lname: existing?.lname || '',
      gender: existing?.gender || 'Male',
      dob: existing?.dob || '',
    });
  };

  const saveTraveller = () => {
    if (!travellerForm.fname.trim() || !travellerForm.lname.trim()) {
      Alert.alert('Validation', 'Please enter First Name and Last Name.');
      return;
    }
    if (activeTravellerIndex !== null) {
      setTravellers(prev => {
        const next = [...prev];
        next[activeTravellerIndex] = {
          ...next[activeTravellerIndex],
          fname: travellerForm.fname.trim(),
          lname: travellerForm.lname.trim(),
          gender: travellerForm.gender,
          dob: travellerForm.dob,
        };
        return next;
      });
    }
    setActiveTravellerIndex(null);
  };

  const clearTraveller = (index: number) => {
    setTravellers(prev => {
      const next = [...prev];
      next[index] = {
        ...next[index],
        fname: '',
        lname: '',
        gender: 'Male',
        dob: '',
      };
      return next;
    });
  };

  // =========================================================================
  // STEP 2: CONTACT FORM
  // IMPORTANT USER REQUIREMENT:
  // "contact er je page ta chilo okhane profile theke sb fill kore dicchile ota korbe na
  // user nije nije sb fill korbe. r okhane dob ta calender e hobe."
  // =========================================================================
  const [contactForm, setContactForm] = useState({
    clientName: '',
    dob: '',
    mobile: '',
    email: '',
    country: '',
    countryId: '',
    state: '',
    stateId: '',
    city: '',
    cityId: '',
    pincode: '',
    gstNo: '',
    address: '',
  });

  const [contactErrors, setContactErrors] = useState<Record<string, string>>({});
  const [contactDobModalVisible, setContactDobModalVisible] = useState(false);

  // Dropdown selector modal state
  const [pickerModal, setPickerModal] = useState<{
    visible: boolean;
    type: 'country' | 'state' | 'city';
    title: string;
  }>({ visible: false, type: 'country', title: '' });

  const [pickerSearch, setPickerSearch] = useState('');

  // Initial loads for location
  useEffect(() => {
    dispatch(fetchCountries() as any);
  }, [dispatch]);

  useEffect(() => {
    if (contactForm.countryId) {
      dispatch(fetchStates(contactForm.countryId) as any);
    }
  }, [dispatch, contactForm.countryId]);

  useEffect(() => {
    if (contactForm.stateId) {
      dispatch(fetchCities(contactForm.stateId) as any);
    }
  }, [dispatch, contactForm.stateId]);

  // Step 3 state
  const [isAgreed, setIsAgreed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Navigation handlers
  const handleProceedToContact = () => {
    // Validate that at least the first traveller is filled
    const first = travellers[0];
    if (!first || !first.fname.trim() || !first.lname.trim()) {
      Alert.alert(
        'Traveller Details Required',
        'Please enter details for at least Traveller 1 before proceeding.'
      );
      return;
    }
    setStep(2);
  };

  const handleProceedToReview = () => {
    const errs: Record<string, string> = {};
    if (!contactForm.clientName.trim()) {
      errs.clientName = 'Client Name is required';
    }
    if (!contactForm.mobile.trim()) {
      errs.mobile = 'Mobile Number is required';
    } else if (contactForm.mobile.replace(/\D/g, '').length < 10) {
      errs.mobile = 'Please enter a valid 10-digit mobile number';
    }
    if (!contactForm.email.trim()) {
      errs.email = 'Email Address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactForm.email.trim())) {
      errs.email = 'Please enter a valid email address';
    }
    if (!contactForm.countryId) {
      errs.country = 'Country is required';
    }
    if (!contactForm.stateId) {
      errs.state = 'State is required';
    }
    if (!contactForm.cityId) {
      errs.city = 'City is required';
    }
    if (!contactForm.pincode.trim()) {
      errs.pincode = 'Pin Code is required';
    }
    if (!contactForm.address.trim()) {
      errs.address = 'Address is required';
    }

    setContactErrors(errs);
    if (Object.keys(errs).length > 0) {
      Alert.alert('Required Fields', 'Please complete all required fields marked with *');
      return;
    }
    setStep(3);
  };

  // =========================================================================
  // SUBMISSION LOGIC (Matching ReviewDetails.jsx exactly)
  // =========================================================================
  const handleBookNow = async () => {
    if (!isAgreed) {
      Alert.alert('Agreement Required', 'Please accept the Terms of Service and Cancellation Policy to proceed.');
      return;
    }
    if (user?.isActive === 'pending') {
      Alert.alert('Notice', 'Your account is currently pending approval. You cannot make bookings until verified.');
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Calculate Start & End Date in YYYY-MM-DD
      const sYear = startDateObj.getFullYear();
      const sMonth = String(startDateObj.getMonth() + 1).padStart(2, '0');
      const sDay = String(startDateObj.getDate()).padStart(2, '0');
      const calcStartDate = `${sYear}-${sMonth}-${sDay}`;

      const eYear = endDateObj.getFullYear();
      const eMonth = String(endDateObj.getMonth() + 1).padStart(2, '0');
      const eDay = String(endDateObj.getDate()).padStart(2, '0');
      const calcEndDate = `${eYear}-${eMonth}-${eDay}`;

      // 2. Format Pax Array
      let formattedPaxArr = travellers.map((t, idx) => ({
        firstName: t.fname.trim() === '-' ? '' : t.fname.trim(),
        lastName: t.lname.trim() || '',
        dob: t.dob || '',
        email: '',
        mobile: '',
        gender: t.gender || '',
        relationship: idx === 0 ? 'Self' : '',
        anniversary: '',
        documents: [],
      }));

      if (formattedPaxArr.length === 0) {
        formattedPaxArr = [
          { firstName: '', lastName: '', dob: '', email: '', mobile: '', gender: '', relationship: 'Self', anniversary: '', documents: [] },
        ];
      }

      // 3. Construct itiPaxItems
      const constructedItiPaxItems: any[] = [];
      const tCount = totalAdults + totalKids;

      localItineraryDetails.forEach((day: any, idx: number) => {
        const planArray = parseDayPlanArray(day.plan);

        // Bhutan tour guide fee
        let tourGuidesBhutanTotalCostPerVehicle = 0;
        if (day.plan) {
          tourGuidesBhutanTotalCostPerVehicle = planArray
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
        }

        planArray.forEach((p: any) => {
          const seasonCheck = p.seasonStr
            ? p.seasonStr
            : packageData?.season === 'On-season' || itineraryData?.season === 'On-season'
            ? 'Season'
            : 'OffSeason';
          const type = p.field;
          let itemPrice = 0;
          let itemMealPrice = 0;
          let itemName = p.others && p.others[0] ? p.others[0] : '';
          let itemParticulars: any[] = [];

          if (type === 'hotel') {
            const isAcSelected = String(p.isAC) === 'true' || p.isAC === 'Y';
            const toggle = isAcSelected ? '' : 'Non';
            const mealPlanStr = p.mealPlan || 'EP';

            const h = getHotel(p.id);
            if (h) {
              itemName = h.hotelName || itemName;
              const minRoomRent =
                Number(h?.['minRoomRent' + seasonCheck + toggle + 'AC']) || 0;
              const roomConfig = {
                maxAdult: Number(h?.maxAdult) || 2,
                maxChild: Number(h?.maxChild) || 1,
                maxInfant: Number(h?.maxInfant) || 1,
                minRoomRent: minRoomRent,
                minExtraBed:
                  Number(h?.['minExtraBed' + seasonCheck + toggle + 'AC']) || 0,
                minChildCharge:
                  Number(h?.['minChildCharge' + seasonCheck + toggle + 'AC']) || 0,
                minInfantCharge:
                  Number(h?.['minInfantCharge' + seasonCheck + toggle + 'AC']) || 0,
              };
              itemPrice = calculateHotelFamilyRate(
                totalAdults,
                totalKids,
                totalInfants,
                roomConfig
              );

              let baseMealPrice = 0;
              if (mealPlanStr === 'AP') {
                baseMealPrice =
                  Number(h?.minBreakfastCharge || 0) +
                  Number(h?.minLunchCharge || 0) +
                  Number(h?.minDinnerCharge || 0);
              } else if (mealPlanStr === 'MAP') {
                baseMealPrice =
                  Number(h?.minBreakfastCharge || 0) +
                  (Number(h?.minLunchCharge || 0) +
                    Number(h?.minDinnerCharge || 0)) /
                    2;
              } else if (mealPlanStr === 'CP') {
                baseMealPrice = Number(h?.minBreakfastCharge || 0);
              }
              itemMealPrice = baseMealPrice * tCount;

              itemParticulars = [
                h?.['minRoomRent' + seasonCheck + toggle + 'AC'],
                h?.['minChildCharge' + seasonCheck + toggle + 'AC'] || 0,
                h?.['minInfantCharge' + seasonCheck + toggle + 'AC'] || 0,
                h?.['minExtraBed' + seasonCheck + toggle + 'AC'],
                h?.maxAdult || 2,
                h?.maxChild || 1,
                h?.maxInfant || 1,
                h?.minBreakfastCharge,
                h?.minLunchCharge,
                h?.minDinnerCharge,
                mealPlanStr,
              ];
            } else {
              itemName = p.hotelName || itemName;
              itemParticulars = [
                p['minRoomRent' + seasonCheck + toggle + 'AC'],
                p['minChildCharge' + seasonCheck + toggle + 'AC'] || 0,
                p['minInfantCharge' + seasonCheck + toggle + 'AC'] || 0,
                p['minExtraBed' + seasonCheck + toggle + 'AC'],
                p.maxAdult || 2,
                p.maxChild || 1,
                p.maxInfant || 1,
                p.minBreakfastCharge,
                p.minLunchCharge,
                p.minDinnerCharge,
                mealPlanStr,
              ];
            }
          } else if (type === 'transport') {
            const isAcSelected = String(p.isAC) === 'true' || p.isAC === 'Y';
            const toggle = isAcSelected ? '' : 'Non';

            const t = getTransport(p.id);
            if (t) {
              itemName = t.transportName || itemName;
              const basePrice = Number(
                t?.['price' + seasonCheck + toggle + 'AC'] || 0
              );
              let totalQty = 1;
              const guideFeeCalc = tourGuidesBhutanTotalCostPerVehicle
                ? tourGuidesBhutanTotalCostPerVehicle *
                  (Math.floor(tCount / 12) + Number(!!(tCount % 12)))
                : 0;

              if (t?.chargeType === 'vehicle') {
                const seats = Number(t?.noOfseat) || 4;
                totalQty =
                  Math.floor(tCount / seats) + Number(!!(tCount % seats));
                itemPrice = basePrice * totalQty + guideFeeCalc;
              } else {
                totalQty = tCount;
                itemPrice = basePrice * totalQty + guideFeeCalc;
              }

              itemParticulars = [
                t?.['price' + seasonCheck + toggle + 'AC'],
                t?.chargeType,
                t?.noOfseat,
                guideFeeCalc,
              ];
            } else {
              itemName = p.transportName || itemName;
              const basePrice = Number(
                p['price' + seasonCheck + toggle + 'AC'] || 0
              );
              let totalQty = 1;
              const guideFeeCalc = tourGuidesBhutanTotalCostPerVehicle
                ? tourGuidesBhutanTotalCostPerVehicle *
                  (Math.floor(tCount / 12) + Number(!!(tCount % 12)))
                : 0;

              if (p.chargeType === 'vehicle') {
                const seats = Number(p.noOfseat) || 4;
                totalQty =
                  Math.floor(tCount / seats) + Number(!!(tCount % seats));
                itemPrice = basePrice * totalQty + guideFeeCalc;
              } else {
                totalQty = tCount;
                itemPrice = basePrice * totalQty + guideFeeCalc;
              }

              itemParticulars = [
                p['price' + seasonCheck + toggle + 'AC'],
                p.chargeType,
                p.noOfseat,
                guideFeeCalc,
              ];
            }
          } else if (type === 'activity') {
            const a = getActivity(p.id);
            if (a) {
              itemName = a.activityName || itemName;
              itemPrice =
                Number(a?.adultFee || 0) * totalAdults +
                Number(a?.kidFee || 0) * totalKids +
                Number(a?.infantFee || 0) * totalInfants;
              itemParticulars = [a?.adultFee, a?.kidFee, a?.infantFee];
            } else {
              itemName = p.activityName || itemName;
              itemPrice =
                Number(p.adultFee || 0) * totalAdults +
                Number(p.kidFee || 0) * totalKids +
                Number(p.infantFee || 0) * totalInfants;
              itemParticulars = [p.adultFee, p.kidFee, p.infantFee];
            }
          } else if (type === 'train') {
            const tr = getTrain(p.id);
            if (tr) {
              itemName = tr.trainNo || itemName;
              const seatType = p.seatType || '3A';
              const basePrice = Number(tr[`price${seatType}`] || 0);
              itemPrice = basePrice * tCount;
              itemParticulars = [basePrice];
            } else {
              itemName = p.trainNo || itemName;
              const seatType = p.seatType || '3A';
              const basePrice = Number(p[`price${seatType}`] || 0);
              itemPrice = basePrice * tCount;
              itemParticulars = [basePrice];
            }
          } else if (type === 'cruise') {
            const cr = getCruise(p.id);
            if (cr) {
              itemName = cr.cruiseNo || itemName;
              const basePrice = Number(cr.price || 0);
              itemPrice = basePrice * tCount;
              itemParticulars = [basePrice];
            } else {
              itemName = p.cruiseNo || itemName;
              const basePrice = Number(p.price || 0);
              itemPrice = basePrice * tCount;
              itemParticulars = [basePrice];
            }
          } else if (type === 'flight') {
            const fl = getFlight(p.id);
            if (fl) {
              itemName = fl.flightName || itemName;
              const basePrice = Number(fl.price || 0);
              itemPrice = basePrice * tCount;
              itemParticulars = [basePrice];
            } else {
              itemName = p.flightName || itemName;
              const basePrice = Number(p.price || 0);
              itemPrice = basePrice * tCount;
              itemParticulars = [basePrice];
            }
          }

          constructedItiPaxItems.push({
            day: idx + 1,
            id: p.id,
            type: p.field,
            particulars: itemParticulars,
            name: itemName,
            city: day.toCityName || day.destination || '',
            price: itemPrice,
            mealPrice: itemMealPrice,
          });
        });
      });

      // 4. Construct Lead Payload
      const leadPayload = {
        enquiryType: { enquiryType: user?.vType || 'TA' },
        itineraryCode: packageData?.itineraryCode || 'SST',
        dayDetails: localItineraryDetails,
        bookingDetails: {
          destination: packageData?.cityId || contactForm.cityId || '',
          travelType: 'Free Independent Traveler ( FIT)',
          dayRange: localItineraryDetails.length.toString(),
          startDate: calcStartDate,
          endDate: calcEndDate,
          itineraryId: packageData?.id || packageId || '',
          leadSource: 'B2B Portal',
          budget: basePriceForTax?.toString() || '0',
          budgetFor: 'Total',
          itineraryCloneId: '',
          billingDetails: {
            name: contactForm.clientName || '',
            dob: contactForm.dob || '',
            mobile: contactForm.mobile || '',
            email: contactForm.email || '',
            address: contactForm.address || '',
            countryId: contactForm.countryId || '',
            stateId: contactForm.stateId || '',
            cityId: contactForm.cityId || '',
            pincode: contactForm.pincode || '',
            gstNo: contactForm.gstNo || '',
          },
        },
        paxDetails: {
          paxArr: formattedPaxArr,
        },
        requirements: {
          itinerary: {
            show: true,
            itineraryArr: [
              {
                adultCount: totalAdults.toString(),
                kidCount: totalKids,
                infantCount: totalInfants,
              },
            ],
          },
          flight: { show: false, flightArr: [{ isForItinerary: false, fromId: '', toId: '', date: '', preferrences: [{ seating: 'W' }], flight: {} }] },
          train: { show: false, trainArr: [{ isForItinerary: false, fromId: '', toId: '', date: '', preferrences: [{ seating: 'L', class: 'SL' }], train: {} }] },
          hotel: { show: false, hotelArr: [{ isForItinerary: false, cityId: '', dayRange: '', startDate: '', endDate: '', adultCount: 0, kidCount: 0, infantCount: 0, preferrences: [{ mealPlan: 'EP' }], hotel: {}, room: [] }] },
          car: { show: false, carArr: [{ isForItinerary: false, cityId: '', fromDate: '', toDate: '', departure: '', destination: '', noOfSeats: '', guideFee: 0, preferrences: [{}], transport: {}, seats: [], cars: [] }] },
          activity: { show: false, activityArr: [{ isForItinerary: false, cityId: '', fromDate: '', toDate: '', adult: 0, kid: 0, infant: 0, activity: {} }] },
        },
        savedRates: {
          itiTotal: basePriceForTax || 0,
          ratesTotal: 0,
          roomRates: [],
          carRates: [],
          flightRates: [{ order: 0, flightRate: 0 }],
          trainRates: [{ order: 0, trainRate: 0 }],
        },
        itiPaxItems: constructedItiPaxItems,
        status: 'ACT',
      };

      console.log('Dispatching createPortalLead...');
      const res = await dispatch(createPortalLead(leadPayload) as any).unwrap();
      const returnedLeadId = res?.leadId || res?.data?.leadId || res?.data?.id || res?.id || 'SUBMITTED';
      const returnedItineraryCloneId = res?.itineraryId || res?.data?.itineraryId || '';

      // 5. Construct & Dispatch Quotation Payload
      const taxRate = parseFloat(applicableTaxRate) || 0;
      const cgstPer = taxRate / 2;
      const sgstPer = taxRate / 2;
      const taxAmt = calculatedTaxAmount || 0;
      const cgstAmt = taxAmt / 2;
      const sgstAmt = taxAmt / 2;

      const quotationPayload = {
        pType: 'SQ',
        leadId: returnedLeadId,
        proposalId: null,
        serviceName: packageData?.tourName || 'Tour Package',
        pPrice: basePriceForTax || 0,
        pQty: 1,
        pPax: JSON.stringify({
          adultCount: totalAdults,
          kidCount: totalKids,
          infantCount: totalInfants,
        }),
        pTStartDate: calcStartDate,
        pTEndDate: calcEndDate,
        start_date: calcStartDate,
        end_date: calcEndDate,
        pCGSTPer: cgstPer,
        pCGSTAmt: cgstAmt,
        pSGSTPer: sgstPer,
        pSGSTAmt: sgstAmt,
        pTaxPer: taxRate,
        pTaxAmt: taxAmt,
        pDiscount: totalDiscountAmount || 0,
        pEstAmt: totalPayableWithTax || 0,
        pRemarks: 'Initial Booking Quotation',
        pTitle: `${packageData?.tourName || 'B2B Package'} - Initial Quote`,
        clientName: contactForm.clientName || '',
        clientMob: contactForm.mobile || '',
        clientEmail: contactForm.email || '',
        itineraryCloneId: returnedItineraryCloneId || '',
        totalJSON: constructedItiPaxItems,
      };

      try {
        await dispatch(saveQuotationB2B(quotationPayload) as any).unwrap();
      } catch (qErr) {
        console.warn('Quotation save warning:', qErr);
      }

      setCreatedLeadId(returnedLeadId);
      setShowSuccessModal(true);
    } catch (err: any) {
      Alert.alert(
        'Booking Error',
        err?.message || err || 'Failed to submit tour package booking. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered dropdown options for Step 2
  const pickerOptions = useMemo(() => {
    const q = (pickerSearch || '').trim().toLowerCase();
    if (pickerModal.type === 'country') {
      const list =
        countries?.map((c: any) => ({
          label: c?.countryname || c?.name || '',
          value: String(c?.id || ''),
        })) || [];
      return q ? list.filter((i: any) => String(i?.label || '').toLowerCase().includes(q)) : list;
    }
    if (pickerModal.type === 'state') {
      const list =
        states?.map((s: any) => ({
          label: s?.stateName || s?.name || '',
          value: String(s?.id || ''),
        })) || [];
      return q ? list.filter((i: any) => String(i?.label || '').toLowerCase().includes(q)) : list;
    }
    if (pickerModal.type === 'city') {
      const list =
        cities?.map((c: any) => ({
          label: c?.cityName || c?.name || '',
          value: String(c?.id || ''),
        })) || [];
      return q ? list.filter((i: any) => String(i?.label || '').toLowerCase().includes(q)) : list;
    }
    return [];
  }, [pickerModal.type, pickerSearch, countries, states, cities]);

  const thumbUrl = resolveImageUrl(packageData?.thumbnail, 'tours');

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />

      {/* Reusable Header showing logged-in user profile, pic & ID */}
      <Header onMenuPress={() => setMenuOpen(true)} />

      {/* Booking Sub-header Bar with Step Navigation */}
      <View style={styles.navBar}>
        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.roundNavBtn}
          onPress={() => {
            if (step === 3) setStep(2);
            else if (step === 2) setStep(1);
            else navigation.goBack();
          }}
        >
          <Ionicons name="arrow-back" size={18} color="#fff" />
        </TouchableOpacity>

        {step < 3 && (
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.roundNavBtn}
            onPress={() => {
              if (step === 1) handleProceedToContact();
              else if (step === 2) handleProceedToReview();
            }}
          >
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </TouchableOpacity>
        )}
      </View>

      {/* Page Title & Step indicators */}
      <View style={styles.titleWrap}>
        <Text style={styles.pageTitle}>Tour Package Booking</Text>
        <View style={styles.titleUnderline} />
        <View style={styles.stepIndicatorRow}>
          <View style={[styles.stepDot, step >= 1 && styles.stepDotActive]}>
            <Text style={[styles.stepDotText, step >= 1 && styles.stepDotTextActive]}>1</Text>
          </View>
          <View style={[styles.stepLine, step >= 2 && styles.stepLineActive]} />
          <View style={[styles.stepDot, step >= 2 && styles.stepDotActive]}>
            <Text style={[styles.stepDotText, step >= 2 && styles.stepDotTextActive]}>2</Text>
          </View>
          <View style={[styles.stepLine, step >= 3 && styles.stepLineActive]} />
          <View style={[styles.stepDot, step >= 3 && styles.stepDotActive]}>
            <Text style={[styles.stepDotText, step >= 3 && styles.stepDotTextActive]}>3</Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ============================================================ */}
          {/* STEP 1: PACKAGE SUMMARY, HIGHLIGHTS & TRAVELLERS */}
          {/* ============================================================ */}
          {step === 1 && (
            <View>
              {/* Card 1: PACKAGE SUMMARY & DATES */}
              <View style={styles.card}>
                <Text style={styles.sectionBadge}>PACKAGE DETAILS</Text>
                <View style={styles.stayHeaderRow}>
                  {thumbUrl ? (
                    <Image
                      source={{ uri: thumbUrl }}
                      style={styles.stayThumb}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.stayThumbPlaceholder}>
                      <MaterialCommunityIcons name="image-off" size={20} color="#bbb" />
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.hotelTitle} numberOfLines={2}>
                      {packageData?.tourName || 'Package Tour'}
                    </Text>
                    <View style={styles.starRow}>
                      {[1, 2, 3, 4].map(s => (
                        <Ionicons key={s} name="star" size={13} color="#F59E0B" />
                      ))}
                    </View>
                  </View>
                </View>

                {packageData?.highlightsCSV ? (
                  <Text style={styles.addressText} numberOfLines={2}>
                    {packageData.highlightsCSV}
                  </Text>
                ) : null}

                {/* Dates & Duration Row */}
                <View style={styles.datesRow}>
                  <View style={styles.dateCol}>
                    <Text style={styles.dateLabel}>FROM</Text>
                    <Text style={styles.dateVal}>
                      {fromDateFormatted.date} {fromDateFormatted.monthName} {fromDateFormatted.year}
                    </Text>
                    <Text style={styles.timeVal}>{fromDateFormatted.dayName} · 2:30 PM</Text>
                  </View>

                  <View style={styles.durationBadgeWrap}>
                    <Text style={styles.durationBadgeText}>
                      {durationNights} NIGHT / {durationDays} DAYS
                    </Text>
                  </View>

                  <View style={styles.dateCol}>
                    <Text style={styles.dateLabel}>TILL</Text>
                    <Text style={styles.dateVal}>
                      {toDateFormatted.date} {toDateFormatted.monthName} {toDateFormatted.year}
                    </Text>
                    <Text style={styles.timeVal}>{toDateFormatted.dayName} · 11:30 AM</Text>
                  </View>
                </View>

                {/* Guest Summary */}
                <Text style={styles.staySummaryText}>
                  {totalAdults} Adults · {totalKids} Kids{totalInfants > 0 ? ` · ${totalInfants} Infants` : ''} · {totalRoomsCount} Room{totalRoomsCount > 1 ? 's' : ''}
                </Text>
              </View>

              {/* Card 2: PACKAGE HIGHLIGHTS (Day-by-Day Plan) */}
              <View style={styles.card}>
                <Text style={styles.sectionBadge}>PACKAGE HIGHLIGHTS</Text>
                <View style={{ marginTop: 8, gap: 8 }}>
                  {localItineraryDetails.map((dayItem: any, idx: number) => (
                    <View key={idx} style={styles.highlightRow}>
                      <View style={styles.dayBadge}>
                        <Text style={styles.dayBadgeText}>DAY {idx + 1}</Text>
                      </View>
                      <Text style={styles.highlightText} numberOfLines={2}>
                        {dayItem.title || dayItem.dayTitle || `Day ${idx + 1} Itinerary & Sightseeing`}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Card 3: TRAVELLERS DETAILS */}
              <View style={styles.card}>
                <View style={styles.travellerHeadRow}>
                  <Text style={styles.sectionBadge}>
                    {travellers.length} TRAVELLERS DETAILS
                  </Text>
                  <Text style={styles.travellerCountSubtitle}>
                    {totalAdults} Adults, {totalKids} Children
                  </Text>
                </View>
                <Text style={styles.addTravellerTitle}>Add your travellers</Text>

                {travellers.map((t, idx) => (
                  <View key={idx} style={{ marginTop: 10 }}>
                    {t.fname || t.lname ? (
                      <View style={styles.filledTravellerCard}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.travellerName}>
                            {t.fname} {t.lname}
                          </Text>
                          <Text style={styles.travellerMeta}>
                            {t.gender} · {t.type === 'A' ? 'Adult' : 'Child'}
                          </Text>
                          {t.dob ? (
                            <Text style={styles.travellerMeta}>
                              D.O.B: {formatDisplayDate(t.dob)} (Age: {getAgeFromBirthDate(t.dob)})
                            </Text>
                          ) : (
                            <Text style={styles.travellerMetaMuted}>
                              {t.type === 'A'
                                ? 'Adult (Above 12 years)'
                                : 'Child (Above 5 years)'}
                            </Text>
                          )}
                        </View>
                        <View style={styles.travellerActions}>
                          <TouchableOpacity
                            onPress={() => openTravellerModal(idx)}
                            style={{ marginRight: 14 }}
                          >
                            <Text style={styles.editText}>Edit</Text>
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => clearTraveller(idx)}>
                            <Text style={styles.removeText}>Remove</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ) : (
                      <TouchableOpacity
                        activeOpacity={0.85}
                        style={styles.addTravellerBtn}
                        onPress={() => openTravellerModal(idx)}
                      >
                        <Text style={styles.addTravellerBtnText}>+ Add Traveller</Text>
                        <Text style={styles.travellerBadgeText}>
                          Traveller {idx + 1} ({t.type === 'A' ? 'Adult' : 'Child'})
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* ============================================================ */}
          {/* STEP 2: CONTACT DETAILS (Starts EMPTY, user manually fills!) */}
          {/* ============================================================ */}
          {step === 2 && (
            <View style={styles.card}>
              <Text style={styles.sectionBadge}>PLEASE ENTER CONTACT DETAILS</Text>

              {/* Client Name */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>
                  Client Name <Text style={styles.reqStar}>*</Text>
                </Text>
                <View
                  style={[
                    styles.inputBox,
                    contactErrors.clientName ? styles.inputError : null,
                  ]}
                >
                  <Feather name="user" size={16} color="#f97316" style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="Client Name"
                    placeholderTextColor="#9ca3af"
                    value={contactForm.clientName}
                    onChangeText={v => setContactForm(p => ({ ...p, clientName: v }))}
                  />
                </View>
                {contactErrors.clientName && (
                  <Text style={styles.errText}>{contactErrors.clientName}</Text>
                )}
              </View>

              {/* Date of Birth (With Calendar Picker) */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>Date of Birth</Text>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.pickerBox}
                  onPress={() => setContactDobModalVisible(true)}
                >
                  <Feather
                    name="calendar"
                    size={16}
                    color="#f97316"
                    style={styles.inputIcon}
                  />
                  <Text style={styles.pickerValText}>
                    {contactForm.dob
                      ? formatDisplayDate(contactForm.dob)
                      : 'Select Date of Birth'}
                  </Text>
                  <Feather name="calendar" size={16} color="#9ca3af" />
                </TouchableOpacity>
              </View>

              {/* Mobile Number */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>
                  Mobile Number <Text style={styles.reqStar}>*</Text>
                </Text>
                <View
                  style={[
                    styles.inputBox,
                    contactErrors.mobile ? styles.inputError : null,
                  ]}
                >
                  <Feather name="phone" size={16} color="#f97316" style={styles.inputIcon} />
                  <Text style={styles.countryCodePrefix}>+91</Text>
                  <View style={styles.vDivider} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="Mobile Number"
                    placeholderTextColor="#9ca3af"
                    keyboardType="phone-pad"
                    maxLength={10}
                    value={contactForm.mobile}
                    onChangeText={v => setContactForm(p => ({ ...p, mobile: v }))}
                  />
                </View>
                {contactErrors.mobile && (
                  <Text style={styles.errText}>{contactErrors.mobile}</Text>
                )}
              </View>

              {/* Email */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>
                  Email <Text style={styles.reqStar}>*</Text>
                </Text>
                <View
                  style={[
                    styles.inputBox,
                    contactErrors.email ? styles.inputError : null,
                  ]}
                >
                  <Feather name="mail" size={16} color="#f97316" style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="Email Address"
                    placeholderTextColor="#9ca3af"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={contactForm.email}
                    onChangeText={v => setContactForm(p => ({ ...p, email: v }))}
                  />
                </View>
                {contactErrors.email && (
                  <Text style={styles.errText}>{contactErrors.email}</Text>
                )}
              </View>

              {/* Country Picker */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>
                  Country <Text style={styles.reqStar}>*</Text>
                </Text>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={[
                    styles.pickerBox,
                    contactErrors.country ? styles.inputError : null,
                  ]}
                  onPress={() => {
                    setPickerSearch('');
                    setPickerModal({
                      visible: true,
                      type: 'country',
                      title: 'Select Country',
                    });
                  }}
                >
                  <Ionicons
                    name="globe-outline"
                    size={16}
                    color="#f97316"
                    style={styles.inputIcon}
                  />
                  <Text
                    style={[
                      styles.pickerValText,
                      !contactForm.country ? { color: '#9ca3af' } : null,
                    ]}
                  >
                    {contactForm.country || 'Select Country'}
                  </Text>
                  <Feather name="chevron-down" size={16} color="#9ca3af" />
                </TouchableOpacity>
                {contactErrors.country && (
                  <Text style={styles.errText}>{contactErrors.country}</Text>
                )}
              </View>

              {/* State Picker */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>
                  State <Text style={styles.reqStar}>*</Text>
                </Text>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={[
                    styles.pickerBox,
                    contactErrors.state ? styles.inputError : null,
                  ]}
                  onPress={() => {
                    if (!contactForm.countryId) {
                      Alert.alert('Notice', 'Please select a Country first.');
                      return;
                    }
                    setPickerSearch('');
                    setPickerModal({
                      visible: true,
                      type: 'state',
                      title: 'Select State',
                    });
                  }}
                >
                  <Ionicons
                    name="location-outline"
                    size={16}
                    color="#f97316"
                    style={styles.inputIcon}
                  />
                  <Text
                    style={[
                      styles.pickerValText,
                      !contactForm.state ? { color: '#9ca3af' } : null,
                    ]}
                  >
                    {contactForm.state || 'Select State'}
                  </Text>
                  <Feather name="chevron-down" size={16} color="#9ca3af" />
                </TouchableOpacity>
                {contactErrors.state && (
                  <Text style={styles.errText}>{contactErrors.state}</Text>
                )}
              </View>

              {/* City Picker */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>
                  City <Text style={styles.reqStar}>*</Text>
                </Text>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={[
                    styles.pickerBox,
                    contactErrors.city ? styles.inputError : null,
                  ]}
                  onPress={() => {
                    if (!contactForm.stateId) {
                      Alert.alert('Notice', 'Please select a State first.');
                      return;
                    }
                    setPickerSearch('');
                    setPickerModal({
                      visible: true,
                      type: 'city',
                      title: 'Select City',
                    });
                  }}
                >
                  <Ionicons
                    name="business-outline"
                    size={16}
                    color="#f97316"
                    style={styles.inputIcon}
                  />
                  <Text
                    style={[
                      styles.pickerValText,
                      !contactForm.city ? { color: '#9ca3af' } : null,
                    ]}
                  >
                    {contactForm.city || 'Select City'}
                  </Text>
                  <Feather name="chevron-down" size={16} color="#9ca3af" />
                </TouchableOpacity>
                {contactErrors.city && (
                  <Text style={styles.errText}>{contactErrors.city}</Text>
                )}
              </View>

              {/* Pin Code */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>
                  Pin Code <Text style={styles.reqStar}>*</Text>
                </Text>
                <View
                  style={[
                    styles.inputBox,
                    contactErrors.pincode ? styles.inputError : null,
                  ]}
                >
                  <Feather name="hash" size={16} color="#f97316" style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="Pin Code"
                    placeholderTextColor="#9ca3af"
                    keyboardType="number-pad"
                    value={contactForm.pincode}
                    onChangeText={v => setContactForm(p => ({ ...p, pincode: v }))}
                  />
                </View>
                {contactErrors.pincode && (
                  <Text style={styles.errText}>{contactErrors.pincode}</Text>
                )}
              </View>

              {/* GST No */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>GST NO. (Optional)</Text>
                <View style={styles.inputBox}>
                  <Feather name="hash" size={16} color="#f97316" style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="Enter GST Number (Optional)"
                    placeholderTextColor="#9ca3af"
                    autoCapitalize="characters"
                    value={contactForm.gstNo}
                    onChangeText={v => setContactForm(p => ({ ...p, gstNo: v }))}
                  />
                </View>
              </View>

              {/* Address */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>
                  Address <Text style={styles.reqStar}>*</Text>
                </Text>
                <View
                  style={[
                    styles.inputBox,
                    { height: 80, alignItems: 'flex-start', paddingTop: 8 },
                    contactErrors.address ? styles.inputError : null,
                  ]}
                >
                  <Ionicons
                    name="location-outline"
                    size={16}
                    color="#f97316"
                    style={[styles.inputIcon, { marginTop: 2 }]}
                  />
                  <TextInput
                    style={[styles.textInput, { height: 64, textAlignVertical: 'top' }]}
                    placeholder="Full Address"
                    placeholderTextColor="#9ca3af"
                    multiline
                    value={contactForm.address}
                    onChangeText={v => setContactForm(p => ({ ...p, address: v }))}
                  />
                </View>
                {contactErrors.address && (
                  <Text style={styles.errText}>{contactErrors.address}</Text>
                )}
              </View>
            </View>
          )}

          {/* ============================================================ */}
          {/* STEP 3: PRICE BREAKUP, COUPONS & BOOKING REVIEW */}
          {/* ============================================================ */}
          {step === 3 && (
            <View>
              {/* Card 1: PRICE BREAKUP */}
              <View style={styles.card}>
                <Text style={styles.sectionBadge}>PRICE BREAKUP</Text>
                <Text style={styles.hotelTitle}>
                  {packageData?.tourName || 'Package Tour'}
                </Text>
                <Text style={styles.priceSubHead}>
                  {durationNights} Nights · {durationDays} Days · {totalGuests} Guests
                </Text>

                {/* Base price */}
                <View style={styles.priceRow}>
                  <View>
                    <Text style={styles.priceItemLabel}>Package Cost</Text>
                    <Text style={styles.priceItemSub}>Base Price</Text>
                  </View>
                  <Text style={styles.priceItemVal}>
                    ₹ {basePriceForTax.toFixed(2)}
                  </Text>
                </View>

                {/* Discount */}
                <View style={styles.priceRow}>
                  <Text style={styles.discountLabel}>Total Discount (10%)</Text>
                  <Text style={styles.discountVal}>
                    - ₹ {totalDiscountAmount.toFixed(2)}
                  </Text>
                </View>

                {/* Price after discount */}
                <View style={styles.priceRow}>
                  <Text style={styles.priceItemLabel}>Price after Discount</Text>
                  <Text style={styles.priceItemVal}>
                    ₹ {priceAfterDiscount.toFixed(2)}
                  </Text>
                </View>

                {/* Tax */}
                <View style={styles.priceRow}>
                  <View>
                    <Text style={styles.priceItemLabel}>Tax</Text>
                    {applicableTaxRate ? (
                      <Text style={styles.priceItemSub}>
                        {tourStateName === 'west bengal' ? 'Inter-state' : 'Intra-state'}{' '}
                        ({applicableTaxRate}%)
                      </Text>
                    ) : null}
                  </View>
                  {calculatedTaxAmount > 0 ? (
                    <Text style={styles.priceItemVal}>
                      ₹ {calculatedTaxAmount.toFixed(2)}
                    </Text>
                  ) : (
                    <Text style={styles.taxLaterPill}>Calculated at billing</Text>
                  )}
                </View>

                <View style={styles.hDivider} />

                {/* Total Payable */}
                <View style={styles.priceRow}>
                  <Text style={styles.grandTotalLabel}>Total Amount to be paid</Text>
                  <Text style={styles.grandTotalVal}>
                    ₹ {totalPayableWithTax.toFixed(2)}
                  </Text>
                </View>
              </View>

              {/* Card 2: COUPON CODES */}
              <View style={styles.card}>
                <Text style={styles.sectionBadge}>COUPON CODES</Text>
                <Text style={styles.couponSub}>
                  No coupon codes applicable for this property.
                </Text>
                <View style={styles.giftCardBanner}>
                  <Text style={styles.giftCardBannerText}>
                    SST Gift Cards can be applied at payment step
                  </Text>
                </View>
                <View style={styles.couponInputRow}>
                  <TextInput
                    style={styles.couponInput}
                    placeholder="Have a Coupon Code?"
                    placeholderTextColor="#9ca3af"
                  />
                  <TouchableOpacity activeOpacity={0.8} style={styles.couponArrowBtn}>
                    <Ionicons name="arrow-forward" size={16} color="#E05A1B" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Card 3: IMPORTANT INFORMATION */}
              <View style={styles.card}>
                <Text style={styles.sectionBadge}>IMPORTANT INFORMATION</Text>
                <View style={styles.bulletList}>
                  <Text style={styles.bulletItem}>
                    • Restaurant services are non-operational.
                  </Text>
                  <Text style={styles.bulletItem}>
                    • Primary Guest should be at least 18 years of age.
                  </Text>
                  <Text style={styles.bulletItem}>
                    • Passport, Aadhaar, Driving License and Govt. ID are accepted as ID
                    proof(s).
                  </Text>
                  <Text style={styles.bulletItem}>• Pets are not allowed.</Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setShowTermsModal(true)}
                  style={{ marginTop: 8 }}
                >
                  <Text style={styles.viewMoreText}>View Policies & More Details</Text>
                </TouchableOpacity>
              </View>

              {/* Agreement Checkbox */}
              <View style={styles.termsAgreementBox}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.checkboxTouch}
                  onPress={() => setIsAgreed(!isAgreed)}
                >
                  <View
                    style={[
                      styles.checkbox,
                      isAgreed && styles.checkboxActive,
                    ]}
                  >
                    {isAgreed && (
                      <Ionicons name="checkmark" size={13} color="#fff" />
                    )}
                  </View>
                  <Text style={styles.termsText}>
                    By proceeding, I agree to SrijonTrip's Terms of Service and Cancellation Policy.
                  </Text>
                </TouchableOpacity>

                <View style={styles.termsLinksRow}>
                  <TouchableOpacity onPress={() => setShowTermsModal(true)}>
                    <Text style={styles.termLink}>Terms of Service</Text>
                  </TouchableOpacity>
                  <Text style={styles.termDivider}>·</Text>
                  <TouchableOpacity onPress={() => setShowCancellationModal(true)}>
                    <Text style={styles.termLink}>Cancellation Policy</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Pending Approval Warning */}
              {user?.isActive === 'pending' && (
                <View style={styles.pendingCard}>
                  <Text style={styles.pendingTitle}>Account pending approval</Text>
                  <Text style={styles.pendingDesc}>
                    Your account is currently pending approval. You cannot make bookings until
                    verified.
                  </Text>
                </View>
              )}
            </View>
          )}

          <View style={{ height: 100 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom Sticky Action Button */}
      <View style={styles.bottomBar}>
        {step === 1 && (
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.primaryActionBtn}
            onPress={handleProceedToContact}
          >
            <Text style={styles.primaryActionBtnText}>
              Continue to Contact Details →
            </Text>
          </TouchableOpacity>
        )}

        {step === 2 && (
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.primaryActionBtn}
            onPress={handleProceedToReview}
          >
            <Text style={styles.primaryActionBtnText}>
              Continue to Booking Review →
            </Text>
          </TouchableOpacity>
        )}

        {step === 3 && (
          <TouchableOpacity
            activeOpacity={0.85}
            disabled={!isAgreed || user?.isActive === 'pending' || isSubmitting}
            style={[
              styles.primaryActionBtn,
              (!isAgreed || user?.isActive === 'pending' || isSubmitting) &&
                styles.disabledBtn,
            ]}
            onPress={handleBookNow}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.primaryActionBtnText}>BOOK NOW</Text>
            )}
          </TouchableOpacity>
        )}
      </View>

      {/* ============================================================ */}
      {/* MODAL: ADD / EDIT TRAVELLER */}
      {/* ============================================================ */}
      <Modal
        visible={activeTravellerIndex !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveTravellerIndex(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>
                {travellers[activeTravellerIndex ?? 0]?.fname
                  ? `Edit Traveller ${(activeTravellerIndex ?? 0) + 1}`
                  : `Add Traveller ${(activeTravellerIndex ?? 0) + 1}`}
              </Text>
              <TouchableOpacity onPress={() => setActiveTravellerIndex(null)}>
                <Ionicons name="close" size={22} color="#666" />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.modalInput}
              placeholder="First Name *"
              placeholderTextColor="#9ca3af"
              value={travellerForm.fname}
              onChangeText={v => setTravellerForm(p => ({ ...p, fname: v }))}
            />

            <TextInput
              style={styles.modalInput}
              placeholder="Last Name *"
              placeholderTextColor="#9ca3af"
              value={travellerForm.lname}
              onChangeText={v => setTravellerForm(p => ({ ...p, lname: v }))}
            />

            {/* Gender Selection */}
            <View style={styles.genderRow}>
              {['Male', 'Female'].map(g => (
                <TouchableOpacity
                  key={g}
                  activeOpacity={0.8}
                  style={[
                    styles.genderPill,
                    travellerForm.gender === g && styles.genderPillActive,
                  ]}
                  onPress={() => setTravellerForm(p => ({ ...p, gender: g }))}
                >
                  <Text
                    style={[
                      styles.genderPillText,
                      travellerForm.gender === g && styles.genderPillTextActive,
                    ]}
                  >
                    {g}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Date of Birth Picker Button */}
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.dobBtn}
              onPress={() => setTravellerDobModalVisible(true)}
            >
              <Feather name="calendar" size={16} color="#ea580c" />
              <Text style={styles.dobBtnText}>
                {travellerForm.dob
                  ? `D.O.B: ${formatDisplayDate(travellerForm.dob)} (${getAgeFromBirthDate(travellerForm.dob)} yrs)`
                  : 'Select Date of Birth'}
              </Text>
              <Feather name="chevron-down" size={16} color="#9ca3af" />
            </TouchableOpacity>

            <View style={styles.modalActionsRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setActiveTravellerIndex(null)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={saveTraveller}>
                <Text style={styles.modalSaveText}>Save Traveller</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Traveller DOB Calendar Modal */}
      <DobCalendarPicker
        visible={travellerDobModalVisible}
        value={travellerForm.dob}
        onSelect={d => setTravellerForm(p => ({ ...p, dob: d }))}
        onClose={() => setTravellerDobModalVisible(false)}
        title="Select Traveller D.O.B"
      />

      {/* Contact DOB Calendar Modal */}
      <DobCalendarPicker
        visible={contactDobModalVisible}
        value={contactForm.dob}
        onSelect={d => setContactForm(p => ({ ...p, dob: d }))}
        onClose={() => setContactDobModalVisible(false)}
        title="Select Client Date of Birth"
      />

      {/* ============================================================ */}
      {/* MODAL: LOCATION PICKER (Country / State / City) */}
      {/* ============================================================ */}
      <Modal
        visible={pickerModal.visible}
        transparent
        animationType="slide"
        onRequestClose={() =>
          setPickerModal(p => ({ ...p, visible: false }))
        }
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '80%' }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>{pickerModal.title}</Text>
              <TouchableOpacity
                onPress={() =>
                  setPickerModal(p => ({ ...p, visible: false }))
                }
              >
                <Ionicons name="close" size={22} color="#666" />
              </TouchableOpacity>
            </View>

            {/* Search filter input */}
            <View style={styles.searchBarBox}>
              <Feather name="search" size={16} color="#9ca3af" />
              <TextInput
                style={styles.searchBarInput}
                placeholder="Search..."
                placeholderTextColor="#9ca3af"
                value={pickerSearch}
                onChangeText={setPickerSearch}
              />
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {pickerOptions.length === 0 ? (
                <Text style={styles.emptyPickerText}>No options found</Text>
              ) : (
                pickerOptions.map((item: any) => (
                  <TouchableOpacity
                    key={item.value}
                    activeOpacity={0.7}
                    style={styles.pickerItemRow}
                    onPress={() => {
                      if (pickerModal.type === 'country') {
                        setContactForm(p => ({
                          ...p,
                          country: item.label,
                          countryId: item.value,
                          state: '',
                          stateId: '',
                          city: '',
                          cityId: '',
                        }));
                      } else if (pickerModal.type === 'state') {
                        setContactForm(p => ({
                          ...p,
                          state: item.label,
                          stateId: item.value,
                          city: '',
                          cityId: '',
                        }));
                      } else if (pickerModal.type === 'city') {
                        setContactForm(p => ({
                          ...p,
                          city: item.label,
                          cityId: item.value,
                        }));
                      }
                      setPickerModal(p => ({ ...p, visible: false }));
                    }}
                  >
                    <Text style={styles.pickerItemText}>{item.label}</Text>
                    <Ionicons name="chevron-forward" size={16} color="#ccc" />
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ============================================================ */}
      {/* MODAL: TERMS OF SERVICE */}
      {/* ============================================================ */}
      <Modal
        visible={showTermsModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowTermsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '85%' }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Terms, Conditions & Policies</Text>
              <TouchableOpacity onPress={() => setShowTermsModal(false)}>
                <Ionicons name="close" size={22} color="#666" />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={true} style={{ marginTop: 8 }}>
              {stripHtmlToBullets(packageData?.moreDetails).map((l, i) => (
                <Text key={i} style={styles.legalBodyText}>
                  • {l}
                </Text>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ============================================================ */}
      {/* MODAL: CANCELLATION POLICY */}
      {/* ============================================================ */}
      <Modal
        visible={showCancellationModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCancellationModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '85%' }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Cancellation Policy</Text>
              <TouchableOpacity onPress={() => setShowCancellationModal(false)}>
                <Ionicons name="close" size={22} color="#666" />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={true} style={{ marginTop: 8 }}>
              {stripHtmlToBullets(packageData?.moreDetails).map((l, i) => (
                <Text key={i} style={styles.legalBodyText}>
                  • {l}
                </Text>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ============================================================ */}
      {/* MODAL: BOOKING SUCCESS */}
      {/* ============================================================ */}
      <Modal
        visible={showSuccessModal}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setShowSuccessModal(false);
          navigation.navigate('Home');
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.successModalCard}>
            <View style={styles.successIconCircle}>
              <Ionicons name="checkmark-sharp" size={38} color="#fff" />
            </View>
            <Text style={styles.successTitle}>Booking Lead & Quotation Created!</Text>
            <Text style={styles.successSub}>
              Your tour package booking request has been submitted successfully.
            </Text>

            <View style={styles.successInfoBox}>
              <View style={styles.successRow}>
                <Text style={styles.successLabel}>Lead ID:</Text>
                <Text style={styles.successVal}>#{createdLeadId}</Text>
              </View>
              <View style={styles.successRow}>
                <Text style={styles.successLabel}>Client Name:</Text>
                <Text style={styles.successVal}>{contactForm.clientName}</Text>
              </View>
              <View style={styles.successRow}>
                <Text style={styles.successLabel}>Package:</Text>
                <Text style={styles.successVal}>{packageData?.tourName || 'Package Tour'}</Text>
              </View>
              <View style={styles.successRow}>
                <Text style={styles.successLabel}>Total Amount:</Text>
                <Text style={[styles.successVal, { color: '#E05A1B', fontWeight: '800' }]}>
                  ₹ {totalPayableWithTax.toFixed(2)}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.successDoneBtn}
              onPress={() => {
                setShowSuccessModal(false);
                navigation.navigate('Home');
              }}
            >
              <Text style={styles.successDoneBtnText}>Return to Home</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <MenuSheet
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
  safe: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FAF7F2',
  },
  roundNavBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E05A1B',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  titleWrap: {
    paddingHorizontal: 18,
    paddingBottom: 10,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1E293B',
    letterSpacing: -0.3,
  },
  titleUnderline: {
    width: 44,
    height: 3,
    backgroundColor: '#E05A1B',
    marginTop: 4,
    borderRadius: 2,
  },
  stepIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: {
    backgroundColor: '#ea580c',
  },
  stepDotText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
  },
  stepDotTextActive: {
    color: '#fff',
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: '#e2e8f0',
    marginHorizontal: 8,
  },
  stepLineActive: {
    backgroundColor: '#ea580c',
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 4,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#F0ECE4',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  sectionBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#9A3412',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  stayHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stayThumb: {
    width: 64,
    height: 64,
    borderRadius: 10,
    backgroundColor: '#eee',
  },
  stayThumbPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hotelTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    lineHeight: 22,
  },
  starRow: {
    flexDirection: 'row',
    marginTop: 4,
    gap: 2,
  },
  addressText: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 8,
    lineHeight: 17,
  },
  datesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF7F2',
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
  },
  dateCol: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 0.5,
  },
  dateVal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 2,
  },
  timeVal: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  durationBadgeWrap: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#ffedd5',
    marginHorizontal: 6,
  },
  durationBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#c2410c',
    textAlign: 'center',
  },
  staySummaryText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#475569',
    marginTop: 12,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 10,
  },
  dayBadge: {
    backgroundColor: '#ea580c',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  dayBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#fff',
  },
  highlightText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '500',
    color: '#1e293b',
  },
  travellerHeadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  travellerCountSubtitle: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
  },
  addTravellerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 4,
  },
  filledTravellerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FBF9F5',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EFEAE1',
  },
  travellerName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  travellerMeta: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  travellerMetaMuted: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
    fontStyle: 'italic',
  },
  travellerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  editText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#E05A1B',
  },
  removeText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#dc2626',
  },
  addTravellerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FFEDD5',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  addTravellerBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#EA580C',
  },
  travellerBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#C2410C',
  },
  inputGroup: {
    marginTop: 14,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
  },
  reqStar: {
    color: '#E05A1B',
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: '#F8FAFC',
    height: 46,
  },
  inputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 13,
    color: '#1E293B',
    padding: 0,
  },
  countryCodePrefix: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginRight: 8,
  },
  vDivider: {
    width: 1,
    height: 20,
    backgroundColor: '#CBD5E1',
    marginRight: 10,
  },
  pickerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: '#F8FAFC',
    height: 46,
  },
  pickerValText: {
    flex: 1,
    fontSize: 13,
    color: '#1E293B',
    fontWeight: '500',
  },
  errText: {
    fontSize: 11,
    color: '#EF4444',
    marginTop: 4,
    marginLeft: 2,
  },
  priceSubHead: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
    marginBottom: 14,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  priceItemLabel: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  priceItemSub: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 1,
  },
  priceItemVal: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1E293B',
  },
  discountLabel: {
    fontSize: 13,
    color: '#16a34a',
    fontWeight: '600',
  },
  discountVal: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#16a34a',
  },
  taxLaterPill: {
    fontSize: 11,
    fontWeight: '600',
    color: '#EA580C',
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  hDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 10,
  },
  grandTotalLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  grandTotalVal: {
    fontSize: 18,
    fontWeight: '800',
    color: '#E05A1B',
  },
  couponSub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
    marginBottom: 10,
  },
  giftCardBanner: {
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  giftCardBannerText: {
    fontSize: 11.5,
    color: '#92400E',
    fontWeight: '600',
  },
  couponInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  couponInput: {
    flex: 1,
    height: 42,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 12.5,
    color: '#1E293B',
    backgroundColor: '#F8FAFC',
  },
  couponArrowBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bulletList: {
    gap: 6,
    marginTop: 4,
  },
  bulletItem: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
  },
  viewMoreText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
  },
  termsAgreementBox: {
    backgroundColor: '#FFF7ED',
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#FFEDD5',
  },
  checkboxTouch: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxActive: {
    backgroundColor: '#E05A1B',
    borderColor: '#E05A1B',
  },
  termsText: {
    flex: 1,
    fontSize: 12,
    color: '#334155',
    lineHeight: 17,
  },
  termsLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingLeft: 28,
  },
  termLink: {
    fontSize: 12,
    fontWeight: '700',
    color: '#E05A1B',
    textDecorationLine: 'underline',
  },
  termDivider: {
    fontSize: 12,
    color: '#94a3b8',
  },
  pendingCard: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FEE2E2',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  pendingTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#DC2626',
  },
  pendingDesc: {
    fontSize: 11.5,
    color: '#B91C1C',
    marginTop: 2,
    lineHeight: 16,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FAF7F2',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0ECE4',
  },
  primaryActionBtn: {
    backgroundColor: '#E05A1B',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#E05A1B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryActionBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.3,
  },
  disabledBtn: {
    backgroundColor: '#94A3B8',
    shadowOpacity: 0,
    elevation: 0,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 12,
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 13,
    color: '#1E293B',
    backgroundColor: '#F8FAFC',
    marginBottom: 10,
  },
  genderRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  genderPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  genderPillActive: {
    backgroundColor: '#ea580c',
  },
  genderPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  genderPillTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
  dobBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    backgroundColor: '#F8FAFC',
    marginBottom: 14,
  },
  dobBtnText: {
    flex: 1,
    fontSize: 13,
    color: '#1E293B',
    marginLeft: 8,
    fontWeight: '500',
  },
  modalActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 6,
  },
  modalCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  modalSaveBtn: {
    backgroundColor: '#ea580c',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  modalSaveText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#fff',
  },
  searchBarBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
    marginBottom: 12,
  },
  searchBarInput: {
    flex: 1,
    fontSize: 13,
    color: '#1E293B',
    marginLeft: 8,
    padding: 0,
  },
  emptyPickerText: {
    fontSize: 13,
    color: '#94a3b8',
    textAlign: 'center',
    paddingVertical: 20,
  },
  pickerItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  pickerItemText: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#1E293B',
  },
  legalBodyText: {
    fontSize: 12.5,
    color: '#475569',
    lineHeight: 19,
    marginBottom: 6,
  },
  successModalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
  },
  successIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  successSub: {
    fontSize: 12.5,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  successInfoBox: {
    width: '100%',
    backgroundColor: '#FAF7F2',
    borderRadius: 14,
    padding: 14,
    marginVertical: 18,
    borderWidth: 1,
    borderColor: '#F0ECE4',
    gap: 8,
  },
  successRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  successLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
  },
  successVal: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1E293B',
    maxWidth: '65%',
    textAlign: 'right',
  },
  successDoneBtn: {
    width: '100%',
    backgroundColor: '#E05A1B',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successDoneBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#fff',
  },
});
