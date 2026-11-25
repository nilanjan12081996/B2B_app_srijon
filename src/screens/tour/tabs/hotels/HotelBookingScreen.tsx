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
import { submitServiceLead } from '../../../../slice/tourSlice';
import { FILE_PATH } from '../../../../utils/axiosConfig';
import { Header } from '../../components/Header';
import { inr } from '../../components/helpers';
import { C, shadow } from '../../components/theme';
import { MenuSheet } from '../../sheets/MenuSheet';
import DobCalendarPicker, { formatDisplayDate } from '../../components/DobCalendarPicker';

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
    } catch (e) {
      // not json
    }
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

  // 1. Try matching "13 Nov, 2026" or "13 Nov 2026" or "13 November 2026"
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

  // 2. Try native Date constructor (e.g. ISO string "2026-11-13T00:00:00.000Z")
  const nativeParsed = new Date(str);
  if (!isNaN(nativeParsed.getTime())) {
    return nativeParsed;
  }

  // 3. Try matching "YYYY-MM-DD"
  const matchIso = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (matchIso) {
    return new Date(
      parseInt(matchIso[1], 10),
      parseInt(matchIso[2], 10) - 1,
      parseInt(matchIso[3], 10)
    );
  }

  // 4. Try matching "DD-MM-YYYY" or "DD/MM/YYYY"
  const matchDmy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (matchDmy) {
    return new Date(
      parseInt(matchDmy[3], 10),
      parseInt(matchDmy[2], 10) - 1,
      parseInt(matchDmy[1], 10)
    );
  }

  return null;
};

const renderHtmlContent = (raw: string) => {
  if (!raw || typeof raw !== 'string') return null;

  // 1. Decode HTML entities
  let clean = raw
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&#39;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');

  // 2. Check if string contains HTML tags
  if (!/<[a-z][\s\S]*>/i.test(clean)) {
    return <Text style={styles.legalBodyText}>{clean}</Text>;
  }

  // 3. Pre-process HTML tags into clean line breaks and bullet markers
  clean = clean
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/h[1-6]>/gi, '\n\n')
    .replace(/<li>\s*<strong>/gi, '<li>')
    .replace(/<\/strong>\s*<ul>\s*<li>\s*<strong>/gi, '\n- ')
    .replace(/<\/strong>\s*<\/li>\s*<\/ul>/gi, '')
    .replace(/<\/li>\s*<ul>\s*<li>/gi, '\n- ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<li>/gi, '\n• ')
    .replace(/<[^>]+>/g, '') // strip all other HTML tags
    .replace(/\r/g, '');

  const lines = clean
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);

  return (
    <View style={styles.policyListWrap}>
      {lines.map((line, idx) => {
        const isSub = line.startsWith('-');
        const isBullet = line.startsWith('•') || isSub;
        const cleanText = isBullet ? line.replace(/^[•\-]\s*/, '').trim() : line;

        return (
          <View
            key={idx}
            style={[
              styles.policyItemRow,
              isSub && styles.policySubItemRow,
            ]}
          >
            {isBullet && (
              <View
                style={[
                  styles.policyBulletDot,
                  isSub && styles.policySubBulletDot,
                ]}
              />
            )}
            <Text
              style={[
                styles.legalBodyText,
                isBullet && !isSub && styles.policyMainBulletText,
                isSub && styles.policySubBulletText,
              ]}
            >
              {cleanText}
            </Text>
          </View>
        );
      })}
    </View>
  );
};

interface HotelBookingScreenProps {
  navigation: any;
  route: any;
}

export default function HotelBookingScreen({
  navigation,
  route,
}: HotelBookingScreenProps) {
  const dispatch = useDispatch();
  const params = route.params || {};

  const serviceType = params.serviceType || 'Hotel';
  const hotelId = params.hotelId || params.id;
  const hotelName = params.hotelName || params.name || 'Selected Property';
  const address = params.address || '';
  const roomData = params.roomData || {};
  const planName = params.planName || 'Room Only';
  const basePrice = Number(params.basePrice) || 0;
  const hotelGstData = params.hotelGstData || {};
  const passedRooms = params.passedRooms || [];
  const cityId = params.cityId || '';
  const hotelData = params.hotelData || {};
  const dateIn = params.dateIn || 'Select Date';
  const dateOut = params.dateOut || 'Select Date';

  // Redux Auth & Location state
  const { user, address: userAddress } = useSelector((state: any) => state.auth);
  const { countries, states, cities } = useSelector((state: any) => state.location);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [menuOpen, setMenuOpen] = useState(false);

  // Policy & Terms content from hotelData
  const policiesHtml =
    hotelData?.policiesAndTerms?.find((p: any) => p.type === 'Policy')?.content ||
    'Standard cancellation policy applies. In case of cancellation within 48 hours of check-in, 1 night tariff will be charged. Non-refundable bookings cannot be refunded.';
  const termsHtml =
    hotelData?.policiesAndTerms?.find((p: any) => p.type === 'Terms')?.content ||
    'Guests must provide valid photo ID upon check-in. Primary guest must be at least 18 years of age. Property rules and regulations must be respected at all times.';

  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showCancellationModal, setShowCancellationModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [createdLeadId, setCreatedLeadId] = useState<string | number | null>(null);

  // Room & Guest count calculation
  const [rooms, setRooms] = useState(() => {
    if (passedRooms && passedRooms.length > 0) return passedRooms;
    return [{ adults: 2, children: 0, infants: 0, pets: 0, childAge: null }];
  });

  const totalRoomsCount = rooms.length;
  const totalAdultsCount = rooms.reduce(
    (acc: number, curr: any) => acc + (Number(curr.adults) || 0),
    0
  );
  const totalChildrenCount = rooms.reduce(
    (acc: number, curr: any) => acc + (Number(curr.children) || 0),
    0
  );
  const totalInfantsCount = rooms.reduce(
    (acc: number, curr: any) => acc + (Number(curr.infants) || 0),
    0
  );
  const totalGuests = totalAdultsCount + totalChildrenCount || 2;

  // Nights calculation matching browser logic
  const totalNights = useMemo(() => {
    const rawIn = params.checkInRaw || params.checkIn || dateIn;
    const rawOut = params.checkOutRaw || params.checkOut || dateOut;

    const d1 = parseCustomDate(rawIn);
    const d2 = parseCustomDate(rawOut);

    if (d1 && d2) {
      const diffTime = Math.abs(d2.getTime() - d1.getTime());
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays > 0) return diffDays;
    }
    return 1;
  }, [params.checkInRaw, params.checkIn, dateIn, params.checkOutRaw, params.checkOut, dateOut]);

  // Price calculations matching browser logic
  const perRoomPerNightPrice = basePrice > 0 ? basePrice / (totalRoomsCount || 1) : 1500;
  const totalBasePrice = perRoomPerNightPrice * totalRoomsCount * totalNights;
  const hasValidGst =
    hotelGstData?.intraStateTaxRate || hotelGstData?.interStateTaxRate;
  const gstRate = hasValidGst ? Number(hasValidGst) : 0;
  const totalTaxes = (totalBasePrice * gstRate) / 100;
  const grandTotal = totalBasePrice + totalTaxes;

  // Travellers list state
  const [travellers, setTravellers] = useState<
    Array<{ fname: string; lname: string; gender: string; dob: string }>
  >(() =>
    Array.from({ length: totalGuests }, () => ({
      fname: '',
      lname: '',
      gender: '',
      dob: '',
    }))
  );

  // Active traveller modal
  const [activeTravellerIndex, setActiveTravellerIndex] = useState<number | null>(null);
  const [travellerForm, setTravellerForm] = useState({
    fname: '',
    lname: '',
    gender: 'Male',
    dob: '',
  });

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
        next[activeTravellerIndex] = { ...travellerForm };
        return next;
      });
    }
    setActiveTravellerIndex(null);
  };

  const clearTraveller = (index: number) => {
    setTravellers(prev => {
      const next = [...prev];
      next[index] = { fname: '', lname: '', gender: '', dob: '' };
      return next;
    });
  };

  // Step 2: Contact Form State - Starts empty, user fills manually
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

  // Step 3: Terms agreement & submission
  const [isAgreed, setIsAgreed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Dropdown selector modal state
  const [pickerModal, setPickerModal] = useState<{
    visible: boolean;
    type: 'country' | 'state' | 'city';
    title: string;
  }>({ visible: false, type: 'country', title: '' });

  const [pickerSearch, setPickerSearch] = useState('');

  // Initial loads
  useEffect(() => {
    dispatch(fetchCountries() as any);
    if (!user) dispatch(getVendorProfile() as any);
    if (!userAddress) dispatch(getVendorAddress() as any);
  }, [dispatch, user, userAddress]);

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

  // Image helpers
  const roomImgUrl = useMemo(() => {
    if (roomData?.roomImage) {
      const resolved = resolveImageUrl(roomData.roomImage, 'hotelRoom');
      if (resolved) return resolved;
    }
    if (hotelData?.mainImg) {
      const resolved = resolveImageUrl(hotelData.mainImg, 'hotel');
      if (resolved) return resolved;
    }
    if (hotelData?.image) {
      const resolved = resolveImageUrl(hotelData.image, 'hotel');
      if (resolved) return resolved;
    }
    return '';
  }, [roomData, hotelData]);

  // Step 1 -> Step 2 Validation
  const handleProceedToContact = () => {
    setStep(2);
  };

  // Step 2 -> Step 3 Validation
  const handleProceedToReview = () => {
    const errs: Record<string, string> = {};
    if (!contactForm.clientName.trim()) errs.clientName = 'Client Name is required';
    if (!contactForm.mobile.trim()) errs.mobile = 'Mobile Number is required';
    if (!contactForm.email.trim()) errs.email = 'Email Address is required';
    if (!contactForm.countryId && !contactForm.country.trim()) errs.country = 'Country is required';
    if (!contactForm.stateId && !contactForm.state.trim()) errs.state = 'State is required';
    if (!contactForm.address.trim()) errs.address = 'Address is required';
    if (!contactForm.pincode.trim()) errs.pincode = 'Pincode is required';
    if (!contactForm.cityId && !contactForm.city.trim()) errs.city = 'City is required';

    if (Object.keys(errs).length > 0) {
      setContactErrors(errs);
      Alert.alert('Required Fields', 'Please fill in all mandatory contact details.');
      return;
    }
    setContactErrors({});
    setStep(3);
  };

  // Final Book Now Submission
  const handleBookNow = async () => {
    if (!isAgreed) {
      Alert.alert('Agreement', 'Please agree to the Terms of Service and Cancellation Policy.');
      return;
    }
    if (user?.isActive === 'pending') {
      Alert.alert('Notice', 'Your account is currently pending approval. You cannot make bookings until verified.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        serviceType: serviceType || 'Hotel',
        enquiryType: { enquiryType: 'TA' },
        bookingDetails: {
          destination: cityId || contactForm.cityId || '',
          travelType: 'Free Independent Traveler ( FIT)',
          startDate: dateIn,
          endDate: dateOut,
          leadSource: 'B2B Portal',
          budget: grandTotal?.toString() || '0',
          budgetFor: 'Total',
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
          paxArr: travellers,
        },
        requirements: {
          itinerary: { show: false, itineraryArr: [] },
          flight: { show: false, flightArr: [] },
          train: { show: false, trainArr: [] },
          hotel: {
            show: true,
            hotelArr: [
              {
                isForItinerary: false,
                cityId: cityId || contactForm.cityId || '',
                startDate: dateIn,
                endDate: dateOut,
                adultCount: totalAdultsCount,
                kidCount: totalChildrenCount,
                infantCount: totalInfantsCount,
                preferrences: [{ mealPlan: planName || 'EP' }],
                hotel: { hotelName: hotelName, id: hotelId },
                room: rooms,
              },
            ],
          },
          car: { show: false, carArr: [] },
          activity: { show: false, activityArr: [] },
        },
        savedRates: {
          itiTotal: grandTotal || 0,
          ratesTotal: totalBasePrice || 0,
          roomRates: [
            {
              price: perRoomPerNightPrice,
              rooms: totalRoomsCount,
              nights: totalNights,
              tax: totalTaxes,
            },
          ],
          carRates: [],
          flightRates: [],
          trainRates: [],
        },
        status: 'ACT',
      };

      const result = await dispatch(submitServiceLead(payload) as any).unwrap();
      const leadId = result?.leadId || result?.resData?.id || 'SUBMITTED';
      setCreatedLeadId(leadId);
      setShowSuccessModal(true);
    } catch (err: any) {
      Alert.alert('Booking Error', err || 'Something went wrong while submitting booking details.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered dropdown options
  const pickerOptions = useMemo(() => {
    const q = (pickerSearch || '').trim().toLowerCase();
    if (pickerModal.type === 'country') {
      const list = countries?.map((c: any) => ({
        label: c?.countryname || c?.name || '',
        value: String(c?.id || ''),
      })) || [];
      return q ? list.filter((i: any) => String(i?.label || '').toLowerCase().includes(q)) : list;
    }
    if (pickerModal.type === 'state') {
      const list = states?.map((s: any) => ({
        label: s?.stateName || s?.name || '',
        value: String(s?.id || ''),
      })) || [];
      return q ? list.filter((i: any) => String(i?.label || '').toLowerCase().includes(q)) : list;
    }
    if (pickerModal.type === 'city') {
      const list = cities?.map((c: any) => ({
        label: c?.cityName || c?.name || '',
        value: String(c?.id || ''),
      })) || [];
      return q ? list.filter((i: any) => String(i?.label || '').toLowerCase().includes(q)) : list;
    }
    return [];
  }, [pickerModal.type, pickerSearch, countries, states, cities]);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />

      {/* Top Main Header */}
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

      {/* Page Title */}
      <View style={styles.titleWrap}>
        <Text style={styles.pageTitle}>{serviceType} Booking</Text>
        <View style={styles.titleUnderline} />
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
          {/* STEP 1: STAY, ROOM & TRAVELLERS DETAILS */}
          {/* ============================================================ */}
          {step === 1 && (
            <View>
              {/* Card 1: YOUR STAY */}
              <View style={styles.card}>
                <Text style={styles.sectionBadge}>YOUR STAY</Text>
                <View style={styles.stayHeaderRow}>
                  {roomImgUrl ? (
                    <Image
                      source={{ uri: roomImgUrl }}
                      style={styles.stayThumb}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.stayThumbPlaceholder}>
                      <MaterialCommunityIcons name="image-off" size={20} color="#bbb" />
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.hotelTitle} numberOfLines={1}>
                      {hotelName}
                    </Text>
                    <View style={styles.starRow}>
                      {[1, 2, 3, 4].map(s => (
                        <Ionicons key={s} name="star" size={13} color="#F59E0B" />
                      ))}
                    </View>
                  </View>
                </View>

                {address ? (
                  <Text style={styles.addressText} numberOfLines={2}>
                    {address}
                  </Text>
                ) : null}

                {/* Check In / Out Dates */}
                <View style={styles.datesRow}>
                  <View style={styles.dateCol}>
                    <Text style={styles.dateLabel}>CHECK IN</Text>
                    <Text style={styles.dateVal}>{dateIn}</Text>
                    <Text style={styles.timeVal}>2:00 PM</Text>
                  </View>
                  <View style={styles.dateCol}>
                    <Text style={styles.dateLabel}>CHECK OUT</Text>
                    <Text style={styles.dateVal}>{dateOut}</Text>
                    <Text style={styles.timeVal}>11:00 AM</Text>
                  </View>
                </View>

                {/* Night · Guests · Room pill */}
                <Text style={styles.staySummaryText}>
                  {totalNights} Night{totalNights > 1 ? 's' : ''} · {totalGuests} Guests ·{' '}
                  {totalRoomsCount} Room{totalRoomsCount > 1 ? 's' : ''}
                </Text>

                {dateIn === dateOut && dateIn !== 'Select Date' && (
                  <View style={styles.sameDateNotice}>
                    <Text style={styles.sameDateNoticeText}>
                      Both dates are shown as {dateIn}. Please confirm the dates for this{' '}
                      {totalNights}-night stay.
                    </Text>
                  </View>
                )}
              </View>

              {/* Card 2: ROOM DETAILS */}
              <View style={styles.card}>
                <Text style={styles.sectionBadge}>ROOM DETAILS</Text>
                <Text style={styles.roomNameText}>
                  {roomData?.hRoomName ||
                    (roomData?.roomType && String(roomData.roomType).trim().length > 2
                      ? roomData.roomType
                      : null) ||
                    (roomData?.hRoomDesc && String(roomData.hRoomDesc).trim().length > 2
                      ? roomData.hRoomDesc
                      : null) ||
                    roomData?.roomType ||
                    'Selected Room'}
                </Text>

                <Text style={styles.roomDescText}>
                  {roomData?.roomDescription &&
                  String(roomData.roomDescription).trim().length > 3
                    ? String(roomData.roomDescription).trim()
                    : roomData?.hRoomDesc &&
                      String(roomData.hRoomDesc).trim().length > 3
                    ? String(roomData.hRoomDesc).trim()
                    : 'A cozy and comfortable room featuring essential modern amenities for a convenient and relaxing experience.'}
                </Text>

                <Text style={styles.roomSubInfo}>
                  {totalGuests} Guests ·{' '}
                  {roomData?.bedType || roomData?.hBedType || 'Twin beds'}
                </Text>

                <View style={styles.benefitRow}>
                  <Ionicons name="checkmark-outline" size={16} color="#16A34A" />
                  <Text style={styles.benefitText}>{planName || 'Room Only'}</Text>
                </View>
                <View style={styles.benefitRow}>
                  <Ionicons name="checkmark-outline" size={16} color="#16A34A" />
                  <Text style={styles.benefitText}>Non-Refundable Booking</Text>
                </View>

                <Text style={styles.refundNotice}>
                  Refund is not applicable for this booking.
                </Text>

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setShowCancellationModal(true)}
                  style={{ marginTop: 6 }}
                >
                  <Text style={styles.policyLink}>Cancellation policy details</Text>
                </TouchableOpacity>
              </View>

              {/* Card 3: TRAVELLERS DETAILS */}
              <View style={styles.card}>
                <Text style={styles.sectionBadge}>
                  {totalGuests} TRAVELLERS DETAILS
                </Text>
                <Text style={styles.addTravellerTitle}>Add your travellers</Text>

                {travellers.map((t, idx) => (
                  <View key={idx} style={{ marginTop: 10 }}>
                    {t.fname || t.lname ? (
                      <View style={styles.filledTravellerCard}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.travellerName}>
                            {t.fname} {t.lname}
                          </Text>
                          <Text style={styles.travellerMeta}>{t.gender}</Text>
                          {t.dob ? (
                            <Text style={styles.travellerMeta}>D.O.B: {t.dob}</Text>
                          ) : null}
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
                          Traveller {idx + 1}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* ============================================================ */}
          {/* STEP 2: CONTACT DETAILS */}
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

              {/* Date of Birth */}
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
                      !contactForm.country && { color: '#9ca3af' },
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
                      !contactForm.state && { color: '#9ca3af' },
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
                      !contactForm.city && { color: '#9ca3af' },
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
                <Text style={styles.fieldLabel}>GST No.</Text>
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
          {/* STEP 3: PRICE BREAKUP, COUPONS & IMPORTANT INFORMATION */}
          {/* ============================================================ */}
          {step === 3 && (
            <View>
              {/* Card 1: PRICE BREAKUP */}
              <View style={styles.card}>
                <Text style={styles.sectionBadge}>PRICE BREAKUP</Text>
                <Text style={styles.hotelTitle}>{hotelName}</Text>
                <Text style={styles.priceSubHead}>
                  {roomData?.hRoomDesc || roomData?.roomType || 'Room'} · {totalGuests}{' '}
                  Guests · {totalRoomsCount} Room
                </Text>

                <View style={styles.priceRow}>
                  <View>
                    <Text style={styles.priceItemLabel}>
                      {totalRoomsCount} Room × {totalNights} Night
                    </Text>
                    <Text style={styles.priceItemSub}>
                      Base price: ₹{perRoomPerNightPrice}/night
                    </Text>
                  </View>
                  <Text style={styles.priceItemVal}>
                    ₹{totalBasePrice.toFixed(2)}
                  </Text>
                </View>

                <View style={styles.priceRow}>
                  <Text style={styles.priceItemLabel}>Hotel Taxes & Fees</Text>
                  {hasValidGst ? (
                    <Text style={styles.priceItemVal}>
                      ₹{totalTaxes.toFixed(2)}
                    </Text>
                  ) : (
                    <Text style={styles.taxLaterPill}>Will be calculated later</Text>
                  )}
                </View>

                <View style={styles.hDivider} />

                <View style={styles.priceRow}>
                  <Text style={styles.grandTotalLabel}>Total amount to be paid</Text>
                  <Text style={styles.grandTotalVal}>
                    ₹{grandTotal.toFixed(2)}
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
                    Gift Cards can be applied at payment step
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
                  <Text style={styles.viewMoreText}>View More</Text>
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
                    By proceeding, I agree to the Terms of Service and Cancellation Policy.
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

      {/* Client DOB Calendar Modal */}
      <DobCalendarPicker
        visible={contactDobModalVisible}
        value={contactForm.dob}
        onSelect={d => setContactForm(p => ({ ...p, dob: d }))}
        onClose={() => setContactDobModalVisible(false)}
        title="Select Client Date of Birth"
      />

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

            <TextInput
              style={styles.modalInput}
              placeholder="Date of Birth (dd-mm-yyyy)"
              placeholderTextColor="#9ca3af"
              value={travellerForm.dob}
              onChangeText={v => setTravellerForm(p => ({ ...p, dob: v }))}
            />

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setActiveTravellerIndex(null)}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.modalSaveBtn} onPress={saveTraveller}>
                <Text style={styles.modalSaveBtnText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ============================================================ */}
      {/* MODAL: LOCATION SELECTOR (Country / State / City) */}
      {/* ============================================================ */}
      <Modal
        visible={pickerModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerModal(p => ({ ...p, visible: false }))}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '75%' }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>{pickerModal.title}</Text>
              <TouchableOpacity
                onPress={() => setPickerModal(p => ({ ...p, visible: false }))}
              >
                <Ionicons name="close" size={22} color="#666" />
              </TouchableOpacity>
            </View>

            {/* Search Input */}
            <View style={styles.pickerSearchRow}>
              <Feather name="search" size={14} color="#9ca3af" />
              <TextInput
                style={styles.pickerSearchInput}
                placeholder="Search..."
                placeholderTextColor="#9ca3af"
                value={pickerSearch}
                onChangeText={setPickerSearch}
              />
            </View>

            <ScrollView style={{ marginTop: 10 }}>
              {pickerOptions.map((item: any) => (
                <TouchableOpacity
                  key={item.value}
                  style={styles.pickerOptionItem}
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
                      dispatch(fetchStates(item.value) as any);
                    } else if (pickerModal.type === 'state') {
                      setContactForm(p => ({
                        ...p,
                        state: item.label,
                        stateId: item.value,
                        city: '',
                        cityId: '',
                      }));
                      dispatch(fetchCities(item.value) as any);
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
                  <Text style={styles.pickerOptionText}>{item.label}</Text>
                </TouchableOpacity>
              ))}
              {pickerOptions.length === 0 && (
                <Text style={styles.noOptionText}>No options found</Text>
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
        animationType="slide"
        onRequestClose={() => setShowTermsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '80%' }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Terms of Service</Text>
              <TouchableOpacity onPress={() => setShowTermsModal(false)}>
                <Ionicons name="close" size={22} color="#666" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ marginTop: 10 }}>
              {renderHtmlContent(termsHtml)}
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
        animationType="slide"
        onRequestClose={() => setShowCancellationModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '80%' }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Cancellation Policy</Text>
              <TouchableOpacity onPress={() => setShowCancellationModal(false)}>
                <Ionicons name="close" size={22} color="#666" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ marginTop: 10 }}>
              {renderHtmlContent(policiesHtml)}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ============================================================ */}
      {/* MODAL: BOOKING SUCCESS */}
      {/* ============================================================ */}
      <Modal visible={showSuccessModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { alignItems: 'center', paddingVertical: 24 }]}>
            <View style={styles.successIconCircle}>
              <Ionicons name="checkmark" size={32} color="#fff" />
            </View>
            <Text style={styles.successTitle}>Booking Successful!</Text>
            <Text style={styles.successDesc}>
              {serviceType} booking lead created successfully.
            </Text>
            <View style={styles.leadIdBadge}>
              <Text style={styles.leadIdText}>Lead ID: {createdLeadId}</Text>
            </View>
            <TouchableOpacity
              style={styles.returnHomeBtn}
              onPress={() => {
                setShowSuccessModal(false);
                navigation.navigate('Home');
              }}
            >
              <Text style={styles.returnHomeBtnText}>Return to Home</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Menu Sheet */}
      <MenuSheet
        visible={menuOpen}
        favCount={0}
        onClose={() => setMenuOpen(false)}
        onSaved={() => {
          setMenuOpen(false);
          Alert.alert('Saved Places', 'No saved places yet.');
        }}
        onProfile={() => {
          setMenuOpen(false);
          navigation.navigate('MyProfile');
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FFFBF7',
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 6,
  },
  roundNavBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#E05A1B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: {
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1e2530',
  },
  titleUnderline: {
    width: 44,
    height: 3,
    backgroundColor: '#E05A1B',
    borderRadius: 2,
    marginTop: 4,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F1E8DE',
    ...shadow,
  },
  sectionBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#C9531D',
    letterSpacing: 0.8,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  stayHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  stayThumb: {
    width: 58,
    height: 58,
    borderRadius: 10,
    marginRight: 12,
    backgroundColor: '#f3f4f6',
  },
  stayThumbPlaceholder: {
    width: 58,
    height: 58,
    borderRadius: 10,
    marginRight: 12,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hotelTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1e2530',
  },
  starRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  addressText: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
    marginBottom: 12,
  },
  datesRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#F3F4F6',
    paddingVertical: 10,
  },
  dateCol: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#EA580C',
    letterSpacing: 0.5,
  },
  dateVal: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginTop: 2,
  },
  timeVal: {
    fontSize: 11.5,
    color: '#6B7280',
    marginTop: 1,
  },
  staySummaryText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginTop: 10,
  },
  sameDateNotice: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  sameDateNoticeText: {
    fontSize: 11.5,
    color: '#92400E',
    lineHeight: 16,
  },
  roomNameText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e2530',
  },
  roomDescText: {
    fontSize: 12.5,
    color: '#4B5563',
    lineHeight: 18,
    marginTop: 6,
  },
  roomSubInfo: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 8,
    marginBottom: 8,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  benefitText: {
    fontSize: 13,
    color: '#374151',
    marginLeft: 6,
  },
  refundNotice: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 8,
  },
  policyLink: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563EB',
    textDecorationLine: 'underline',
  },
  addTravellerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e2530',
  },
  addTravellerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF5EB',
    borderWidth: 1,
    borderColor: '#FDE6D5',
    borderRadius: 10,
    paddingHorizontal: 16,
    height: 48,
  },
  addTravellerBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e2530',
  },
  travellerBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#E05A1B',
  },
  filledTravellerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    padding: 12,
    backgroundColor: '#FAFAFA',
  },
  travellerName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e2530',
  },
  travellerMeta: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  travellerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  editText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563EB',
  },
  removeText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#EA580C',
  },
  // Step 2 Form Styles
  inputGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  reqStar: {
    color: '#EA580C',
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
  },
  pickerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
  },
  inputError: {
    borderColor: '#EF4444',
  },
  errText: {
    fontSize: 11,
    color: '#EF4444',
    marginTop: 4,
  },
  inputIcon: {
    marginRight: 8,
  },
  countryCodePrefix: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  vDivider: {
    width: 1,
    height: 20,
    backgroundColor: '#D1D5DB',
    marginHorizontal: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 13,
    color: '#111827',
    paddingVertical: 0,
  },
  pickerValText: {
    flex: 1,
    fontSize: 13,
    color: '#111827',
  },
  // Step 3 Review Styles
  priceSubHead: {
    fontSize: 12.5,
    color: '#6B7280',
    marginTop: 2,
    marginBottom: 12,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  priceItemLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  priceItemSub: {
    fontSize: 11.5,
    color: '#6B7280',
    marginTop: 1,
  },
  priceItemVal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
  },
  taxLaterPill: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#EA580C',
    backgroundColor: '#FFF5EB',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  hDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 10,
  },
  grandTotalLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
  },
  grandTotalVal: {
    fontSize: 18,
    fontWeight: '800',
    color: '#E05A1B',
  },
  couponSub: {
    fontSize: 12,
    color: '#6B7280',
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
    fontWeight: '500',
  },
  couponInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 25,
    paddingHorizontal: 12,
    height: 42,
  },
  couponInput: {
    flex: 1,
    fontSize: 12.5,
    color: '#111827',
    paddingVertical: 0,
  },
  couponArrowBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFF5EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bulletList: {
    marginTop: 4,
  },
  bulletItem: {
    fontSize: 12.5,
    color: '#4B5563',
    lineHeight: 18,
    marginBottom: 4,
  },
  viewMoreText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#2563EB',
  },
  termsAgreementBox: {
    backgroundColor: '#FFF5EB',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FDE6D5',
  },
  checkboxTouch: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#9ca3af',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginTop: 1,
    backgroundColor: '#fff',
  },
  checkboxActive: {
    backgroundColor: '#E05A1B',
    borderColor: '#E05A1B',
  },
  termsText: {
    flex: 1,
    fontSize: 12,
    color: '#374151',
    lineHeight: 17,
  },
  termsLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingLeft: 26,
  },
  termLink: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#E05A1B',
  },
  termDivider: {
    marginHorizontal: 8,
    color: '#9ca3af',
  },
  pendingCard: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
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
  // Bottom Sticky Bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingHorizontal: 16,
    paddingVertical: 12,
    ...shadow,
  },
  primaryActionBtn: {
    backgroundColor: '#E05A1B',
    borderRadius: 10,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledBtn: {
    backgroundColor: '#9ca3af',
    opacity: 0.6,
  },
  primaryActionBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    ...shadow,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1e2530',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 13,
    color: '#111827',
    marginBottom: 12,
  },
  genderRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  genderPill: {
    flex: 1,
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  genderPillActive: {
    backgroundColor: '#E05A1B',
    borderColor: '#E05A1B',
  },
  genderPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4B5563',
  },
  genderPillTextActive: {
    color: '#fff',
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 8,
  },
  modalCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 10,
  },
  modalCancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  modalSaveBtn: {
    backgroundColor: '#E05A1B',
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  modalSaveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  pickerSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 38,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13,
    color: '#111827',
    marginLeft: 6,
    paddingVertical: 0,
  },
  pickerOptionItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  pickerOptionText: {
    fontSize: 14,
    color: '#1F2937',
  },
  noOptionText: {
    fontSize: 13,
    color: '#9ca3af',
    textAlign: 'center',
    marginVertical: 14,
  },
  legalBodyText: {
    fontSize: 13,
    color: '#4B5563',
    lineHeight: 20,
  },
  successIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  successDesc: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 4,
  },
  leadIdBadge: {
    backgroundColor: '#FFF5EB',
    borderWidth: 1,
    borderColor: '#FDE6D5',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    marginVertical: 14,
  },
  leadIdText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#E05A1B',
  },
  returnHomeBtn: {
    backgroundColor: '#E05A1B',
    borderRadius: 10,
    height: 44,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  returnHomeBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  policyListWrap: {
    paddingVertical: 4,
  },
  policyItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  policySubItemRow: {
    paddingLeft: 18,
    marginBottom: 6,
  },
  policyBulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E05A1B',
    marginTop: 6,
    marginRight: 10,
  },
  policySubBulletDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#9CA3AF',
    marginTop: 7,
    marginRight: 8,
  },
  policyMainBulletText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1F2937',
    flex: 1,
    lineHeight: 19,
  },
  policySubBulletText: {
    fontSize: 12.5,
    fontWeight: '400',
    color: '#4B5563',
    flex: 1,
    lineHeight: 18,
  },
});

