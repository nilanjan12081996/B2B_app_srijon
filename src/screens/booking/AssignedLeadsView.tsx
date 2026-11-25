// @ts-nocheck
import React from 'react';
import { AllLeadsView } from './AllLeadsView';

interface AssignedLeadsViewProps {
  onBack: () => void;
  navigation?: any;
}

// Backend Logic: Status must be ACT and assignStatus must be ASS
const filterAssignedLeads = (lead: any) =>
  lead?.status === 'ACT' && lead?.assignStatus === 'ASS';

export const AssignedLeadsView: React.FC<AssignedLeadsViewProps> = ({
  onBack,
  navigation,
}) => {
  return (
    <AllLeadsView
      onBack={onBack}
      navigation={navigation}
      title="Assigned"
      emptyIcon="person-add-outline"
      emptyDesc="No assigned leads found at the moment."
      leadFilter={filterAssignedLeads}
    />
  );
};
