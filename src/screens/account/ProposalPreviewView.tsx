// @ts-nocheck
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  NativeModules,
  Platform,
  SafeAreaView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { WebView } from 'react-native-webview';
import api, { FILE_PATH } from '../../utils/axiosConfig';
import {
  getB2BItineraryDetails,
  getB2BLead,
  getB2BPotentialPdfData,
  getB2BProposalPdfData,
  getB2BQuotationPdfData,
} from '../../services/b2bLeadDetailsApi';

interface ProposalPreviewViewProps {
  id: string | number;
  onBack: () => void;
  navigation?: any;
  docType?: 'proposal' | 'quotation' | 'potential' | 'itinerary';
}

export const ProposalPreviewView: React.FC<ProposalPreviewViewProps> = ({
  id,
  onBack,
  docType,
}) => {
  const webViewRef = useRef<WebView>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [pdfData, setPdfData] = useState<any>(null);
  const [itineraryPdfData, setItineraryPdfData] = useState<any>(null);
  const [leadData, setLeadData] = useState<any>(null);

  useEffect(() => {
    let isMounted = true;
    async function loadAllData() {
      try {
        setLoading(true);
        setError(false);

        const normalizedType = (docType || '').toLowerCase();

        if (normalizedType === 'itinerary') {
          const itiRes = await getB2BItineraryDetails(id);
          if (!isMounted) return;
          if (itiRes) {
            setItineraryPdfData(itiRes);
          } else {
            setError(true);
          }
          return;
        }

        // 1. Fetch B2B Proposal / Quotation / Potential PDF data
        let responseData: any = null;
        if (normalizedType === 'proposal') {
          responseData = await getB2BProposalPdfData(id);
        } else if (normalizedType === 'quotation') {
          responseData = await getB2BQuotationPdfData(id);
        } else if (normalizedType === 'potential') {
          responseData = await getB2BPotentialPdfData(id);
        } else {
          const res = await api.get(`customer-api/payments/get-b2b-pdf-data/${id}`);
          responseData = res.data;
        }
        if (!isMounted) return;

        if (responseData && (responseData?.status || responseData?.proposal)) {
          setPdfData(responseData);

          // 2. Fetch Lead Data if leadId is present
          const rawLeadId = responseData.proposal?.leadId;
          if (rawLeadId) {
            const cleanLeadId = String(rawLeadId).replace(/\D/g, '');
            try {
              if (['proposal', 'quotation', 'potential'].includes(normalizedType)) {
                const b2bLeadRes = await getB2BLead(cleanLeadId);
                if (isMounted && b2bLeadRes) {
                  setLeadData(b2bLeadRes);
                }
              } else {
                const leadRes = await api.get(`customer-api/leads/get-lead/${cleanLeadId}`);
                if (isMounted && leadRes.data?.success && leadRes.data?.data) {
                  setLeadData(leadRes.data.data);
                }
              }
            } catch (lErr) {
              console.log('Lead fetch err in ProposalPreview:', lErr);
            }
          }
        } else {
          setError(true);
        }
      } catch (err) {
        console.log('PDF fetch error:', err);
        if (isMounted) setError(true);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    if (id) {
      loadAllData();
    }

    return () => {
      isMounted = false;
    };
  }, [id, docType]);

  // Extract Data exactly like browser
  const proposal = pdfData?.proposal || {};
  const itiData = pdfData?.itiData || [];
  const itiDetails = pdfData?.itiDetails || [];
  const masterIti = itiData && itiData.length > 0 ? itiData[0] : {};

  // Normalize totalJSON shapes cleanly
  const rawTotalJSON = proposal.totalJSON;
  let totalJSON: any = { itiPaxItems: [] };
  try {
    const parsedTotal =
      typeof rawTotalJSON === 'string' ? JSON.parse(rawTotalJSON) : rawTotalJSON;
    if (Array.isArray(parsedTotal)) {
      totalJSON = { itiPaxItems: parsedTotal };
    } else if (parsedTotal && typeof parsedTotal === 'object') {
      totalJSON = {
        ...parsedTotal,
        itiPaxItems:
          parsedTotal.itiPaxItems ||
          parsedTotal.items?.itiPaxItems ||
          parsedTotal.items ||
          [],
      };
    }
  } catch (e) {
    console.log('totalJSON parse error', e);
  }

  let pax: any = { adultCount: 0, kidCount: 0, infantCount: 0 };
  try {
    if (proposal.pPax) {
      pax =
        typeof proposal.pPax === 'string'
          ? JSON.parse(proposal.pPax)
          : proposal.pPax;
    }
  } catch (e) {
    console.log('pPax parse error', e);
  }

  const userInfo = pdfData?.name || 'Singdha Srijon Tours';
  const imgBase = (FILE_PATH || 'http://10.0.2.2:3001/images/').replace(/\/?$/, '/');
  const normalizedDocType = (docType || '').toLowerCase();
  const isPotentialDoc = normalizedDocType === 'potential';
  const isQuotationDoc = normalizedDocType === 'quotation';
  const docLabel = isPotentialDoc
    ? 'Potential'
    : isQuotationDoc
    ? 'Quotation'
    : 'Proposal';

  let parsedBookingDetails: any = {};
  try {
    if (leadData?.bookingDetails) {
      parsedBookingDetails =
        typeof leadData.bookingDetails === 'string'
          ? JSON.parse(leadData.bookingDetails)
          : leadData.bookingDetails;
    }
  } catch (e) {
    console.log('bookingDetails parse error', e);
  }

  const guestName =
    parsedBookingDetails?.name ||
    proposal.cName ||
    proposal.clientName ||
    'Guest User';
  const guestMobile =
    parsedBookingDetails?.mobile ||
    proposal.cMobile ||
    proposal.clientMob ||
    '--';
  const guestEmail =
    parsedBookingDetails?.email ||
    proposal.cEmail ||
    proposal.clientEmail ||
    proposal.pSendTo ||
    '--';

  const cleanItemName = (rawName: string) =>
    String(rawName || '')
      .replace(/\s*[x*]\d+(\s*\([^)]*\))?/gi, '')
      .replace(/\s*\([^)]*pax[^)]*\)/gi, '')
      .trim();

  const hotelItems =
    totalJSON.itiPaxItems?.filter((item: any) => item.type === 'hotel') || [];
  const transportItems =
    totalJSON.itiPaxItems?.filter((item: any) => item.type === 'transport') ||
    [];
  const activityItems =
    totalJSON.itiPaxItems?.filter((item: any) => item.type === 'activity') ||
    [];

  let activeDayDetails: any[] = [];
  if (totalJSON?.dayDetails) {
    activeDayDetails = Array.isArray(totalJSON.dayDetails)
      ? totalJSON.dayDetails
      : totalJSON.dayDetails.itineraryDetails || [];
  } else if (itiDetails && itiDetails.length > 0) {
    activeDayDetails = itiDetails;
  }

  let displayInclusions = '';
  let displayExclusions = '';
  let displayMoreDetails = '';

  if (totalJSON?.dayDetails?.masterDetails) {
    displayInclusions = totalJSON.dayDetails.masterDetails.inclusions || '';
    displayExclusions = totalJSON.dayDetails.masterDetails.exclusions || '';
    displayMoreDetails = totalJSON.dayDetails.masterDetails.moreDetails || '';
  } else if (masterIti) {
    displayInclusions = masterIti.inclusions || '';
    displayExclusions = masterIti.exclusions || '';
    displayMoreDetails = masterIti.moreDetails || '';
  }

  const proposalDate =
    proposal.pDate ||
    proposal.createdAt?.split('T')[0] ||
    new Date().toISOString().slice(0, 10);

  // Category resolution matching CRM ProtentialDetailsPreview / ProposalPreviewB2B
  const rawServiceName = String(proposal?.serviceName || '').trim();
  const isGenericService =
    !rawServiceName ||
    ['tour package', 'group tour package', 'package', 'tour', 'service', 'null', 'undefined'].includes(
      rawServiceName.toLowerCase()
    );

  let parsedReqs: any = {};
  try {
    const rawReqs = leadData?.bookingRequirements || leadData?.requirements;
    parsedReqs = typeof rawReqs === 'string' ? JSON.parse(rawReqs) : rawReqs || {};
  } catch {}

  const hasItineraryDays =
    (Array.isArray(activeDayDetails) && activeDayDetails.length > 0) || Boolean(masterIti?.tourName);
  const hasHotelReq = Boolean(parsedReqs?.hotel?.show);
  const hasCarReq = Boolean(parsedReqs?.car?.show);
  const hasActivityReq = Boolean(parsedReqs?.activity?.show);
  const hasItineraryReq = Boolean(parsedReqs?.itinerary?.show);

  let resolvedCategory: 'hotel' | 'transport' | 'activity' | 'package' = 'package';
  if (hasItineraryDays || hasItineraryReq) {
    resolvedCategory = 'package';
  } else if ((hotelItems.length > 0 || hasHotelReq) && transportItems.length === 0 && !hasCarReq && activityItems.length === 0 && !hasActivityReq) {
    resolvedCategory = 'hotel';
  } else if ((transportItems.length > 0 || hasCarReq) && hotelItems.length === 0 && !hasHotelReq && activityItems.length === 0 && !hasActivityReq) {
    resolvedCategory = 'transport';
  } else if ((activityItems.length > 0 || hasActivityReq) && hotelItems.length === 0 && !hasHotelReq && transportItems.length === 0 && !hasCarReq) {
    resolvedCategory = 'activity';
  } else if (rawServiceName.toLowerCase().includes('hotel')) {
    resolvedCategory = 'hotel';
  } else if (
    rawServiceName.toLowerCase().includes('transport') ||
    rawServiceName.toLowerCase().includes('car') ||
    rawServiceName.toLowerCase().includes('vehicle')
  ) {
    resolvedCategory = 'transport';
  } else if (rawServiceName.toLowerCase().includes('activity')) {
    resolvedCategory = 'activity';
  }

  let resolvedServiceName = masterIti.tourName || (!isGenericService ? rawServiceName : 'Tour Package');
  let costDetailsHeading = 'Package Cost Details';
  let chargesHeading = 'Package Charges';
  let welcomeWord = 'tour';

  if (resolvedCategory === 'hotel') {
    resolvedServiceName = !isGenericService && rawServiceName.toLowerCase().includes('hotel') ? rawServiceName : 'Hotel Booking';
    costDetailsHeading = 'Hotel Cost Details';
    chargesHeading = 'Hotel Charges';
    welcomeWord = 'stay';
  } else if (resolvedCategory === 'transport') {
    resolvedServiceName =
      !isGenericService &&
      (rawServiceName.toLowerCase().includes('transport') ||
        rawServiceName.toLowerCase().includes('car') ||
        rawServiceName.toLowerCase().includes('vehicle'))
        ? rawServiceName
        : 'Transport Booking';
    costDetailsHeading = 'Transport Cost Details';
    chargesHeading = 'Transport Charges';
    welcomeWord = 'travel';
  } else if (resolvedCategory === 'activity') {
    resolvedServiceName = !isGenericService && rawServiceName.toLowerCase().includes('activity') ? rawServiceName : 'Activity Booking';
    costDetailsHeading = 'Activity Cost Details';
    chargesHeading = 'Activity Charges';
    welcomeWord = 'activities';
  }

  // Generate HTML matching ProposalPreviewB2B exactly
  const generateHtml = () => {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=3.0, user-scalable=yes" />
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
        <style>
          * { box-sizing: border-box; }
          body {
            margin: 0;
            padding: 10px 6px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background-color: #f1f5f9;
            color: #1e293b;
            font-size: 13px;
          }
          #pdf-content-wrapper {
            width: 100%;
            max-width: 794px;
            margin: 0 auto;
            padding: 14px 12px;
            background-color: #ffffff;
            border-radius: 8px;
            box-shadow: 0 1px 4px rgba(0,0,0,0.08);
          }
          .header-creator {
            font-size: 11px;
            color: #475569;
            margin-bottom: 8px;
            padding-bottom: 4px;
            border-bottom: 1px solid #f1f5f9;
          }
          .banner-container {
            width: 100%;
            min-height: 110px;
            position: relative;
            margin-bottom: 10px;
            border-radius: 8px;
            overflow: hidden;
            background-color: #ffffff;
            display: flex;
            align-items: center;
            justify-content: flex-start;
            padding: 10px 12px;
            border: 1px solid #f1f5f9;
          }
          .banner-img {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            object-fit: cover;
            z-index: 1;
          }
          .banner-logo {
            position: relative;
            z-index: 2;
            height: 76px;
            width: auto;
            object-fit: contain;
          }
          .banner-title {
            background-color: #ea580c;
            color: #ffffff;
            font-size: 17px;
            font-weight: 800;
            text-align: center;
            padding: 10px 8px;
            border-radius: 6px;
            margin: 0 0 12px 0;
          }
          .info-cards-row {
            display: flex;
            gap: 8px;
            margin-bottom: 8px;
          }
          .info-box {
            flex: 1;
            background-color: #f8fafc;
            border-radius: 6px;
            padding: 8px 10px;
            border: 1px solid #e2e8f0;
          }
          .info-box p {
            margin: 3px 0;
            font-size: 11.5px;
            line-height: 1.4;
          }
          .table-title {
            font-size: 14px;
            font-weight: 700;
            color: #0f172a;
            margin: 14px 0 6px 0;
            padding-bottom: 4px;
            border-bottom: 2px solid #fed7aa;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 12px;
            background: #ffffff;
          }
          th {
            background-color: #ffedd5;
            color: #9a3412;
            padding: 8px;
            font-size: 11.5px;
            font-weight: 700;
            border: 1px solid #fed7aa;
            text-align: left;
          }
          td {
            padding: 8px;
            font-size: 11.5px;
            border: 1px solid #f1f5f9;
            color: #334155;
          }
          .charge-box {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            padding: 12px;
            margin: 12px 0;
          }
          .charge-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 6px;
            font-size: 12px;
          }
          .charge-total {
            border-top: 1px solid #cbd5e1;
            padding-top: 8px;
            margin-top: 8px;
            font-size: 14px;
            font-weight: 800;
            color: #ea580c;
          }
          .highlight-badge {
            background-color: #fed7aa;
            color: #9a3412;
            padding: 3px 8px;
            border-radius: 12px;
            font-weight: 700;
            font-size: 11px;
            display: inline-block;
          }
          .day-box {
            background-color: #f8fafc;
            border-radius: 6px;
            padding: 10px;
            margin-bottom: 8px;
            border-left: 3px solid #ea580c;
          }
          .day-title {
            font-weight: 700;
            font-size: 12.5px;
            margin: 4px 0;
            color: #0f172a;
          }
          .day-desc {
            font-size: 11px;
            color: #475569;
            line-height: 1.5;
            margin: 0;
          }
          .inclusions-box {
            background-color: #f8fafc;
            border-radius: 6px;
            padding: 10px;
            margin: 10px 0;
            border: 1px solid #e2e8f0;
            font-size: 11px;
            line-height: 1.5;
          }
          .inclusions-box ul {
            padding-left: 16px;
            margin: 4px 0;
          }
          .inclusions-box li {
            margin-bottom: 4px;
          }
        </style>
      </head>
      <body>
        <div id="pdf-content-wrapper">
          <!-- Creator Info -->
          <div class="header-creator">
            <b>${docLabel} created by ${userInfo}</b> &nbsp;|&nbsp;
            <i class="fa fa-phone fa-xs"></i> 9434406094 &nbsp;|&nbsp;
            <i class="fa fa-envelope fa-xs"></i> support@srijontours.com
          </div>

          <!-- Banner / Logo -->
          <div class="banner-container" style="${masterIti.thumbnail ? 'height: 180px;' : ''}">
            ${
              masterIti.thumbnail
                ? `<img class="banner-img" src="${imgBase}${masterIti.thumbnail}" onerror="this.style.display='none'" />`
                : ''
            }
            <img class="banner-logo" src="${imgBase}pdf/images/srijon-tour-and-travels-logo4_1.png" onerror="this.style.display='none'" />
          </div>

          <!-- Tour / Service Name -->
          <h3 class="banner-title">
            ${resolvedServiceName}
          </h3>

          <!-- Client Info -->
          <div class="info-cards-row">
            <div class="info-box">
              <p><b>Guest Name:</b> ${guestName}</p>
              <p><b>Mobile:</b> ${guestMobile}</p>
              <p><b>Email:</b> ${guestEmail}</p>
            </div>
            <div class="info-box">
              <p><b>${docLabel} Id:</b> ${proposal.pId || id}</p>
              <p><b>PNR:</b> --</p>
              <p><b>Receipt No:</b> --</p>
            </div>
          </div>

          <div class="info-cards-row">
            <div class="info-box">
              <p><b>Check In:</b> ${proposal.pTStartDate || '--'}</p>
            </div>
            <div class="info-box">
              <p><b>Check Out:</b> ${proposal.pTEndDate || '--'}</p>
            </div>
            <div class="info-box">
              <p><b>${docLabel} Date:</b> ${proposalDate}</p>
            </div>
          </div>

          <!-- Greeting -->
          <p style="font-size: 12px; margin: 10px 0; line-height: 1.5; color: #475569;">
            Respected Sir / Madam,<br/>
            Thank you for choosing <b>Singdha Srijon Tours Private Limited</b> for your ${welcomeWord}. We are pleased to inform you that your reservation ${docLabel.toLowerCase()} details are as follows:
          </p>

          <!-- Cost Table -->
          <div class="table-title">${costDetailsHeading}</div>
          <table>
            <thead>
              <tr>
                <th>Particulars</th>
                <th>Guest(s)</th>
                <th>Qty</th>
                <th style="text-align: right;">Total Charges</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><b>${resolvedServiceName}</b></td>
                <td>${pax.adultCount || 0} adult & ${pax.kidCount || 0} Child & ${pax.infantCount || 0} Infants</td>
                <td>${proposal.pQty || 1}</td>
                <td style="text-align: right; font-weight: 700;">Rs. ${Number(proposal.pPrice || 0).toFixed(2)}</td>
              </tr>
            </tbody>
          </table>

          <!-- Charges Breakdown -->
          <div class="charge-box">
            <div style="font-weight: 700; font-size: 13px; margin-bottom: 8px; color: #0f172a;">Charges & Fees Details</div>
            <div class="charge-row">
              <span>${chargesHeading}</span>
              <span>Rs. ${Number(proposal.pPrice || 0).toFixed(2)}</span>
            </div>
            <div class="charge-row">
              <span>Discounts</span>
              <span style="color: #10b981;">-Rs. ${Number(proposal.pDiscount || 0).toFixed(2)}</span>
            </div>
            <div class="charge-row">
              <span>Charges After Discount</span>
              <span>Rs. ${(Number(proposal.pPrice || 0) - Number(proposal.pDiscount || 0)).toFixed(2)}</span>
            </div>
            <div class="charge-row">
              <span>GST (${Number(proposal.pCGSTPer || 0) + Number(proposal.pSGSTPer || 0)}%)</span>
              <span>Rs. ${(Number(proposal.pCGSTAmt || 0) + Number(proposal.pSGSTAmt || 0)).toFixed(2)}</span>
            </div>
            <div class="charge-row charge-total">
              <span>Total Amount</span>
              <span>Rs. ${Number(proposal.pEstAmt || 0).toFixed(2)}</span>
            </div>
          </div>

          ${
            hotelItems.length > 0
              ? `
            <div class="table-title"><i class="fa fa-hotel" style="color: #ea580c;"></i> Hotel Details</div>
            <table>
              <thead>
                <tr>
                  <th>Day</th>
                  <th>City</th>
                  <th>Hotel Name</th>
                  <th>Meal</th>
                </tr>
              </thead>
              <tbody>
                ${hotelItems
                  .map((h: any) => {
                    const hotelLabel =
                      h.hotels && h.hotels.length > 0
                        ? `${Array.from(
                            new Set(h.hotels.map((x: any) => cleanItemName(x.hotelName || x.name)))
                          ).join(', ')} or Similar`
                        : h.savedRoomsMatrix && h.savedRoomsMatrix.length > 0
                          ? `${Array.from(
                              new Set(
                                h.savedRoomsMatrix.map((r: any) =>
                                  cleanItemName(r.hotelName || r.hName)
                                )
                              )
                            ).join(', ')} or Similar`
                          : `${cleanItemName(h.name) || '-'} or Similar`;

                    const mealLabel =
                      h.hotels && h.hotels.length > 0
                        ? Array.from(new Set(h.hotels.map((x: any) => x.rentType)))
                            .filter(Boolean)
                            .join(', ') || '-'
                        : h.savedRoomsMatrix && h.savedRoomsMatrix.length > 0
                          ? Array.from(new Set(h.savedRoomsMatrix.map((r: any) => r.rentType)))
                              .filter(Boolean)
                              .join(', ') || '-'
                          : h.particulars?.[3] || h.particulars?.[10] || '-';

                    return `
                  <tr>
                    <td>${h.day || '-'}</td>
                    <td>${h.city || '-'}</td>
                    <td>${hotelLabel}</td>
                    <td>${mealLabel}</td>
                  </tr>
                `;
                  })
                  .join('')}
              </tbody>
            </table>
          `
              : ''
          }

          ${
            transportItems.length > 0
              ? `
            <div class="table-title"><i class="fa fa-car" style="color: #ea580c;"></i> Transport Details</div>
            <table>
              <thead>
                <tr>
                  <th>Day</th>
                  <th>City</th>
                  <th>Transport Type</th>
                  <th>Seats</th>
                </tr>
              </thead>
              <tbody>
                ${transportItems
                  .map((t: any) => {
                    const transportLabel =
                      t.transports && t.transports.length > 0
                        ? `${Array.from(
                            new Set(
                              t.transports.map((x: any) =>
                                cleanItemName(x.transport_name || x.name)
                              )
                            )
                          ).join(' + ')} or Similar`
                        : t.savedVehiclesFleet && t.savedVehiclesFleet.length > 0
                          ? `${Array.from(
                              new Set(
                                t.savedVehiclesFleet.map((v: any) => cleanItemName(v.name))
                              )
                            ).join(' + ')} or Similar`
                          : `${cleanItemName(t.name) || '-'} or Similar`;

                    const seatsLabel =
                      t.transports && t.transports.length > 0
                        ? `${
                            Array.from(
                              new Set(t.transports.map((x: any) => x.number_seat || x.seats))
                            )
                              .filter(Boolean)
                              .join(', ') || '-'
                          } Seater`
                        : t.savedVehiclesFleet && t.savedVehiclesFleet.length > 0
                          ? `${
                              Array.from(
                                new Set(
                                  t.savedVehiclesFleet.map((v: any) => v.noOfSeat || v.seats)
                                )
                              )
                                .filter(Boolean)
                                .join(', ') || '-'
                            } Seater`
                          : `${t.particulars?.[2] || '-'} Seater`;

                    return `
                  <tr>
                    <td>${t.day || '-'}</td>
                    <td>${t.city || '-'}</td>
                    <td>${transportLabel}</td>
                    <td>${seatsLabel}</td>
                  </tr>
                `;
                  })
                  .join('')}
              </tbody>
            </table>
          `
              : ''
          }

          ${
            activeDayDetails.length > 0
              ? `
            <div class="table-title"><i class="fa fa-clipboard-list" style="color: #ea580c;"></i> Itinerary Details</div>
            ${activeDayDetails
              .sort((a, b) => a.day - b.day)
              .map(
                (d: any) => `
              <div class="day-box">
                <span class="highlight-badge">DAY ${d.day}</span>
                <div class="day-title">${d.title || ''}</div>
                <p class="day-desc">${d.description || ''}</p>
              </div>
            `
              )
              .join('')}
          `
              : ''
          }

          ${
            displayInclusions || displayExclusions || displayMoreDetails
              ? `
            <div class="inclusions-box">
              ${displayInclusions ? `<div><b>Inclusions:</b><br/>${displayInclusions}</div>` : ''}
              ${displayExclusions ? `<div style="margin-top: 8px;"><b>Exclusions:</b><br/>${displayExclusions}</div>` : ''}
              ${displayMoreDetails ? `<div style="margin-top: 8px;"><b>More Details:</b><br/>${displayMoreDetails}</div>` : ''}
            </div>
          `
              : ''
          }

          <!-- Payment Section -->
          <div class="charge-box" style="margin-top: 14px;">
            <div class="charge-row">
              <b>Pay Advance Amount (₹)</b>
              <span>0.00</span>
            </div>
            <div class="charge-row">
              <b>Pay Full Amount (₹)</b>
              <span style="font-weight: 800; color: #ea580c;">₹${Number(proposal.pEstAmt || 0).toFixed(2)}</span>
            </div>
            <div style="text-align: right; margin-top: 10px; font-size: 11.5px; color: #64748B;">
              Booked & Payable By: <b>${guestName}</b>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
  };

  const generateItineraryHtml = () => {
    const iti = itineraryPdfData || {};
    const daysList = Array.isArray(iti.dayDetails)
      ? [...iti.dayDetails].sort((a: any, b: any) => (a.day || 0) - (b.day || 0))
      : [];
    const resolveImg = (p: string) =>
      p.startsWith('http://') || p.startsWith('https://') ? p : `${imgBase}${p}`;

    const dayCardsHtml = daysList
      .map((day: any, idx: number) => {
        const hotels = Array.isArray(day.hotelDetails)
          ? day.hotelDetails.map((h: any) => h.hotelName).filter(Boolean).join(', ')
          : '';
        const activities = Array.isArray(day.activityDetails)
          ? day.activityDetails.map((a: any) => a.activityName).filter(Boolean).join(', ')
          : '';
        const transports = Array.isArray(day.transportDetails)
          ? day.transportDetails.map((t: any) => t.transportName).filter(Boolean).join(', ')
          : '';

        return `
          <div class="day-card">
            <div class="day-card-header">
              <span>Day ${day.day || idx + 1}: ${day.title || 'Day Plan'}</span>
            </div>
            <div class="day-card-body">
              ${
                day.thumbnail
                  ? `<img src="${resolveImg(day.thumbnail)}" class="day-thumb" alt="${day.title || ''}" onerror="this.style.display='none'" />`
                  : ''
              }
              ${day.description ? `<div class="day-desc">${day.description}</div>` : ''}
              ${hotels ? `<div class="day-meta"><b style="color:#1d4ed8;">Hotels:</b> ${hotels}</div>` : ''}
              ${activities ? `<div class="day-meta"><b style="color:#7e22ce;">Activities:</b> ${activities}</div>` : ''}
              ${transports ? `<div class="day-meta"><b style="color:#c2410c;">Transports:</b> ${transports}</div>` : ''}
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=3.0, user-scalable=yes" />
        <style>
          * { box-sizing: border-box; }
          body {
            margin: 0;
            padding: 10px 8px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background-color: #f1f5f9;
            color: #1e293b;
            font-size: 13px;
          }
          .preview-notice {
            text-align: center;
            font-size: 11px;
            font-weight: 600;
            color: #64748b;
            background: #e2e8f0;
            padding: 6px 8px;
            border-radius: 6px 6px 0 0;
          }
          #pdf-content-wrapper {
            width: 100%;
            max-width: 850px;
            margin: 0 auto;
            padding: 14px 12px;
            background-color: #ffffff;
            border-radius: 0 0 8px 8px;
            box-shadow: 0 1px 4px rgba(0,0,0,0.08);
          }
          .hero {
            position: relative;
            border-radius: 10px;
            overflow: hidden;
            border: 1px solid #fed7aa;
            background: #0f172a;
            color: #ffffff;
            min-height: 170px;
            padding: 16px;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            margin-bottom: 14px;
          }
          .hero-bg {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            object-fit: cover;
            opacity: 0.55;
          }
          .hero-top {
            position: relative;
            z-index: 2;
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
          }
          .hero-logo {
            height: 44px;
            background: rgba(255,255,255,0.92);
            border-radius: 6px;
            padding: 4px 6px;
          }
          .hero-theme {
            background: #f97316;
            color: #ffffff;
            padding: 4px 10px;
            border-radius: 999px;
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
          }
          .hero-bottom {
            position: relative;
            z-index: 2;
            padding-top: 20px;
          }
          .hero-title {
            margin: 0;
            font-size: 20px;
            font-weight: 800;
            color: #ffffff;
            text-shadow: 0 1px 3px rgba(0,0,0,0.6);
          }
          .hero-sub {
            margin: 4px 0 0 0;
            font-size: 12.5px;
            color: #ffedd5;
            font-weight: 600;
          }
          .overview-box {
            padding: 12px;
            border-radius: 8px;
            background: #fff7ed;
            border: 1px solid #ffedd5;
            font-size: 12px;
            color: #334155;
            line-height: 1.55;
            margin-bottom: 14px;
          }
          .schedule-heading {
            font-size: 16px;
            font-weight: 800;
            color: #ea580c;
            border-bottom: 1px solid #fed7aa;
            padding-bottom: 6px;
            margin: 0 0 12px 0;
          }
          .day-card {
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            overflow: hidden;
            background: #ffffff;
            margin-bottom: 12px;
            page-break-inside: avoid;
          }
          .day-card-header {
            background: #fff7f4;
            padding: 9px 12px;
            border-bottom: 1px solid #ffedd5;
            font-weight: 800;
            color: #ea580c;
            font-size: 13px;
          }
          .day-card-body {
            padding: 12px;
            font-size: 12px;
            color: #334155;
          }
          .day-thumb {
            width: 100%;
            max-height: 190px;
            object-fit: cover;
            border-radius: 6px;
            margin-bottom: 8px;
          }
          .day-desc {
            line-height: 1.55;
            color: #334155;
          }
          .day-meta {
            margin-top: 6px;
            font-size: 11.5px;
          }
        </style>
      </head>
      <body>
        <div class="preview-notice">ITINERARY PDF PREVIEW</div>
        <div id="pdf-content-wrapper">
          <div class="hero">
            ${
              iti.thumbnail
                ? `<img src="${resolveImg(iti.thumbnail)}" class="hero-bg" alt="${iti.tourName || ''}" onerror="this.style.display='none'" />`
                : ''
            }
            <div class="hero-top">
              <img src="${imgBase}pdf/images/srijon-tour-and-travels-logo4_1.png" class="hero-logo" alt="Logo" onerror="this.style.display='none'" />
              ${iti.tourTheme ? `<span class="hero-theme">${iti.tourTheme}</span>` : ''}
            </div>
            <div class="hero-bottom">
              <h1 class="hero-title">${iti.tourName || 'Itinerary Details'}</h1>
              <p class="hero-sub">
                ${iti.noOfDays ? `${iti.noOfDays} Days` : ''} ${iti.noOfNights ? `/ ${iti.noOfNights} Nights` : ''}
              </p>
            </div>
          </div>

          ${iti.description ? `<div class="overview-box">${iti.description}</div>` : ''}

          <h2 class="schedule-heading">Day-Wise Itinerary Schedule</h2>
          ${dayCardsHtml}
        </div>
      </body>
      </html>
    `;
  };

  const handlePrintOrDownload = async () => {
    const isItineraryMode = (docType || '').toLowerCase() === 'itinerary';
    if (loading || error || (isItineraryMode ? !itineraryPdfData : !pdfData)) {
      Alert.alert('Please Wait', 'Document data is still loading.');
      return;
    }

    const htmlContent = isItineraryMode ? generateItineraryHtml() : generateHtml();
    const jobName = isItineraryMode
      ? itineraryPdfData?.tourName || `Itinerary_${id}`
      : `${docLabel}_${proposal.pId || id}`;

    if (
      NativeModules.RNPrintModule &&
      typeof NativeModules.RNPrintModule.printHtml === 'function'
    ) {
      try {
        await NativeModules.RNPrintModule.printHtml(htmlContent, jobName);
        return;
      } catch (err) {
        console.log('Native print error:', err);
      }
    }

    // 1. Try triggering print inside WebView as fallback
    webViewRef.current?.injectJavaScript(`window.print(); true;`);

    // 2. Offer option to open in browser / share
    Alert.alert(
      'Print / Save Proposal',
      'You can print, save as PDF, or share the proposal details.',
      [
        {
          text: 'Share Details',
          onPress: async () => {
            try {
              await Share.share({
                title: isItineraryMode
                  ? itineraryPdfData?.tourName || `Itinerary #${id}`
                  : `Proposal #${proposal.pId || id}`,
                message: isItineraryMode
                  ? `Singdha Srijon Tours Itinerary\n${itineraryPdfData?.tourName || ''}\n${itineraryPdfData?.noOfDays || ''} Days / ${itineraryPdfData?.noOfNights || ''} Nights`
                  : `Singdha Srijon Tours Proposal\nLead #${proposal.leadId || ''}\nService: ${masterIti.tourName || proposal.serviceName || ''}\nGuest: ${guestName}\nTotal Amount: ₹${Number(proposal.pEstAmt || 0).toFixed(2)}`,
              });
            } catch (sErr) {
              console.log('Share error:', sErr);
            }
          },
        },
        {
          text: 'Open in Browser',
          onPress: () => {
            const typeQuery = normalizedDocType
              ? `?type=${encodeURIComponent(normalizedDocType)}`
              : '';
            const browserUrl = `https://crm.srijontours.com/cusotmer-proposal-view/${id}${typeQuery}`;
            Linking.openURL(browserUrl).catch(() => {
              Alert.alert('Notice', 'Could not open browser URL.');
            });
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Top Navigation Bar with plenty of comfortable safe spacing */}
      <View style={styles.topNav}>
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          style={styles.backBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Feather name="arrow-left" size={20} color="#1E293B" />
        </TouchableOpacity>

        <View style={styles.navTitleContainer}>
          <Text style={styles.navTitle} numberOfLines={1}>
            {docType === 'quotation'
              ? 'Quotation Preview'
              : docType === 'potential'
              ? 'Potential Preview'
              : docType === 'itinerary'
              ? 'Itinerary Preview'
              : 'Proposal Preview'}
          </Text>
          <Text style={styles.navSubTitle} numberOfLines={1}>
            {docType === 'itinerary'
              ? itineraryPdfData?.tourName || `ITI-${id}`
              : `ID: ${proposal.pId || id}`}
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handlePrintOrDownload}
          style={styles.printBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather name="printer" size={15} color="#FFFFFF" />
          <Text style={styles.printBtnText}>Print / PDF</Text>
        </TouchableOpacity>
      </View>

      {/* Body Content */}
      <View style={styles.contentArea}>
        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#EA580C" />
            <Text style={styles.loadingText}>Loading Proposal Data...</Text>
          </View>
        ) : error || (docType === 'itinerary' ? !itineraryPdfData : !pdfData) ? (
          <View style={styles.centerBox}>
            <Feather name="alert-triangle" size={44} color="#EF4444" />
            <Text style={styles.errorTitle}>
              {docType === 'itinerary'
                ? 'Failed to load itinerary PDF data'
                : 'Failed to load proposal data'}
            </Text>
            <TouchableOpacity
              onPress={onBack}
              style={styles.errorBackBtn}
              activeOpacity={0.8}
            >
              <Text style={styles.errorBackBtnText}>Go Back</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <WebView
            ref={webViewRef}
            source={{
              html:
                docType === 'itinerary'
                  ? generateItineraryHtml()
                  : generateHtml(),
            }}
            originWhitelist={['*']}
            style={styles.webView}
            scalesPageToFit={Platform.OS === 'android'}
            showsVerticalScrollIndicator={true}
            javaScriptEnabled={true}
            domStorageEnabled={true}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? Math.max(StatusBar.currentHeight || 0, 36) + 16 : 16,
    paddingBottom: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitleContainer: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  navSubTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#EA580C',
    marginTop: 2,
  },
  printBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EA580C',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 16,
  },
  printBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  contentArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  webView: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    fontSize: 14,
    color: '#EA580C',
    fontWeight: '700',
    marginTop: 14,
  },
  errorTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#EF4444',
    marginTop: 12,
  },
  errorBackBtn: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#EA580C',
    borderRadius: 12,
  },
  errorBackBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});
