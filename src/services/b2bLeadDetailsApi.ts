// @ts-nocheck
import api from '../utils/axiosConfig';

const cleanId = (rawId: string | number | undefined | null): string =>
  String(rawId || '').replace(/\D/g, '');

export async function getB2BLead(id: string | number) {
  const numId = cleanId(id);
  const res = await api.get(`customer-api/lead-details/lead/${numId}`);
  return res.data;
}

export async function getB2BLeadProposals(leadId: string | number) {
  const numId = cleanId(leadId);
  const res = await api.get(`customer-api/lead-details/proposals/${numId}`);
  return Array.isArray(res.data) ? res.data : [];
}

export async function getB2BLeadQuotations(
  leadId: string | number,
  includeTotalJSON = false
) {
  const numId = cleanId(leadId);
  const res = await api.get(`customer-api/lead-details/quotations/${numId}`, {
    params: { includeTotalJSON },
  });
  return Array.isArray(res.data) ? res.data : [];
}

export async function getB2BProposalCalculations(
  leadId: string | number,
  discount = 0,
  pType = 'SP'
) {
  const numId = cleanId(leadId);
  const res = await api.get(
    `customer-api/lead-details/proposal-calculate/${numId}`,
    {
      params: { discount, pType },
    }
  );
  return res.data;
}

export async function getB2BLastApprovedQuotation(leadId: string | number) {
  const numId = cleanId(leadId);
  const res = await api.get(
    `customer-api/lead-details/last-approve-quotation/${numId}`
  );
  return res.data;
}

export async function getB2BPotentialsByLead(leadId: string | number) {
  const numId = cleanId(leadId);
  const res = await api.get(`customer-api/lead-details/potentials/${numId}`);
  return res.data;
}

export async function getB2BLatestPotential(leadId: string | number) {
  const numId = cleanId(leadId);
  const res = await api.get(
    `customer-api/lead-details/latest-potential/${numId}`
  );
  return res.data;
}

export async function getB2BLatestLeadStatus(leadId: string | number) {
  const numId = cleanId(leadId);
  const res = await api.get(
    `customer-api/lead-details/latest-status/${numId}`
  );
  return res.data;
}

export async function getB2BItineraryDetails(itineraryId: string | number) {
  const res = await api.get(
    `customer-api/lead-details/itinerary/${itineraryId}`
  );
  return res.data;
}

export async function getB2BLocationsMetadata() {
  const res = await api.get('customer-api/lead-details/locations');
  return res.data;
}

export async function getB2BPaymentTypes() {
  const res = await api.get('customer-api/leads/get-payment-types');
  return res.data;
}

export async function getB2BPaymentNegotiationList(
  potentialId: string | number
) {
  const res = await api.get(
    `customer-api/lead-details/negotiation-list/${potentialId}`
  );
  return res.data;
}

export async function getB2BPaymentCaptures(negotiationId: string | number) {
  const res = await api.get(
    `customer-api/lead-details/payment-capture/${negotiationId}`
  );
  return res.data;
}

export async function getB2BConfirmItinerary(potentialId: string | number) {
  const res = await api.get(
    `customer-api/lead-details/confirm-itinerary/${potentialId}`
  );
  return res.data;
}

export async function getB2BVoucherDetails(
  category: 'hotel' | 'activity' | 'transport',
  kind: 'booking' | 'confirm',
  itemId: string | number
) {
  const res = await api.get(
    `customer-api/lead-details/voucher/${category}/${kind}/${itemId}`
  );
  return res.data;
}

export async function getB2BApprovedInvoiceItems(
  potentialId: string | number,
  totalPax?: number
) {
  const res = await api.get(
    `customer-api/lead-details/approved-invoice-items/${potentialId}`,
    {
      params: totalPax ? { totalPax } : undefined,
    }
  );
  return res.data;
}

export async function getB2BInvoiceDetails(potentialId: string | number) {
  const res = await api.get(
    `customer-api/lead-details/invoice-details/${potentialId}`
  );
  return res.data;
}

export async function getB2BInvoiceTaxMetadata() {
  const res = await api.get('customer-api/lead-details/invoice-tax-metadata');
  return res.data;
}

export async function getB2BProposalPdfData(proposalId: string | number) {
  const res = await api.get(
    `customer-api/lead-details/proposal-pdf-data/${proposalId}`
  );
  return res.data;
}

export async function getB2BQuotationPdfData(quotationId: string | number) {
  const res = await api.get(
    `customer-api/lead-details/quotation-pdf-data/${quotationId}`
  );
  return res.data;
}

export async function getB2BPotentialPdfData(potentialId: string | number) {
  const res = await api.get(
    `customer-api/lead-details/potential-pdf-data/${potentialId}`
  );
  return res.data;
}

export async function customerApproveB2BConfirmItinerary(
  actions: Array<{
    type:
      | 'hotel-level'
      | 'room-level'
      | 'transport-level'
      | 'seat-level'
      | 'activity-level';
    rowId: number | string;
    childId?: string | number | null;
    action: 'approve' | 'reject';
  }>,
  cause?: string
) {
  const res = await api.post(
    'customer-api/lead-details/customer-approve-itinerary',
    { actions, cause }
  );
  return res.data;
}
