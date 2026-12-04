// @ts-nocheck
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { getB2BProposalCalculations } from '../../../services/b2bLeadDetailsApi';
import { FILE_PATH } from '../../../utils/axiosConfig';
import {
  computeRoundedTotals,
  formatDecimalCurrency,
  formatRoundedCurrency,
  round2,
  safeParse,
} from '../../../utils/leadDetailsHelpers';

export const LeadOverviewProposalsSection: React.FC<{
  leadProposals: any[];
  onOpenPdf: (id: string | number, type: 'proposal') => void;
}> = ({ leadProposals = [], onOpenPdf }) => {
  const [expanded, setExpanded] = useState(true);
  const safeList = Array.isArray(leadProposals) ? leadProposals : [];

  return (
    <View style={styles.sectionCard}>
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={() => setExpanded((p) => !p)}
        style={styles.sectionHeaderRow}
      >
        <View style={styles.headerLeft}>
          <Ionicons name="document-text-outline" size={16} color="#EA580C" />
          <Text style={styles.sectionTitle}>Proposals Overview</Text>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>{safeList.length}</Text>
          </View>
        </View>
        <Feather
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color="#64748B"
        />
      </TouchableOpacity>

      {expanded && (
        <View style={styles.sectionBody}>
          {safeList.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                No proposals found for this lead.
              </Text>
            </View>
          ) : (
            safeList.map((row, idx) => {
              const pPax = safeParse(row.pPax, {
                adultCount: 0,
                kidCount: 0,
                infantCount: 0,
              });
              let statusLabel = 'Pending';
              let statusBg = '#FEF9C3';
              let statusColor = '#A16207';
              if (row.isApproved === 'A') {
                statusLabel = 'Approved';
                statusBg = '#DCFCE7';
                statusColor = '#15803D';
              } else if (row.isApproved === 'NA') {
                statusLabel = 'Rejected';
                statusBg = '#FEE2E2';
                statusColor = '#B91C1C';
              } else if (row.isApproved && row.isApproved !== 'P') {
                statusLabel = String(row.isApproved);
              }

              return (
                <View key={row.id || idx} style={styles.itemCard}>
                  <View style={styles.itemTopRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>
                        {idx + 1}. {row.pTitle || 'Proposal'}
                      </Text>
                      <Text style={styles.itemCode}>
                        {row.pId || `#${row.id}`} · {row.serviceName || '-'}
                      </Text>
                    </View>
                    <View
                      style={[styles.statusBadge, { backgroundColor: statusBg }]}
                    >
                      <Text
                        style={[styles.statusBadgeText, { color: statusColor }]}
                      >
                        {statusLabel}
                      </Text>
                    </View>
                  </View>

                  {row.pSubject ? (
                    <Text style={styles.subjectText} numberOfLines={2}>
                      Subject: {row.pSubject}
                    </Text>
                  ) : null}

                  <View style={styles.metaGrid}>
                    <View style={styles.metaCell}>
                      <Text style={styles.metaLabel}>Est. Price</Text>
                      <Text style={styles.metaValue}>
                        ₹ {formatDecimalCurrency(row.pPrice)}
                      </Text>
                    </View>
                    <View style={styles.metaCell}>
                      <Text style={styles.metaLabel}>Qty / A-K-I</Text>
                      <Text style={styles.metaValue}>
                        {row.pQty || 1} · {pPax?.adultCount || 0}/
                        {pPax?.kidCount || 0}/{pPax?.infantCount || 0}
                      </Text>
                    </View>
                    <View style={styles.metaCell}>
                      <Text style={styles.metaLabel}>Dates</Text>
                      <Text style={styles.metaValue}>
                        {row.pTStartDate || '-'} → {row.pTEndDate || '-'}
                      </Text>
                    </View>
                    <View style={styles.metaCell}>
                      <Text style={styles.metaLabel}>Tax / Discount</Text>
                      <Text style={styles.metaValue}>
                        ₹{formatDecimalCurrency(row.pTaxAmt)} / ₹
                        {formatDecimalCurrency(row.pDiscount)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.itemFooterRow}>
                    <View>
                      <Text style={styles.metaLabel}>
                        Amount ({row.pSenderId || 'System'})
                      </Text>
                      <Text style={styles.amountHighlight}>
                        ₹ {formatRoundedCurrency(row.pEstAmt)}
                      </Text>
                    </View>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => onOpenPdf(row.id, 'proposal')}
                      style={styles.pdfBtn}
                    >
                      <Ionicons
                        name="document-outline"
                        size={14}
                        color="#DC2626"
                      />
                      <Text style={styles.pdfBtnText}>View PDF</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </View>
      )}
    </View>
  );
};

export const LeadProposalRateSection: React.FC<{
  leadId: string | number;
  discount?: number;
  pType?: 'SP' | 'SQ';
  itineraryCloneId?: string | number;
  paxSummary?: { adultCount?: number; kidCount?: number; infantCount?: number };
  onOpenPdf: (id: string | number, type: 'itinerary') => void;
}> = ({
  leadId,
  discount = 0,
  pType = 'SP',
  itineraryCloneId,
  paxSummary,
  onOpenPdf,
}) => {
  const [calcSummary, setCalcSummary] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [calcError, setCalcError] = useState('');
  const [editableItems, setEditableItems] = useState<any[]>([]);
  const [localBasePrice, setLocalBasePrice] = useState(0);
  const [localTax, setLocalTax] = useState(0);

  useEffect(() => {
    if (!leadId) return;
    let cancelled = false;
    async function load() {
      try {
        setIsLoading(true);
        setCalcError('');
        const res = await getB2BProposalCalculations(
          leadId,
          Number(discount) || 0,
          pType
        );
        if (!cancelled && res?.calculations) {
          setCalcSummary(res.calculations);
          const items = Array.isArray(res.calculations.itiPaxItems)
            ? res.calculations.itiPaxItems
            : [];
          setEditableItems(items);
        }
      } catch (err: any) {
        if (!cancelled) {
          setCalcError(
            err?.response?.data?.error ||
              err?.response?.data?.message ||
              'Failed to load calculated rates.'
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [leadId, discount, pType]);

  useEffect(() => {
    let baseSum = 0;
    if (Array.isArray(editableItems)) {
      editableItems.forEach((row) => {
        baseSum +=
          (parseFloat(row.price) || 0) + (parseFloat(row.mealPrice) || 0);
      });
    }
    const activeDiscount = calcSummary?.discount || discount || 0;
    const { basePrice, cgstAmount } = computeRoundedTotals(
      baseSum,
      activeDiscount
    );
    setLocalBasePrice(basePrice);
    setLocalTax(cgstAmount);
  }, [editableItems, calcSummary, discount]);

  const adults = calcSummary?.paxCounts?.adultCount ?? paxSummary?.adultCount ?? 0;
  const kids = calcSummary?.paxCounts?.kidCount ?? paxSummary?.kidCount ?? 0;
  const infants =
    calcSummary?.paxCounts?.infantCount ?? paxSummary?.infantCount ?? 0;
  const activeDiscount = Number(calcSummary?.discount || discount || 0);

  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeaderRow}>
        <View style={[styles.headerLeft, { flex: 1, flexWrap: 'wrap', gap: 12 }]}>
          <Text style={styles.paxBarText}>ADULTS: {adults}</Text>
          <Text style={styles.paxBarText}>KIDS: {kids}</Text>
          <Text style={styles.paxBarText}>INFANTS: {infants}</Text>
        </View>
        {itineraryCloneId ? (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => onOpenPdf(itineraryCloneId, 'itinerary')}
            style={styles.pdfBtn}
          >
            <Feather name="eye" size={13} color="#DC2626" />
            <Text style={styles.pdfBtnText}>View PDF</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.sectionBody}>
        {calcError ? (
          <View style={styles.errBox}>
            <Text style={styles.errText}>Server Error: {calcError}</Text>
          </View>
        ) : isLoading && !calcSummary ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color="#EA580C" />
            <Text style={styles.loadingText}>Loading calculated rates...</Text>
          </View>
        ) : editableItems.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              No calculation line-items loaded.
            </Text>
          </View>
        ) : (
          <>
            {editableItems.map((row: any, idx: number) => {
              const itemType = String(row.type || '').toLowerCase();
              const isHotel = itemType === 'hotel';
              const isTransport =
                itemType === 'transport' ||
                itemType === 'car' ||
                itemType === 'vehicle';
              const isActivity = itemType === 'activity';
              const itemLabel = isHotel
                ? `${row.name || 'HOTEL'} (HOTEL)`
                : `${row.name || row.item || 'TRANSPORT'} (${itemType.toUpperCase()})`;
              const parts = Array.isArray(row.particulars)
                ? row.particulars
                : [];

              return (
                <View key={`calc-row-${idx}`} style={styles.itemCard}>
                  <View style={styles.itemTopRow}>
                    <View style={styles.dayChip}>
                      <Text style={styles.dayChipText}>Day {row.day}</Text>
                    </View>
                    <Text style={styles.cityChip}>{row.city || '-'}</Text>
                  </View>

                  <Text style={styles.calcItemTitle}>{itemLabel}</Text>

                  <View style={styles.priceBox}>
                    {isHotel ? (
                      <>
                        <View style={styles.priceBoxRow}>
                          <Text style={styles.priceBoxLabel}>Room charge:</Text>
                          <Text style={styles.priceBoxVal}>
                            ₹{row.price || 0}
                          </Text>
                        </View>
                        <View style={styles.priceBoxRow}>
                          <Text style={styles.priceBoxLabel}>Meal price:</Text>
                          <Text style={styles.priceBoxVal}>
                            ₹{row.mealPrice || 0}
                          </Text>
                        </View>
                      </>
                    ) : (
                      <View style={styles.priceBoxRow}>
                        <Text style={styles.priceBoxLabel}>Rate Cost:</Text>
                        <Text style={styles.priceBoxVal}>
                          ₹{row.price || 0}
                        </Text>
                      </View>
                    )}
                  </View>

                  {isHotel ? (
                    <View style={styles.partsWrap}>
                      <Text style={styles.partLine}>
                        Room: ₹{parts[0] || '0'} · Child: ₹{parts[1] || '0'} ·
                        Infant: ₹{parts[2] || '0'} · Extra Bed: ₹
                        {parts[3] || '0'}
                      </Text>
                      <Text style={styles.partLine}>
                        Max A/C/I: {parts[4] || '0'}/{parts[5] || '0'}/
                        {parts[6] || '0'} · Meal:{' '}
                        <Text style={{ color: '#EA580C', fontWeight: '700' }}>
                          {parts[10] || '-'}
                        </Text>
                      </Text>
                    </View>
                  ) : isTransport ? (
                    <View style={styles.partsWrap}>
                      <Text style={styles.partLine}>
                        Price: ₹{parts[0] || '0'} · Type:{' '}
                        {parts[1] || 'vehicle'} · Seats: {parts[2] || '0'}
                        {parts[3] ? ` · Guide Fee: ₹${parts[3]}` : ''}
                      </Text>
                    </View>
                  ) : isActivity ? (
                    <View style={styles.partsWrap}>
                      <Text style={styles.partLine}>
                        Adult: ₹{parts[0] || '0'} · Kid: ₹{parts[1] || '0'} ·
                        Infant: ₹{parts[2] || '0'}
                      </Text>
                    </View>
                  ) : parts[0] ? (
                    <Text style={styles.partLine}>Price: ₹{parts[0]}</Text>
                  ) : null}
                </View>
              );
            })}

            <View style={styles.totalsCard}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Base Price</Text>
                <Text style={styles.totalVal}>
                  ₹ {formatDecimalCurrency(localBasePrice)}
                </Text>
              </View>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>CGST (2.5%)</Text>
                <Text style={styles.totalVal}>
                  ₹ {formatDecimalCurrency(localTax)}
                </Text>
              </View>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>SGST (2.5%)</Text>
                <Text style={styles.totalVal}>
                  ₹ {formatDecimalCurrency(localTax)}
                </Text>
              </View>
              {activeDiscount > 0 && (
                <View style={styles.totalRow}>
                  <Text style={[styles.totalLabel, { color: '#DC2626' }]}>
                    Discount
                  </Text>
                  <Text style={[styles.totalVal, { color: '#DC2626' }]}>
                    - ₹ {formatDecimalCurrency(activeDiscount)}
                  </Text>
                </View>
              )}
              <View style={styles.grandTotalRow}>
                <Text style={styles.grandTotalLabel}>Grand Total</Text>
                <Text style={styles.grandTotalVal}>
                  ₹{' '}
                  {formatRoundedCurrency(
                    localBasePrice + localTax * 2 - round2(activeDiscount)
                  )}
                </Text>
              </View>
            </View>
          </>
        )}
      </View>
    </View>
  );
};

export const LeadPaxSummarySection: React.FC<{ paxArr: any[] }> = ({
  paxArr = [],
}) => {
  const safePax = Array.isArray(paxArr) ? paxArr : [];

  const openDoc = (fileName: string) => {
    const base = FILE_PATH || 'http://10.0.2.2:3001/images/';
    Linking.openURL(`${base}documents/crm-lead/${fileName}`).catch(() => {});
  };

  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.headerLeft}>
          <Ionicons name="people-outline" size={16} color="#EA580C" />
          <Text style={styles.sectionTitle}>Summary Pax Details</Text>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>{safePax.length}</Text>
          </View>
        </View>
      </View>

      <View style={styles.sectionBody}>
        {safePax.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              No passenger records allocated for this active booking instance.
            </Text>
          </View>
        ) : (
          safePax.map((item, index) => {
            const fullName =
              `${item.firstName || ''} ${item.lastName || ''}`.trim() ||
              `Passenger ${index + 1}`;
            const passportFile =
              item.passportDoc || item.passportFile || item.passport_doc;
            const aadharFile =
              item.aadharDoc || item.aadharFile || item.aadhar_doc;
            const voterFile =
              item.voterDoc || item.voterFile || item.voter_doc;
            const voterCardNo =
              item.voterId || item.voterNo || item.voterCard || '-';
            const hasData = Boolean(
              item.firstName?.trim() ||
                item.lastName?.trim() ||
                item.dob?.trim() ||
                item.gender?.trim() ||
                item.relationship?.trim() ||
                item.passportNo?.trim() ||
                item.voterId?.trim() ||
                item.voterNo?.trim() ||
                item.voterCard?.trim() ||
                item.aadharNo?.trim() ||
                passportFile ||
                aadharFile ||
                voterFile
            );

            return (
              <View key={item.id || index} style={styles.itemCard}>
                <View style={styles.paxHeaderRow}>
                  <View style={styles.paxAvatar}>
                    <Ionicons name="person" size={18} color="#0284C7" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.paxName}>{fullName}</Text>
                    <Text style={styles.paxSub}>
                      {hasData ? `PASSENGER ${index + 1}` : 'Pending Details'}
                    </Text>
                  </View>
                </View>

                {hasData && (
                  <>
                    <View style={styles.metaGrid}>
                      <View style={styles.metaCell}>
                        <Text style={styles.metaLabel}>DOB</Text>
                        <Text style={styles.metaValue}>{item.dob || '-'}</Text>
                      </View>
                      <View style={styles.metaCell}>
                        <Text style={styles.metaLabel}>Gender</Text>
                        <Text style={styles.metaValue}>
                          {item.gender || '-'}
                        </Text>
                      </View>
                      <View style={styles.metaCell}>
                        <Text style={styles.metaLabel}>Relationship</Text>
                        <Text style={styles.metaValue}>
                          {item.relationship || '-'}
                        </Text>
                      </View>
                      <View style={styles.metaCell}>
                        <Text style={styles.metaLabel}>Passport No</Text>
                        <Text style={styles.metaValue}>
                          {item.passportNo || '-'}
                        </Text>
                      </View>
                      <View style={styles.metaCell}>
                        <Text style={styles.metaLabel}>Aadhaar</Text>
                        <Text style={[styles.metaValue, { color: '#94A3B8' }]}>
                          [Redacted]
                        </Text>
                      </View>
                      <View style={styles.metaCell}>
                        <Text style={styles.metaLabel}>Voter Card</Text>
                        <Text style={styles.metaValue}>{voterCardNo}</Text>
                      </View>
                    </View>

                    <View style={styles.docLinksRow}>
                      {passportFile ? (
                        <TouchableOpacity
                          onPress={() => openDoc(passportFile)}
                          style={styles.docChipBlue}
                        >
                          <Text style={styles.docChipBlueText}>
                            Passport Doc
                          </Text>
                        </TouchableOpacity>
                      ) : (
                        <View style={styles.docChipDisabled}>
                          <Text style={styles.docChipDisabledText}>
                            No Passport Doc
                          </Text>
                        </View>
                      )}

                      {aadharFile ? (
                        <TouchableOpacity
                          onPress={() => openDoc(aadharFile)}
                          style={styles.docChipGreen}
                        >
                          <Text style={styles.docChipGreenText}>
                            Aadhaar Doc
                          </Text>
                        </TouchableOpacity>
                      ) : voterFile ? (
                        <TouchableOpacity
                          onPress={() => openDoc(voterFile)}
                          style={styles.docChipPurple}
                        >
                          <Text style={styles.docChipPurpleText}>
                            Voter Doc
                          </Text>
                        </TouchableOpacity>
                      ) : (
                        <View style={styles.docChipDisabled}>
                          <Text style={styles.docChipDisabledText}>
                            No Extra Doc
                          </Text>
                        </View>
                      )}
                    </View>
                  </>
                )}
              </View>
            );
          })
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FED7AA',
    marginBottom: 14,
    overflow: 'hidden',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#FFF7F4',
    borderBottomWidth: 1,
    borderBottomColor: '#FFEDD5',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  countPill: {
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 10,
  },
  countPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#EA580C',
  },
  sectionBody: {
    padding: 12,
    gap: 10,
  },
  emptyBox: {
    padding: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
  errBox: {
    padding: 12,
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errText: {
    fontSize: 12,
    color: '#DC2626',
    fontWeight: '600',
    textAlign: 'center',
  },
  loadingBox: {
    padding: 16,
    alignItems: 'center',
    gap: 6,
  },
  loadingText: {
    fontSize: 12,
    color: '#64748B',
  },
  itemCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 11,
    gap: 8,
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  itemCode: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  subjectText: {
    fontSize: 11.5,
    color: '#475569',
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaCell: {
    width: '48.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  metaLabel: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
  },
  metaValue: {
    fontSize: 11.5,
    color: '#0F172A',
    fontWeight: '700',
    marginTop: 1,
  },
  itemFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  amountHighlight: {
    fontSize: 14,
    fontWeight: '800',
    color: '#2563EB',
  },
  pdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  pdfBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#DC2626',
  },
  paxBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 7,
    backgroundColor: '#FFFBEB',
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
  },
  paxBarText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
  },
  dayChip: {
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  dayChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#C2410C',
  },
  cityChip: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#334155',
  },
  calcItemTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  priceBox: {
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    padding: 8,
    gap: 4,
  },
  priceBoxRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceBoxLabel: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
  },
  priceBoxVal: {
    fontSize: 12,
    color: '#0F172A',
    fontWeight: '800',
  },
  partsWrap: {
    gap: 3,
  },
  partLine: {
    fontSize: 11,
    color: '#475569',
    lineHeight: 16,
  },
  totalsCard: {
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 10,
    gap: 5,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  totalLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  totalVal: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  grandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 6,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#CBD5E1',
  },
  grandTotalLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  grandTotalVal: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#EA580C',
  },
  paxHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  paxAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paxName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    textTransform: 'uppercase',
  },
  paxSub: {
    fontSize: 10.5,
    color: '#64748B',
    marginTop: 1,
  },
  docLinksRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 4,
  },
  docChipBlue: {
    flex: 1,
    backgroundColor: '#EFF6FF',
    paddingVertical: 6,
    borderRadius: 7,
    alignItems: 'center',
  },
  docChipBlueText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
  },
  docChipGreen: {
    flex: 1,
    backgroundColor: '#ECFDF5',
    paddingVertical: 6,
    borderRadius: 7,
    alignItems: 'center',
  },
  docChipGreenText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#059669',
  },
  docChipPurple: {
    flex: 1,
    backgroundColor: '#FAF5FF',
    paddingVertical: 6,
    borderRadius: 7,
    alignItems: 'center',
  },
  docChipPurpleText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7C3AED',
  },
  docChipDisabled: {
    flex: 1,
    backgroundColor: '#E2E8F0',
    paddingVertical: 6,
    borderRadius: 7,
    alignItems: 'center',
  },
  docChipDisabledText: {
    fontSize: 11,
    color: '#94A3B8',
  },
});
