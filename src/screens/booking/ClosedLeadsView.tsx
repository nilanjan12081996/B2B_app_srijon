// @ts-nocheck
import React from 'react';
import { AllLeadsView } from './AllLeadsView';

interface ClosedLeadsViewProps {
  onBack: () => void;
  navigation?: any;
}

// Backend Logic: status === 'CLS' || (status === 'ACT' && assignStatus === 'CLS')
const filterClosedLeads = (lead: any) =>
  lead?.status === 'CLS' || (lead?.status === 'ACT' && lead?.assignStatus === 'CLS');

export const ClosedLeadsView: React.FC<ClosedLeadsViewProps> = ({
  onBack,
  navigation,
}) => {
  return (
    <AllLeadsView
      onBack={onBack}
      navigation={navigation}
      title="Closed"
      emptyIcon="checkmark-done-circle-outline"
      emptyDesc="No closed leads found at the moment."
      leadFilter={filterClosedLeads}
    />
  );
};
