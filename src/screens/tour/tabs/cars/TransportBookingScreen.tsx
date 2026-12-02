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

const LegalFormattedContent = ({ htmlString }: { htmlString?: string }) => {
  if (!htmlString) {
    return (
      <Text style={styles.legalBodyText}>
        No specific terms or policies specified for this transport service. Standard rules and guidelines apply.
      </Text>
    );
  }

  const clean = htmlString
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .trim();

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
            style={[styles.policyItemRow, isSub && styles.policySubItemRow]}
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

interface TransportBookingScreenProps {
  navigation: any;
  route: any;
}

export default function TransportBookingScreen({
  navigation,
  route,
}: TransportBookingScreenProps) {
  const dispatch = useDispatch();
  const params = route.params || {};

  const serviceType = params.serviceType || (params.isBus ? 'Bus' : 'Car');
  const isBus = params.isBus || serviceType === 'Bus';
  const transportId = params.transportId || params.id;
  const routeId = params.routeId;
  const transportData = params.transportData || {};
  const transportName =
    transportData.name || params.transportName || (isBus ? 'Volvo Multi-Axle AC' : 'Innova Crysta');
  const selectedSeats: string[] = params.selectedSeats || [];
  const totalFare = Number(params.totalFare) || 0;
  const seatPrice = Number(params.seatPrice) || (totalFare / (selectedSeats.length || 1));
  const todayFormatted = useMemo(() => {
    const now = new Date();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${String(now.getDate()).padStart(2, '0')} ${months[now.getMonth()]}, ${now.getFullYear()}`;
  }, []);

  const journeyDate = useMemo(() => {
    const candidate = params.journeyDate;
    if (candidate) {
      try {
        const parsed = new Date(candidate);
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (!isNaN(parsed.getTime()) && parsed >= startOfToday) {
          return candidate;
        }
      } catch (e) {}
    }
    return todayFormatted;
  }, [params.journeyDate, todayFormatted]);
  const boardingPoint = params.boardingPoint || transportData.routeFrom || 'Siliguri';
  const droppingPoint = params.droppingPoint || transportData.routeTo || 'Darjeeling';
  const departureTime = params.departureTime || '08:00';
  const arrivalTime = params.arrivalTime || '11:00';

  // Redux Auth & Location state
  const { user, address: userAddress } = useSelector((state: any) => state.auth);
  const { countries, states, cities } = useSelector((state: any) => state.location);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [menuOpen, setMenuOpen] = useState(false);

  // Policy & Terms content from transportData
  const policiesHtml =
    transportData?.policiesAndTerms?.find((p: any) => p.type === 'Policy')?.content ||
    'Cancellation requests made 24 hours prior to departure are eligible for a 70% refund. Cancellations made within 24 hours of departure are strictly non-refundable.';
  const termsHtml =
    transportData?.policiesAndTerms?.find((p: any) => p.type === 'Terms')?.content ||
    'Passengers must carry a valid government-issued photo ID during travel. Smoking and alcohol consumption inside the vehicle are strictly prohibited. Luggage allowance: up to 15kg per passenger.';

  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showCancellationModal, setShowCancellationModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [createdLeadId, setCreatedLeadId] = useState<string | number | null>(null);

  // Price calculations - No GST for transport booking leads
  const totalBasePrice = totalFare > 0 ? totalFare : seatPrice * Math.max(1, selectedSeats.length);
  const taxRate = 0; // No GST on this page
  const totalTaxes = 0;
  const grandTotal = totalBasePrice + totalTaxes;

  // Step 2: Travellers (PAX) list - exactly one entry per selected seat (or 1 for full car)
  const initialPaxCount = Math.max(selectedSeats.length, 1);
  const [travellers, setTravellers] = useState<
    Array<{ seatNumber?: string; fname: string; lname: string; gender: string; dob: string }>
  >(() =>
    Array.from({ length: initialPaxCount }, (_, i) => ({
      seatNumber: selectedSeats[i] || `seat${i + 1}`,
      fname: '',
      lname: '',
      gender: 'Male',
      dob: '',
    }))
  );

  const totalAdultsCount = travellers.length;
  const totalChildrenCount = 0;
  const totalInfantsCount = 0;
  const totalGuests = travellers.length;

  useEffect(() => {
    const count = Math.max(selectedSeats.length, 1);
    setTravellers(prev =>
      Array.from({ length: count }, (_, i) => ({
        seatNumber: selectedSeats[i] || `seat${i + 1}`,
        fname: prev[i]?.fname || '',
        lname: prev[i]?.lname || '',
        gender: prev[i]?.gender || 'Male',
        dob: prev[i]?.dob || '',
      }))
    );
  }, [selectedSeats]);

  // Active traveller modal
  const [activeTravellerIndex, setActiveTravellerIndex] = useState<number | null>(null);
  const [travellerDobModalVisible, setTravellerDobModalVisible] = useState(false);
  const [travellerForm, setTravellerForm] = useState({
    seatNumber: '',
    fname: '',
    lname: '',
    gender: 'Male',
    dob: '',
  });

  const openTravellerModal = (index: number) => {
    setActiveTravellerIndex(index);
    const existing = travellers[index];
    setTravellerForm({
      seatNumber: existing?.seatNumber || selectedSeats[index] || `seat${index + 1}`,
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
      next[index] = {
        seatNumber: selectedSeats[index] || `seat${index + 1}`,
        fname: '',
        lname: '',
        gender: 'Male',
        dob: '',
      };
      return next;
    });
  };

  // Step 2: Contact Form State - Starts completely empty, user enters details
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

  const [vehicleImgFailed, setVehicleImgFailed] = useState(false);

  // Image helper
  const vehicleImgUrl = useMemo(() => {
    const raw =
      transportData?.image ||
      (transportData?.mainImg
        ? resolveImageUrl(transportData.mainImg, 'transport')
        : '');
    if (raw && !raw.includes('unsplash.com') && !raw.includes('picsum.photos')) {
      return raw;
    }
    return '';
  }, [transportData]);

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
      Alert.alert('Required Fields', 'Please fill in all mandatory billing and contact details marked with *.');
      return;
    }
    setContactErrors({});
    setStep(3);
  };

  // Final Step 3 -> Submit Service Lead
  const handleBookNow = async () => {
    if (!isAgreed) {
      Alert.alert('Terms & Conditions', 'Please agree to the Terms & Conditions and Cancellation Policy to proceed.');
      return;
    }

    try {
      setIsSubmitting(true);

      const payload = {
        serviceType: serviceType || 'Car',
        enquiryType: { enquiryType: 'TA' },
        bookingDetails: {
          destination:
            transportData?.cityId ||
            params.cityId ||
            contactForm.cityId ||
            '',
          travelType: 'Free Independent Traveler ( FIT)',
          startDate: journeyDate,
          endDate: journeyDate,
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
          paxArr: travellers.map((t, idx) => ({
            fname: t.fname || '',
            lname: t.lname || '',
            gender: t.gender || 'Male',
            dob: t.dob || '',
            seatNumber: t.seatNumber || selectedSeats[idx] || `Seat ${idx + 1}`,
          })),
        },
        requirements: {
          itinerary: { show: false, itineraryArr: [] },
          flight: { show: false, flightArr: [] },
          train: { show: false, trainArr: [] },
          hotel: { show: false, hotelArr: [] },
          car: {
            show: true,
            carArr: [
              {
                isForItinerary: false,
                cityId:
                  transportData?.cityId ||
                  params.cityId ||
                  contactForm.cityId ||
                  '',
                fromDate: journeyDate,
                toDate: journeyDate,
                departure:
                  transportData?.departure || boardingPoint || '',
                destination:
                  transportData?.destination || droppingPoint || '',
                noOfSeats: (selectedSeats.length || initialPaxCount || 1).toString(),
                transport: {
                  transportName:
                    transportData?.transportName || transportName || '',
                  id: transportData?.id || transportId || '',
                },
                seats: selectedSeats,
              },
            ],
          },
          activity: { show: false, activityArr: [] },
        },
        savedRates: {
          itiTotal: grandTotal || 0,
          ratesTotal: totalBasePrice || 0,
          carRates: [
            {
              price: totalBasePrice,
              tax: totalTaxes,
            },
          ],
          roomRates: [],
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
          label: s?.statename || s?.name || '',
          value: String(s?.id || ''),
        })) || [];
      return q ? list.filter((i: any) => String(i?.label || '').toLowerCase().includes(q)) : list;
    }
    if (pickerModal.type === 'city') {
      const list =
        cities?.map((ci: any) => ({
          label: ci?.cityName || ci?.name || '',
          value: String(ci?.id || ''),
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
          {/* STEP 1: VEHICLE & JOURNEY DETAILS */}
          {/* ============================================================ */}
          {step === 1 && (
            <View>
              {/* Card 1: YOUR VEHICLE */}
              <View style={styles.card}>
                <Text style={styles.sectionBadge}>YOUR VEHICLE & ROUTE</Text>
                <View style={styles.stayHeaderRow}>
                  {vehicleImgUrl && !vehicleImgFailed ? (
                    <Image
                      source={{ uri: vehicleImgUrl }}
                      style={styles.stayThumb}
                      resizeMode="cover"
                      onError={() => setVehicleImgFailed(true)}
                    />
                  ) : (
                    <View
                      style={[
                        styles.stayThumb,
                        {
                          backgroundColor: '#f3f4f6',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderWidth: 1,
                          borderColor: '#e5e7eb',
                        },
                      ]}
                    >
                      <Feather name="image" size={20} color="#9ca3af" />
                      <Text
                        style={{
                          fontSize: 8,
                          fontWeight: '700',
                          color: '#9ca3af',
                          marginTop: 2,
                          textAlign: 'center',
                        }}
                      >
                        No Image
                      </Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.hotelTitle} numberOfLines={1}>
                      {transportName}
                    </Text>
                    <View style={styles.badgeRow}>
                      <View style={styles.roomTypePill}>
                        <Text style={styles.roomTypePillText}>
                          {isBus ? 'Bus Service' : 'Car Rental'}
                        </Text>
                      </View>
                      <View style={styles.planPill}>
                        <Text style={styles.planPillText}>
                          {transportData.ac || 'AC'}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                <View style={styles.hDivider} />

                {/* Route & Times */}
                <View style={styles.routeContainer}>
                  <View style={styles.routeRow}>
                    <View style={styles.routeIconBox}>
                      <Ionicons name="location" size={16} color="#E05A1B" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.routeLabel}>BOARDING POINT</Text>
                      <Text style={styles.routeValue}>{boardingPoint}</Text>
                      <Text style={styles.routeSubText}>Departure: {departureTime}</Text>
                    </View>
                  </View>

                  <View style={styles.routeConnectorLine} />

                  <View style={styles.routeRow}>
                    <View style={styles.routeIconBox}>
                      <Ionicons name="flag" size={16} color="#16a34a" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.routeLabel}>DROPPING POINT</Text>
                      <Text style={styles.routeValue}>{droppingPoint}</Text>
                      <Text style={styles.routeSubText}>Arrival: {arrivalTime}</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.hDivider} />

                {/* Date & Seats Summary */}
                <View style={styles.dateRow}>
                  <View style={styles.dateCol}>
                    <Text style={styles.dateColLabel}>JOURNEY DATE</Text>
                    <Text style={styles.dateColVal}>{journeyDate}</Text>
                  </View>
                  <View style={styles.dateCol}>
                    <Text style={styles.dateColLabel}>SELECTED SEATS</Text>
                    <Text style={[styles.dateColVal, { color: '#E05A1B', fontWeight: '800' }]}>
                      {selectedSeats.length > 0 ? selectedSeats.join(', ') : 'Full Car'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Card 2: FARE BREAKDOWN */}
              <View style={styles.card}>
                <Text style={styles.sectionBadge}>PRICE SUMMARY</Text>
                <View style={styles.priceRow}>
                  <Text style={styles.priceItemLabel}>
                    Base Transport Fare ({selectedSeats.length > 0 ? `${selectedSeats.length} Seats` : 'Full Vehicle'})
                  </Text>
                  <Text style={styles.priceItemVal}>₹{totalBasePrice.toFixed(2)}</Text>
                </View>
                <View style={styles.hDivider} />
                <View style={styles.priceRow}>
                  <Text style={styles.grandTotalLabel}>Total Amount</Text>
                  <Text style={styles.grandTotalVal}>₹{grandTotal.toFixed(2)}</Text>
                </View>
              </View>
            </View>
          )}

          {/* ============================================================ */}
          {/* STEP 2: CONTACT & TRAVELLER DETAILS */}
          {/* ============================================================ */}
          {step === 2 && (
            <View>
              {/* Card 1: CONTACT / BILLING DETAILS */}
              <View style={styles.card}>
                <Text style={styles.sectionBadge}>CONTACT & BILLING DETAILS</Text>

                <View style={styles.formField}>
                  <Text style={styles.fieldLabel}>Client Name *</Text>
                  <TextInput
                    style={[styles.input, contactErrors.clientName && styles.inputError]}
                    placeholder="Enter full name"
                    placeholderTextColor="#9ca3af"
                    value={contactForm.clientName}
                    onChangeText={t => {
                      setContactForm(p => ({ ...p, clientName: t }));
                      setContactErrors(e => ({ ...e, clientName: '' }));
                    }}
                  />
                  {contactErrors.clientName ? (
                    <Text style={styles.errorText}>{contactErrors.clientName}</Text>
                  ) : null}
                </View>

                <View style={styles.rowFields}>
                  <View style={[styles.formField, { flex: 1, marginRight: 8 }]}>
                    <Text style={styles.fieldLabel}>Mobile Number *</Text>
                    <TextInput
                      style={[styles.input, contactErrors.mobile && styles.inputError]}
                      placeholder="10 digit number"
                      placeholderTextColor="#9ca3af"
                      keyboardType="phone-pad"
                      maxLength={15}
                      value={contactForm.mobile}
                      onChangeText={t => {
                        setContactForm(p => ({ ...p, mobile: t }));
                        setContactErrors(e => ({ ...e, mobile: '' }));
                      }}
                    />
                    {contactErrors.mobile ? (
                      <Text style={styles.errorText}>{contactErrors.mobile}</Text>
                    ) : null}
                  </View>

                  <View style={[styles.formField, { flex: 1, marginLeft: 8 }]}>
                    <Text style={styles.fieldLabel}>Email Address *</Text>
                    <TextInput
                      style={[styles.input, contactErrors.email && styles.inputError]}
                      placeholder="email@example.com"
                      placeholderTextColor="#9ca3af"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      value={contactForm.email}
                      onChangeText={t => {
                        setContactForm(p => ({ ...p, email: t }));
                        setContactErrors(e => ({ ...e, email: '' }));
                      }}
                    />
                    {contactErrors.email ? (
                      <Text style={styles.errorText}>{contactErrors.email}</Text>
                    ) : null}
                  </View>
                </View>

                {/* Country, State, City */}
                <View style={styles.rowFields}>
                  <View style={[styles.formField, { flex: 1, marginRight: 8 }]}>
                    <Text style={styles.fieldLabel}>Country *</Text>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      style={[styles.pickerBtn, contactErrors.country && styles.inputError]}
                      onPress={() => {
                        setPickerModal({ visible: true, type: 'country', title: 'Select Country' });
                        setPickerSearch('');
                      }}
                    >
                      <Text
                        style={[
                          styles.pickerBtnText,
                          !contactForm.country && styles.pickerPlaceholder,
                        ]}
                        numberOfLines={1}
                      >
                        {contactForm.country || 'Select Country'}
                      </Text>
                      <Ionicons name="chevron-down" size={14} color="#6b7280" />
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.formField, { flex: 1, marginLeft: 8 }]}>
                    <Text style={styles.fieldLabel}>State *</Text>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      style={[styles.pickerBtn, contactErrors.state && styles.inputError]}
                      onPress={() => {
                        if (!contactForm.countryId) {
                          Alert.alert('Notice', 'Please select a country first.');
                          return;
                        }
                        setPickerModal({ visible: true, type: 'state', title: 'Select State' });
                        setPickerSearch('');
                      }}
                    >
                      <Text
                        style={[
                          styles.pickerBtnText,
                          !contactForm.state && styles.pickerPlaceholder,
                        ]}
                        numberOfLines={1}
                      >
                        {contactForm.state || 'Select State'}
                      </Text>
                      <Ionicons name="chevron-down" size={14} color="#6b7280" />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.rowFields}>
                  <View style={[styles.formField, { flex: 1, marginRight: 8 }]}>
                    <Text style={styles.fieldLabel}>City *</Text>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      style={[styles.pickerBtn, contactErrors.city && styles.inputError]}
                      onPress={() => {
                        if (!contactForm.stateId) {
                          Alert.alert('Notice', 'Please select a state first.');
                          return;
                        }
                        setPickerModal({ visible: true, type: 'city', title: 'Select City' });
                        setPickerSearch('');
                      }}
                    >
                      <Text
                        style={[
                          styles.pickerBtnText,
                          !contactForm.city && styles.pickerPlaceholder,
                        ]}
                        numberOfLines={1}
                      >
                        {contactForm.city || 'Select City'}
                      </Text>
                      <Ionicons name="chevron-down" size={14} color="#6b7280" />
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.formField, { flex: 1, marginLeft: 8 }]}>
                    <Text style={styles.fieldLabel}>Pincode *</Text>
                    <TextInput
                      style={[styles.input, contactErrors.pincode && styles.inputError]}
                      placeholder="6 digits"
                      placeholderTextColor="#9ca3af"
                      keyboardType="number-pad"
                      maxLength={10}
                      value={contactForm.pincode}
                      onChangeText={t => {
                        setContactForm(p => ({ ...p, pincode: t }));
                        setContactErrors(e => ({ ...e, pincode: '' }));
                      }}
                    />
                  </View>
                </View>

                <View style={styles.formField}>
                  <Text style={styles.fieldLabel}>Address *</Text>
                  <TextInput
                    style={[styles.input, contactErrors.address && styles.inputError]}
                    placeholder="Enter complete street address"
                    placeholderTextColor="#9ca3af"
                    value={contactForm.address}
                    onChangeText={t => {
                      setContactForm(p => ({ ...p, address: t }));
                      setContactErrors(e => ({ ...e, address: '' }));
                    }}
                  />
                </View>

                <View style={styles.formField}>
                  <Text style={styles.fieldLabel}>GSTIN (Optional)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. 19AAAAA0000A1Z5"
                    placeholderTextColor="#9ca3af"
                    autoCapitalize="characters"
                    value={contactForm.gstNo}
                    onChangeText={t => setContactForm(p => ({ ...p, gstNo: t }))}
                  />
                </View>
              </View>

              {/* Card 2: TRAVELLERS DETAILS (PAX) */}
              <View style={styles.card}>
                <Text style={styles.sectionBadge}>TRAVELLERS DETAILS (PAX)</Text>
                <Text style={styles.travellerSectionSubtitle}>
                  Please provide details for each passenger.
                </Text>

                {travellers.map((trav, idx) => {
                  const hasData = Boolean(trav.fname && trav.lname);
                  return (
                    <View key={idx} style={styles.travellerItemCard}>
                      <View style={styles.travellerItemHeader}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <View style={styles.seatBadgePill}>
                            <Text style={styles.seatBadgePillText}>
                              {trav.seatNumber || selectedSeats[idx] || `Seat ${idx + 1}`}
                            </Text>
                          </View>
                          <Text style={styles.travellerItemTitle}>
                            Passenger {idx + 1}
                          </Text>
                        </View>
                        {hasData && (
                          <TouchableOpacity
                            onPress={() => clearTraveller(idx)}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                          >
                            <Ionicons name="trash-outline" size={16} color="#ef4444" />
                          </TouchableOpacity>
                        )}
                      </View>

                      {hasData ? (
                        <View style={styles.travellerSummaryRow}>
                          <Text style={styles.travellerNameTxt}>
                            {trav.fname} {trav.lname} ({trav.gender})
                          </Text>
                          {trav.dob ? (
                            <Text style={styles.travellerDobTxt}>DOB: {trav.dob}</Text>
                          ) : null}
                          <TouchableOpacity
                            onPress={() => openTravellerModal(idx)}
                            style={styles.editTravBtn}
                          >
                            <Text style={styles.editTravBtnText}>Edit Details</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() => openTravellerModal(idx)}
                          style={styles.addTravellerBtn}
                        >
                          <Ionicons name="add-circle-outline" size={16} color="#E05A1B" style={{ marginRight: 6 }} />
                          <Text style={styles.addTravellerBtnText}>Fill Passenger Details</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* ============================================================ */}
          {/* STEP 3: REVIEW & FINAL CONFIRMATION */}
          {/* ============================================================ */}
          {step === 3 && (
            <View>
              {/* Card 1: TRIP & VEHICLE REVIEW */}
              <View style={styles.card}>
                <Text style={styles.sectionBadge}>TRIP & VEHICLE REVIEW</Text>
                <Text style={styles.hotelTitle}>{transportName}</Text>
                <Text style={styles.priceSubHead}>
                  {isBus ? 'Bus Service' : 'Car Rental'} · {selectedSeats.length > 0 ? selectedSeats.join(', ') : 'Full Vehicle'} · {totalGuests} Guests
                </Text>

                <View style={styles.reviewRouteBox}>
                  <View style={styles.reviewRouteRow}>
                    <Text style={styles.reviewRouteLabel}>Route:</Text>
                    <Text style={styles.reviewRouteVal}>
                      {boardingPoint} → {droppingPoint}
                    </Text>
                  </View>
                  <View style={styles.reviewRouteRow}>
                    <Text style={styles.reviewRouteLabel}>Date & Time:</Text>
                    <Text style={styles.reviewRouteVal}>
                      {journeyDate} ({departureTime} - {arrivalTime})
                    </Text>
                  </View>
                </View>
              </View>

              {/* Card 2: CONTACT & BILLING SUMMARY */}
              <View style={styles.card}>
                <Text style={styles.sectionBadge}>BILLING DETAILS</Text>
                <Text style={styles.reviewContactName}>{contactForm.clientName}</Text>
                <Text style={styles.reviewContactDetail}>
                  Phone: {contactForm.mobile} · Email: {contactForm.email}
                </Text>
                <Text style={styles.reviewContactDetail}>
                  Address: {contactForm.address}, {contactForm.city}, {contactForm.state} - {contactForm.pincode}
                </Text>
              </View>

              {/* Card 3: POLICIES & TERMS */}
              <View style={styles.card}>
                <Text style={styles.sectionBadge}>POLICIES & TERMS</Text>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setShowCancellationModal(true)}
                  style={styles.policyRowBtn}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <MaterialCommunityIcons name="file-document-outline" size={18} color="#E05A1B" style={{ marginRight: 8 }} />
                    <Text style={styles.policyRowBtnText}>Cancellation Policy</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#6b7280" />
                </TouchableOpacity>

                <View style={styles.hDivider} />

                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setShowTermsModal(true)}
                  style={styles.policyRowBtn}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <MaterialCommunityIcons name="shield-check-outline" size={18} color="#E05A1B" style={{ marginRight: 8 }} />
                    <Text style={styles.policyRowBtnText}>Terms & Conditions</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#6b7280" />
                </TouchableOpacity>

                <View style={styles.hDivider} />

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setIsAgreed(!isAgreed)}
                  style={styles.checkboxRow}
                >
                  <Ionicons
                    name={isAgreed ? 'checkbox' : 'square-outline'}
                    size={20}
                    color={isAgreed ? '#E05A1B' : '#9ca3af'}
                    style={{ marginRight: 8 }}
                  />
                  <Text style={styles.checkboxLabel}>
                    I agree to the Terms & Conditions and Cancellation Policy
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Card 4: PRICE BREAKUP */}
              <View style={styles.card}>
                <Text style={styles.sectionBadge}>PRICE BREAKUP</Text>
                <View style={styles.priceRow}>
                  <Text style={styles.priceItemLabel}>Base Fare</Text>
                  <Text style={styles.priceItemVal}>₹{totalBasePrice.toFixed(2)}</Text>
                </View>
                <View style={styles.hDivider} />
                <View style={styles.priceRow}>
                  <Text style={styles.grandTotalLabel}>Total Amount Payable</Text>
                  <Text style={styles.grandTotalVal}>₹{grandTotal.toFixed(2)}</Text>
                </View>
              </View>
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
            disabled={!isAgreed || isSubmitting}
            style={[
              styles.primaryActionBtn,
              (!isAgreed || isSubmitting) && styles.disabledBtn,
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

      {/* Traveller Edit Modal */}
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
                Passenger Details ({travellerForm.seatNumber})
              </Text>
              <TouchableOpacity onPress={() => setActiveTravellerIndex(null)}>
                <Ionicons name="close" size={20} color="#333" />
              </TouchableOpacity>
            </View>

            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>First Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="First name"
                placeholderTextColor="#9ca3af"
                value={travellerForm.fname}
                onChangeText={t => setTravellerForm(p => ({ ...p, fname: t }))}
              />
            </View>

            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>Last Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="Last name"
                placeholderTextColor="#9ca3af"
                value={travellerForm.lname}
                onChangeText={t => setTravellerForm(p => ({ ...p, lname: t }))}
              />
            </View>

            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>Date of Birth</Text>
              <TouchableOpacity
                activeOpacity={0.8}
                style={[styles.input, { justifyContent: 'center' }]}
                onPress={() => setTravellerDobModalVisible(true)}
              >
                <Text style={{ color: travellerForm.dob ? '#111827' : '#9ca3af', fontSize: 13, fontWeight: '600' }}>
                  {travellerForm.dob ? formatDisplayDate(travellerForm.dob) : 'Select Date of Birth'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>Gender</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {['Male', 'Female', 'Other'].map(g => (
                  <TouchableOpacity
                    key={g}
                    onPress={() => setTravellerForm(p => ({ ...p, gender: g }))}
                    style={[
                      styles.genderPill,
                      travellerForm.gender === g && styles.genderPillActive,
                    ]}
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
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.primaryActionBtn}
              onPress={saveTraveller}
            >
              <Text style={styles.primaryActionBtnText}>Save Passenger</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Date of Birth Picker Modal for Passenger */}
      <DobCalendarPicker
        visible={travellerDobModalVisible}
        value={travellerForm.dob}
        onSelect={dateStr => {
          setTravellerForm(p => ({ ...p, dob: dateStr }));
          setTravellerDobModalVisible(false);
        }}
        onClose={() => setTravellerDobModalVisible(false)}
        title={`Date of Birth (${travellerForm.seatNumber})`}
      />

      {/* Picker Modal (Country, State, City) */}
      <Modal
        visible={pickerModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerModal(p => ({ ...p, visible: false }))}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '80%' }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>{pickerModal.title}</Text>
              <TouchableOpacity onPress={() => setPickerModal(p => ({ ...p, visible: false }))}>
                <Ionicons name="close" size={20} color="#333" />
              </TouchableOpacity>
            </View>

            <TextInput
              style={[styles.input, { marginBottom: 12 }]}
              placeholder="Search..."
              placeholderTextColor="#9ca3af"
              value={pickerSearch}
              onChangeText={setPickerSearch}
            />

            <ScrollView showsVerticalScrollIndicator={false}>
              {pickerOptions.map((opt: any, idx: number) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.pickerOptionRow}
                  onPress={() => {
                    if (pickerModal.type === 'country') {
                      setContactForm(p => ({
                        ...p,
                        country: opt.label,
                        countryId: opt.value,
                        state: '',
                        stateId: '',
                        city: '',
                        cityId: '',
                      }));
                    } else if (pickerModal.type === 'state') {
                      setContactForm(p => ({
                        ...p,
                        state: opt.label,
                        stateId: opt.value,
                        city: '',
                        cityId: '',
                      }));
                    } else if (pickerModal.type === 'city') {
                      setContactForm(p => ({
                        ...p,
                        city: opt.label,
                        cityId: opt.value,
                      }));
                    }
                    setPickerModal(p => ({ ...p, visible: false }));
                  }}
                >
                  <Text style={styles.pickerOptionText}>{opt.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Terms Modal */}
      <Modal
        visible={showTermsModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTermsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '70%' }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Terms & Conditions</Text>
              <TouchableOpacity onPress={() => setShowTermsModal(false)}>
                <Ionicons name="close" size={20} color="#333" />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <LegalFormattedContent htmlString={termsHtml} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Cancellation Modal */}
      <Modal
        visible={showCancellationModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCancellationModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '70%' }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Cancellation Policy</Text>
              <TouchableOpacity onPress={() => setShowCancellationModal(false)}>
                <Ionicons name="close" size={20} color="#333" />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <LegalFormattedContent htmlString={policiesHtml} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Success Modal */}
      <Modal
        visible={showSuccessModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setShowSuccessModal(false);
          navigation.navigate('Home');
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { alignItems: 'center', paddingVertical: 28 }]}>
            <View style={styles.successIconCircle}>
              <Ionicons name="checkmark" size={32} color="#fff" />
            </View>
            <Text style={styles.successTitle}>Booking Submitted!</Text>
            <Text style={styles.successSub}>
              Your {serviceType} booking inquiry has been recorded successfully.
            </Text>
            {createdLeadId && (
              <View style={styles.leadIdBadge}>
                <Text style={styles.leadIdBadgeText}>Lead ID: #{createdLeadId}</Text>
              </View>
            )}
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.primaryActionBtn, { width: '100%', marginTop: 20 }]}
              onPress={() => {
                setShowSuccessModal(false);
                navigation.navigate('Booking');
              }}
            >
              <Text style={styles.primaryActionBtnText}>View Bookings</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              style={{ marginTop: 12, paddingVertical: 6 }}
              onPress={() => {
                setShowSuccessModal(false);
                navigation.navigate('Home');
              }}
            >
              <Text style={{ color: '#6b7280', fontSize: 13, fontWeight: '600' }}>
                Back to Home
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Drawer Menu */}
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
  safe: { flex: 1, backgroundColor: '#FAF6F0' },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FAF6F0',
  },
  roundNavBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E05A1B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: {
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  pageTitle: {
    fontSize: 20,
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
    paddingBottom: 24,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#f1e8de',
    ...shadow,
  },
  sectionBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: '#E05A1B',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  stayHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stayThumb: {
    width: 64,
    height: 64,
    borderRadius: 14,
    marginRight: 12,
    backgroundColor: '#e5e7eb',
  },
  stayThumbPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 14,
    marginRight: 12,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hotelTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e2530',
    marginBottom: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  roomTypePill: {
    backgroundColor: '#fff3eb',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#fed7aa',
  },
  roomTypePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#c2410c',
  },
  planPill: {
    backgroundColor: '#f0fdf4',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  planPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#16a34a',
  },
  hDivider: {
    height: 1,
    backgroundColor: '#f3f4f6',
    marginVertical: 12,
  },
  routeContainer: {
    paddingVertical: 4,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  routeIconBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#fff7ed',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  routeConnectorLine: {
    width: 2,
    height: 16,
    backgroundColor: '#fdba74',
    marginLeft: 13,
    marginVertical: 2,
  },
  routeLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#9ca3af',
    letterSpacing: 0.5,
  },
  routeValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e2530',
  },
  routeSubText: {
    fontSize: 11,
    color: '#6b7280',
    fontWeight: '500',
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dateCol: {
    flex: 1,
  },
  dateColLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#9ca3af',
    marginBottom: 2,
  },
  dateColVal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e2530',
  },
  stepperContainer: {
    gap: 12,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  stepperTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e2530',
  },
  stepperSub: {
    fontSize: 11,
    color: '#6b7280',
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 2,
  },
  stepBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
  },
  stepBtnDisabled: {
    opacity: 0.4,
  },
  stepBtnTxt: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e2530',
  },
  stepValTxt: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e2530',
    paddingHorizontal: 12,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  priceItemLabel: {
    fontSize: 12,
    color: '#4b5563',
    fontWeight: '600',
  },
  priceItemVal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e2530',
  },
  grandTotalLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1e2530',
  },
  grandTotalVal: {
    fontSize: 16,
    fontWeight: '900',
    color: '#E05A1B',
  },
  formField: {
    marginBottom: 12,
  },
  rowFields: {
    flexDirection: 'row',
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 4,
  },
  input: {
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#1e2530',
  },
  inputError: {
    borderColor: '#ef4444',
    backgroundColor: '#fef2f2',
  },
  errorText: {
    fontSize: 10,
    color: '#ef4444',
    marginTop: 2,
  },
  pickerBtn: {
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerBtnText: {
    fontSize: 13,
    color: '#1e2530',
    fontWeight: '500',
    flex: 1,
  },
  pickerPlaceholder: {
    color: '#9ca3af',
  },
  travellerSectionSubtitle: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 10,
  },
  travellerItemCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#f3f4f6',
  },
  travellerItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  seatBadgePill: {
    backgroundColor: '#fff3eb',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#fed7aa',
    marginRight: 8,
  },
  seatBadgePillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#c2410c',
  },
  travellerItemTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1e2530',
  },
  travellerSummaryRow: {
    marginTop: 4,
  },
  travellerNameTxt: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e2530',
  },
  travellerDobTxt: {
    fontSize: 11,
    color: '#6b7280',
    marginTop: 2,
  },
  editTravBtn: {
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  editTravBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E05A1B',
  },
  addTravellerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  addTravellerBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#E05A1B',
  },
  priceSubHead: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
    marginBottom: 10,
  },
  reviewRouteBox: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  reviewRouteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  reviewRouteLabel: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '600',
  },
  reviewRouteVal: {
    fontSize: 12,
    color: '#1e2530',
    fontWeight: '700',
  },
  reviewContactName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e2530',
    marginBottom: 2,
  },
  reviewContactDetail: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  policyRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  policyRowBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1e2530',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  checkboxLabel: {
    fontSize: 11,
    color: '#4b5563',
    fontWeight: '600',
    flex: 1,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 24 : 14,
    ...shadow,
  },
  primaryActionBtn: {
    backgroundColor: '#E05A1B',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  disabledBtn: {
    opacity: 0.45,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    ...shadow,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e2530',
  },
  genderPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  genderPillActive: {
    borderColor: '#E05A1B',
    backgroundColor: '#fff3eb',
  },
  genderPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
  },
  genderPillTextActive: {
    color: '#E05A1B',
    fontWeight: '700',
  },
  pickerOptionRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: '#f3f4f6',
  },
  pickerOptionText: {
    fontSize: 13,
    color: '#1e2530',
    fontWeight: '600',
  },
  policyListWrap: {
    paddingVertical: 4,
  },
  policyItemRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  policySubItemRow: {
    marginLeft: 12,
  },
  policyBulletDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E05A1B',
    marginTop: 6,
    marginRight: 8,
  },
  policySubBulletDot: {
    backgroundColor: '#9ca3af',
  },
  legalBodyText: {
    fontSize: 12,
    color: '#4b5563',
    lineHeight: 18,
    flex: 1,
  },
  policyMainBulletText: {
    fontWeight: '600',
    color: '#1e2530',
  },
  policySubBulletText: {
    color: '#6b7280',
  },
  successIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#16a34a',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1e2530',
    marginBottom: 6,
  },
  successSub: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  leadIdBadge: {
    backgroundColor: '#f0fdf4',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  leadIdBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#16a34a',
  },
  taxBadge: {
    backgroundColor: '#fff7ed',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ffedd5',
  },
  taxBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#c2410c',
  },
});
