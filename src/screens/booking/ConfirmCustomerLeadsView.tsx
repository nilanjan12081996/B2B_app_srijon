// @ts-nocheck
import React from 'react';
import { AllLeadsView } from './AllLeadsView';

interface ConfirmCustomerLeadsViewProps {
  onBack: () => void;
  navigation?: any;
}

// Backend Logic: Status must be ACT and assignStatus must be CUS
const filterConfirmCustomerLeads = (lead: any) =>
  lead?.status === 'ACT' && lead?.assignStatus === 'CUS';

export const ConfirmCustomerLeadsView: React.FC<ConfirmCustomerLeadsViewProps> = ({
  onBack,
  navigation,
}) => {
  return (
    <AllLeadsView
      onBack={onBack}
      navigation={navigation}
      title="Confirm Customer"
      emptyIcon="person-outline"
      emptyDesc="No confirmed customer leads found at the moment."
      leadFilter={filterConfirmCustomerLeads}
    />
  );
};
