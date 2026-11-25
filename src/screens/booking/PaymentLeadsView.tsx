// @ts-nocheck
import React from 'react';
import { AllLeadsView } from './AllLeadsView';

interface PaymentLeadsViewProps {
  onBack: () => void;
  navigation?: any;
}

// Backend Logic: Status must be ACT and assignStatus must be PAY
const filterPaymentLeads = (lead: any) =>
  lead?.status === 'ACT' && lead?.assignStatus === 'PAY';

export const PaymentLeadsView: React.FC<PaymentLeadsViewProps> = ({
  onBack,
  navigation,
}) => {
  return (
    <AllLeadsView
      onBack={onBack}
      navigation={navigation}
      title="Payment"
      emptyIcon="card-outline"
      emptyDesc="No payment leads found at the moment."
      leadFilter={filterPaymentLeads}
    />
  );
};
