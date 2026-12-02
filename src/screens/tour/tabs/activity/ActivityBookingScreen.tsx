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
import { navigate as rootNavigate } from '../../../../utils/navigationRef';
import { MenuSheet } from '../../sheets/MenuSheet';
import DobCalendarPicker from '../../components/DobCalendarPicker';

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

const renderHtmlContent = (raw: string) => {
  if (!raw || typeof raw !== 'string') {
    return <Text style={styles.legalBodyText}>Information will be updated soon.</Text>;
  }

  let clean = raw
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&#39;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');

  if (!/<[a-z][\s\S]*>/i.test(clean)) {
    return <Text style={styles.legalBodyText}>{clean}</Text>;
  }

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
    .replace(/<[^>]+>/g, '')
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

interface ActivityBookingScreenProps {
  navigation: any;
  route: any;
}

export default function ActivityBookingScreen({
  navigation,
  route,
}: ActivityBookingScreenProps) {
  const dispatch = useDispatch();
  const params = route.params || {};

  const activityData = params.activityData || params.item || {};
  const bookingDate = params.bookingDate || params.date || 'Select Date';
  const paxDetails = params.paxDetails || {
    adults: 1,
    children: 0,
    infants: 0,
    pets: 0,
  };
  const passedTotalPrice = Number(params.totalPrice) || 0;

  // Redux Auth, Profile & Location state
  const { user, address: userAddress } = useSelector((state: any) => state.auth);
  const { profileData } = useSelector((state: any) => state.profile || {});
  const { countries, states, cities } = useSelector((state: any) => state.location);

  // Steps: 1 (Activity & Passengers) -> 2 (Billing & Contact) -> 3 (Review & Pay)
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [menuOpen, setMenuOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  // Policy & Terms content from activityData
  const policiesHtml =
    activityData?.policiesAndTerms?.find((p: any) => p.type === 'Policy')?.content ||
    'Standard cancellation policy applies. In case of cancellation within 48 hours of scheduled activity, fees may apply. Non-refundable bookings cannot be refunded.';
  const termsHtml =
    activityData?.policiesAndTerms?.find((p: any) => p.type === 'Terms')?.content ||
    'All guests must carry valid government photo ID. Primary guest must be at least 18 years of age. Follow the tour guide instructions at all times.';

  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showCancellationModal, setShowCancellationModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [createdLeadId, setCreatedLeadId] = useState<string | number | null>(null);

  // 🔴 Pax Calculation
  const totalGuests = Math.max(
    1,
    (Number(paxDetails?.adults) || 0) +
      (Number(paxDetails?.children) || 0) +
      (Number(paxDetails?.infants) || 0) +
      (Number(paxDetails?.pets) || 0)
  );

  // 🔴 Dynamic Travellers State based on totalGuests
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

  // Synchronize travellers count if totalGuests changes
  useEffect(() => {
    setTravellers(prev => {
      if (prev.length === totalGuests) return prev;
      return Array.from({ length: totalGuests }, (_, idx) => ({
        fname: prev[idx]?.fname || '',
        lname: prev[idx]?.lname || '',
        gender: prev[idx]?.gender || '',
        dob: prev[idx]?.dob || '',
      }));
    });
  }, [totalGuests]);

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
      Alert.alert('Validation Required', 'Please enter First Name and Last Name.');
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

  // 🔴 Step 2: Contact Form State - Starts empty, user fills manually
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

  // 🔴 TAX CALCULATION LOGIC (Matching Web Logic)
  const [selectedStateName, setSelectedStateName] = useState('');

  const hasIntraGst = activityData?.intraStateTaxRate;
  const hasInterGst = activityData?.interStateTaxRate;

  // Check if user's selected billing state is West Bengal
  const isWestBengal = selectedStateName.toLowerCase() === 'west bengal';
  const appliedGstRate = isWestBengal
    ? Number(hasIntraGst || 0)
    : Number(hasInterGst || 0);

  // Calculate Base Price
  const adultFee = Number(activityData?.adultFee) || 0;
  const kidFee = Number(activityData?.kidFee) || 0;
  const infantFee = Number(activityData?.infantFee) || 0;
  const guideFee = Number(activityData?.guideFee) || 0;

  const calculatedBasePrice =
    (Number(paxDetails?.adults) || 0) * adultFee +
    (Number(paxDetails?.children) || 0) * kidFee +
    (Number(paxDetails?.infants) || 0) * infantFee +
    guideFee;

  const totalBasePrice = passedTotalPrice > 0 ? passedTotalPrice : calculatedBasePrice;
  const totalTaxes = (totalBasePrice * appliedGstRate) / 100;
  const grandTotal = totalBasePrice + totalTaxes;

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

  // Image resolution (strictly real image, NO demo/static fallback)
  const activityImgUrl = useMemo(() => {
    const raw =
      activityData?.mainImg ||
      (activityData?.image &&
      !activityData.image.includes('unsplash.com') &&
      !activityData.image.includes('picsum.photos')
        ? activityData.image
        : '');
    if (!raw) return '';
    return resolveImageUrl(raw, 'activity');
  }, [activityData]);

  // Step 1 -> Step 2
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
      Alert.alert('Required Fields', 'Please fill in all mandatory contact details marked with *.');
      return;
    }
    setContactErrors({});
    setStep(3);
  };

  // 🔴 Final Pay Now Submission (Exact API Payload)
  const handlePayNow = async () => {
    if (!isAgreed) {
      Alert.alert('Agreement Required', 'Please agree to the Terms of Service and Cancellation Policy.');
      return;
    }
    if (user?.isActive === 'pending' || profileData?.isActive === 'pending') {
      Alert.alert(
        'Account Pending',
        'Your account is currently pending approval. You cannot make bookings until verified.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        serviceType: 'Activity',
        enquiryType: { enquiryType: 'TA' },
        bookingDetails: {
          destination: activityData?.cityId || '',
          travelType: 'Free Independent Traveler ( FIT)',
          startDate: bookingDate,
          endDate: bookingDate,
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
        paxDetails: { paxArr: travellers },
        requirements: {
          itinerary: { show: false, itineraryArr: [] },
          flight: { show: false, flightArr: [] },
          train: { show: false, trainArr: [] },
          hotel: { show: false, hotelArr: [] },
          car: { show: false, carArr: [] },
          activity: {
            show: true,
            activityArr: [
              {
                isForItinerary: false,
                cityId: activityData?.cityId || '',
                date: bookingDate,
                adultCount: paxDetails?.adults || 0,
                kidCount: paxDetails?.children || 0,
                infantCount: paxDetails?.infants || 0,
                activity: {
                  activityName: activityData?.activityName,
                  id: activityData?.id,
                },
              },
            ],
          },
        },
        savedRates: {
          itiTotal: grandTotal || 0,
          ratesTotal: totalBasePrice || 0,
          activityRates: [{ price: totalBasePrice, tax: totalTaxes }],
          roomRates: [],
          flightRates: [],
          trainRates: [],
          carRates: [],
        },
        status: 'ACT',
      };

      const result = await dispatch(submitServiceLead(payload) as any).unwrap();
      const leadId = result?.leadId || result?.resData?.id || result?.data?.leadId || 'SUBMITTED';
      setCreatedLeadId(leadId);
      setShowSuccessModal(true);
    } catch (err: any) {
      Alert.alert('Booking Error', err || 'Something went wrong while submitting booking details.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Location picker options filtering
  const pickerOptions = useMemo(() => {
    let list: Array<{ label: string; value: string | number }> = [];
    if (pickerModal.type === 'country') {
      const src = countries?.data || countries || [];
      list = src.map((c: any) => ({
        label: c.countryname || c.name || '',
        value: c.id,
      }));
    } else if (pickerModal.type === 'state') {
      const src = states?.data || states || [];
      list = src.map((s: any) => ({
        label: s.stateName || s.name || '',
        value: s.id,
      }));
    } else if (pickerModal.type === 'city') {
      const src = cities?.data || cities || [];
      list = src.map((c: any) => ({
        label: c.cityName || c.name || '',
        value: c.id,
      }));
    }
    if (!pickerSearch.trim()) return list;
    return list.filter(item =>
      item.label.toLowerCase().includes(pickerSearch.toLowerCase())
    );
  }, [pickerModal.type, countries, states, cities, pickerSearch]);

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

        {step < 3 ? (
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
        ) : (
          <View style={{ width: 36 }} />
        )}
      </View>

      {/* Page Title */}
      <View style={styles.titleWrap}>
        <Text style={styles.pageTitle}>
          {step === 1 && 'Activity Booking'}
          {step === 2 && 'Billing & Contact Details'}
          {step === 3 && 'Price Breakup & Review'}
        </Text>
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
          {/* STEP 1: ACTIVITY & PASSENGER DETAILS */}
          {/* ============================================================ */}
          {step === 1 && (
            <View>
              {/* Card 1: ACTIVITY SUMMARY */}
              <View style={styles.card}>
                <Text style={styles.sectionBadge}>YOUR ACTIVITY</Text>
                <View style={styles.stayHeaderRow}>
                  {activityImgUrl && !imgFailed ? (
                    <Image
                      source={{ uri: activityImgUrl }}
                      style={styles.stayThumb}
                      resizeMode="cover"
                      onError={() => setImgFailed(true)}
                    />
                  ) : (
                    <View style={styles.stayThumbPlaceholder}>
                      <Feather name="image" size={24} color="#9ca3af" />
                      <Text style={styles.noImgText}>No Image</Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.hotelTitle} numberOfLines={2}>
                      {activityData?.activityName || 'Activity Tour'}
                    </Text>
                    <View style={styles.starRow}>
                      <Ionicons name="star" size={13} color="#F59E0B" />
                      <Text style={styles.ratingText}>
                        {activityData?.rating ? String(activityData.rating).trim() : 'N/A'}
                      </Text>
                    </View>
                    <View style={styles.metaRow}>
                      {activityData?.cityName ? (
                        <View style={styles.metaPill}>
                          <Ionicons name="location-sharp" size={11} color="#dc2626" />
                          <Text style={styles.metaText}>{activityData.cityName}</Text>
                        </View>
                      ) : null}
                      {activityData?.duration ? (
                        <View style={styles.metaPill}>
                          <Ionicons name="time-outline" size={11} color="#ea580c" />
                          <Text style={styles.metaText}>{activityData.duration} Hrs</Text>
                        </View>
                      ) : null}
                      {guideFee > 0 && (
                        <View style={[styles.metaPill, { backgroundColor: '#ecfdf5' }]}>
                          <Feather name="user-check" size={11} color="#059669" />
                          <Text style={[styles.metaText, { color: '#059669' }]}>
                            Guide Included
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>

                {/* Booking Summary Strip */}
                <View style={styles.summaryStrip}>
                  <View style={styles.summaryCol}>
                    <Text style={styles.summaryLabel}>ACTIVITY DATE</Text>
                    <Text style={styles.summaryValue}>{bookingDate}</Text>
                    {activityData?.startTime ? (
                      <Text style={styles.summarySub}>Start: {activityData.startTime}</Text>
                    ) : null}
                  </View>
                  <View style={[styles.summaryCol, { borderLeftWidth: 1, borderLeftColor: '#f1e8de', paddingLeft: 12 }]}>
                    <Text style={styles.summaryLabel}>PASSENGERS</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                      <Ionicons name="people" size={14} color="#ea580c" style={{ marginRight: 4 }} />
                      <Text style={styles.summaryValue}>{totalGuests} Guest(s)</Text>
                    </View>
                    <Text style={styles.summarySub}>
                      {paxDetails?.adults || 1}A
                      {paxDetails?.children > 0 ? `, ${paxDetails.children}C` : ''}
                      {paxDetails?.infants > 0 ? `, ${paxDetails.infants}I` : ''}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Card 2: PASSENGERS LIST */}
              <View style={styles.card}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionTitle}>
                    {totalGuests} Passenger Details
                  </Text>
                  <Text style={styles.sectionSubtitle}>
                    Fill in details for each traveller
                  </Text>
                </View>

                <View style={styles.travellersGrid}>
                  {travellers.map((trav, idx) => {
                    const isFilled = Boolean(trav.fname || trav.lname);
                    return (
                      <View key={idx} style={styles.travellerCardWrap}>
                        {isFilled ? (
                          <View style={styles.travellerFilledCard}>
                            <View style={{ flex: 1 }}>
                              <View style={styles.paxNumBadge}>
                                <Text style={styles.paxNumBadgeText}>Passenger {idx + 1}</Text>
                              </View>
                              <Text style={styles.travellerName} numberOfLines={1}>
                                {trav.fname} {trav.lname}
                              </Text>
                              <Text style={styles.travellerMeta}>
                                {trav.gender || 'Not set'} {trav.dob ? `• DOB: ${trav.dob}` : ''}
                              </Text>
                            </View>
                            <View style={styles.travellerActionCol}>
                              <TouchableOpacity
                                style={styles.travellerEditBtn}
                                onPress={() => openTravellerModal(idx)}
                              >
                                <Text style={styles.travellerEditBtnText}>Edit</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.travellerClearBtn}
                                onPress={() => clearTraveller(idx)}
                              >
                                <Text style={styles.travellerClearBtnText}>Clear</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        ) : (
                          <TouchableOpacity
                            activeOpacity={0.8}
                            style={styles.travellerEmptyBox}
                            onPress={() => openTravellerModal(idx)}
                          >
                            <Text style={styles.travellerEmptyPlus}>+</Text>
                            <Text style={styles.travellerEmptyText}>
                              Add Passenger {idx + 1}
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            </View>
          )}

          {/* ============================================================ */}
          {/* STEP 2: BILLING & CONTACT DETAILS */}
          {/* ============================================================ */}
          {step === 2 && (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Billing & Contact Details</Text>
              <Text style={styles.sectionSubtitle}>
                Please provide client details for official invoices and vouchers
              </Text>

              {/* Client Name */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>
                  Client Name <Text style={styles.requiredAsterisk}>*</Text>
                </Text>
                <TextInput
                  style={[styles.input, contactErrors.clientName && styles.inputError]}
                  placeholder="Full Name"
                  placeholderTextColor="#9ca3af"
                  value={contactForm.clientName}
                  onChangeText={v => setContactForm(p => ({ ...p, clientName: v }))}
                />
                {contactErrors.clientName ? (
                  <Text style={styles.errorText}>{contactErrors.clientName}</Text>
                ) : null}
              </View>

              {/* Mobile Number with +91 prefix */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>
                  Mobile Number <Text style={styles.requiredAsterisk}>*</Text>
                </Text>
                <View style={styles.mobileRow}>
                  <View style={styles.countryCodeBox}>
                    <Text style={styles.countryCodeText}>+91</Text>
                  </View>
                  <TextInput
                    style={[
                      styles.input,
                      styles.mobileInput,
                      contactErrors.mobile && styles.inputError,
                    ]}
                    placeholder="10-digit mobile number"
                    placeholderTextColor="#9ca3af"
                    keyboardType="phone-pad"
                    maxLength={10}
                    value={contactForm.mobile}
                    onChangeText={v => setContactForm(p => ({ ...p, mobile: v }))}
                  />
                </View>
                {contactErrors.mobile ? (
                  <Text style={styles.errorText}>{contactErrors.mobile}</Text>
                ) : null}
              </View>

              {/* Email Address */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>
                  Email Address <Text style={styles.requiredAsterisk}>*</Text>
                </Text>
                <TextInput
                  style={[styles.input, contactErrors.email && styles.inputError]}
                  placeholder="email@example.com"
                  placeholderTextColor="#9ca3af"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={contactForm.email}
                  onChangeText={v => setContactForm(p => ({ ...p, email: v }))}
                />
                {contactErrors.email ? (
                  <Text style={styles.errorText}>{contactErrors.email}</Text>
                ) : null}
              </View>

              {/* Address */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>
                  Address <Text style={styles.requiredAsterisk}>*</Text>
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    styles.textArea,
                    contactErrors.address && styles.inputError,
                  ]}
                  placeholder="Complete street address"
                  placeholderTextColor="#9ca3af"
                  multiline
                  numberOfLines={3}
                  value={contactForm.address}
                  onChangeText={v => setContactForm(p => ({ ...p, address: v }))}
                />
                {contactErrors.address ? (
                  <Text style={styles.errorText}>{contactErrors.address}</Text>
                ) : null}
              </View>

              {/* Country Dropdown */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>
                  Country <Text style={styles.requiredAsterisk}>*</Text>
                </Text>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={[styles.dropdownBtn, contactErrors.country && styles.inputError]}
                  onPress={() => {
                    setPickerSearch('');
                    setPickerModal({
                      visible: true,
                      type: 'country',
                      title: 'Select Country',
                    });
                  }}
                >
                  <Text
                    style={
                      contactForm.country
                        ? styles.dropdownValueText
                        : styles.dropdownPlaceholderText
                    }
                  >
                    {contactForm.country || 'Select Country'}
                  </Text>
                  <Ionicons name="chevron-down" size={16} color="#c2410c" />
                </TouchableOpacity>
                {contactErrors.country ? (
                  <Text style={styles.errorText}>{contactErrors.country}</Text>
                ) : null}
              </View>

              {/* State Dropdown */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>
                  State <Text style={styles.requiredAsterisk}>*</Text>
                </Text>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={[styles.dropdownBtn, contactErrors.state && styles.inputError]}
                  onPress={() => {
                    if (!contactForm.countryId) {
                      Alert.alert('Notice', 'Please select Country first.');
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
                  <Text
                    style={
                      contactForm.state
                        ? styles.dropdownValueText
                        : styles.dropdownPlaceholderText
                    }
                  >
                    {contactForm.state || 'Select State'}
                  </Text>
                  <Ionicons name="chevron-down" size={16} color="#c2410c" />
                </TouchableOpacity>
                {contactErrors.state ? (
                  <Text style={styles.errorText}>{contactErrors.state}</Text>
                ) : null}
              </View>

              {/* City Dropdown */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>
                  City <Text style={styles.requiredAsterisk}>*</Text>
                </Text>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={[styles.dropdownBtn, contactErrors.city && styles.inputError]}
                  onPress={() => {
                    if (!contactForm.stateId) {
                      Alert.alert('Notice', 'Please select State first.');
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
                  <Text
                    style={
                      contactForm.city
                        ? styles.dropdownValueText
                        : styles.dropdownPlaceholderText
                    }
                  >
                    {contactForm.city || 'Select City'}
                  </Text>
                  <Ionicons name="chevron-down" size={16} color="#c2410c" />
                </TouchableOpacity>
                {contactErrors.city ? (
                  <Text style={styles.errorText}>{contactErrors.city}</Text>
                ) : null}
              </View>

              {/* Pin Code */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>
                  Pin Code <Text style={styles.requiredAsterisk}>*</Text>
                </Text>
                <TextInput
                  style={[styles.input, contactErrors.pincode && styles.inputError]}
                  placeholder="6-digit PIN code"
                  placeholderTextColor="#9ca3af"
                  keyboardType="number-pad"
                  maxLength={6}
                  value={contactForm.pincode}
                  onChangeText={v => setContactForm(p => ({ ...p, pincode: v }))}
                />
                {contactErrors.pincode ? (
                  <Text style={styles.errorText}>{contactErrors.pincode}</Text>
                ) : null}
              </View>

              {/* GSTIN (Optional) */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>GST NO. (Optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter GST Number"
                  placeholderTextColor="#9ca3af"
                  autoCapitalize="characters"
                  value={contactForm.gstNo}
                  onChangeText={v => setContactForm(p => ({ ...p, gstNo: v }))}
                />
              </View>
            </View>
          )}

          {/* ============================================================ */}
          {/* STEP 3: PRICE BREAKUP, POLICIES & PAY */}
          {/* ============================================================ */}
          {step === 3 && (
            <View>
              {/* Activity Mini Banner */}
              <View style={styles.card}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {activityImgUrl && !imgFailed ? (
                    <Image
                      source={{ uri: activityImgUrl }}
                      style={{ width: 60, height: 60, borderRadius: 14, marginRight: 12 }}
                      resizeMode="cover"
                      onError={() => setImgFailed(true)}
                    />
                  ) : (
                    <View
                      style={{
                        width: 60,
                        height: 60,
                        borderRadius: 14,
                        marginRight: 12,
                        backgroundColor: '#f3f4f6',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: 1,
                        borderColor: '#e5e7eb',
                      }}
                    >
                      <Feather name="image" size={20} color="#9ca3af" />
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: '#1e2530' }}>
                      {activityData?.activityName}
                    </Text>
                    <Text style={{ fontSize: 11, fontWeight: '600', color: '#ea580c', marginTop: 2 }}>
                      {bookingDate} • {totalGuests} Guest(s)
                    </Text>
                  </View>
                </View>
              </View>

              {/* Price Breakup Card */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Price Breakup</Text>
                <View style={{ height: 1, backgroundColor: '#f1e8de', marginVertical: 10 }} />

                {paxDetails?.adults > 0 && (
                  <View style={styles.priceRow}>
                    <Text style={styles.priceLabel}>
                      Adults ({paxDetails.adults} x ₹{adultFee})
                    </Text>
                    <Text style={styles.priceVal}>
                      ₹{(paxDetails.adults * adultFee).toFixed(2)}
                    </Text>
                  </View>
                )}

                {paxDetails?.children > 0 && (
                  <View style={styles.priceRow}>
                    <Text style={styles.priceLabel}>
                      Kids ({paxDetails.children} x ₹{kidFee})
                    </Text>
                    <Text style={styles.priceVal}>
                      ₹{(paxDetails.children * kidFee).toFixed(2)}
                    </Text>
                  </View>
                )}

                {paxDetails?.infants > 0 && (
                  <View style={styles.priceRow}>
                    <Text style={styles.priceLabel}>
                      Infants ({paxDetails.infants} x ₹{infantFee})
                    </Text>
                    <Text style={styles.priceVal}>
                      ₹{(paxDetails.infants * infantFee).toFixed(2)}
                    </Text>
                  </View>
                )}

                {guideFee > 0 && (
                  <View style={styles.priceRow}>
                    <Text style={styles.priceLabel}>Guide Fee</Text>
                    <Text style={styles.priceVal}>₹{guideFee.toFixed(2)}</Text>
                  </View>
                )}

                <View style={{ height: 1, backgroundColor: '#e5e7eb', marginVertical: 8 }} />

                <View style={styles.priceRow}>
                  <Text style={[styles.priceLabel, { fontWeight: '700', color: '#1e2530' }]}>
                    Base Price
                  </Text>
                  <Text style={[styles.priceVal, { fontSize: 15, fontWeight: '800' }]}>
                    ₹{totalBasePrice.toFixed(2)}
                  </Text>
                </View>

                {/* Taxes & GST */}
                <View style={styles.priceRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={styles.priceLabel}>Taxes & Fees</Text>
                    {appliedGstRate > 0 && (
                      <View style={styles.gstTag}>
                        <Text style={styles.gstTagText}>
                          {appliedGstRate}% {isWestBengal ? '(Intra-State)' : '(Inter-State)'}
                        </Text>
                      </View>
                    )}
                  </View>
                  {appliedGstRate > 0 ? (
                    <Text style={styles.priceVal}>₹{totalTaxes.toFixed(2)}</Text>
                  ) : (
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#ea580c' }}>
                      Tax will be applied later
                    </Text>
                  )}
                </View>

                {/* Grand Total Strip */}
                <View style={styles.grandTotalStrip}>
                  <Text style={styles.grandTotalLabel}>Total Amount</Text>
                  <Text style={styles.grandTotalVal}>₹{grandTotal.toFixed(2)}</Text>
                </View>
              </View>

              {/* Agreement Box */}
              <View style={styles.agreementBox}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.checkboxTouch}
                  onPress={() => setIsAgreed(!isAgreed)}
                >
                  <Ionicons
                    name={isAgreed ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={isAgreed ? '#ea580c' : '#9ca3af'}
                  />
                </TouchableOpacity>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.agreementText}>
                    By proceeding, I agree to the{' '}
                    <Text
                      style={styles.legalLink}
                      onPress={() => setShowTermsModal(true)}
                    >
                      Terms of Service
                    </Text>{' '}
                    and{' '}
                    <Text
                      style={styles.legalLink}
                      onPress={() => setShowCancellationModal(true)}
                    >
                      Cancellation Policy
                    </Text>
                    .
                  </Text>
                </View>
              </View>

              {/* Pending Approval Notice */}
              {(user?.isActive === 'pending' || profileData?.isActive === 'pending') && (
                <View style={styles.pendingBox}>
                  <MaterialIcons name="warning" size={18} color="#dc2626" />
                  <Text style={styles.pendingText}>
                    Your account is currently pending approval. You cannot make bookings until verified.
                  </Text>
                </View>
              )}

              {/* Important Information Box */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Important Information</Text>
                <View style={styles.infoItemRow}>
                  <Ionicons name="checkmark-circle" size={14} color="#16a34a" style={{ marginTop: 2 }} />
                  <Text style={styles.infoItemText}>
                    Primary Guest should be at least 18 years of age.
                  </Text>
                </View>
                <View style={styles.infoItemRow}>
                  <Ionicons name="checkmark-circle" size={14} color="#16a34a" style={{ marginTop: 2 }} />
                  <Text style={styles.infoItemText}>
                    Passport, Aadhaar, Driving License and Govt. ID are accepted as ID proof(s).
                  </Text>
                </View>
                <View style={styles.infoItemRow}>
                  <Ionicons name="checkmark-circle" size={14} color="#16a34a" style={{ marginTop: 2 }} />
                  <Text style={styles.infoItemText}>
                    Please carry a valid photo ID card for all passengers during the activity.
                  </Text>
                </View>
              </View>
            </View>
          )}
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
            onPress={handlePayNow}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.primaryActionBtnText}>PROCEED TO PAY</Text>
            )}
          </TouchableOpacity>
        )}
      </View>

      {/* Passenger DOB Picker Modal */}
      <DobCalendarPicker
        visible={travellerDobModalVisible}
        value={travellerForm.dob}
        onSelect={d => {
          setTravellerForm(p => ({ ...p, dob: d }));
          setTravellerDobModalVisible(false);
        }}
        onClose={() => setTravellerDobModalVisible(false)}
        title="Select Passenger Date of Birth"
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
                  ? `Edit Passenger ${(activeTravellerIndex ?? 0) + 1}`
                  : `Add Passenger ${(activeTravellerIndex ?? 0) + 1}`}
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
              {['Male', 'Female', 'Other'].map(g => (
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

            {/* DOB Trigger */}
            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.modalInput, { justifyContent: 'center' }]}
              onPress={() => setTravellerDobModalVisible(true)}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: travellerForm.dob ? '#1e2530' : '#9ca3af',
                }}
              >
                {travellerForm.dob || 'Select Date of Birth (dd-mm-yyyy)'}
              </Text>
            </TouchableOpacity>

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
                      setSelectedStateName(item.label);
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
              <Ionicons name="checkmark" size={36} color="#16a34a" />
            </View>
            <Text style={styles.successTitle}>Activity Lead Created!</Text>
            <Text style={styles.successSub}>
              Your activity booking lead has been created successfully.
            </Text>
            <View style={styles.leadIdBadge}>
              <Text style={styles.leadIdBadgeText}>Lead ID: {createdLeadId}</Text>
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

      {/* Navigation Drawer Menu */}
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
  safe: { flex: 1, backgroundColor: '#FFFDF9' },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  roundNavBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#c2410c',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.sm,
  },
  stepIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fed7aa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: {
    backgroundColor: '#c2410c',
  },
  stepDotText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#9a3412',
  },
  stepDotTextActive: {
    color: '#ffffff',
  },
  stepLine: {
    width: 24,
    height: 2,
    backgroundColor: '#fed7aa',
    marginHorizontal: 4,
  },
  stepLineActive: {
    backgroundColor: '#c2410c',
  },
  titleWrap: {
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  titleUnderline: {
    width: 44,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: '#ea580c',
    marginTop: 4,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 90,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: '#f1e8de',
    marginBottom: 14,
    ...shadow.sm,
  },
  sectionBadge: {
    fontSize: 10,
    fontWeight: '900',
    color: '#c2410c',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  stayHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  stayThumb: {
    width: 76,
    height: 76,
    borderRadius: 16,
    marginRight: 12,
    backgroundColor: '#f3f4f6',
  },
  stayThumbPlaceholder: {
    width: 76,
    height: 76,
    borderRadius: 16,
    marginRight: 12,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  noImgText: {
    fontSize: 8,
    fontWeight: '700',
    color: '#9ca3af',
    marginTop: 2,
  },
  hotelTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1e2530',
    lineHeight: 20,
  },
  starRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1e2530',
    marginLeft: 3,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff7ed',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginRight: 4,
  },
  metaText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1e2530',
    marginLeft: 3,
  },
  summaryStrip: {
    flexDirection: 'row',
    backgroundColor: '#fffbf7',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#fed7aa',
    padding: 12,
    marginTop: 4,
  },
  summaryCol: {
    flex: 1,
  },
  summaryLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#c2410c',
    letterSpacing: 0.5,
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1e2530',
    marginTop: 2,
  },
  summarySub: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6b7280',
    marginTop: 2,
  },
  sectionHeaderRow: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  sectionSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: '#6b7280',
    marginTop: 2,
  },
  travellersGrid: {
    marginTop: 4,
  },
  travellerCardWrap: {
    marginBottom: 10,
  },
  travellerFilledCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    borderRadius: 16,
    padding: 12,
  },
  paxNumBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#dcfce7',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 4,
  },
  paxNumBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#16a34a',
  },
  travellerName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1e2530',
  },
  travellerMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4b5563',
    marginTop: 2,
  },
  travellerActionCol: {
    flexDirection: 'row',
    gap: 6,
  },
  travellerEditBtn: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  travellerEditBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563eb',
  },
  travellerClearBtn: {
    backgroundColor: '#fef2f2',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  travellerClearBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#dc2626',
  },
  travellerEmptyBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#fed7aa',
    backgroundColor: '#fffaf5',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  travellerEmptyPlus: {
    fontSize: 22,
    fontWeight: '700',
    color: '#ea580c',
    marginBottom: 2,
  },
  travellerEmptyText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4b5563',
  },
  inputGroup: {
    marginTop: 12,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 6,
  },
  requiredAsterisk: {
    color: '#ea580c',
  },
  input: {
    backgroundColor: '#fffbf7',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    fontWeight: '600',
    color: '#1e2530',
  },
  inputError: {
    borderColor: '#dc2626',
    backgroundColor: '#fef2f2',
  },
  errorText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#dc2626',
    marginTop: 3,
  },
  mobileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  countryCodeBox: {
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginRight: 8,
  },
  countryCodeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e2530',
  },
  mobileInput: {
    flex: 1,
  },
  textArea: {
    height: 70,
    textAlignVertical: 'top',
  },
  dropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fffbf7',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  dropdownValueText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e2530',
  },
  dropdownPlaceholderText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#9ca3af',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  priceLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#4b5563',
  },
  priceVal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e2530',
  },
  gstTag: {
    backgroundColor: '#ffedd5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginLeft: 6,
  },
  gstTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#c2410c',
  },
  grandTotalStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff7ed',
    padding: 14,
    borderRadius: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#fed7aa',
  },
  grandTotalLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1e2530',
  },
  grandTotalVal: {
    fontSize: 20,
    fontWeight: '900',
    color: '#c2410c',
  },
  agreementBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
  },
  checkboxTouch: {
    marginTop: 1,
  },
  agreementText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#1e3a8a',
    lineHeight: 18,
  },
  legalLink: {
    fontWeight: '800',
    color: '#2563eb',
    textDecorationLine: 'underline',
  },
  pendingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
  },
  pendingText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: '#dc2626',
    marginLeft: 8,
  },
  infoItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 8,
  },
  infoItemText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    color: '#4b5563',
    marginLeft: 8,
    lineHeight: 17,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#f1e8de',
    ...shadow.md,
  },
  primaryActionBtn: {
    backgroundColor: '#c2410c',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledBtn: {
    backgroundColor: '#9ca3af',
  },
  primaryActionBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.3,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 20,
    ...shadow.md,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e2530',
  },
  modalInput: {
    backgroundColor: '#fffbf7',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    fontWeight: '600',
    color: '#1e2530',
    marginBottom: 10,
  },
  genderRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  genderPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fffbf7',
  },
  genderPillActive: {
    backgroundColor: '#c2410c',
    borderColor: '#c2410c',
  },
  genderPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4b5563',
  },
  genderPillTextActive: {
    color: '#ffffff',
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 10,
  },
  modalCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
  },
  modalCancelBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4b5563',
  },
  modalSaveBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#c2410c',
  },
  modalSaveBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff',
  },
  pickerSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  pickerSearchInput: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
    fontSize: 13,
    color: '#1e2530',
  },
  pickerOptionItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  pickerOptionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1e2530',
  },
  noOptionText: {
    textAlign: 'center',
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 16,
  },
  legalBodyText: {
    fontSize: 12,
    color: '#4b5563',
    lineHeight: 19,
  },
  policyListWrap: {
    marginTop: 4,
  },
  policyItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  policySubItemRow: {
    paddingLeft: 12,
  },
  policyBulletDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#ea580c',
    marginTop: 7,
    marginRight: 8,
  },
  policySubBulletDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#9ca3af',
    marginTop: 7,
    marginRight: 8,
  },
  policyMainBulletText: {
    fontWeight: '600',
    color: '#1e2530',
  },
  policySubBulletText: {
    color: '#4b5563',
  },
  successIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#dcfce7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0f172a',
    marginBottom: 4,
  },
  successSub: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  leadIdBadge: {
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 12,
    marginBottom: 16,
  },
  leadIdBadgeText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#16a34a',
  },
  returnHomeBtn: {
    backgroundColor: '#c2410c',
    borderRadius: 14,
    paddingHorizontal: 28,
    paddingVertical: 12,
  },
  returnHomeBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
});
