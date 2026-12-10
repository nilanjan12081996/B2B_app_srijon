// @ts-nocheck
import React from 'react';
import { Modal } from 'react-native';
import { ProposalPreviewView } from '../account/ProposalPreviewView';

interface PotentialPdfModalProps {
  potentialId: number | string | null;
  navigation?: any;
  onClose: () => void;
}

export const PotentialPdfModal: React.FC<PotentialPdfModalProps> = ({
  potentialId,
  navigation,
  onClose,
}) => (
  <Modal
    visible={Boolean(potentialId)}
    animationType="slide"
    onRequestClose={onClose}
  >
    {potentialId ? (
      <ProposalPreviewView
        id={potentialId}
        docType="potential"
        navigation={navigation}
        onBack={onClose}
      />
    ) : null}
  </Modal>
);
