// @ts-nocheck
import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  Platform,
  StatusBar,
  Image,
  Modal,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Keyboard,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { WebView } from 'react-native-webview';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../../../store';
import {
  fetchActivityDetailsById,
  fetchReviewsByProperty,
  fetchPropertyRatingSummary,
  checkReviewEligibility,
  submitReview,
  fetchAllCities,
} from '../../../../slice/tourSlice';
import { getProfilePicUrl, FILE_PATH } from '../../../../utils/axiosConfig';
import { getVendorProfile, getVendorDocuments } from '../../../../slice/authSlice';
import { navigate as rootNavigate } from '../../../../utils/navigationRef';
import { MenuSheet } from '../../sheets/MenuSheet';
import {
  InputField,
  PickerField,
  PrimaryButton,
  Suggestions,
} from '../../components/FieldComponents';
import { shadow } from '../../components/theme';

/* ────────────────────────────────────────────────────────────────────────────
 * THEME & CONSTANTS
 * ──────────────────────────────────────────────────────────────────────────── */
const C = {
  primary: '#C9531D',
  primaryAccent: '#EA580C',
  primarySoft: '#FDEBDD',
  primaryTint: '#FDE6D5',
  bg: '#FFF9F3',
  header: '#FFFDFA',
  surface: '#FFFFFF',
  field: '#FFFBF7',
  border: '#EFE3D7',
  borderSoft: '#F1E8DE',
  text: '#1E2530',
  textSoft: '#4B443D',
  muted: '#7A7168',
  faint: '#A29A91',
  disabledBg: '#D1D5DB',
  disabledText: '#6B7280',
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
      src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3642.2011100822037!2d88.2555848!3d24.094422100000003!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39f97d7a72034f09%3A0xf4395d84deb96c47!2sSingdha%20Srijon%20Tours%20Private%20Limited!5e0!3m2!1sen!2sin!4v1746715828443!5m2!1sen!2sin"
      allowfullscreen=""
      loading="lazy"
      referrerpolicy="strict-origin-when-cross-origin">
    </iframe>
  </body>
</html>
`;

const stripHtml = (s?: string | null) => {
  if (!s) return '';
  return String(s)
    .replace(/<[^>]*>?/gm, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

interface ActivityDetailsProps {
  navigation?: any;
  route?: any;
  onNavigate?: (screen: string) => void;
}

export default function ActivityDetails({
  navigation,
  route,
  onNavigate,
}: ActivityDetailsProps) {
  const dispatch = useDispatch();

  // Extract activity ID from params
  const routeParams = route?.params || {};
  const routeItem = routeParams.item || {};
  const rawItem = routeItem.raw || {};
  const id =
    routeParams.activityId ||
    routeParams.id ||
    rawItem.id ||
    routeItem.id;

  // Redux: Activity Details, Reviews, Auth & Cities
  const {
    activityDetails,
    isActivityDetailsLoading,
    reviewsData,
    ratingSummary,
    eligibilityData,
    isSubmittingReview,
    allCity,
    isCitiesLoading,
  } = useSelector((state: RootState) => state.tour);

  const { user, profilePicture } = useSelector((state: any) => state.auth);
  const [imgLoadFailed, setImgLoadFailed] = useState(false);

  // Fetch logged-in user profile & all cities
  useEffect(() => {
    if (!user) {
      dispatch(getVendorProfile() as any);
    }
    if (!profilePicture) {
      dispatch(getVendorDocuments() as any);
    }
    dispatch(fetchAllCities() as any);
  }, [dispatch, user, profilePicture]);

  // Logged-in agency name and ID (No Srijon default)
  const userName = (
    user?.agencyName ||
    user?.vName ||
    user?.sName ||
    user?.fullName ||
    user?.name ||
    'Travel Partner'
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
    : require('../../../../assets/images/myprofile.jpg');

  // Fetch dynamic activity details & reviews
  useEffect(() => {
    if (id) {
      dispatch(fetchActivityDetailsById(id) as any);
      dispatch(
        fetchReviewsByProperty({ property_id: id, property_type: 'activity' }) as any,
      );
      dispatch(
        fetchPropertyRatingSummary({
          property_id: id,
          property_type: 'activity',
        }) as any,
      );
      dispatch(
        checkReviewEligibility({
          property_id: id,
          property_type: 'activity',
        }) as any,
      );
    }
  }, [id, dispatch]);

  // Active activity item (API response with route item fallback)
  const item = activityDetails?.data || activityDetails || rawItem || routeItem;

  // Dynamic Current Date
  const today = useMemo(() => {
    const now = new Date();
    return {
      day: now.getDate(),
      month: now.getMonth(),
      year: now.getFullYear(),
      formatted: `${String(now.getDate()).padStart(2, '0')} ${MONTHS_SHORT[now.getMonth()]}, ${now.getFullYear()}`,
    };
  }, []);

  // UI Flow Steps: 1 (Details) -> 2 (Activity Booking & Passengers)
  const [step, setStep] = useState<1 | 2>(1);
  const [menuOpen, setMenuOpen] = useState(false);

  // Search & Activity States
  const [whereQuery, setWhereQuery] = useState(item?.cityName || '');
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
  const [journeyDate, setJourneyDate] = useState(today.formatted);
  const [bookingDateLabel, setBookingDateLabel] = useState(today.formatted);

  useEffect(() => {
    const cName = item?.cityName || item?.city || item?.location;
    if (cName && !whereQuery) {
      setWhereQuery(cName);
    }
  }, [item?.cityName, item?.city, item?.location]);

  // Dynamic city list from allCity (same as listing page ActivityTab.tsx)
  const citySuggestions = useMemo(() => {
    const defaultPlaces = [
      'Gangtok',
      'Darjeeling',
      'Tawang',
      'Shillong',
      'Cherrapunji',
      'Dawki',
      'Kalimpong',
      'Pelling',
      'Kolkata',
      'Siliguri',
      'Nathula Pass',
    ];
    if (allCity && allCity.length > 0) {
      const names = allCity
        .map((c: any) => (c.cityName || c.name || '').trim())
        .filter(Boolean);
      return Array.from(new Set([...names, ...defaultPlaces]));
    }
    return defaultPlaces;
  }, [allCity]);

  // Travellers State (Adults, Children, Infants)
  const [paxDetails, setPaxDetails] = useState({
    adults: 2,
    children: 0,
    infants: 0,
  });
  const [travellerModalVisible, setTravellerModalVisible] = useState(false);

  // Calendar Modal States
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [calMonth, setCalMonth] = useState(today.month);
  const [calYear, setCalYear] = useState(today.year);
  const [selectedDay, setSelectedDay] = useState(today.day);

  const daysInMonth = useMemo(() => {
    return new Date(calYear, calMonth + 1, 0).getDate();
  }, [calYear, calMonth]);

  const firstDayOfMonth = useMemo(() => {
    return new Date(calYear, calMonth, 1).getDay();
  }, [calYear, calMonth]);

  // Step 2: Passenger Details States
  const [passengerExpanded, setPassengerExpanded] = useState(false);
  const [passengerName, setPassengerName] = useState('');
  const [passengerAge, setPassengerAge] = useState('');
  const [passengerGender, setPassengerGender] = useState<'Male' | 'Female' | 'Other'>('Male');

  // Review Modal States
  const [rateModal, setRateModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');

  // Past date validation
  const isPastDate = useCallback(
    (year: number, month: number, day: number): boolean => {
      if (year < today.year) return true;
      if (year === today.year && month < today.month) return true;
      if (year === today.year && month === today.month && day < today.day) return true;
      return false;
    },
    [today],
  );

  const canPrevMonth =
    calYear > today.year || (calYear === today.year && calMonth > today.month);

  const handleSelectDate = (day: number) => {
    if (isPastDate(calYear, calMonth, day)) return;
    setSelectedDay(day);
    const formattedDay = String(day).padStart(2, '0');
    const formatted = `${formattedDay} ${MONTHS_SHORT[calMonth]}, ${calYear}`;
    setJourneyDate(formatted);
    setBookingDateLabel(formatted);
    setCalendarVisible(false);
  };

  const handleBackNavigation = () => {
    setFocused(null);
    if (step > 1) {
      setStep(prev => (prev - 1) as 1 | 2);
    } else if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else if (onNavigate) {
      onNavigate('Tour');
    }
  };

  const handleForwardNavigation = () => {
    if (step < 2) {
      setStep(prev => (prev + 1) as 1 | 2);
    }
  };

  // ───────── DYNAMIC PRICING CALCULATION (From Browser Logic) ─────────
  const adultPrice = Number(item?.adultFee) || Number(item?.price) || 0;
  const kidPrice = Number(item?.kidFee) || 0;
  const infantPrice = Number(item?.infantFee) || 0;
  const guideFee = Number(item?.guideFee) || 0;

  const totalGuests = paxDetails.adults + paxDetails.children + paxDetails.infants;

  const totalPrice =
    totalGuests > 0
      ? paxDetails.adults * adultPrice +
        paxDetails.children * kidPrice +
        paxDetails.infants * infantPrice +
        guideFee
      : 0;

  // Handle Book Now Click -> Proceed to Activity Booking (3 Steps)
  const handleBookNow = () => {
    if (!journeyDate) {
      Alert.alert('Select Date', 'Please select an activity date.');
      return;
    }
    if (totalGuests === 0) {
      Alert.alert('Select Guests', 'Please select at least one person.');
      return;
    }
    if (navigation?.navigate) {
      navigation.navigate('ActivityBooking', {
        activityData: item,
        bookingDate: journeyDate,
        paxDetails: paxDetails,
        totalPrice: totalPrice,
      });
    } else if (onNavigate) {
      onNavigate('ActivityBooking');
    }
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
      return `${dt.getDate()} ${MONTHS_SHORT[dt.getMonth()]}, ${dt.getFullYear()}`;
    } catch (e) {
      return '';
    }
  };

  const handleReviewSubmit = async () => {
    if (!reviewRating) {
      Alert.alert('Rating Required', 'Please select a star rating.');
      return;
    }
    const payload = {
      property_id: id,
      property_type: 'activity', // 🔴 Type Changed to Activity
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
        fetchReviewsByProperty({ property_id: id, property_type: 'activity' }) as any,
      );
      dispatch(
        fetchPropertyRatingSummary({
          property_id: id,
          property_type: 'activity',
        }) as any,
      );
      dispatch(
        checkReviewEligibility({
          property_id: id,
          property_type: 'activity',
        }) as any,
      );
    } catch (error: any) {
      Alert.alert('Failed', error || 'Failed to submit review.');
    }
  };

  // Extract dynamic activity display fields
  const activityTitle = item?.activityName || item?.title || 'Tour Activity';
  const cityName = item?.cityName || item?.location || 'Activity Destination';
  const displayRating = item?.rating ? String(item.rating).trim() : 'N/A';
  const startTime = item?.startTime || '';
  const endTime = item?.endTime || '';
  const durationText = item?.duration ? `${item.duration} Hour(s) (approx.)` : '';
  const durationBadge = item?.duration ? `${item.duration} Hrs` : '';
  const descriptionText = stripHtml(item?.desc || item?.detail || '');

  const [heroImageFailed, setHeroImageFailed] = useState(false);

  // Dynamic Image (No static or demo fallbacks)
  const heroImageUri = useMemo(() => {
    if (item?.mainImg) {
      return item.mainImg.startsWith('http')
        ? item.mainImg
        : `${FILE_PATH}activity/${item.mainImg}`;
    }
    if (
      item?.image &&
      !item.image.includes('unsplash.com') &&
      !item.image.includes('picsum.photos')
    ) {
      return item.image;
    }
    return '';
  }, [item]);

  const totalRatings = Number(ratingSummary?.totalReviews) || 0;
  const avgRating =
    totalRatings > 0
      ? parseFloat(String(ratingSummary?.averageRating || 0)).toFixed(1)
      : '0.0';

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar
        barStyle="dark-content"
        {...({ backgroundColor: C.header } as any)}
      />

      {/* ───────── HEADER (Logged-in User Agency, ID & Avatar) ───────── */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          {navigation?.canGoBack?.() && (
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.backBtn}
              onPress={handleBackNavigation}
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
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 60 }}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled={true}
        keyboardShouldPersistTaps="handled"
      >
        {/* Loading Spinner */}
        {isActivityDetailsLoading && (
          <View className="py-6 items-center justify-center">
            <ActivityIndicator size="large" color="#ea580c" />
            <Text className="text-xs font-bold text-orange-600 mt-2">
              Loading Activity Details...
            </Text>
          </View>
        )}

        {/* ====================================================================
         * STEP 1: ACTIVITY DETAILS & SEARCH
         * ==================================================================== */}
        {step === 1 && (
          <View>
            {/* Top Search Bar Card */}
            <View style={styles.searchCard}>
              <View>
                <InputField
                  icon="search-outline"
                  label="Activity or destination"
                  placeholder="Search experiences"
                  value={whereQuery}
                  onChangeText={txt => setWhereQuery(txt)}
                  onFocus={() => focus('destination')}
                  onBlur={() => blur('destination')}
                />
                {focused === 'destination' && (
                  <Suggestions
                    query={whereQuery}
                    suggestions={citySuggestions}
                    onPick={p => {
                      if (blurTimer.current) clearTimeout(blurTimer.current);
                      setWhereQuery(p);
                      setFocused(null);
                      Keyboard.dismiss();
                    }}
                  />
                )}
              </View>

              <PickerField
                icon="calendar-outline"
                label="Activity Date"
                value={journeyDate}
                onPress={() => setCalendarVisible(true)}
              />

              <PickerField
                icon="people-outline"
                label="Guests / Pax"
                value={`${totalGuests} ${totalGuests === 1 ? 'Guest' : 'Guests'} (${paxDetails.adults}A${paxDetails.children > 0 ? `, ${paxDetails.children}C` : ''}${paxDetails.infants > 0 ? `, ${paxDetails.infants}I` : ''})`}
                onPress={() => setTravellerModalVisible(true)}
              />

              <PrimaryButton
                label="Search"
                onPress={() => {
                  setFocused(null);
                  Keyboard.dismiss();
                  if (navigation) {
                    navigation.navigate('Home', {
                      tab: 'activity',
                      targetTab: 'activity',
                      searchDestination: whereQuery,
                      searchTs: Date.now(),
                    });
                  } else if (onNavigate) {
                    onNavigate('Home');
                  }
                }}
              />
            </View>

            {/* Dynamic Activity Showcase Card */}
            <View className="bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-sm mb-5">
              <View className="relative">
                {heroImageUri && !heroImageFailed ? (
                  <Image
                    source={{ uri: heroImageUri }}
                    className="w-full h-52 bg-gray-200"
                    resizeMode="cover"
                    onError={() => setHeroImageFailed(true)}
                  />
                ) : (
                  <View className="w-full h-52 bg-[#f3f4f6] items-center justify-center border-b border-gray-100">
                    <Feather name="image" size={42} color="#9ca3af" />
                    <Text className="text-xs font-extrabold text-gray-500 mt-2">
                      No Image Available
                    </Text>
                  </View>
                )}
                {cityName ? (
                  <View className="absolute top-3 left-3 bg-white/95 px-3 py-1 rounded-lg shadow-xs flex-row items-center">
                    <Ionicons
                      name="location-sharp"
                      size={12}
                      color="#dc2626"
                      style={{ marginRight: 4 }}
                    />
                    <Text className="text-[11px] font-extrabold text-[#1e2530]">
                      {cityName}
                    </Text>
                  </View>
                ) : null}

                {displayRating !== 'N/A' && (
                  <View className="absolute top-3 right-3 bg-white/95 px-2.5 py-1 rounded-lg shadow-xs flex-row items-center">
                    <Ionicons name="star" size={12} color="#f59e0b" />
                    <Text className="text-[11px] font-black text-[#1e2530] ml-1">
                      {displayRating}
                    </Text>
                  </View>
                )}
              </View>

              <View className="p-4">
                <Text className="text-lg font-black text-[#1e2530] mb-2">
                  {activityTitle}
                </Text>

                {/* Timing, Duration & Guide badges */}
                <View className="flex-row items-center flex-wrap gap-1.5 mb-3">
                  {startTime ? (
                    <View className="bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-lg flex-row items-center mr-1">
                      <Ionicons
                        name="time-outline"
                        size={12}
                        color="#2563eb"
                        style={{ marginRight: 4 }}
                      />
                      <Text className="text-[10px] font-bold text-blue-700">
                        Start: {startTime}
                      </Text>
                    </View>
                  ) : null}

                  {endTime ? (
                    <View className="bg-red-50 border border-red-100 px-2.5 py-1 rounded-lg flex-row items-center mr-1">
                      <Ionicons
                        name="time-outline"
                        size={12}
                        color="#dc2626"
                        style={{ marginRight: 4 }}
                      />
                      <Text className="text-[10px] font-bold text-red-700">
                        End: {endTime}
                      </Text>
                    </View>
                  ) : null}

                  {durationText ? (
                    <View className="bg-orange-50 border border-orange-200 px-2.5 py-1 rounded-lg mr-1">
                      <Text className="text-[10px] font-extrabold text-[#ea580c]">
                        {durationText}
                      </Text>
                    </View>
                  ) : null}

                  {guideFee > 0 && (
                    <View className="bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg flex-row items-center">
                      <Feather
                        name="user-check"
                        size={12}
                        color="#059669"
                        style={{ marginRight: 4 }}
                      />
                      <Text className="text-[10px] font-extrabold text-emerald-700">
                        Guide Included (₹{guideFee})
                      </Text>
                    </View>
                  )}
                </View>

                {/* Description */}
                {descriptionText ? (
                  <Text className="text-xs text-gray-500 leading-5 mb-4 text-justify">
                    {descriptionText}
                  </Text>
                ) : null}

                {/* Price Calculation Row */}
                <View className="pt-3 border-t border-gray-100 mb-4 bg-orange-50/40 p-3 rounded-2xl">
                  <View className="flex-row items-baseline justify-between">
                    <View>
                      <Text className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">
                        Total Price ({totalGuests} Guests)
                      </Text>
                      <Text className="text-2xl font-black text-[#ea580c] mt-0.5">
                        ₹{totalPrice}
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-xs font-black text-[#1e2530]">
                        ₹{adultPrice} / Adult
                      </Text>
                      {guideFee > 0 && (
                        <Text className="text-[10px] font-bold text-gray-500 mt-0.5">
                          + ₹{guideFee} Flat Guide Fee
                        </Text>
                      )}
                    </View>
                  </View>
                </View>

                {/* BOOK NOW Button */}
                <TouchableOpacity
                  onPress={handleBookNow}
                  activeOpacity={0.85}
                  className="bg-[#ea580c] rounded-2xl py-3.5 items-center shadow-md shadow-orange-500/25"
                >
                  <Text className="text-xs font-black text-white tracking-wider uppercase">
                    BOOK NOW
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* ───────── DYNAMIC REVIEWS & RATING SUMMARY SECTION ───────── */}
            <View className="mb-6">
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
                        <Text className="text-white text-[9px] font-bold ml-0.5">
                          / 5
                        </Text>
                      </View>
                    </View>
                    <View className="flex-1">
                      <Text className="text-sm font-extrabold text-[#ea580c]">
                        {getRatingText(avgRating)}
                      </Text>
                      <Text className="text-xs font-semibold text-gray-400 mt-0.5">
                        Based on {totalRatings}{' '}
                        {totalRatings === 1 ? 'Rating' : 'Ratings'}
                      </Text>
                    </View>
                  </View>

                  <View className="h-[1px] bg-gray-100 mb-3" />

                  {/* 5 to 1 Star Breakdown Progress Bars */}
                  <View>
                    {[5, 4, 3, 2, 1].map(star => {
                      const count = Number(
                        ratingSummary?.breakdown?.[star] ??
                          ratingSummary?.breakdown?.[String(star)] ??
                          0,
                      );
                      const percentage =
                        totalRatings > 0
                          ? Math.round((count / totalRatings) * 100)
                          : 0;
                      return (
                        <View key={star} className="flex-row items-center my-1">
                          <Text className="w-18 text-[11px] font-semibold text-gray-500">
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
                      <Feather
                        name="edit-3"
                        size={12}
                        color="#ea580c"
                        style={{ marginRight: 4 }}
                      />
                      <Text className="text-xs font-extrabold text-[#ea580c]">
                        Write Review
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>

                {reviewsData?.reviews && reviewsData.reviews.length > 0 ? (
                  <View>
                    {reviewsData.reviews.map((rev: any, index: number) => {
                      const starCount = Math.max(
                        1,
                        Math.min(5, Number(rev.star) || 5),
                      );
                      return (
                        <View
                          key={rev.id || index}
                          className={`py-3.5 ${
                            index !== reviewsData.reviews.length - 1
                              ? 'border-b border-gray-100'
                              : ''
                          }`}
                        >
                          <View className="flex-row items-center justify-between mb-1">
                            <View className="flex-row items-center">
                              <View className="w-7 h-7 rounded-full bg-[#fff3eb] items-center justify-center mr-2">
                                <Text className="text-xs font-black text-[#ea580c]">
                                  {(rev.customerName || 'G')
                                    .charAt(0)
                                    .toUpperCase()}
                                </Text>
                              </View>
                              <Text className="text-xs font-black text-[#1e2530]">
                                {rev.customerName || 'Guest User'}
                              </Text>
                            </View>
                            <Text className="text-[10px] font-semibold text-gray-400">
                              {formatReviewDate(
                                rev.created_at || rev.createdAt,
                              )}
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
                        <Feather
                          name="edit-3"
                          size={13}
                          color="#ffffff"
                          style={{ marginRight: 6 }}
                        />
                        <Text className="text-xs font-extrabold text-white">
                          Write a Review
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ) : (
                  <View className="items-center py-6">
                    <View className="w-12 h-12 rounded-2xl bg-orange-50 items-center justify-center mb-3">
                      <Ionicons
                        name="chatbubble-ellipses-outline"
                        size={24}
                        color="#ea580c"
                      />
                    </View>
                    <Text className="text-xs font-bold text-gray-500">
                      No reviews yet
                    </Text>
                    <Text className="text-[11px] text-gray-400 mt-1 text-center px-4">
                      {eligibilityData?.eligible
                        ? 'You have booked this activity! Tap below to leave the first review.'
                        : 'Be the first to leave a review after completing your activity.'}
                    </Text>

                    {eligibilityData?.eligible && (
                      <TouchableOpacity
                        onPress={() => setRateModal(true)}
                        activeOpacity={0.85}
                        className="mt-4 bg-[#ea580c] px-5 py-2.5 rounded-xl flex-row items-center shadow-sm"
                      >
                        <Feather
                          name="edit-3"
                          size={14}
                          color="#ffffff"
                          style={{ marginRight: 6 }}
                        />
                        <Text className="text-xs font-extrabold text-white">
                          Write a Review
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            </View>

            {/* Google Map Embed */}
            <View className="bg-white rounded-3xl overflow-hidden border border-gray-200 shadow-sm h-64 mb-4">
              <WebView
                originWhitelist={['*']}
                source={{ html: MAP_HTML }}
                style={{ flex: 1 }}
                scrollEnabled={false}
                javaScriptEnabled={true}
                domStorageEnabled={true}
              />
            </View>
          </View>
        )}

        {/* ====================================================================
         * STEP 2: ACTIVITY BOOKING & PASSENGER DETAILS
         * ==================================================================== */}
        {step === 2 && (
          <View>
            {/* Circular Back & Forward Arrows */}
            <View className="flex-row items-center justify-between mb-4 mt-1">
              <TouchableOpacity
                onPress={handleBackNavigation}
                activeOpacity={0.8}
                className="w-10 h-10 rounded-full bg-[#ea580c] items-center justify-center shadow-xs"
              >
                <Feather name="arrow-left" size={18} color="#ffffff" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleForwardNavigation}
                activeOpacity={0.8}
                className="w-10 h-10 rounded-full bg-[#ea580c] items-center justify-center shadow-xs"
              >
                <Feather name="arrow-right" size={18} color="#ffffff" />
              </TouchableOpacity>
            </View>

            {/* Section Title with Orange Underline */}
            <View className="mb-5">
              <Text className="text-2xl font-black text-[#0f172a] tracking-tight">
                Activity Booking
              </Text>
              <View className="w-14 h-1 bg-[#ea580c] rounded-full mt-1.5" />
            </View>

            {/* Activity Summary Card */}
            <View className="bg-white rounded-3xl p-4 border border-gray-100 shadow-sm mb-4">
              {/* Location & Duration Meta */}
              <View className="flex-row items-center justify-end space-x-3 mb-3">
                {cityName ? (
                  <View className="flex-row items-center mr-3">
                    <Ionicons
                      name="location-sharp"
                      size={13}
                      color="#16a34a"
                      style={{ marginRight: 3 }}
                    />
                    <Text className="text-[11px] font-bold text-[#16a34a]">
                      {cityName}
                    </Text>
                  </View>
                ) : null}
                {durationBadge ? (
                  <View className="flex-row items-center">
                    <Ionicons
                      name="time-outline"
                      size={13}
                      color={C.primaryAccent}
                      style={{ marginRight: 3 }}
                    />
                    <Text className="text-[11px] font-bold text-[#ea580c]">
                      {durationBadge}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* Thumbnail + Title + Stars */}
              <View className="flex-row items-start mb-3">
                {heroImageUri && !heroImageFailed ? (
                  <Image
                    source={{ uri: heroImageUri }}
                    className="w-20 h-20 rounded-2xl bg-gray-200 mr-3.5"
                    resizeMode="cover"
                  />
                ) : (
                  <View className="w-20 h-20 rounded-2xl bg-[#f3f4f6] mr-3.5 items-center justify-center border border-gray-200">
                    <Feather name="image" size={22} color="#9ca3af" />
                    <Text className="text-[8px] font-bold text-gray-400 mt-0.5 text-center">
                      No Image
                    </Text>
                  </View>
                )}
                <View className="flex-1">
                  <Text className="text-base font-black text-[#0f172a] leading-5 mb-1.5">
                    {activityTitle}
                  </Text>
                  <View className="flex-row items-center">
                    {[1, 2, 3, 4, 5].map(star => (
                      <Ionicons
                        key={star}
                        name={
                          star <= (Number(item?.rating) || 4)
                            ? 'star'
                            : 'star-outline'
                        }
                        size={14}
                        color="#d97706"
                        style={{ marginRight: 2 }}
                      />
                    ))}
                  </View>
                </View>
              </View>

              {/* Price Row in Summary */}
              <View className="bg-orange-50/60 p-3 rounded-2xl mb-4 flex-row items-center justify-between">
                <View>
                  <Text className="text-[10px] font-bold text-gray-500 uppercase">
                    TOTAL AMOUNT
                  </Text>
                  <Text className="text-xl font-black text-[#ea580c]">
                    ₹{totalPrice}
                  </Text>
                </View>
                <View className="items-end">
                  <Text className="text-xs font-extrabold text-[#1e2530]">
                    ₹{adultPrice} / Adult
                  </Text>
                  {guideFee > 0 && (
                    <Text className="text-[10px] font-bold text-gray-500">
                      + ₹{guideFee} Guide Fee
                    </Text>
                  )}
                </View>
              </View>

              {/* Activity Date & Passengers Row */}
              <View className="flex-row justify-between pt-2 border-t border-gray-100">
                <View className="flex-1 pr-2">
                  <Text className="text-[10px] font-extrabold text-[#c2410c] uppercase tracking-wider mb-1">
                    ACTIVITY DATE
                  </Text>
                  <Text className="text-sm font-black text-[#0f172a]">
                    {bookingDateLabel}
                  </Text>
                  {startTime ? (
                    <Text className="text-xs font-medium text-gray-500 mt-0.5">
                      Start: {startTime}
                    </Text>
                  ) : null}
                </View>

                <View className="flex-1 pl-2">
                  <Text className="text-[10px] font-extrabold text-[#c2410c] uppercase tracking-wider mb-1">
                    PASSENGERS
                  </Text>
                  <Text className="text-sm font-black text-[#0f172a]">
                    {totalGuests} {totalGuests === 1 ? 'Guest' : 'Guests'}
                  </Text>
                  <Text className="text-xs font-medium text-gray-500 mt-0.5">
                    {paxDetails.adults} Adult(s)
                    {paxDetails.children > 0
                      ? `, ${paxDetails.children} Child`
                      : ''}
                  </Text>
                </View>
              </View>
            </View>

            {/* Passenger Details Card */}
            <View className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm mb-6">
              <Text className="text-[11px] font-extrabold text-[#c2410c] uppercase tracking-wider mb-1">
                PASSENGER DETAILS
              </Text>
              <Text className="text-lg font-black text-[#0f172a] mb-4">
                Lead Passenger Information
              </Text>

              <TouchableOpacity
                onPress={() => setPassengerExpanded(!passengerExpanded)}
                activeOpacity={0.8}
                className="bg-[#fff7ed] border border-[#ffedd5] rounded-2xl px-4 py-3.5 flex-row items-center justify-between"
              >
                <Text className="text-xs font-extrabold text-[#1e2530]">
                  {passengerExpanded
                    ? '− Hide Passenger Details'
                    : '+ Add Passenger Details'}
                </Text>
                <Text className="text-xs font-extrabold text-[#ea580c]">
                  {passengerName.trim() ? passengerName : 'Passenger 1'}
                </Text>
              </TouchableOpacity>

              {passengerExpanded && (
                <View className="mt-4 pt-4 border-t border-gray-100 space-y-3">
                  <View>
                    <Text className="text-[11px] font-bold text-gray-600 mb-1">
                      Full Name *
                    </Text>
                    <TextInput
                      placeholder="Enter passenger full name"
                      placeholderTextColor="#9ca3af"
                      value={passengerName}
                      onChangeText={setPassengerName}
                      className="bg-[#fffbf7] border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-[#1e2530]"
                    />
                  </View>

                  <View className="flex-row space-x-3">
                    <View className="flex-1 mr-2">
                      <Text className="text-[11px] font-bold text-gray-600 mb-1">
                        Age
                      </Text>
                      <TextInput
                        placeholder="e.g. 28"
                        placeholderTextColor="#9ca3af"
                        keyboardType="numeric"
                        value={passengerAge}
                        onChangeText={setPassengerAge}
                        className="bg-[#fffbf7] border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-[#1e2530]"
                      />
                    </View>

                    <View className="flex-1 ml-2">
                      <Text className="text-[11px] font-bold text-gray-600 mb-1">
                        Gender
                      </Text>
                      <View className="flex-row bg-[#fffbf7] border border-gray-200 rounded-xl p-1">
                        {(['Male', 'Female'] as const).map(g => (
                          <TouchableOpacity
                            key={g}
                            onPress={() => setPassengerGender(g)}
                            className={`flex-1 py-1.5 rounded-lg items-center ${
                              passengerGender === g
                                ? 'bg-[#ea580c]'
                                : 'bg-transparent'
                            }`}
                          >
                            <Text
                              className={`text-[11px] font-bold ${
                                passengerGender === g
                                  ? 'text-white'
                                  : 'text-gray-600'
                              }`}
                            >
                              {g}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  </View>
                </View>
              )}
            </View>

            {/* Continue to Billing CTA */}
            <TouchableOpacity
              onPress={() => {
                if (!passengerName.trim()) {
                  Alert.alert('Required', 'Please enter lead passenger name.');
                  return;
                }
                Alert.alert(
                  'Booking Proceed',
                  `Activity: ${activityTitle}\nDate: ${journeyDate}\nGuests: ${totalGuests}\nTotal: ₹${totalPrice}\nLead Passenger: ${passengerName}`,
                );
              }}
              activeOpacity={0.85}
              className="bg-[#ea580c] rounded-2xl py-4 px-5 flex-row items-center justify-center shadow-md shadow-orange-500/25"
            >
              <Text className="text-sm font-extrabold text-white mr-2">
                Continue to Billing & Contact Details
              </Text>
              <Feather name="arrow-right" size={16} color="#ffffff" />
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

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
                Select Activity Date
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
                onPress={() => {
                  if (!canPrevMonth) return;
                  if (calMonth === 0) {
                    setCalMonth(11);
                    setCalYear(y => y - 1);
                  } else {
                    setCalMonth(m => m - 1);
                  }
                }}
                className="p-1"
                style={{ opacity: canPrevMonth ? 1 : 0.25 }}
              >
                <Ionicons
                  name="chevron-back"
                  size={18}
                  color={canPrevMonth ? C.primaryAccent : '#9ca3af'}
                />
              </TouchableOpacity>
              <Text className="text-xs font-black text-[#1e2530]">
                {MONTHS_SHORT[calMonth]} {calYear}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  if (calMonth === 11) {
                    setCalMonth(0);
                    setCalYear(y => y + 1);
                  } else {
                    setCalMonth(m => m + 1);
                  }
                }}
                className="p-1"
              >
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={C.primaryAccent}
                />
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
                  day === selectedDay &&
                  calMonth === today.month &&
                  calYear === today.year;
                return (
                  <TouchableOpacity
                    key={day}
                    disabled={isPast}
                    onPress={() => handleSelectDate(day)}
                    className={`w-[14%] h-9 items-center justify-center rounded-xl my-0.5 ${
                      isSelected
                        ? 'bg-[#ea580c]'
                        : isPast
                        ? 'bg-transparent opacity-25'
                        : 'bg-transparent'
                    }`}
                  >
                    <Text
                      className={`text-xs ${
                        isSelected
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

      {/* ───────── TRAVELLERS COUNTER MODAL (Adults, Children, Infants) ───────── */}
      <Modal
        visible={travellerModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setTravellerModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 items-center justify-center px-5">
          <View className="bg-white rounded-3xl p-5 w-full max-w-sm shadow-2xl">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-base font-black text-[#1e2530]">
                Select Guests
              </Text>
              <TouchableOpacity
                onPress={() => setTravellerModalVisible(false)}
                className="p-1.5 bg-gray-100 rounded-full"
              >
                <Ionicons name="close" size={16} color="#1e2530" />
              </TouchableOpacity>
            </View>

            {/* Adults */}
            <View className="flex-row items-center justify-between bg-[#fffbf7] border border-gray-200 rounded-2xl p-3.5 mb-2.5">
              <View>
                <Text className="text-xs font-extrabold text-[#1e2530]">
                  Adults
                </Text>
                <Text className="text-[10px] text-gray-400">Age 12+ years</Text>
              </View>
              <View className="flex-row items-center">
                <TouchableOpacity
                  onPress={() =>
                    setPaxDetails(p => ({
                      ...p,
                      adults: Math.max(1, p.adults - 1),
                    }))
                  }
                  className="w-8 h-8 rounded-xl bg-orange-100 items-center justify-center"
                >
                  <Feather name="minus" size={14} color="#ea580c" />
                </TouchableOpacity>
                <Text className="text-sm font-black text-[#1e2530] mx-3 w-4 text-center">
                  {paxDetails.adults}
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    setPaxDetails(p => ({
                      ...p,
                      adults: Math.min(20, p.adults + 1),
                    }))
                  }
                  className="w-8 h-8 rounded-xl bg-[#ea580c] items-center justify-center"
                >
                  <Feather name="plus" size={14} color="#ffffff" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Children */}
            <View className="flex-row items-center justify-between bg-[#fffbf7] border border-gray-200 rounded-2xl p-3.5 mb-2.5">
              <View>
                <Text className="text-xs font-extrabold text-[#1e2530]">
                  Children
                </Text>
                <Text className="text-[10px] text-gray-400">Age 2-12 years</Text>
              </View>
              <View className="flex-row items-center">
                <TouchableOpacity
                  onPress={() =>
                    setPaxDetails(p => ({
                      ...p,
                      children: Math.max(0, p.children - 1),
                    }))
                  }
                  className="w-8 h-8 rounded-xl bg-orange-100 items-center justify-center"
                >
                  <Feather name="minus" size={14} color="#ea580c" />
                </TouchableOpacity>
                <Text className="text-sm font-black text-[#1e2530] mx-3 w-4 text-center">
                  {paxDetails.children}
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    setPaxDetails(p => ({
                      ...p,
                      children: Math.min(10, p.children + 1),
                    }))
                  }
                  className="w-8 h-8 rounded-xl bg-[#ea580c] items-center justify-center"
                >
                  <Feather name="plus" size={14} color="#ffffff" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Infants */}
            <View className="flex-row items-center justify-between bg-[#fffbf7] border border-gray-200 rounded-2xl p-3.5 mb-4">
              <View>
                <Text className="text-xs font-extrabold text-[#1e2530]">
                  Infants
                </Text>
                <Text className="text-[10px] text-gray-400">Under 2 years</Text>
              </View>
              <View className="flex-row items-center">
                <TouchableOpacity
                  onPress={() =>
                    setPaxDetails(p => ({
                      ...p,
                      infants: Math.max(0, p.infants - 1),
                    }))
                  }
                  className="w-8 h-8 rounded-xl bg-orange-100 items-center justify-center"
                >
                  <Feather name="minus" size={14} color="#ea580c" />
                </TouchableOpacity>
                <Text className="text-sm font-black text-[#1e2530] mx-3 w-4 text-center">
                  {paxDetails.infants}
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    setPaxDetails(p => ({
                      ...p,
                      infants: Math.min(6, p.infants + 1),
                    }))
                  }
                  className="w-8 h-8 rounded-xl bg-[#ea580c] items-center justify-center"
                >
                  <Feather name="plus" size={14} color="#ffffff" />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => setTravellerModalVisible(false)}
              className="bg-[#ea580c] rounded-2xl py-3 items-center"
            >
              <Text className="text-xs font-extrabold text-white">Done</Text>
            </TouchableOpacity>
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
                  {[1, 2, 3, 4, 5].map(star => (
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
                  className="flex-1 bg-[#ea580c] py-3.5 rounded-2xl items-center justify-center shadow-md shadow-orange-600/20"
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

      {/* ───────── NAVIGATION DRAWER MENU (MenuSheet) ───────── */}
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
      Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) + 14 : 14,
    paddingBottom: 14,
    backgroundColor: C.header,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center' },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#fed7aa',
    overflow: 'hidden',
    backgroundColor: '#fff7ed',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarImg: { width: '100%', height: '100%' },
  userTextContainer: { justifyContent: 'center' },
  brandName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1e2530',
    letterSpacing: -0.2,
    maxWidth: 190,
  },
  brandSub: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ea580c',
    letterSpacing: 0.5,
    marginTop: 1,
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
});
