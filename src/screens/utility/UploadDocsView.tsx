// @ts-nocheck
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Modal,
  StatusBar,
  BackHandler,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useDispatch, useSelector } from 'react-redux';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { RootState } from '../../store';
import {
  fetchMyDocuments,
  fetchDocumentTypes,
  uploadMyDocuments,
  removeMyDocument,
  clearDocumentMessages,
} from '../../slice/customerDocumentSlice';
import api from '../../utils/axiosConfig';

const BRAND_ORANGE = '#EA580C';
const BRAND_GREEN = '#16A34A';
const BRAND_RED = '#DC2626';

const getClientDocUrl = (fileName?: string) => {
  if (!fileName) return null;
  if (fileName.startsWith('http://') || fileName.startsWith('https://')) return fileName;
  const rawBase = api.defaults.baseURL || 'http://10.0.2.2:3001/api/';
  const root = rawBase.replace(/\/api\/?$/, '');
  return `${root}/uploads/clientDocuments/${fileName}`;
};

interface UploadDocsViewProps {
  onBack: () => void;
  navigation?: any;
}

export const UploadDocsView: React.FC<UploadDocsViewProps> = ({ onBack, navigation }) => {
  const dispatch = useDispatch();
  const {
    myDocuments,
    documentTypes,
    isLoading,
    uploadingDoc,
    error,
    successMsg,
  } = useSelector((state: RootState) => state.customerDocument);

  const [uplDocuments, setUplDocuments] = useState<any[]>([]);
  const [activePickerIndex, setActivePickerIndex] = useState<number | null>(null);

  // Fetch initial data
  useEffect(() => {
    dispatch(fetchMyDocuments() as any);
    dispatch(fetchDocumentTypes() as any);
  }, [dispatch]);

  // Handle Notifications
  useEffect(() => {
    if (successMsg) {
      Alert.alert('Success', successMsg);
      dispatch(clearDocumentMessages());
    }
    if (error) {
      Alert.alert('Error', error);
      dispatch(clearDocumentMessages());
    }
  }, [successMsg, error, dispatch]);

  // Handle hardware back button on Android
  useEffect(() => {
    const onBackPress = () => {
      onBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [onBack]);

  // Map existing DB documents to local state (exact parity with web useEffect)
  useEffect(() => {
    let dbDocs = [];

    if (myDocuments && !Array.isArray(myDocuments) && myDocuments.documentDetails) {
      dbDocs =
        typeof myDocuments.documentDetails === 'string'
          ? JSON.parse(myDocuments.documentDetails)
          : myDocuments.documentDetails;
    } else if (Array.isArray(myDocuments)) {
      dbDocs = myDocuments;
    }

    if (dbDocs && dbDocs.length > 0) {
      const mapped = dbDocs.map((doc: any, index: number) => {
        const fileUrl = doc.fileName ? getClientDocUrl(doc.fileName) : null;
        return {
          id: `existing-${index}`,
          type: doc.documentType || '',
          number: doc.documentNo || '',
          preview: fileUrl,
          isExisting: true,
          file: null,
          fileName: doc.fileName || '',
          originalNumber: doc.documentNo || '',
          isApprove: doc.isApprove || 'N',
          originalApprove: doc.isApprove || 'N',
        };
      });
      setUplDocuments(mapped);
    } else if (!isLoading) {
      setUplDocuments([
        {
          id: Date.now(),
          type: '',
          number: '',
          file: null,
          preview: null,
          isExisting: false,
          isApprove: 'N',
        },
      ]);
    }
  }, [myDocuments, isLoading]);

  const addDocument = () => {
    const hasEmpty = uplDocuments.some(
      (d) => !d.isExisting && !d.type && !d.file
    );
    if (hasEmpty) {
      Alert.alert('Incomplete Form', 'Please fill the empty document first.');
      return;
    }
    setUplDocuments([
      ...uplDocuments,
      {
        id: Date.now(),
        type: '',
        number: '',
        file: null,
        preview: null,
        isExisting: false,
        isApprove: 'N',
      },
    ]);
  };

  const removeDocumentHandler = async (id: any, isExisting: boolean, type: string) => {
    if (isExisting) {
      Alert.alert(
        'Confirm Delete',
        `Are you sure you want to delete ${type || 'this document'}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              try {
                await dispatch(removeMyDocument(type) as any).unwrap();
                dispatch(fetchMyDocuments() as any);
              } catch (err: any) {
                // handled by slice error
              }
            },
          },
        ]
      );
    } else {
      setUplDocuments(uplDocuments.filter((doc) => doc.id !== id));
    }
  };

  const handleDocChange = (id: any, field: string, value: any) => {
    setUplDocuments(
      uplDocuments.map((doc) =>
        doc.id === id ? { ...doc, [field]: value } : doc
      )
    );
  };

  // Process picked image or camera asset
  const handleProcessAsset = (id: any, response: any) => {
    if (response.didCancel) return;
    if (response.errorMessage) {
      Alert.alert('Upload Error', response.errorMessage);
      return;
    }
    const asset = response.assets && response.assets[0];
    if (asset) {
      // 5MB Limit
      if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
        Alert.alert('File Too Large', 'File size should not exceed 5MB');
        return;
      }

      setUplDocuments((prevDocs) =>
        prevDocs.map((doc) =>
          doc.id === id
            ? {
                ...doc,
                file: {
                  uri: asset.uri,
                  name: asset.fileName || `doc_${Date.now()}.jpg`,
                  type: asset.type || 'image/jpeg',
                },
                preview: asset.uri,
              }
            : doc
        )
      );
    }
  };

  const handlePickFile = (id: any) => {
    Alert.alert(
      'Upload Document',
      'Choose source to attach document:',
      [
        {
          text: 'Camera',
          onPress: () => {
            launchCamera(
              { mediaType: 'photo', quality: 0.8 },
              (res) => handleProcessAsset(id, res)
            );
          },
        },
        {
          text: 'Gallery / Photos',
          onPress: () => {
            launchImageLibrary(
              { mediaType: 'photo', quality: 0.8 },
              (res) => handleProcessAsset(id, res)
            );
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ],
      { cancelable: true }
    );
  };

  const handleSave = async () => {
    const docsWithFiles = uplDocuments.filter((doc) => doc.file);
    const docsWithOnlyNumberChange = uplDocuments.filter(
      (doc) =>
        doc.isExisting &&
        !doc.file &&
        doc.number !== doc.originalNumber &&
        doc.isApprove !== 'Y'
    );

    const payloadDocs = [...docsWithFiles, ...docsWithOnlyNumberChange];

    if (payloadDocs.length === 0) {
      Alert.alert('Notice', 'No changes to save.');
      return;
    }

    // Validation: Ensure type is selected for all payload docs
    const hasInvalid = payloadDocs.some((doc) => !doc.type);
    if (hasInvalid) {
      Alert.alert('Validation Error', 'Please select Document Type for all files.');
      return;
    }

    const finalMetadata = payloadDocs.map((doc) => ({
      documentType: doc.type,
      documentNo: doc.number,
    }));

    const formData = new FormData();
    formData.append('documents', JSON.stringify(finalMetadata));

    docsWithFiles.forEach((doc) => {
      formData.append('documents', {
        uri: Platform.OS === 'android' ? doc.file.uri : doc.file.uri.replace('file://', ''),
        name: doc.file.name || `doc_${Date.now()}.jpg`,
        type: doc.file.type || 'image/jpeg',
      } as any);
    });

    try {
      await dispatch(uploadMyDocuments(formData) as any).unwrap();
      dispatch(fetchMyDocuments() as any);
    } catch (err: any) {
      // handled by slice error
    }
  };

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.topHeader}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onBack}
          style={styles.backBtn}
        >
          <Feather name="arrow-left" size={20} color="#0F172A" />
        </TouchableOpacity>
        <View style={{ flex: 1, paddingHorizontal: 10 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            My Documents
          </Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            Upload & manage agency KYC documents
          </Text>
        </View>
        <TouchableOpacity
          disabled={uploadingDoc}
          onPress={handleSave}
          style={[
            styles.saveBtn,
            uploadingDoc && { backgroundColor: '#94A3B8' },
          ]}
        >
          {uploadingDoc ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Feather name="upload-cloud" size={15} color="#FFFFFF" />
          )}
          <Text style={styles.saveBtnText}>
            {uploadingDoc ? 'Saving...' : 'Save'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Main Body */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={BRAND_ORANGE} />
          <Text style={styles.loadingText}>Loading Documents...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Document Cards */}
          {uplDocuments.map((doc, index) => {
            const isApproved = doc.isApprove === 'Y';
            const isPdf =
              (doc.preview && doc.preview.toLowerCase().includes('.pdf')) ||
              (doc.file && doc.file.type === 'application/pdf');

            return (
              <View key={doc.id || index} style={styles.docCard}>
                {/* Card Header */}
                <View style={styles.cardHeader}>
                  <View style={styles.cardHeaderLeft}>
                    <View style={styles.indexCircle}>
                      <Text style={styles.indexCircleText}>{index + 1}</Text>
                    </View>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {doc.type || 'New Upload'}
                    </Text>
                  </View>

                  {isApproved ? (
                    <View style={styles.approvedPill}>
                      <Ionicons name="checkmark-circle" size={14} color="#15803D" />
                      <Text style={styles.approvedPillText}>Approved</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      onPress={() =>
                        removeDocumentHandler(doc.id, doc.isExisting, doc.type)
                      }
                      style={styles.deleteBtn}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Feather name="trash-2" size={16} color={BRAND_RED} />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Card Fields: Type & Number */}
                <View style={styles.fieldsContainer}>
                  {/* Document Type Selector */}
                  <View style={styles.fieldBox}>
                    <Text style={styles.fieldLabel}>
                      Document Type <Text style={styles.reqStar}>*</Text>
                    </Text>
                    <TouchableOpacity
                      disabled={doc.isExisting}
                      activeOpacity={0.75}
                      onPress={() => setActivePickerIndex(index)}
                      style={[
                        styles.pickerBtn,
                        doc.isExisting && styles.disabledInput,
                      ]}
                    >
                      <Text
                        style={[
                          styles.pickerBtnText,
                          !doc.type && { color: '#94A3B8' },
                        ]}
                        numberOfLines={1}
                      >
                        {doc.type || '-- Select Type --'}
                      </Text>
                      {!doc.isExisting && (
                        <Feather name="chevron-down" size={16} color="#64748B" />
                      )}
                    </TouchableOpacity>
                  </View>

                  {/* Document Number */}
                  <View style={styles.fieldBox}>
                    <Text style={styles.fieldLabel}>
                      Document Number{' '}
                      <Text style={styles.optHint}>(Optional)</Text>
                    </Text>
                    <TextInput
                      style={[styles.textInput, isApproved && styles.disabledInput]}
                      placeholder="e.g. ABCDE1234F"
                      placeholderTextColor="#94A3B8"
                      value={doc.number || ''}
                      editable={!isApproved}
                      onChangeText={(val) => handleDocChange(doc.id, 'number', val)}
                    />
                  </View>
                </View>

                {/* Attachment Section */}
                <View style={styles.attachmentSection}>
                  <Text style={styles.fieldLabel}>
                    Attachment <Text style={styles.reqStar}>*</Text>
                  </Text>

                  {doc.preview ? (
                    <View style={styles.previewBox}>
                      <View style={styles.previewWrapper}>
                        {isPdf ? (
                          <View style={styles.pdfBadgeBox}>
                            <Feather name="file-text" size={40} color="#DC2626" />
                            <Text style={styles.pdfText} numberOfLines={1}>
                              PDF Document
                            </Text>
                          </View>
                        ) : (
                          <Image
                            source={{ uri: doc.preview }}
                            style={styles.previewImage}
                            resizeMode="cover"
                          />
                        )}

                        {/* Overlay Actions */}
                        <View style={styles.previewActionsOverlay}>
                          {!isApproved && (
                            <TouchableOpacity
                              onPress={() => handlePickFile(doc.id)}
                              style={styles.previewActionBtn}
                            >
                              <Feather name="refresh-cw" size={14} color="#FFFFFF" />
                              <Text style={styles.previewActionText}>Change</Text>
                            </TouchableOpacity>
                          )}
                          {doc.preview && doc.preview.startsWith('http') && (
                            <TouchableOpacity
                              onPress={() => Linking.openURL(doc.preview)}
                              style={[
                                styles.previewActionBtn,
                                { backgroundColor: '#2563EB' },
                              ]}
                            >
                              <Feather name="external-link" size={14} color="#FFFFFF" />
                              <Text style={styles.previewActionText}>View</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>

                      {/* Status Tag */}
                      <View style={styles.docStatusRow}>
                        <View
                          style={[
                            styles.docStatusBadge,
                            doc.isExisting && !doc.file
                              ? styles.docStatusVerified
                              : styles.docStatusPending,
                          ]}
                        >
                          <Ionicons
                            name={
                              doc.isExisting && !doc.file
                                ? 'shield-checkmark'
                                : 'time-outline'
                            }
                            size={12}
                            color={
                              doc.isExisting && !doc.file ? '#059669' : BRAND_ORANGE
                            }
                          />
                          <Text
                            style={[
                              styles.docStatusBadgeText,
                              doc.isExisting && !doc.file
                                ? { color: '#059669' }
                                : { color: BRAND_ORANGE },
                            ]}
                          >
                            {doc.isExisting && !doc.file
                              ? 'Verified Document'
                              : 'Pending Upload'}
                          </Text>
                        </View>
                      </View>
                    </View>
                  ) : (
                    /* Empty Upload Box */
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => handlePickFile(doc.id)}
                      style={styles.dashedUploadBox}
                    >
                      <View style={styles.uploadIconCircle}>
                        <Feather name="upload-cloud" size={26} color={BRAND_ORANGE} />
                      </View>
                      <Text style={styles.uploadPrompt}>
                        Click to browse or take photo
                      </Text>
                      <Text style={styles.uploadHint}>
                        Supported formats: JPG, PNG, WEBP (Max 5MB)
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })}

          {/* Add Another Document Button */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={addDocument}
            style={styles.addBtn}
          >
            <View style={styles.addBtnIcon}>
              <Feather name="plus" size={16} color={BRAND_ORANGE} />
            </View>
            <Text style={styles.addBtnText}>Add Another Document</Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* Document Type Picker Modal */}
      {activePickerIndex !== null && (
        <Modal
          visible={activePickerIndex !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setActivePickerIndex(null)}
        >
          <View style={styles.pickerModalOverlay}>
            <View style={styles.pickerModalCard}>
              <View style={styles.pickerModalHeader}>
                <Text style={styles.pickerModalTitle}>Select Document Type</Text>
                <TouchableOpacity onPress={() => setActivePickerIndex(null)}>
                  <Ionicons name="close" size={22} color="#64748B" />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={{ maxHeight: 380 }}
                showsVerticalScrollIndicator={false}
              >
                {documentTypes
                  ?.filter(
                    (t: any) =>
                      !uplDocuments.some(
                        (ud, i) =>
                          i !== activePickerIndex && ud.type === t.value
                      )
                  )
                  .map((t: any) => {
                    const currentDoc = uplDocuments[activePickerIndex];
                    const isSelected = currentDoc?.type === t.value;
                    return (
                      <TouchableOpacity
                        key={t.value}
                        style={[
                          styles.typeOptionRow,
                          isSelected && styles.typeOptionRowSelected,
                        ]}
                        onPress={() => {
                          handleDocChange(currentDoc.id, 'type', t.value);
                          setActivePickerIndex(null);
                        }}
                      >
                        <Text
                          style={[
                            styles.typeOptionText,
                            isSelected && styles.typeOptionTextSelected,
                          ]}
                        >
                          {t.label}
                        </Text>
                        {isSelected && (
                          <Ionicons
                            name="checkmark"
                            size={18}
                            color={BRAND_ORANGE}
                          />
                        )}
                      </TouchableOpacity>
                    );
                  })}
              </ScrollView>
            </View>
          </View>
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
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? Math.max(StatusBar.currentHeight || 0, 36) + 16 : 16,
    paddingBottom: 14,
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
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: BRAND_ORANGE,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '700',
    color: BRAND_ORANGE,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 96,
    gap: 16,
  },
  docCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  indexCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexCircleText: {
    fontSize: 12,
    fontWeight: '800',
    color: BRAND_ORANGE,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    flex: 1,
  },
  approvedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  approvedPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
  },
  deleteBtn: {
    padding: 6,
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
  },
  fieldsContainer: {
    gap: 12,
  },
  fieldBox: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  reqStar: {
    color: BRAND_RED,
  },
  optHint: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94A3B8',
  },
  pickerBtn: {
    height: 44,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  pickerBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
    flex: 1,
  },
  textInput: {
    height: 44,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  disabledInput: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
    color: '#64748B',
  },
  attachmentSection: {
    gap: 6,
  },
  dashedUploadBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    paddingVertical: 22,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  uploadIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  uploadPrompt: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  uploadHint: {
    fontSize: 11,
    color: '#94A3B8',
  },
  previewBox: {
    alignItems: 'center',
    gap: 10,
  },
  previewWrapper: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  pdfBadgeBox: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  pdfText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  previewActionsOverlay: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    gap: 8,
  },
  previewActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  previewActionText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  docStatusRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  docStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  docStatusVerified: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  docStatusPending: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FED7AA',
  },
  docStatusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    paddingVertical: 14,
    borderRadius: 16,
  },
  addBtnIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  pickerModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  pickerModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    maxHeight: '80%',
  },
  pickerModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    marginBottom: 8,
  },
  pickerModalTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  typeOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  typeOptionRowSelected: {
    backgroundColor: '#FFF7ED',
  },
  typeOptionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  typeOptionTextSelected: {
    color: BRAND_ORANGE,
    fontWeight: '700',
  },
});
