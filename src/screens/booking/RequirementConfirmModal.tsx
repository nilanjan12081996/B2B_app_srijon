// @ts-nocheck
import React from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ConfirmRequirementsSection } from './leadDetails/LeadConfirmSections';

interface RequirementConfirmModalProps {
  visible: boolean;
  onClose: () => void;
  onBackToHistory?: () => void;
  potential: any;
  lead: any;
}

const formatINR = (val: any) => {
  const num = Number(val || 0);
  if (isNaN(num)) return '0.00';
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

export const RequirementConfirmModal: React.FC<
  RequirementConfirmModalProps
> = ({ visible, onClose, onBackToHistory, potential, lead }) => {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Header matching CRM RequirementConfirmModal */}
          <View style={styles.header}>
            <View style={styles.headerTop}>
              <View style={styles.titleRow}>
                <Ionicons
                  name="checkbox-outline"
                  size={20}
                  color="#EA580C"
                />
                <Text style={styles.title}>Confirm Requirement</Text>
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Ionicons
                  name="close-circle-outline"
                  size={26}
                  color="#64748B"
                />
              </TouchableOpacity>
            </View>

            {potential ? (
              <Text style={styles.subText}>
                Potential ID: #{potential.pId || potential.id} | Lead:{' '}
                {lead?.customerName ||
                  potential.leadId ||
                  `#${lead?.id || '-'}`}{' '}
                | Est. Amount: ₹
                {formatINR(potential.pEstAmt || potential.pPrice || 0)}
              </Text>
            ) : null}

            {onBackToHistory ? (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={onBackToHistory}
                style={styles.backHistoryBtn}
              >
                <Ionicons name="arrow-back" size={13} color="#C2410C" />
                <Text style={styles.backHistoryText}>
                  Back to Potential History
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Body */}
          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
          >
            {potential?.id ? (
              <ConfirmRequirementsSection
                potentialId={potential.id}
                inModal={true}
              />
            ) : (
              <View style={styles.emptyWrap}>
                <Text style={styles.emptyText}>No potential selected.</Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    height: '90%',
    backgroundColor: '#F8FAFC',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: 'hidden',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 6,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1E293B',
  },
  closeBtn: {
    padding: 2,
  },
  subText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
    lineHeight: 16,
  },
  backHistoryBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FED7AA',
    backgroundColor: '#FFF7ED',
  },
  backHistoryText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#C2410C',
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    padding: 12,
    paddingBottom: 28,
  },
  emptyWrap: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '600',
  },
});
