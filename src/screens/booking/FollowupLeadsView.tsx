// @ts-nocheck
import React from 'react';
import { AllLeadsView } from './AllLeadsView';

interface FollowupLeadsViewProps {
  onBack: () => void;
  navigation?: any;
}

// Backend Logic: Status must be ACT and assignStatus must be FOLL
const filterFollowupLeads = (lead: any) =>
  lead?.status === 'ACT' && lead?.assignStatus === 'FOLL';

export const FollowupLeadsView: React.FC<FollowupLeadsViewProps> = ({
  onBack,
  navigation,
}) => {
  return (
    <AllLeadsView
      onBack={onBack}
      navigation={navigation}
      title="FollowUp"
      emptyIcon="call-outline"
      emptyDesc="No follow-up leads found at the moment."
      leadFilter={filterFollowupLeads}
    />
  );
};
