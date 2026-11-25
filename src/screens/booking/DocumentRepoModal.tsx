// @ts-nocheck
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useDispatch } from 'react-redux';
import {
  deletePaxDocument,
  fetchGalleryDocuments,
  uploadPaxDocuments,
} from '../../slice/tourSlice';
import api from '../../utils/axiosConfig';
import { C, shadow } from '../tour/components/theme';

const REPO_DOC_TYPES = [
  'Aadhar Card',
  'Aadhar',
  'Pan Card',
  'PAN Card',
  'Passport',
  'Voter Id',
  'Voter Card',
  'Driving License',
  'Driving licence',
  'Birth Certificate',
];

interface DocumentRepoModalProps {
  folder?: string;
  repoFor?: string;
  chosen?: string[];
  paxObj?: any;
  docObj?: { type?: string; code?: string; file?: string };
  handleSelect: (file: string, repoFor?: string) => void;
  cancelChosenDoc: (repoFor?: string) => void;
  onUpdatePaxObj?: (field: string, value: string) => void;
  onUpdateDocObj?: (field: string, value: string) => void;
}

export const DocumentRepoModal: React.FC<DocumentRepoModalProps> = ({
  folder = 'crm-lead',
  repoFor = '',
  chosen = [],
  paxObj = {},
  docObj = {},
  handleSelect,
  cancelChosenDoc,
  onUpdatePaxObj,
  onUpdateDocObj,
}) => {
  const dispatch = useDispatch();

  const [galleryOpen, setGalleryOpen] = useState(false);
  const [reload, setReload] = useState(0);
  const [gallDocuments, setGallDocuments] = useState<string[]>([]);
  const [selectedAssets, setSelectedAssets] = useState<any[]>([]);
  const [message, setMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [docTypePickerOpen, setDocTypePickerOpen] = useState(false);

  const cleanFolder = (folder || 'crm-lead').replace(/^\/+|\/+$/g, '') || 'crm-lead';

  const getFileUrl = (doc: string) => {
    return `${api.FILE_PATH}documents/${cleanFolder}/${doc}`;
  };

  const fetchGallery = (searchStr?: string) => {
    setIsSearching(true);
    dispatch(
      fetchGalleryDocuments({
        folder: cleanFolder,
        searchString: searchStr !== undefined ? searchStr : searchQuery,
      }) as any
    )
      .unwrap()
      .then((files: string[]) => {
        setGallDocuments(Array.isArray(files) ? files : []);
        setIsSearching(false);
      })
      .catch((err: any) => {
        console.log('Failed to load gallery:', err);
        setGallDocuments([]);
        setIsSearching(false);
      });
  };

  // Initialize gallery search when modal opens or reload triggers
  useEffect(() => {
    if (galleryOpen) {
      const obj = paxObj || {};
      const defaultSearch = [obj.firstName, obj.lastName]
        .filter(Boolean)
        .join('-')
        .toLowerCase();
      setSearchQuery(defaultSearch);
      fetchGallery(defaultSearch);
      setMessage('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload, galleryOpen]);

  const handleChooseFiles = () => {
    Alert.alert('Choose Document File', 'Select source to upload document image:', [
      {
        text: 'Gallery (Photos)',
        onPress: () => {
          launchImageLibrary(
            {
              mediaType: 'photo',
              selectionLimit: 5,
              quality: 0.85,
            },
            (res) => {
              if (res.didCancel) return;
              if (res.errorCode) {
                setMessage(res.errorMessage || 'Failed to open gallery');
                return;
              }
              if (res.assets && res.assets.length > 0) {
                setSelectedAssets(res.assets);
                setMessage('');
              }
            }
          );
        },
      },
      {
        text: 'Camera',
        onPress: () => {
          launchCamera(
            {
              mediaType: 'photo',
              quality: 0.85,
            },
            (res) => {
              if (res.didCancel) return;
              if (res.errorCode) {
                setMessage(res.errorMessage || 'Failed to open camera');
                return;
              }
              if (res.assets && res.assets.length > 0) {
                setSelectedAssets(res.assets);
                setMessage('');
              }
            }
          );
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const uploadGallDocument = () => {
    setMessage('');
    const obj = paxObj || {};

    if (!obj.firstName || !obj.lastName || !obj.dob || !docObj?.type) {
      setMessage(
        'Fill at least first name, last name, date of birth, and document type to upload a file'
      );
      return;
    }

    if (!selectedAssets || selectedAssets.length === 0) {
      setMessage('Please choose a file to upload first.');
      return;
    }

    const formData = new FormData();
    formData.append('fName', obj.firstName);
    formData.append('lName', obj.lastName);
    formData.append('dob', obj.dob);
    formData.append('type', docObj.type);
    formData.append('folder', cleanFolder);

    selectedAssets.forEach((asset, idx) => {
      const ext =
        asset.fileName?.split('.').pop() ||
        (asset.type === 'image/png' ? 'png' : 'jpg');
      formData.append('files', {
        uri: asset.uri,
        type: asset.type || 'image/jpeg',
        name: asset.fileName || `pax_doc_${Date.now()}_${idx}.${ext}`,
      } as any);
    });

    setIsUploading(true);

    dispatch(
      uploadPaxDocuments({
        folder: cleanFolder,
        fName: obj.firstName,
        lName: obj.lastName,
        dob: obj.dob,
        type: docObj.type,
        formData,
      }) as any
    )
      .unwrap()
      .then((result: any) => {
        const uploaded = result?.filenames || [];
        if (uploaded.length > 0) {
          setGallDocuments((prev) => Array.from(new Set([...uploaded, ...prev])));
          if (uploaded[0] && handleSelect) {
            handleSelect(uploaded[0], repoFor);
          }
        }
        setSelectedAssets([]);
        setMessage('');
        setReload((prev) => prev + 1);
      })
      .catch((err: any) => {
        console.log('Upload Error:', err);
        setMessage(typeof err === 'string' ? err : 'Error uploading document');
      })
      .finally(() => {
        setIsUploading(false);
      });
  };

  const handleDeleteDocument = (file: string) => {
    Alert.alert(
      'Delete Document',
      `Are you sure you want to delete "${file}" from the repository?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            dispatch(
              deletePaxDocument({ folder: cleanFolder, files: [file] }) as any
            )
              .unwrap()
              .then(() => {
                setGallDocuments((prev) => prev.filter((f) => f !== file));
                if (chosen.includes(file)) {
                  cancelChosenDoc(repoFor);
                }
              })
              .catch((err: any) => {
                Alert.alert(
                  'Error',
                  typeof err === 'string' ? err : 'Failed to delete document'
                );
              });
          },
        },
      ]
    );
  };

  const openDocumentUrl = (file: string) => {
    const url = getFileUrl(file);
    Linking.openURL(url).catch(() => {
      Alert.alert('Cannot Open', 'Unable to open document preview URL.');
    });
  };

  const hasChosen = Array.isArray(chosen) && chosen.some(Boolean);

  return (
    <View>
      {/* Trigger Buttons Row */}
      <View style={styles.triggerRow}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            setReload((r) => r + 1);
            setGalleryOpen(true);
          }}
          style={styles.selectUploadBtn}
        >
          <Feather name="upload" size={14} color="#FFFFFF" />
          <Text style={styles.selectUploadText}>Select / Upload</Text>
        </TouchableOpacity>

        {hasChosen && (
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => cancelChosenDoc(repoFor)}
            style={styles.clearChosenBtn}
          >
            <Feather name="file-minus" size={14} color="#DC2626" />
          </TouchableOpacity>
        )}
      </View>

      {/* Chosen Document Preview */}
      {hasChosen && (
        <View style={styles.chosenList}>
          {chosen.map((doc, idx) => {
            if (!doc) return null;
            const fileUrl = getFileUrl(doc);
            const isImg = /\.(jpg|jpeg|png|webp|gif)$/i.test(doc);
            const isPdf = /\.pdf$/i.test(doc);
            return (
              <View key={idx} style={styles.chosenCard}>
                <View style={styles.chosenThumb}>
                  {isImg ? (
                    <Image
                      source={{ uri: fileUrl }}
                      style={styles.chosenThumbImg}
                      resizeMode="cover"
                    />
                  ) : (
                    <Text style={isPdf ? styles.pdfBadgeText : styles.extBadgeText}>
                      {isPdf ? 'PDF' : (doc.split('.').pop() || 'DOC').toUpperCase()}
                    </Text>
                  )}
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.chosenName} numberOfLines={1}>
                    {doc}
                  </Text>
                  <Text style={styles.chosenSub}>Selected Document</Text>
                </View>

                <TouchableOpacity
                  onPress={() => openDocumentUrl(doc)}
                  style={styles.openUrlBtn}
                >
                  <Feather name="external-link" size={14} color="#EA580C" />
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      )}

      {/* DOCUMENT REPOSITORY MODAL */}
      <Modal
        visible={galleryOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setGalleryOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalPanel}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <Feather name="folder" size={18} color="#EA580C" />
                <Text style={styles.modalTitle}>Document Repository</Text>
              </View>
              <TouchableOpacity
                onPress={() => setGalleryOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#475569" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalBody}
              contentContainerStyle={styles.modalBodyContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* UPLOAD SECTION */}
              <View style={styles.uploadSection}>
                <Text style={styles.sectionCap}>UPLOAD DOCUMENT TO REPOSITORY</Text>

                {message !== '' && (
                  <View style={styles.errorBanner}>
                    <Feather
                      name="alert-circle"
                      size={14}
                      color="#DC2626"
                      style={{ marginTop: 1 }}
                    />
                    <Text style={styles.errorText}>{message}</Text>
                    <TouchableOpacity onPress={() => setMessage('')}>
                      <Ionicons name="close" size={16} color="#DC2626" />
                    </TouchableOpacity>
                  </View>
                )}

                {/* Always-visible Pax & Doc Inputs */}
                {onUpdatePaxObj && onUpdateDocObj && (
                  <View style={styles.quickInputsCard}>
                    <View style={styles.twoColRow}>
                      <View style={styles.col}>
                        <Text style={styles.miniLabel}>First Name *</Text>
                        <TextInput
                          style={styles.miniInput}
                          placeholder="First Name"
                          placeholderTextColor="#94A3B8"
                          value={paxObj?.firstName || ''}
                          onChangeText={(v) => onUpdatePaxObj('firstName', v)}
                        />
                      </View>
                      <View style={styles.col}>
                        <Text style={styles.miniLabel}>Last Name *</Text>
                        <TextInput
                          style={styles.miniInput}
                          placeholder="Last Name"
                          placeholderTextColor="#94A3B8"
                          value={paxObj?.lastName || ''}
                          onChangeText={(v) => onUpdatePaxObj('lastName', v)}
                        />
                      </View>
                    </View>

                    <View style={[styles.twoColRow, { marginTop: 8 }]}>
                      <View style={styles.col}>
                        <Text style={styles.miniLabel}>Date of Birth *</Text>
                        <TextInput
                          style={styles.miniInput}
                          placeholder="YYYY-MM-DD"
                          placeholderTextColor="#94A3B8"
                          value={paxObj?.dob || ''}
                          onChangeText={(v) => onUpdatePaxObj('dob', v)}
                        />
                      </View>
                      <View style={styles.col}>
                        <Text style={styles.miniLabel}>Document Type *</Text>
                        <TouchableOpacity
                          style={styles.miniSelectBtn}
                          onPress={() => setDocTypePickerOpen(!docTypePickerOpen)}
                        >
                          <Text
                            style={[
                              styles.miniSelectText,
                              !docObj?.type && { color: '#94A3B8' },
                            ]}
                            numberOfLines={1}
                          >
                            {docObj?.type || 'Select Doc'}
                          </Text>
                          <Feather name="chevron-down" size={13} color="#64748B" />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {docTypePickerOpen && (
                      <View style={styles.inlineDropdown}>
                        {REPO_DOC_TYPES.map((dt) => (
                          <TouchableOpacity
                            key={dt}
                            style={[
                              styles.inlineDropdownItem,
                              docObj?.type === dt && styles.inlineDropdownItemActive,
                            ]}
                            onPress={() => {
                              onUpdateDocObj('type', dt);
                              setDocTypePickerOpen(false);
                            }}
                          >
                            <Text
                              style={[
                                styles.inlineDropdownText,
                                docObj?.type === dt && {
                                  color: '#EA580C',
                                  fontWeight: '700',
                                },
                              ]}
                            >
                              {dt}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </View>
                )}

                {/* Choose Files + Upload to S3 Row */}
                <View style={styles.uploadActionRow}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={handleChooseFiles}
                    style={styles.chooseFilesBtn}
                  >
                    <Feather name="paperclip" size={13} color="#334155" />
                    <Text style={styles.chooseFilesText}>Choose Files</Text>
                  </TouchableOpacity>

                  <Text style={styles.chosenCountText} numberOfLines={1}>
                    {selectedAssets.length > 0
                      ? `${selectedAssets.length} file(s) selected`
                      : 'No file chosen'}
                  </Text>

                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={uploadGallDocument}
                    disabled={isUploading}
                    style={[styles.uploadS3Btn, isUploading && { opacity: 0.7 }]}
                  >
                    {isUploading ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <Feather name="upload-cloud" size={13} color="#FFFFFF" />
                        <Text style={styles.uploadS3Text}>Upload to S3</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {/* GALLERY BROWSE & SEARCH SECTION */}
              <View style={styles.galleryHeaderRow}>
                <Text style={styles.sectionCap}>
                  AVAILABLE DOCUMENTS ({gallDocuments.length})
                </Text>
                <View style={styles.galleryHeaderActions}>
                  <TouchableOpacity
                    onPress={() => {
                      setSearchQuery('');
                      fetchGallery('');
                    }}
                  >
                    <Text style={styles.showAllLink}>Show All</Text>
                  </TouchableOpacity>
                  <Text style={{ color: '#CBD5E1' }}>|</Text>
                  <TouchableOpacity
                    onPress={() => fetchGallery()}
                    disabled={isSearching}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}
                  >
                    <Feather name="refresh-cw" size={11} color="#64748B" />
                    <Text style={styles.refreshLink}>Refresh</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Search Bar */}
              <View style={styles.searchBarRow}>
                <Feather name="search" size={14} color="#94A3B8" />
                <TextInput
                  style={styles.searchBarInput}
                  placeholder="Search documents by name, type, or DOB..."
                  placeholderTextColor="#94A3B8"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  onSubmitEditing={() => fetchGallery()}
                  returnKeyType="search"
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity
                    onPress={() => {
                      setSearchQuery('');
                      fetchGallery('');
                    }}
                  >
                    <Text style={styles.clearSearchText}>Clear</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  onPress={() => fetchGallery()}
                  style={styles.searchGoBtn}
                >
                  <Text style={styles.searchGoText}>Search</Text>
                </TouchableOpacity>
              </View>

              {/* Documents Grid */}
              {isSearching ? (
                <View style={styles.centerBox}>
                  <ActivityIndicator size="large" color={C.primary} />
                  <Text style={styles.centerSubText}>Loading documents...</Text>
                </View>
              ) : gallDocuments.length === 0 ? (
                <View style={styles.emptyGalleryBox}>
                  <Feather name="search" size={26} color="#94A3B8" />
                  <Text style={styles.emptyGalleryTitle}>No documents found</Text>
                  <Text style={styles.emptyGallerySub}>
                    {searchQuery
                      ? `No matches for "${searchQuery}". Tap "Show All" or upload above.`
                      : 'No documents exist in this folder yet. Use the upload box above.'}
                  </Text>
                  {searchQuery !== '' && (
                    <TouchableOpacity
                      onPress={() => {
                        setSearchQuery('');
                        fetchGallery('');
                      }}
                      style={{ marginTop: 8 }}
                    >
                      <Text style={styles.showAllLink}>Show All Documents</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                <View style={styles.docGrid}>
                  {gallDocuments.map((file, idx) => {
                    const fileUrl = getFileUrl(file);
                    const isImg = /\.(jpg|jpeg|png|webp|gif)$/i.test(file);
                    const isPdf = /\.pdf$/i.test(file);
                    const isSelected = chosen.includes(file);

                    return (
                      <TouchableOpacity
                        key={`${file}-${idx}`}
                        activeOpacity={0.85}
                        onPress={() => {
                          handleSelect(file, repoFor);
                          setGalleryOpen(false);
                        }}
                        style={[
                          styles.docGridCard,
                          isSelected && styles.docGridCardSelected,
                        ]}
                      >
                        <View style={styles.docThumbArea}>
                          {isImg ? (
                            <Image
                              source={{ uri: fileUrl }}
                              style={styles.docThumbImage}
                              resizeMode="cover"
                            />
                          ) : (
                            <View style={styles.docThumbFallback}>
                              <Feather
                                name="file-text"
                                size={24}
                                color={isPdf ? '#DC2626' : '#64748B'}
                              />
                              <Text
                                style={
                                  isPdf ? styles.pdfBadgeText : styles.extBadgeText
                                }
                              >
                                {isPdf
                                  ? 'PDF'
                                  : (file.split('.').pop() || 'FILE').toUpperCase()}
                              </Text>
                            </View>
                          )}

                          {/* Top-Right Quick Actions */}
                          <View style={styles.docOverlayActions}>
                            <TouchableOpacity
                              onPress={() => openDocumentUrl(file)}
                              style={styles.docOverlayBtn}
                            >
                              <Feather name="external-link" size={11} color="#FFFFFF" />
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={() => handleDeleteDocument(file)}
                              style={[styles.docOverlayBtn, { backgroundColor: 'rgba(220,38,38,0.85)' }]}
                            >
                              <Feather name="trash-2" size={11} color="#FFFFFF" />
                            </TouchableOpacity>
                          </View>
                        </View>

                        <View style={styles.docCardFooter}>
                          <Text style={styles.docFileName} numberOfLines={1}>
                            {file}
                          </Text>
                          <View style={styles.docFooterMeta}>
                            <Text style={styles.docExtLabel}>
                              {(file.split('.').pop() || '').toUpperCase()}
                            </Text>
                            {isSelected && (
                              <Text style={styles.selectedTag}>✓ Selected</Text>
                            )}
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  triggerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  selectUploadBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#EA580C',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 9,
  },
  selectUploadText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  clearChosenBtn: {
    width: 36,
    height: 36,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },

  chosenList: {
    marginTop: 8,
    gap: 6,
  },
  chosenCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chosenThumb: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  chosenThumbImg: {
    width: '100%',
    height: '100%',
  },
  chosenName: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1E293B',
  },
  chosenSub: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 1,
  },
  openUrlBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  modalPanel: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: '92%',
    minHeight: '65%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    flexGrow: 1,
  },
  modalBodyContent: {
    padding: 16,
    paddingBottom: 28,
  },

  // Upload Section
  uploadSection: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
  },
  sectionCap: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#334155',
    letterSpacing: 0.4,
    marginBottom: 8,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 9,
    padding: 9,
    marginBottom: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 11.5,
    color: '#B91C1C',
    lineHeight: 16,
  },
  quickInputsCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 8,
  },
  col: {
    flex: 1,
  },
  miniLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 4,
  },
  miniInput: {
    height: 36,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 7,
    paddingHorizontal: 8,
    fontSize: 12,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  miniSelectBtn: {
    height: 36,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 7,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
  },
  miniSelectText: {
    fontSize: 12,
    color: '#0F172A',
    flex: 1,
  },
  inlineDropdown: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 4,
    gap: 4,
  },
  inlineDropdownItem: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  inlineDropdownItemActive: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FDBA74',
  },
  inlineDropdownText: {
    fontSize: 11,
    color: '#334155',
  },
  uploadActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  chooseFilesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  chooseFilesText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#334155',
  },
  chosenCountText: {
    flex: 1,
    fontSize: 11,
    color: '#64748B',
  },
  uploadS3Btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EA580C',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 100,
    justifyContent: 'center',
  },
  uploadS3Text: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Gallery Header & Search
  galleryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  galleryHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  showAllLink: {
    fontSize: 11.5,
    color: '#EA580C',
    fontWeight: '700',
  },
  refreshLink: {
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '600',
  },
  searchBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingLeft: 10,
    paddingRight: 5,
    height: 40,
    marginBottom: 12,
  },
  searchBarInput: {
    flex: 1,
    fontSize: 12,
    color: '#0F172A',
    paddingVertical: 0,
  },
  clearSearchText: {
    fontSize: 11,
    color: '#64748B',
    marginRight: 4,
  },
  searchGoBtn: {
    backgroundColor: '#EA580C',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
  },
  searchGoText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  centerBox: {
    paddingVertical: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerSubText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 8,
  },
  emptyGalleryBox: {
    paddingVertical: 28,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
  },
  emptyGalleryTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginTop: 8,
  },
  emptyGallerySub: {
    fontSize: 11.5,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 16,
  },

  // Documents Grid
  docGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  docGridCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    ...shadow,
  },
  docGridCardSelected: {
    borderColor: '#EA580C',
    borderWidth: 2,
    backgroundColor: '#FFF7ED',
  },
  docThumbArea: {
    height: 96,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  docThumbImage: {
    width: '100%',
    height: '100%',
  },
  docThumbFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  pdfBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#DC2626',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  extBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
  },
  docOverlayActions: {
    position: 'absolute',
    top: 6,
    right: 6,
    flexDirection: 'row',
    gap: 4,
  },
  docOverlayBtn: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  docCardFooter: {
    padding: 8,
  },
  docFileName: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1E293B',
  },
  docFooterMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  docExtLabel: {
    fontSize: 9.5,
    color: '#94A3B8',
    fontWeight: '700',
  },
  selectedTag: {
    fontSize: 10,
    color: '#EA580C',
    fontWeight: '800',
  },
});
