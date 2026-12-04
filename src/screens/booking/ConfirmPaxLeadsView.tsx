// @ts-nocheck
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchB2BPotentials,
  fetchLeadCounts,
  fetchMyLeads,
  updatePaxDetails,
} from '../../slice/tourSlice';
import { RootState } from '../../store';
import api from '../../utils/axiosConfig';
import { fmtDate, formatAmount } from '../tour/components/helpers';
import { C, shadow } from '../tour/components/theme';
import { AllLeadsView } from './AllLeadsView';
import { DocumentRepoModal } from './DocumentRepoModal';

interface ConfirmPaxLeadsViewProps {
  onBack: () => void;
  navigation?: any;
}

const GENDERS = [
  { value: 'M', label: 'Male' },
  { value: 'F', label: 'Female' },
  { value: 'O', label: 'Others' },
];

const RELATIONSHIPS = [
  { value: '', label: 'Self (Default)' },
  { value: 'Wife', label: 'Wife' },
  { value: 'Husband', label: 'Husband' },
  { value: 'Partner', label: 'Partner' },
  { value: 'Father', label: 'Father' },
  { value: 'Mother', label: 'Mother' },
  { value: 'Son', label: 'Son' },
  { value: 'Daughter', label: 'Daughter' },
  { value: 'Friend', label: 'Friend' },
  { value: 'Colleague', label: 'Colleague' },
];

const DOC_TYPES = [
  'Aadhar',
  'Voter Card',
  'PAN Card',
  'Passport',
  'Driving licence',
  'Birth Certificate',
];

// Backend Logic: Status must be ACT and assignStatus must be PAX
const filterConfirmPaxLeads = (lead: any) =>
  lead?.status === 'ACT' && lead?.assignStatus === 'PAX';

const safeParse = (val: any, fallback: any = {}) => {
  if (!val) return fallback;
  let current = val;
  let tries = 0;
  while (typeof current === 'string' && tries < 3) {
    try {
      current = JSON.parse(current);
      tries++;
    } catch {
      return fallback;
    }
  }
  return current && typeof current === 'object' ? current : fallback;
};

const getApprovalBadge = (val: any) => {
  const num = Number(val);
  if (num === 1) {
    return { label: 'Approved', bg: '#DCFCE7', text: '#15803D', border: '#BBF7D0' };
  }
  if (num === 2) {
    return { label: 'Rejected', bg: '#FEE2E2', text: '#B91C1C', border: '#FECACA' };
  }
  return { label: 'Pending', bg: '#FFEDD5', text: '#C2410C', border: '#FED7AA' };
};

const formatDateSafe = (dateStr: any) => {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return fmtDate(d);
  } catch {
    return '-';
  }
};

const formatMoney = (val: any) => {
  const n = Number(val || 0);
  if (isNaN(n)) return '0.00';
  return formatAmount(n.toFixed(2));
};

// ========================================================
// DOCUMENT EDIT COMPONENT (Mobile Pax Details Form)
// ========================================================
function DocumentEditMobile({
  pax,
  totalPax,
  onSave,
  onCancel,
  isSaving,
}: {
  pax: any[];
  totalPax: number;
  onSave: (updatedPaxArr: any[]) => void;
  onCancel: () => void;
  isSaving: boolean;
}) {
  const [paxArr, setPaxArr] = useState<any[]>([]);
  const [openRelPickerIdx, setOpenRelPickerIdx] = useState<number | null>(null);
  const [openDocPickerIdx, setOpenDocPickerIdx] = useState<number | null>(null);

  useEffect(() => {
    const existing = Array.isArray(pax) ? pax : [];
    const newArr: any[] = [];
    for (let i = 0; i < totalPax; i++) {
      const base = existing[i] ? { ...existing[i] } : { documents: [] };
      if (!Array.isArray(base.documents)) base.documents = [];
      base._isCollapsed = i !== 0;
      newArr.push(base);
    }
    setPaxArr(newArr);
  }, [pax, totalPax]);

  const editPax = (index: number, field: string, val: any) => {
    setPaxArr((prev) => {
      const next = [...prev];
      if (!next[index]) next[index] = { documents: [] };
      next[index] = { ...next[index], [field]: val };
      return next;
    });
  };

  const addDoc = (index: number) => {
    const p = paxArr[index];
    if (p?._tempDocType && p?._tempDocCode && p?._tempDocFile) {
      const nextDocs = [
        ...(p.documents || []),
        {
          type: p._tempDocType,
          code: p._tempDocCode,
          file: p._tempDocFile,
        },
      ];
      setPaxArr((prev) => {
        const next = [...prev];
        next[index] = {
          ...next[index],
          documents: nextDocs,
          _tempDocType: '',
          _tempDocCode: '',
          _tempDocFile: '',
          _docMessage: '',
        };
        return next;
      });
    } else {
      editPax(
        index,
        '_docMessage',
        '⚠️ Please select a Document Type, ID Number, and Upload a File before adding.'
      );
    }
  };

  const removeDoc = (index: number, docIdx: number) => {
    const docArr = [...(paxArr[index]?.documents || [])];
    docArr.splice(docIdx, 1);
    editPax(index, 'documents', docArr);
  };

  const handleSavePress = () => {
    // Strip internal temporary UI keys before saving
    const cleaned = paxArr.map((p) => {
      const {
        _isCollapsed,
        _tempDocType,
        _tempDocCode,
        _tempDocFile,
        _docMessage,
        ...rest
      } = p || {};
      return {
        ...rest,
        documents: Array.isArray(rest.documents) ? rest.documents : [],
      };
    });
    onSave(cleaned);
  };

  const openDocument = (file: string) => {
    const url = `${api.FILE_PATH}documents/crm-lead/${file}`;
    Linking.openURL(url).catch(() => {
      Alert.alert('Cannot Open', 'Unable to open document link.');
    });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1 }}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.paxScrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {paxArr.length === 0 ? (
          <View style={styles.emptyPaxBox}>
            <Ionicons name="people-outline" size={40} color="#94A3B8" />
            <Text style={styles.emptyPaxText}>
              No Passenger data required or available for this lead.
            </Text>
          </View>
        ) : (
          paxArr.map((obj, index) => {
            const isCollapsed = !!obj._isCollapsed;
            const showAnniversary = ['Wife', 'Husband', 'Partner'].includes(
              obj.relationship
            );

            return (
              <View
                key={index}
                style={[
                  styles.paxAccordionCard,
                  !isCollapsed && styles.paxAccordionCardActive,
                ]}
              >
                {/* Accordion Header */}
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => editPax(index, '_isCollapsed', !isCollapsed)}
                  style={styles.paxAccordionHeader}
                >
                  <View style={styles.paxHeaderLeft}>
                    <View
                      style={[
                        styles.paxNumCircle,
                        !isCollapsed && styles.paxNumCircleActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.paxNumText,
                          !isCollapsed && { color: '#FFFFFF' },
                        ]}
                      >
                        {index + 1}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.paxHeaderTitle,
                        !isCollapsed && { color: '#EA580C' },
                      ]}
                      numberOfLines={1}
                    >
                      Passenger Details{obj.firstName ? ` - ${obj.firstName}` : ''}
                    </Text>
                  </View>

                  <Feather
                    name={isCollapsed ? 'chevron-down' : 'chevron-up'}
                    size={18}
                    color={isCollapsed ? '#64748B' : '#EA580C'}
                  />
                </TouchableOpacity>

                {/* Accordion Body */}
                {!isCollapsed && (
                  <View style={styles.paxAccordionBody}>
                    {/* First Name & Last Name */}
                    <View style={styles.twoColRow}>
                      <View style={styles.col}>
                        <Text style={styles.fieldLabel}>
                          First Name <Text style={styles.reqStar}>*</Text>
                        </Text>
                        <TextInput
                          style={styles.textInput}
                          placeholder="e.g. Rahul"
                          placeholderTextColor="#94A3B8"
                          value={obj.firstName || ''}
                          onChangeText={(v) => editPax(index, 'firstName', v)}
                        />
                      </View>
                      <View style={styles.col}>
                        <Text style={styles.fieldLabel}>
                          Last Name <Text style={styles.reqStar}>*</Text>
                        </Text>
                        <TextInput
                          style={styles.textInput}
                          placeholder="e.g. Sharma"
                          placeholderTextColor="#94A3B8"
                          value={obj.lastName || ''}
                          onChangeText={(v) => editPax(index, 'lastName', v)}
                        />
                      </View>
                    </View>

                    {/* DOB & Email */}
                    <View style={styles.twoColRow}>
                      <View style={styles.col}>
                        <Text style={styles.fieldLabel}>
                          Date of Birth <Text style={styles.reqStar}>*</Text>
                        </Text>
                        <TextInput
                          style={styles.textInput}
                          placeholder="YYYY-MM-DD"
                          placeholderTextColor="#94A3B8"
                          value={obj.dob || ''}
                          onChangeText={(v) => editPax(index, 'dob', v)}
                        />
                      </View>
                      <View style={styles.col}>
                        <Text style={styles.fieldLabel}>Email</Text>
                        <TextInput
                          style={styles.textInput}
                          placeholder="example@mail.com"
                          placeholderTextColor="#94A3B8"
                          keyboardType="email-address"
                          autoCapitalize="none"
                          value={obj.email || ''}
                          onChangeText={(v) => editPax(index, 'email', v)}
                        />
                      </View>
                    </View>

                    {/* Mobile Number */}
                    <View style={styles.singleField}>
                      <Text style={styles.fieldLabel}>Mobile Number</Text>
                      <TextInput
                        style={styles.textInput}
                        placeholder="+91 9876543210"
                        placeholderTextColor="#94A3B8"
                        keyboardType="phone-pad"
                        value={obj.mobile || ''}
                        onChangeText={(v) => editPax(index, 'mobile', v)}
                      />
                    </View>

                    {/* Gender */}
                    <View style={styles.singleField}>
                      <Text style={styles.fieldLabel}>
                        Gender <Text style={styles.reqStar}>*</Text>
                      </Text>
                      <View style={styles.genderRow}>
                        {GENDERS.map((g) => {
                          const active = obj.gender === g.value;
                          return (
                            <TouchableOpacity
                              key={g.value}
                              activeOpacity={0.75}
                              onPress={() => editPax(index, 'gender', g.value)}
                              style={[
                                styles.genderChip,
                                active && styles.genderChipActive,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.genderChipText,
                                  active && styles.genderChipTextActive,
                                ]}
                              >
                                {g.label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>

                    {/* Relationship */}
                    <View style={styles.singleField}>
                      <Text style={styles.fieldLabel}>Relationship</Text>
                      <TouchableOpacity
                        activeOpacity={0.75}
                        style={styles.selectBox}
                        onPress={() =>
                          setOpenRelPickerIdx(
                            openRelPickerIdx === index ? null : index
                          )
                        }
                      >
                        <Text
                          style={[
                            styles.selectBoxText,
                            !obj.relationship && { color: '#64748B' },
                          ]}
                        >
                          {obj.relationship || 'Select relationship (Self if empty)'}
                        </Text>
                        <Feather name="chevron-down" size={15} color="#64748B" />
                      </TouchableOpacity>

                      {openRelPickerIdx === index && (
                        <View style={styles.inlineOptionWrap}>
                          {RELATIONSHIPS.map((rel) => {
                            const active = (obj.relationship || '') === rel.value;
                            return (
                              <TouchableOpacity
                                key={rel.label}
                                style={[
                                  styles.inlineOptChip,
                                  active && styles.inlineOptChipActive,
                                ]}
                                onPress={() => {
                                  editPax(index, 'relationship', rel.value);
                                  setOpenRelPickerIdx(null);
                                }}
                              >
                                <Text
                                  style={[
                                    styles.inlineOptText,
                                    active && styles.inlineOptTextActive,
                                  ]}
                                >
                                  {rel.label}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      )}
                    </View>

                    {/* Conditional Anniversary Date */}
                    {showAnniversary && (
                      <View style={styles.singleField}>
                        <Text style={styles.fieldLabel}>Anniversary Date</Text>
                        <TextInput
                          style={styles.textInput}
                          placeholder="YYYY-MM-DD"
                          placeholderTextColor="#94A3B8"
                          value={obj.anniversary || ''}
                          onChangeText={(v) => editPax(index, 'anniversary', v)}
                        />
                      </View>
                    )}

                    {/* Dashed Separator */}
                    <View style={styles.dashedDivider} />

                    {/* Upload Documents Section */}
                    <View style={styles.docSectionTitleRow}>
                      <Feather name="file-text" size={14} color="#334155" />
                      <Text style={styles.docSectionTitle}>Upload Documents</Text>
                    </View>

                    <View style={styles.docUploadBox}>
                      {/* Doc Type & ID Number */}
                      <View style={styles.twoColRow}>
                        <View style={styles.col}>
                          <Text style={styles.fieldLabel}>Doc Type</Text>
                          <TouchableOpacity
                            style={styles.selectBox}
                            onPress={() =>
                              setOpenDocPickerIdx(
                                openDocPickerIdx === index ? null : index
                              )
                            }
                          >
                            <Text
                              style={[
                                styles.selectBoxText,
                                !obj._tempDocType && { color: '#94A3B8' },
                              ]}
                              numberOfLines={1}
                            >
                              {obj._tempDocType || 'Select Doc'}
                            </Text>
                            <Feather name="chevron-down" size={14} color="#64748B" />
                          </TouchableOpacity>
                        </View>

                        <View style={styles.col}>
                          <Text style={styles.fieldLabel}>ID Number</Text>
                          <TextInput
                            style={styles.textInput}
                            placeholder="e.g. XXXX-XXXX-XXXX"
                            placeholderTextColor="#94A3B8"
                            value={obj._tempDocCode || ''}
                            onChangeText={(v) => editPax(index, '_tempDocCode', v)}
                          />
                        </View>
                      </View>

                      {openDocPickerIdx === index && (
                        <View style={styles.inlineOptionWrap}>
                          {DOC_TYPES.map((dt) => {
                            const active = obj._tempDocType === dt;
                            return (
                              <TouchableOpacity
                                key={dt}
                                style={[
                                  styles.inlineOptChip,
                                  active && styles.inlineOptChipActive,
                                ]}
                                onPress={() => {
                                  editPax(index, '_tempDocType', dt);
                                  setOpenDocPickerIdx(null);
                                }}
                              >
                                <Text
                                  style={[
                                    styles.inlineOptText,
                                    active && styles.inlineOptTextActive,
                                  ]}
                                >
                                  {dt}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      )}

                      {/* Document Repository Picker */}
                      <View style={{ marginTop: 8 }}>
                        <Text style={styles.fieldLabel}>Select File</Text>
                        <DocumentRepoModal
                          folder="crm-lead"
                          repoFor=""
                          chosen={[obj._tempDocFile || '']}
                          paxObj={obj}
                          docObj={{
                            type: obj._tempDocType || '',
                            code: obj._tempDocCode || '',
                            file: obj._tempDocFile || '',
                          }}
                          handleSelect={(f) => editPax(index, '_tempDocFile', f)}
                          cancelChosenDoc={() => editPax(index, '_tempDocFile', '')}
                          onUpdatePaxObj={(field, value) =>
                            editPax(index, field, value)
                          }
                          onUpdateDocObj={(field, value) => {
                            if (field === 'type') editPax(index, '_tempDocType', value);
                            else if (field === 'code')
                              editPax(index, '_tempDocCode', value);
                          }}
                        />
                      </View>

                      {/* Add to List Row */}
                      <View style={styles.addDocFooterRow}>
                        <Text style={styles.addDocHint}>
                          Select details and file, then tap add.
                        </Text>
                        <TouchableOpacity
                          activeOpacity={0.85}
                          onPress={() => addDoc(index)}
                          style={styles.addToListBtn}
                        >
                          <Feather name="plus" size={13} color="#FFFFFF" />
                          <Text style={styles.addToListText}>Add to List</Text>
                        </TouchableOpacity>
                      </View>

                      {!!obj._docMessage && (
                        <View style={styles.docWarnBox}>
                          <Text style={styles.docWarnText}>{obj._docMessage}</Text>
                        </View>
                      )}
                    </View>

                    {/* Added Documents List */}
                    {Array.isArray(obj.documents) && obj.documents.length > 0 && (
                      <View style={styles.addedDocsList}>
                        {obj.documents.map((doc: any, docIdx: number) => (
                          <View key={docIdx} style={styles.addedDocPill}>
                            <Feather
                              name="check-circle"
                              size={13}
                              color="#10B981"
                            />
                            <Text style={styles.addedDocType} numberOfLines={1}>
                              {doc.type}:
                            </Text>
                            <Text style={styles.addedDocCode} numberOfLines={1}>
                              {doc.code}
                            </Text>

                            <View style={styles.addedDocActions}>
                              <TouchableOpacity
                                onPress={() => openDocument(doc.file)}
                                style={styles.viewDocLink}
                              >
                                <Text style={styles.viewDocLinkText}>View</Text>
                                <Feather
                                  name="external-link"
                                  size={11}
                                  color="#2563EB"
                                />
                              </TouchableOpacity>

                              <TouchableOpacity
                                onPress={() => removeDoc(index, docIdx)}
                                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                              >
                                <Ionicons
                                  name="close-circle"
                                  size={17}
                                  color="#EF4444"
                                />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Sticky Footer */}
      <View style={styles.paxStickyFooter}>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={onCancel}
          disabled={isSaving}
          style={styles.paxCancelBtn}
        >
          <Text style={styles.paxCancelText}>Cancel</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleSavePress}
          disabled={isSaving}
          style={[styles.paxSaveBtn, isSaving && { opacity: 0.7 }]}
        >
          {isSaving ? (
            <>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text style={styles.paxSaveText}>Saving Details...</Text>
            </>
          ) : (
            <Text style={styles.paxSaveText}>Save Pax Details</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

// ========================================================
// MAIN CONFIRM PAX VIEW
// ========================================================
export const ConfirmPaxLeadsView: React.FC<ConfirmPaxLeadsViewProps> = ({
  onBack,
  navigation,
}) => {
  const dispatch = useDispatch();
  const { b2bPotentials, isPotentialsLoading } = useSelector(
    (state: RootState) => state.tour
  );

  const [selectedLead, setSelectedLead] = useState<any | null>(null);
  const [isPotentialsModalOpen, setIsPotentialsModalOpen] = useState(false);
  const [isPaxModalOpen, setIsPaxModalOpen] = useState(false);
  const [selectedPotentialForPax, setSelectedPotentialForPax] = useState<any | null>(
    null
  );
  const [calculatedTotalPax, setCalculatedTotalPax] = useState(0);
  const [isSavingPax, setIsSavingPax] = useState(false);

  // 1. Open Potentials Modal from Main List
  const handleOpenPotentialsModal = (lead: any) => {
    setSelectedLead(lead);
    dispatch(fetchB2BPotentials(lead.id) as any);
    setIsPotentialsModalOpen(true);
  };

  // 2. Open Pax Modal from Potentials List
  const openPaxModal = (potential: any, count: number) => {
    setSelectedPotentialForPax(potential);
    setCalculatedTotalPax(count);
    setIsPotentialsModalOpen(false);
    setIsPaxModalOpen(true);
  };

  // 3. Close Pax Modal back to Potentials Modal
  const closePaxModal = () => {
    if (isSavingPax) return;
    setIsPaxModalOpen(false);
    setSelectedPotentialForPax(null);
    setIsPotentialsModalOpen(true);
  };

  // 4. Save Pax Details API
  const handleSavePax = async (updatedPaxArr: any[]) => {
    if (!selectedPotentialForPax || !selectedLead) return;

    setIsSavingPax(true);
    const payload = { paxDetails: { paxArr: updatedPaxArr } };

    try {
      const resultAction = await dispatch(
        updatePaxDetails({ leadId: selectedLead.id, payload }) as any
      );

      if (updatePaxDetails.fulfilled.match(resultAction)) {
        // Keep local selectedLead synced immediately
        setSelectedLead((prev: any) =>
          prev ? { ...prev, paxDetails: { paxArr: updatedPaxArr }, pDetails: { paxArr: updatedPaxArr } } : prev
        );
        dispatch(fetchMyLeads() as any);
        dispatch(fetchLeadCounts() as any);
        dispatch(fetchB2BPotentials(selectedLead.id) as any);
        Alert.alert('Success', 'Pax details saved successfully!');
        setIsPaxModalOpen(false);
        setSelectedPotentialForPax(null);
        setIsPotentialsModalOpen(true);
      } else {
        Alert.alert(
          'Error',
          (resultAction.payload as string) || 'Failed to save pax details.'
        );
      }
    } catch (err) {
      console.log('Save Pax error:', err);
      Alert.alert('Error', 'Failed to save pax details.');
    } finally {
      setIsSavingPax(false);
    }
  };

  const handleShareQuotation = async (p: any, paxCount: number) => {
    try {
      const msg = [
        `Potential Quotation`,
        `Item Code: ${p.pId || '-'}`,
        `Customer: ${selectedLead?.customerName || 'Customer'}`,
        `Service: ${p.serviceName || '-'}`,
        `Subject: ${p.pTitle || p.pSubject || '-'}`,
        `Travel Dates: ${formatDateSafe(p.pTStartDate)} to ${formatDateSafe(p.pTEndDate)}`,
        `Travellers: ${paxCount} | Qty: ${p.pQty || '-'}`,
        `Price: ₹${formatMoney(p.pPrice)}`,
        `CGST (${p.pCGSTPer || 0}%): ₹${formatMoney(p.pCGSTAmt)}`,
        `SGST (${p.pSGSTPer || 0}%): ₹${formatMoney(p.pSGSTAmt)}`,
        `Total Tax (${p.pTaxPer || 0}%): ₹${formatMoney(p.pTaxAmt)}`,
        `Discount: ₹${formatMoney(p.pDiscount)}`,
        `Est. Amount: ₹${formatMoney(p.pEstAmt)}`,
      ].join('\n');

      await Share.share({
        title: `Quotation ${p.pId || ''}`,
        message: msg,
      });
    } catch (e) {
      console.log('Share error:', e);
    }
  };

  const potentialsList = Array.isArray(b2bPotentials) ? b2bPotentials : [];
  const parsedLeadPaxObj = safeParse(
    selectedLead?.pDetails || selectedLead?.paxDetails,
    {}
  );
  const existingPaxArr = Array.isArray(parsedLeadPaxObj?.paxArr)
    ? parsedLeadPaxObj.paxArr
    : Array.isArray(parsedLeadPaxObj)
    ? parsedLeadPaxObj
    : [];

  return (
    <View style={{ flex: 1 }}>
      <AllLeadsView
        onBack={onBack}
        navigation={navigation}
        title="Confirm Pax"
        emptyIcon="people-outline"
        emptyDesc="No confirm pax leads found at the moment."
        leadFilter={filterConfirmPaxLeads}
        secondaryActionLabel="Pax Details"
        secondaryActionIcon="people-outline"
        secondaryActionTone="blue"
        onSecondaryActionPress={handleOpenPotentialsModal}
        hideApproveAction
      />

      {/* MODAL 1: SENT POTENTIAL HISTORY */}
      <Modal
        visible={isPotentialsModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsPotentialsModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalPanel}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <View style={styles.modalTitleRow}>
                  <Feather name="chevron-up" size={18} color="#EA580C" />
                  <Text style={styles.modalTitle}>Sent Potential History</Text>
                </View>
                <View style={styles.versionPill}>
                  <Text style={styles.versionPillText}>
                    Total Versions Sent: {potentialsList.length}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={() => setIsPotentialsModalOpen(false)}
                style={styles.closeBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close-circle-outline" size={26} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalBody}
              contentContainerStyle={styles.modalBodyContent}
              showsVerticalScrollIndicator={false}
            >
              {isPotentialsLoading ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="large" color={C.primary} />
                  <Text style={styles.loadingText}>Loading Quotations...</Text>
                </View>
              ) : potentialsList.length === 0 ? (
                <View style={styles.emptyBox}>
                  <View style={styles.emptyIconCircle}>
                    <Ionicons name="document-text-outline" size={34} color="#EA580C" />
                  </View>
                  <Text style={styles.emptyTitle}>No Potential Found</Text>
                  <Text style={styles.emptySub}>
                    No Potential Found for this Lead.
                  </Text>
                </View>
              ) : (
                potentialsList.map((p: any, idx: number) => {
                  let paxCount = 0;
                  try {
                    const parsedPax = safeParse(p.pPax, {});
                    paxCount =
                      (Number(parsedPax.adultCount) || 0) +
                      (Number(parsedPax.kidCount) || 0) +
                      (Number(parsedPax.infantCount) || 0);
                  } catch {}

                  const startDate = formatDateSafe(p.pTStartDate);
                  const endDate = formatDateSafe(p.pTEndDate);
                  const userStatus = getApprovalBadge(p.user_approve);
                  const adminStatus = getApprovalBadge(p.crm_approve);

                  return (
                    <View key={p.id || idx} style={styles.potentialCard}>
                      {/* Double Status Badges */}
                      <View style={styles.statusRow}>
                        <View
                          style={[
                            styles.badgePill,
                            {
                              backgroundColor: userStatus.bg,
                              borderColor: userStatus.border,
                            },
                          ]}
                        >
                          <Text style={[styles.badgeText, { color: userStatus.text }]}>
                            User: {userStatus.label}
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.badgePill,
                            {
                              backgroundColor: adminStatus.bg,
                              borderColor: adminStatus.border,
                            },
                          ]}
                        >
                          <Text style={[styles.badgeText, { color: adminStatus.text }]}>
                            Admin: {adminStatus.label}
                          </Text>
                        </View>
                      </View>

                      {/* Customer & Est Amount */}
                      <View style={styles.titleBlock}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.customerName} numberOfLines={1}>
                            {selectedLead?.customerName || 'Customer Name'}
                          </Text>
                          <Text style={styles.itemCode} numberOfLines={1}>
                            Item Code: {p.pId || '-'}
                          </Text>
                        </View>
                        <View style={styles.estAmountBox}>
                          <Text style={styles.estAmountLabel}>EST. AMOUNT</Text>
                          <Text style={styles.estAmountVal}>
                            ₹{formatMoney(p.pEstAmt)}
                          </Text>
                        </View>
                      </View>

                      {/* Service & Subject */}
                      <View style={styles.infoCardBox}>
                        <View style={styles.kvRow}>
                          <Text style={styles.kvKey}>Service Name</Text>
                          <Text style={styles.kvVal}>{p.serviceName || '-'}</Text>
                        </View>
                        <View style={styles.kvRow}>
                          <Text style={styles.kvKey}>Subject</Text>
                          <Text style={styles.kvVal}>
                            {p.pTitle || p.pSubject || '-'}
                          </Text>
                        </View>
                        <View style={styles.kvRow}>
                          <Text style={styles.kvKey}>Sender</Text>
                          <Text style={styles.kvVal}>{p.pSenderId || '-'}</Text>
                        </View>
                      </View>

                      {/* Dates, Travellers & Qty */}
                      <View style={styles.metaGrid}>
                        <View style={styles.metaItem}>
                          <Text style={styles.metaLabel}>START DATE</Text>
                          <Text style={styles.metaVal}>{startDate}</Text>
                        </View>
                        <View style={styles.metaItem}>
                          <Text style={styles.metaLabel}>END DATE</Text>
                          <Text style={styles.metaVal}>{endDate}</Text>
                        </View>
                        <View style={styles.metaItemSmall}>
                          <Text style={styles.metaLabel}>PAX</Text>
                          <Text style={styles.metaVal}>{paxCount}</Text>
                        </View>
                        <View style={styles.metaItemSmall}>
                          <Text style={styles.metaLabel}>QTY</Text>
                          <Text style={styles.metaVal}>{p.pQty || '-'}</Text>
                        </View>
                      </View>

                      {/* Pricing Breakdown */}
                      <View style={styles.pricingBox}>
                        <View style={styles.pricingRow}>
                          <Text style={styles.pricingKey}>Base Price</Text>
                          <Text style={styles.pricingVal}>₹{formatMoney(p.pPrice)}</Text>
                        </View>
                        <View style={styles.pricingRow}>
                          <Text style={styles.pricingKey}>
                            CGST ({p.pCGSTPer || 0}%)
                          </Text>
                          <Text style={styles.pricingVal}>₹{formatMoney(p.pCGSTAmt)}</Text>
                        </View>
                        <View style={styles.pricingRow}>
                          <Text style={styles.pricingKey}>
                            SGST ({p.pSGSTPer || 0}%)
                          </Text>
                          <Text style={styles.pricingVal}>₹{formatMoney(p.pSGSTAmt)}</Text>
                        </View>
                        <View style={styles.pricingRow}>
                          <Text style={styles.pricingKey}>
                            Total Tax ({p.pTaxPer || 0}%)
                          </Text>
                          <Text style={styles.pricingVal}>₹{formatMoney(p.pTaxAmt)}</Text>
                        </View>
                        <View style={[styles.pricingRow, { borderBottomWidth: 0 }]}>
                          <Text style={styles.pricingKey}>Discount</Text>
                          <Text style={[styles.pricingVal, { color: '#16A34A' }]}>
                            - ₹{formatMoney(p.pDiscount)}
                          </Text>
                        </View>
                      </View>

                      {/* Actions Row: Add/View Pax Details + Download */}
                      <View style={styles.actionsRow}>
                        <TouchableOpacity
                          activeOpacity={0.85}
                          onPress={() => openPaxModal(p, paxCount)}
                          style={styles.managePaxBtn}
                        >
                          <Ionicons name="people" size={16} color="#FFFFFF" />
                          <Text style={styles.managePaxBtnText}>
                            Add / View Pax Details
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          activeOpacity={0.75}
                          onPress={() => handleShareQuotation(p, paxCount)}
                          style={styles.downloadBtn}
                        >
                          <Feather name="download" size={16} color="#475569" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODAL 2: MANAGE PASSENGER DETAILS (DocumentEdit) */}
      <Modal
        visible={isPaxModalOpen}
        transparent
        animationType="slide"
        onRequestClose={closePaxModal}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.paxModalPanel}>
            {/* Header */}
            <View style={styles.paxModalHeader}>
              <View style={{ flex: 1 }}>
                <View style={styles.modalTitleRow}>
                  <Ionicons name="people" size={19} color="#EA580C" />
                  <Text style={styles.paxModalTitle}>Manage Passenger Details</Text>
                </View>
                <Text style={styles.paxModalSub}>
                  {selectedLead?.customerName || 'Customer'} · Total Passengers:{' '}
                  {calculatedTotalPax}
                </Text>
              </View>
              <TouchableOpacity
                onPress={closePaxModal}
                disabled={isSavingPax}
                style={styles.closeBtn}
              >
                <Ionicons
                  name="close-circle-outline"
                  size={26}
                  color={isSavingPax ? '#CBD5E1' : '#64748B'}
                />
              </TouchableOpacity>
            </View>

            {/* Body: DocumentEditMobile */}
            {selectedPotentialForPax && (
              <DocumentEditMobile
                pax={existingPaxArr}
                totalPax={calculatedTotalPax}
                onSave={handleSavePax}
                onCancel={closePaxModal}
                isSaving={isSavingPax}
              />
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalPanel: {
    backgroundColor: '#FAF7F2',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '92%',
    minHeight: '55%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: '#FFF7ED',
    borderBottomWidth: 1,
    borderBottomColor: '#FED7AA',
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modalTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: '#EA580C',
  },
  versionPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginTop: 6,
  },
  versionPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#334155',
  },
  closeBtn: {
    padding: 4,
  },
  modalBody: {
    flexGrow: 1,
  },
  modalBodyContent: {
    padding: 16,
    paddingBottom: 28,
  },
  loadingBox: {
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 13.5,
    color: '#EA580C',
    fontWeight: '700',
    marginTop: 10,
  },
  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyIconCircle: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
  },

  // Potential Quotation Card
  potentialCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow,
    elevation: 2,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  badgePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  titleBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 10,
  },
  customerName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  itemCode: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  estAmountBox: {
    alignItems: 'flex-end',
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  estAmountLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#9A3412',
    letterSpacing: 0.4,
  },
  estAmountVal: {
    fontSize: 15,
    fontWeight: '800',
    color: '#EA580C',
    marginTop: 1,
  },
  infoCardBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 10,
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    gap: 8,
  },
  kvKey: {
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '500',
  },
  kvVal: {
    fontSize: 11.5,
    color: '#1E293B',
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'right',
  },
  metaGrid: {
    flexDirection: 'row',
    backgroundColor: '#FFFBF7',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 8,
    marginBottom: 10,
    gap: 6,
  },
  metaItem: {
    flex: 1.4,
  },
  metaItemSmall: {
    flex: 0.7,
    alignItems: 'center',
  },
  metaLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.3,
  },
  metaVal: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 2,
  },
  pricingBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 12,
  },
  pricingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F6',
  },
  pricingKey: {
    fontSize: 11.5,
    color: '#64748B',
  },
  pricingVal: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1E293B',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  managePaxBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#2563EB',
    height: 40,
    borderRadius: 10,
  },
  managePaxBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  downloadBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Modal 2: Manage Passenger Details
  paxModalPanel: {
    backgroundColor: '#F8FAFC',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '92%',
    overflow: 'hidden',
  },
  paxModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  paxModalTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  paxModalSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  paxScrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  emptyPaxBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 44,
    paddingHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
  },
  emptyPaxText: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 10,
  },

  // Accordion Cards
  paxAccordionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
    overflow: 'hidden',
    ...shadow,
  },
  paxAccordionCardActive: {
    borderColor: '#FDBA74',
  },
  paxAccordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  paxHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  paxNumCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paxNumCircleActive: {
    backgroundColor: '#EA580C',
  },
  paxNumText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#475569',
  },
  paxHeaderTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    flex: 1,
  },
  paxAccordionBody: {
    padding: 14,
  },

  // Form Inputs
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  col: {
    flex: 1,
  },
  singleField: {
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 5,
  },
  reqStar: {
    color: '#EF4444',
  },
  textInput: {
    height: 40,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 9,
    paddingHorizontal: 11,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  genderRow: {
    flexDirection: 'row',
    gap: 8,
  },
  genderChip: {
    flex: 1,
    height: 38,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  genderChipActive: {
    backgroundColor: '#FFF7ED',
    borderColor: '#EA580C',
  },
  genderChipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#475569',
  },
  genderChipTextActive: {
    color: '#EA580C',
    fontWeight: '700',
  },
  selectBox: {
    height: 40,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 9,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
  },
  selectBoxText: {
    fontSize: 12.5,
    color: '#0F172A',
    flex: 1,
  },
  inlineOptionWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
    padding: 8,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  inlineOptChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  inlineOptChipActive: {
    backgroundColor: '#FFF7ED',
    borderColor: '#EA580C',
  },
  inlineOptText: {
    fontSize: 11.5,
    color: '#334155',
    fontWeight: '500',
  },
  inlineOptTextActive: {
    color: '#EA580C',
    fontWeight: '700',
  },
  dashedDivider: {
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    marginVertical: 14,
  },
  docSectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  docSectionTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#1E293B',
  },
  docUploadBox: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 12,
    padding: 12,
  },
  addDocFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 8,
  },
  addDocHint: {
    fontSize: 10.5,
    color: '#64748B',
    fontStyle: 'italic',
    flex: 1,
  },
  addToListBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#1E293B',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addToListText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
  docWarnBox: {
    marginTop: 10,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 8,
    padding: 8,
  },
  docWarnText: {
    fontSize: 11.5,
    color: '#DC2626',
    fontWeight: '500',
  },
  addedDocsList: {
    marginTop: 12,
    gap: 8,
  },
  addedDocPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  addedDocType: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#334155',
  },
  addedDocCode: {
    fontSize: 11.5,
    color: '#475569',
    flex: 1,
  },
  addedDocActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  viewDocLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  viewDocLinkText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#2563EB',
  },

  // Sticky Footer
  paxStickyFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  paxCancelBtn: {
    paddingHorizontal: 18,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paxCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  paxSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#EA580C',
  },
  paxSaveText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
