// @ts-nocheck
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  getB2BLastApprovedQuotation,
  getB2BLatestLeadStatus,
  getB2BLead,
  getB2BLeadProposals,
  getB2BLeadQuotations,
  getB2BLocationsMetadata,
  getB2BPaymentNegotiationList,
} from '../../services/b2bLeadDetailsApi';
import {
  extractApprovedProposalData,
  findApprovedProposalOrQuotation,
  safeParse,
} from '../../utils/leadDetailsHelpers';
import { ProposalPreviewView } from '../account/ProposalPreviewView';
import { C } from '../tour/components/theme';
import {
  ConfirmPaxSection,
  ConfirmPaymentSection,
  ConfirmRequirementsSection,
  InvoiceDetailsSection,
} from './leadDetails/LeadConfirmSections';
import {
  LeadOverviewProposalsSection,
  LeadPaxSummarySection,
  LeadProposalRateSection,
} from './leadDetails/LeadDetailsCards';
import {
  PotentialDetailsSection,
  PotentialHistorySection,
  QuotationDetailsSection,
  QuotationHistorySection,
} from './leadDetails/LeadStageSections';

const STAGE_STEPS = [
  { code: 'NL', label: 'NL' },
  { code: 'ASS', label: 'ASS' },
  { code: 'FOLL', label: 'FOLL' },
  { code: 'POT', label: 'POT' },
  { code: 'CUS', label: 'CUS' },
  { code: 'PAX', label: 'PAX' },
  { code: 'CPY', label: 'CPY' },
  { code: 'REQ', label: 'REQ' },
  { code: 'PAY', label: 'PAY' },
  { code: 'CLS', label: 'CLS' },
];

const STATUS_ORDER_MAP: Record<string, number> = {
  NL: 0,
  NEW: 0,
  ASS: 1,
  ASSIGNED: 1,
  FOLL: 2,
  FOLLOWUP: 2,
  'FOLLOW-UP': 2,
  POT: 3,
  POTENTIAL: 3,
  CUS: 4,
  CUSTOMER: 4,
  PAX: 5,
  CPY: 6,
  CONFIRM_PAYMENT: 6,
  'CONFIRM-PAYMENT': 6,
  REQ: 7,
  REQUIREMENT: 7,
  PAY: 8,
  PAYMENT: 8,
  CLS: 9,
  CLOSED: 9,
  COMPLETED: 9,
};

interface B2BLeadDetailsViewProps {
  leadId: string | number;
  statusParam?: string | null;
  onBack: () => void;
  navigation?: any;
}

export const B2BLeadDetailsView: React.FC<B2BLeadDetailsViewProps> = ({
  leadId,
  statusParam,
  onBack,
  navigation,
}) => {
  const cleanId = String(leadId || '').replace(/\D/g, '');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [payload, setPayload] = useState<any>(null);
  const [leadProposals, setLeadProposals] = useState<any[]>([]);
  const [leadQuotations, setLeadQuotations] = useState<any[]>([]);
  const [lastApprovedQuotation, setLastApprovedQuotation] = useState<any>(null);
  const [latestPotential, setLatestPotential] = useState<any>(null);
  const [itiPaxItems, setItiPaxItems] = useState<any[]>([]);
  const [approvedDiscount, setApprovedDiscount] = useState<number>(0);
  const [quoteStage, setQuoteStage] = useState('');
  const [cities, setCities] = useState<any[]>([]);
  const [states, setStates] = useState<any[]>([]);
  const [negotiationHistory, setNegotiationHistory] = useState<any[]>([]);
  const [pdfPreview, setPdfPreview] = useState<{
    id: string | number;
    docType: 'proposal' | 'quotation' | 'potential' | 'itinerary';
  } | null>(null);

  const loadAll = useCallback(
    async (isRefresh = false) => {
      if (!cleanId) return;
      try {
        if (!isRefresh) setLoading(true);
        setErrorMsg('');

        const [
          leadRes,
          proposalsRes,
          quotationsRes,
          lastApprovedRes,
          stageRes,
          locRes,
        ] = await Promise.all([
          getB2BLead(cleanId),
          getB2BLeadProposals(cleanId).catch(() => []),
          getB2BLeadQuotations(cleanId, false).catch(() => []),
          getB2BLastApprovedQuotation(cleanId).catch(() => null),
          getB2BLatestLeadStatus(cleanId).catch(() => null),
          getB2BLocationsMetadata().catch(() => null),
        ]);

        const parsedLead = {
          ...leadRes,
          bookingDetails: safeParse(leadRes?.bookingDetails, {}),
          requirements: safeParse(leadRes?.requirements, {}),
          savedRates: safeParse(leadRes?.savedRates, {}),
          paxDetails: safeParse(leadRes?.paxDetails, {}),
        };

        setPayload(parsedLead);
        const safeProposals = Array.isArray(proposalsRes) ? proposalsRes : [];
        const safeQuotations = Array.isArray(quotationsRes)
          ? quotationsRes
          : [];
        setLeadProposals(safeProposals);
        setLeadQuotations(safeQuotations);
        setLastApprovedQuotation(lastApprovedRes?.data || null);

        const approvedProp = findApprovedProposalOrQuotation(
          safeProposals,
          safeQuotations
        );
        if (approvedProp) {
          const extracted = extractApprovedProposalData(
            approvedProp,
            parsedLead.bookingDetails
          );
          setItiPaxItems(extracted.items.length > 0 ? extracted.items : []);
          setApprovedDiscount(Number(extracted.discount) || 0);
        } else {
          setItiPaxItems([]);
          setApprovedDiscount(0);
        }
        setQuoteStage(stageRes?.latestStatus || '');
        if (locRes) {
          setCities(Array.isArray(locRes.cities) ? locRes.cities : []);
          setStates(Array.isArray(locRes.states) ? locRes.states : []);
        }
      } catch (err: any) {
        setErrorMsg(
          err?.response?.data?.msg ||
            err?.response?.data?.message ||
            'Failed to load lead details.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [cleanId]
  );

  useEffect(() => {
    loadAll(false);
  }, [loadAll]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (pdfPreview) {
        setPdfPreview(null);
        return true;
      }
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [pdfPreview, onBack]);

  const activePotentialId =
    (latestPotential || lastApprovedQuotation)?.id || null;

  useEffect(() => {
    if (!activePotentialId) {
      setNegotiationHistory([]);
      return;
    }
    let cancelled = false;
    getB2BPaymentNegotiationList(activePotentialId)
      .then((res) => {
        if (!cancelled && Array.isArray(res?.data)) {
          setNegotiationHistory(res.data);
        }
      })
      .catch(() => {
        if (!cancelled) setNegotiationHistory([]);
      });
    return () => {
      cancelled = true;
    };
  }, [activePotentialId]);

  const getCityName = (cityId: any) => {
    if (!cityId) return '';
    const match = cities.find((c) => String(c.id) === String(cityId));
    return match ? match.cityName : String(cityId);
  };

  const getStateName = (stateId: any) => {
    if (!stateId) return '';
    const match = states.find((s) => String(s.id) === String(stateId));
    return match ? match.stateName : String(stateId);
  };

  const bookingDetails = payload?.bookingDetails || {};
  const requirements = payload?.requirements || {};
  const savedRates = payload?.savedRates || {};

  const paxArr = useMemo(() => {
    const raw = payload?.paxDetails?.paxArr || bookingDetails?.paxArr || [];
    return Array.isArray(raw) ? raw : [];
  }, [payload, bookingDetails]);

  const rawStatus = String(
    payload?.assignStatus ||
      (statusParam && statusParam !== 'ALL' ? statusParam : '') ||
      'ASS'
  ).toUpperCase();
  const currentStepIdx = STATUS_ORDER_MAP[rawStatus] ?? 1;

  const totalCost =
    (Number(savedRates?.itiTotal) || 0) + (Number(savedRates?.ratesTotal) || 0);

  const itineraryCloneId =
    bookingDetails?.itineraryCloneId || bookingDetails?.itineraryId || '';

  const paxSummary = {
    adultCount:
      Number(
        requirements?.itinerary?.itineraryArr?.[0]?.adultCount ||
          requirements?.itinerary?.itineraryArr?.[0]?.adults ||
          bookingDetails?.adultCount ||
          bookingDetails?.adults ||
          0
      ) || 0,
    kidCount:
      Number(
        requirements?.itinerary?.itineraryArr?.[0]?.kidCount ||
          requirements?.itinerary?.itineraryArr?.[0]?.kids ||
          bookingDetails?.kidCount ||
          bookingDetails?.kids ||
          0
      ) || 0,
    infantCount:
      Number(
        requirements?.itinerary?.itineraryArr?.[0]?.infantCount ||
          requirements?.itinerary?.itineraryArr?.[0]?.infants ||
          bookingDetails?.infantCount ||
          bookingDetails?.infants ||
          0
      ) || 0,
  };

  const showQuotationSections = currentStepIdx >= 2;
  const showPotentialSections = currentStepIdx >= 3;
  const showPaxSection = currentStepIdx >= 5;
  const hasApprovedNegotiation = negotiationHistory.some(
    (h: any) => h.userAgreementStatus === 1 && h.crmAgreementStatus === 1
  );
  const showConfirmPaymentSection =
    currentStepIdx >= 6 && hasApprovedNegotiation;
  const showConfirmReqSection =
    currentStepIdx >= 7 && Boolean(activePotentialId);
  const showInvoiceSection =
    currentStepIdx >= 8 && Boolean(activePotentialId);

  const enquiryTypeLabel =
    payload?.enquiryType?.toUpperCase() === 'TA'
      ? 'B2B'
      : payload?.enquiryType || 'B2B';

  const fullAddress = `${bookingDetails?.address || ''}${
    bookingDetails?.cityId ? `, ${getCityName(bookingDetails.cityId)}` : ''
  }${bookingDetails?.pincode ? ` - ${bookingDetails.pincode}` : ''}${
    bookingDetails?.stateId ? `, ${getStateName(bookingDetails.stateId)}` : ''
  }`.replace(/^,\s*/, '');

  const handleOpenPdf = (
    id: string | number,
    docType: 'proposal' | 'quotation' | 'potential' | 'itinerary'
  ) => {
    setPdfPreview({ id, docType });
  };

  return (
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topNav}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onBack}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather name="arrow-left" size={20} color="#0F172A" />
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.navTitle}>Lead Details</Text>
          <Text style={styles.navSub}>SSTL{cleanId}</Text>
        </View>
        <View style={styles.navPlaceholder} />
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={styles.loadingLabel}>Loading Lead Details...</Text>
        </View>
      ) : errorMsg || !payload ? (
        <View style={styles.centerBox}>
          <Ionicons name="alert-circle-outline" size={40} color="#EF4444" />
          <Text style={styles.errorText}>
            {errorMsg || 'Lead details not found.'}
          </Text>
          <TouchableOpacity onPress={onBack} style={styles.errorBackBtn}>
            <Text style={styles.errorBackBtnText}>Back to Bookings</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadAll(true);
              }}
              colors={[C.primary]}
            />
          }
        >
          {/* Pipeline & Lead Header Card */}
          <View style={styles.pipelineCard}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.pipelineRow}
            >
              {STAGE_STEPS.map((step, idx) => {
                const active = idx <= currentStepIdx;
                return (
                  <View
                    key={step.code}
                    style={[
                      styles.stepPill,
                      active ? styles.stepPillActive : styles.stepPillInactive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.stepPillText,
                        active
                          ? styles.stepPillTextActive
                          : styles.stepPillTextInactive,
                      ]}
                    >
                      {step.label}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>

            <View style={styles.headerMetaRow}>
              <View style={styles.headerMetaLeft}>
                <Text style={styles.leadCode}>SSTL{cleanId}</Text>
                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor:
                        payload?.status === 'ACT' ? '#DCFCE7' : '#FEE2E2',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusPillText,
                      {
                        color:
                          payload?.status === 'ACT' ? '#15803D' : '#B91C1C',
                      },
                    ]}
                  >
                    {payload?.status === 'ACT'
                      ? 'ACTIVE'
                      : payload?.status || 'ACTIVE'}
                  </Text>
                </View>
              </View>

              <View style={styles.readOnlyBadge}>
                <Text style={styles.readOnlyBadgeText}>Read-Only B2B View</Text>
              </View>
            </View>

            <Text style={styles.enquiryLine}>
              Enquiry Type:{' '}
              <Text style={styles.enquiryVal}>{enquiryTypeLabel}</Text>
            </Text>
          </View>

          {/* Lead Details 18-Field Summary Card */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryTitleRow}>
              <View style={styles.accentBar} />
              <Text style={styles.summaryTitle}>Lead Details</Text>
            </View>

            <View style={styles.fieldsGrid}>
              {[
                ['Enquiry Type', enquiryTypeLabel],
                ['Destination', getCityName(bookingDetails?.destination) || '-'],
                [
                  enquiryTypeLabel === 'B2B' ? 'Company Name' : 'Customer Name',
                  bookingDetails?.name || payload?.customerName || '-',
                ],
                ['Travel Type', bookingDetails?.travelType || '-'],
                ['Contact Person', bookingDetails?.executive || '-'],
                ['Start Date', bookingDetails?.startDate || '-'],
                ['Email', bookingDetails?.email || payload?.email || '-'],
                ['End Date', bookingDetails?.endDate || '-'],
                ['Mobile', bookingDetails?.mobile || payload?.phone || '-'],
                [
                  'Travellers (A/K/I)',
                  `${paxSummary.adultCount} / ${paxSummary.kidCount} / ${paxSummary.infantCount}`,
                ],
                ['Alt. Mobile', bookingDetails?.alternateNo || '-'],
                ['WhatsApp', bookingDetails?.whatsapp || '-'],
                ['Skype', bookingDetails?.skype || '-'],
                ['Lead Source', bookingDetails?.leadSource || '-'],
                ['Stage Status', quoteStage || '-'],
                ['Created By', payload?.createdBy || '-'],
                ['Trip Budget', `₹ ${bookingDetails?.budget || 0}`],
                ['Trip Cost', `₹ ${totalCost}`],
              ].map(([label, val], i) => (
                <View key={i} style={styles.fieldItem}>
                  <Text style={styles.fieldLabel}>{label}</Text>
                  <View style={styles.fieldBox}>
                    <Text style={styles.fieldVal} numberOfLines={2}>
                      {val || '-'}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            <View style={styles.addressBlock}>
              <Text style={styles.addressLabel}>ADDRESS</Text>
              <View style={styles.addressBox}>
                <Text style={styles.fieldVal}>{fullAddress || '-'}</Text>
              </View>
            </View>
          </View>

          {/* Proposals Overview Table */}
          <LeadOverviewProposalsSection
            leadProposals={leadProposals}
            onOpenPdf={handleOpenPdf}
          />

          {/* Proposal Calculation Grid */}
          <LeadProposalRateSection
            leadId={cleanId}
            itineraryCloneId={itineraryCloneId}
            paxSummary={paxSummary}
            onOpenPdf={handleOpenPdf}
          />

          {/* Summary Pax Badges */}
          <LeadPaxSummarySection paxArr={paxArr} />

          {/* Quotation History & Details */}
          {showQuotationSections && (
            <>
              <QuotationHistorySection
                leadQuotations={leadQuotations}
                activeLeadDetails={payload}
                onOpenPdf={handleOpenPdf}
              />
              <QuotationDetailsSection
                leadId={cleanId}
                itiPaxItems={itiPaxItems}
                discount={approvedDiscount}
                itineraryCloneId={itineraryCloneId}
                paxSummary={paxSummary}
                onOpenPdf={handleOpenPdf}
              />
            </>
          )}

          {/* Potential History & Details */}
          {showPotentialSections && (
            <>
              <PotentialHistorySection
                leadId={cleanId}
                activeLeadDetails={payload}
                onDataLoaded={(list) => {
                  const newest = list && list.length > 0 ? list[0] : null;
                  setLatestPotential((prev: any) =>
                    prev?.id === newest?.id ? prev : newest
                  );
                }}
                onOpenPdf={handleOpenPdf}
              />
              <PotentialDetailsSection
                leadId={cleanId}
                latestPotential={latestPotential}
                lastApprovedQuotation={lastApprovedQuotation}
                itineraryCloneId={itineraryCloneId}
                paxArr={paxArr}
                onOpenPdf={handleOpenPdf}
              />
            </>
          )}

          {/* Confirm Pax Details */}
          {showPaxSection && (
            <ConfirmPaxSection
              leadData={payload}
              bookingDetails={bookingDetails}
            />
          )}

          {/* Confirm Payment Details */}
          {showConfirmPaymentSection && (
            <ConfirmPaymentSection
              negotiationHistory={negotiationHistory}
              potentialPrice={
                (latestPotential || lastApprovedQuotation)?.pEstAmt ||
                (latestPotential || lastApprovedQuotation)?.pPrice ||
                0
              }
            />
          )}

          {/* Confirmed Requirements */}
          {showConfirmReqSection && (
            <ConfirmRequirementsSection potentialId={activePotentialId} />
          )}

          {/* Invoice Details */}
          {showInvoiceSection && (
            <InvoiceDetailsSection
              bookingDetails={bookingDetails}
              leadData={payload}
              potentialId={activePotentialId}
            />
          )}
        </ScrollView>
      )}

      {/* Fullscreen PDF Preview Modal */}
      {pdfPreview && (
        <Modal
          visible={!!pdfPreview}
          animationType="slide"
          onRequestClose={() => setPdfPreview(null)}
        >
          <ProposalPreviewView
            id={pdfPreview.id}
            docType={pdfPreview.docType}
            onBack={() => setPdfPreview(null)}
            navigation={navigation}
          />
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop:
      Platform.OS === 'android'
        ? Math.max(StatusBar.currentHeight || 0, 36) + 12
        : 14,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  navSub: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#EA580C',
  },
  navPlaceholder: { width: 38 },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  loadingLabel: { fontSize: 13.5, color: '#64748B', fontWeight: '600' },
  errorText: {
    fontSize: 13.5,
    color: '#DC2626',
    fontWeight: '700',
    textAlign: 'center',
  },
  errorBackBtn: {
    marginTop: 6,
    backgroundColor: '#EA580C',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  errorBackBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  scrollContent: {
    padding: 14,
    paddingBottom: 32,
  },
  pipelineCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FED7AA',
    padding: 12,
    marginBottom: 14,
    gap: 10,
  },
  pipelineRow: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 2,
  },
  stepPill: {
    minWidth: 48,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  stepPillActive: {
    backgroundColor: '#F97316',
    borderColor: '#F97316',
  },
  stepPillInactive: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  stepPillText: { fontSize: 11, fontWeight: '800' },
  stepPillTextActive: { color: '#FFFFFF' },
  stepPillTextInactive: { color: '#64748B' },
  headerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 8,
  },
  headerMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  leadCode: { fontSize: 15.5, fontWeight: '800', color: '#0F172A' },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusPillText: { fontSize: 11, fontWeight: '800' },
  readOnlyBadge: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  readOnlyBadgeText: { fontSize: 10.5, fontWeight: '700', color: '#64748B' },
  enquiryLine: { fontSize: 12, color: '#64748B' },
  enquiryVal: { fontWeight: '700', color: '#0F172A' },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FED7AA',
    padding: 14,
    marginBottom: 14,
  },
  summaryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 10,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  accentBar: {
    width: 4,
    height: 16,
    borderRadius: 2,
    backgroundColor: '#EA580C',
  },
  summaryTitle: { fontSize: 14.5, fontWeight: '800', color: '#EA580C' },
  fieldsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  fieldItem: { width: '48.5%' },
  fieldLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 3,
  },
  fieldBox: {
    minHeight: 34,
    backgroundColor: '#FFF7F4',
    borderWidth: 1,
    borderColor: '#FFEDD5',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 6,
    justifyContent: 'center',
  },
  fieldVal: { fontSize: 12, color: '#0F172A', fontWeight: '600' },
  addressBlock: { marginTop: 10, gap: 4 },
  addressLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  addressBox: {
    backgroundColor: '#FFF7F4',
    borderWidth: 1,
    borderColor: '#FFEDD5',
    borderRadius: 8,
    padding: 10,
  },
});
