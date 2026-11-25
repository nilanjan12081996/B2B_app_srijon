// @ts-nocheck
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Modal,
  StatusBar,
  BackHandler,
  NativeModules,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useDispatch, useSelector } from 'react-redux';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { RootState } from '../../store';
import {
  fetchMyDocuments,
  uploadSignedAgreement,
  clearDocumentMessages,
} from '../../slice/customerDocumentSlice';
import { getVendorProfile, getVendorAddress } from '../../slice/authSlice';
import api from '../../utils/axiosConfig';

const { RNPrintModule } = NativeModules;

const BRAND_ORANGE = '#EA580C';
const BRAND_GREEN = '#16A34A';
const BRAND_AMBER = '#D97706';

interface AgreementViewProps {
  onBack: () => void;
  navigation?: any;
}

export const AgreementView: React.FC<AgreementViewProps> = ({ onBack, navigation }) => {
  const dispatch = useDispatch();
  const {
    myDocuments,
    isLoading,
    uploadingDoc,
    error,
    successMsg,
  } = useSelector((state: RootState) => state.customerDocument);
  const { user, address } = useSelector((state: RootState) => state.auth);

  const [activeTab, setActiveTab] = useState<'original' | 'upload'>('original');
  const [selectedFile, setSelectedFile] = useState<any | null>(null);
  const [pickerModalVisible, setPickerModalVisible] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  // Initial Data Fetch
  useEffect(() => {
    dispatch(fetchMyDocuments() as any);
    if (!user) {
      dispatch(getVendorProfile() as any);
    }
    if (!address) {
      dispatch(getVendorAddress() as any);
    }
  }, [dispatch, user, address]);

  // Handle Notifications
  useEffect(() => {
    if (successMsg) {
      Alert.alert('Success', successMsg);
      dispatch(clearDocumentMessages());
      setSelectedFile(null);
    }
    if (error) {
      Alert.alert('Error', error);
      dispatch(clearDocumentMessages());
    }
  }, [successMsg, error, dispatch]);

  // Handle hardware back button on Android
  useEffect(() => {
    const onBackPress = () => {
      onBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [onBack]);

  const rawBase = api.defaults.baseURL || 'http://10.0.2.2:3001/api/';
  const rootUrl = rawBase.replace(/\/api\/?$/, '');

  const existingSignedFileUrl = myDocuments?.signedAgreementFile
    ? `${rootUrl}/uploads/agreements/signed/${myDocuments.signedAgreementFile}`
    : null;

  const originalFileUrl = myDocuments?.originalAgreementFile
    ? `${rootUrl}/uploads/agreements/originals/${myDocuments.originalAgreementFile}`
    : null;

  const isApproved = myDocuments?.isApproved === 'Yes';

  // Profile data interpolation matching web
  const agencyName = (user?.vName || user?.agencyName || user?.fullName || '_____________________________').trim();
  const fullAddress = [
    address?.vAddress || user?.vAddress,
    address?.cityName || user?.cityName,
    address?.stateName || user?.stateName,
    address?.countryName || user?.countryName,
    address?.vPincode || user?.vPincode,
  ]
    .filter(Boolean)
    .join(', ') || '___________________________________________________________________________';
  const contactPerson = (user?.contactPerson || user?.personName || user?.name || '______________________________________').trim();
  const clientUserName = user?.vUserName || user?.userName || 'Client';
  const formattedDate = new Date().toLocaleDateString('en-GB');

  // Cancel file selection
  const cancelSelection = () => {
    setSelectedFile(null);
  };

  // Launch Camera
  const handleLaunchCamera = async () => {
    setPickerModalVisible(false);
    try {
      const result = await launchCamera({
        mediaType: 'photo',
        quality: 0.8,
        saveToPhotos: false,
      });
      if (result.assets && result.assets[0]) {
        const asset = result.assets[0];
        setSelectedFile({
          uri: asset.uri,
          name: asset.fileName || `signed_agreement_${Date.now()}.jpg`,
          type: asset.type || 'image/jpeg',
        });
      }
    } catch (e: any) {
      Alert.alert('Camera Error', e?.message || 'Could not launch camera.');
    }
  };

  // Launch Gallery
  const handleLaunchGallery = async () => {
    setPickerModalVisible(false);
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
      });
      if (result.assets && result.assets[0]) {
        const asset = result.assets[0];
        setSelectedFile({
          uri: asset.uri,
          name: asset.fileName || `signed_agreement_${Date.now()}.jpg`,
          type: asset.type || 'image/jpeg',
        });
      }
    } catch (e: any) {
      Alert.alert('Gallery Error', e?.message || 'Could not launch gallery.');
    }
  };

  // Upload Submission
  const handleUploadSubmit = async () => {
    if (!selectedFile) {
      Alert.alert('Notice', 'Select a signed agreement first.');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('agreementFile', {
        uri: selectedFile.uri,
        name: selectedFile.name || 'signed_agreement.jpg',
        type: selectedFile.type || 'image/jpeg',
      });

      await dispatch(uploadSignedAgreement(formData) as any).unwrap();
      dispatch(fetchMyDocuments() as any);
    } catch (err: any) {
      // handled by slice
    }
  };

  // Generate Print HTML exactly matching browser template
  const generatePrintHtml = () => {
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Travel_agent_Agreement_${clientUserName.replace(/\\s+/g, '_')}</title>
  <style>
    @page { 
      size: A4;   
      margin: 0mm; 
    }
    body { 
      font-family: 'Times New Roman', serif; 
      color: black; 
      background-color: #f3f4f6; 
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact;
    }
    #agreement-document {
      display: flex;
      flex-direction: column;
      gap: 0;
      background-color: white;
    }
    .a4-page {
      width: 210mm !important;
      height: 297mm !important;
      padding: 25mm 20mm !important;
      box-sizing: border-box !important;
      page-break-after: always !important;
      margin: 0 auto !important;
      box-shadow: none !important;
      border: none !important;
      background-color: white !important;
      font-size: 16px !important;
      line-height: 1.6 !important;
    }
    .a4-page:last-child {
      page-break-after: auto !important;
    }
    p, li {
      font-size: 16px !important;
      line-height: 1.6;
      text-align: justify;
    }
    h2 {
      text-align: center;
      font-weight: bold;
      text-decoration: underline;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .page-1-spacer {
      height: 140mm;
    }
    .text-center { text-align: center; }
    .font-bold { font-weight: bold; }
    .uppercase { text-transform: uppercase; }
    .underline { text-decoration: underline; }
    ul { padding-left: 24px; margin-bottom: 24px; }
    li { margin-bottom: 8px; }
  </style>
</head>
<body>
  <div id="agreement-document">
    <!-- PAGE 1 -->
    <div class="a4-page" style="display: flex; flex-direction: column;">
      <div class="page-1-spacer"></div>
      <div style="margin-top: auto; margin-bottom: 30px;">
        <h2 style="font-size: 22px; margin-bottom: 30px;">THE TRAVEL AGENT AGREEMENT</h2>
        <p style="margin-bottom: 0;">
          This agreement is made at Berhampore on the date <strong>${formattedDate}</strong> Between The <strong>SINGDHA SRIJON TOURS PRIVATE LIMITED</strong> having its registered office at 89/G/1, R.N. Tagore Road, Laldighi, P.O: Berhampore, P.S.: Berhampore, Dist: Murshidabad, Pin: 742101 West Bengal, India, hereinafter called the <strong>Tour Operator</strong> (which expression, unless repugnant to the context or meaning thereof, will include his successors and assigns) of the <strong>FIRST PART</strong>.
        </p>
      </div>
    </div>

    <!-- PAGE 2 -->
    <div class="a4-page">
      <p class="text-center font-bold" style="margin-bottom: 30px; padding-top: 15px;">AND</p>
      <p style="margin-bottom: 30px;">
        <strong>${agencyName}</strong> the Travel Agency whose registered office is located at <strong>${fullAddress}</strong> hereinafter called the Travel Agent represented by <strong>${contactPerson}</strong> who is an authorized signatory of the company for the purpose of this agreement.
      </p>
      <p style="margin-bottom: 24px;">
        <strong>WHEREAS</strong> the First Part is carrying on business of conducting package tour within the territory of India and also outside of India as the Tour Operator also provide assistance in Booking, Travel Tickets, in reservations for accommodation in hotels guest houses, resorts, in Booking of Transport services and in booking in visit to guest houses and all other types of lodging with bed and breakfast or mere lodgings, visit to safari parks, national parks, museums, bird sanctuaries, reservations including on line reservations for conducting tours by buses, airlines, ships, boats, cabs, hovercrafts, whether by way of excursion or otherwise.
      </p>
      <p style="margin-bottom: 30px;">
        <strong>WHEREAS</strong> for the smooth running of business the tour Operator intents to appoint agent for performing such duties which are mentioned below. The Second Part agreed with such proposal of the First part and both the parties do hereby execute this agreement on the term & conditions as mentioned below.
      </p>
      <p class="font-bold" style="margin-bottom: 8px;">SUBJECT OF THE AGREEMENT:</p>
      <p style="margin-bottom: 30px;">The parties hereby agree as follows: the Second Part is a mere agent in booking of the service provided by the First Part Tour Operator time to time in lieu of commission.</p>
      <p class="font-bold" style="margin-bottom: 8px;">DUTIES OF THE AGENT</p>
      <ul style="list-style-type: disc;">
        <li>To advertise the travel services of the Tour Operator at his expense.</li>
        <li>Agent accepts such engagement and for the period herein specified agree to endeavor to find buyers for the travel services within its Territory. The Territory of the Agent shall not be limited.</li>
        <li>To pay the Tour Operator for the agreed travel services after receiving the written confirmation in the stipulated time.</li>
        <li>To pay the Tour Operator for the travel services according to its indicated rates.</li>
        <li>To notify the Tour Operator by e-mail about a cancellation of booking made by client.</li>
        <li>To notify the Tour Operator about any claims made by the client within 05 days from the date after the cancelation of the travel service.</li>
        <li>To provide the Tour Operator all the necessary documents concerning their cooperation.</li>
        <li>The agent shall inform the client about accurate facilities of the Travel services to be rendered by the Tour Operator.</li>
      </ul>
    </div>

    <!-- PAGE 3 -->
    <div class="a4-page">
      <p class="font-bold" style="margin-bottom: 8px;">DUTIES OF THE TOUR OPERATOR</p>
      <ul style="list-style-type: none; padding-left: 0;">
        <li><strong>3.1</strong> To provide high quality travel services to the Agent.</li>
        <li><strong>3.2</strong> To provide the Agent with materials, brochures and all necessary information concerning the travel services.</li>
        <li><strong>3.3</strong> To notify the agent of any reservations as for using the Tour Operator and of any visa requirements before signing the agreement.</li>
        <li><strong>3.4 Commission and Billing Policy:</strong> The Tour Operator shall pay the Agent a commission of 10% of the net tour cost. Such commission shall become payable only after successful completion of the scheduled tour and receipt of full payment from the guest.
        If any Agent requests or avails a B2B, corporate, wholesale, or specially negotiated rate, such Agent shall not be entitled to any additional discount, rebate, or commission on the net tour cost, unless otherwise agreed in writing by the Tour Operator.
          <p style="margin-top: 12px; margin-left: 16px;">Provided that:</p>
          <ul style="list-style-type: lower-alpha; padding-left: 36px; margin-top: 8px;">
            <li>Where the invoice/bill is issued directly by the Tour Operator in the name of the Actual Guest/Customer, the Agent shall be entitled to the agreed commission percentage.</li>
            <li>Where the booking is made and the invoice/bill is issued by or through the Agent/Sub-Agent in its own name, no commission shall be payable by the Tour Operator and the Agent shall earn its own margin from the customer.</li>
            <li>Any commission payable under this Agreement may be adjusted against outstanding dues, statutory liabilities, penalties, chargebacks, customer claims, damages, or any other amount recoverable from the Agent.</li>
            <li>The Tour Operator reserves the right to withhold commission until completion of all statutory and contractual obligations by the Agent.</li>
          </ul>
        </li>
      </ul>

      <p class="font-bold" style="margin-bottom: 8px;">TERMS OF BOOKINGS</p>
      <ul style="list-style-type: none; padding-left: 0;">
        <li><strong>4.1</strong> Booking requests shall be made by the Agent in English with full details of the client by e-mail to support@srijontours.com</li>
        <li><strong>4.2</strong> The Tour Operator reserves the right to cancel the booking despite a written confirmation within 48 hours without giving a reason.</li>
        <li><strong>4.3</strong> All reservations are subject to availability. The Tour Operator is obliged to send a written confirmation or refusal according to the Agent within 48 hours of a previewed booking.</li>
        <li><strong>4.4</strong> The Tour Operator regrets that if the payment is not received on time as per clause 5.1. may cancel the booking.</li>
        <li><strong>4.5</strong> The Tour Operator reserves the right to alter the travel services which does without affecting the standard and occupation. The Tour Operator will notify in writing and obtain binding acceptance of this change the Agent about the changes before selling the travel services.</li>
      </ul>

      <p class="font-bold" style="margin-bottom: 8px;">TERMS OF PAYMENT</p>
      <ul style="list-style-type: none; padding-left: 0;">
        <li><strong>5.1</strong> The Tour Operator must receive all payment within schedule period as per the slab as mentioned in the portal for the specified tour.</li>
        <li><strong>5.2</strong> To book Last Minute tours the Agent shall pay the whole amount at least 3 days before the beginning of the tour. The agent shall send the amount to the Tour Operator’s Bank account through portal service and a proof of payment shall be send to the Tour Operator to confirm this booking.</li>
        <li><strong>5.3</strong> In case the Tour Operator is not getting the agreed amount from the Agent his clients lose the right and cannot use the travel services.</li>
        <li><strong>5.4</strong> When making the payment the Agent shall indicate the particular travel services he wants to pay for.</li>
        <li><strong>5.5</strong> The Agent is obliged to pay fine of 2% of the total agreed amount per day for the delay in payment.</li>
      </ul>
    </div>

    <!-- PAGE 4 -->
    <div class="a4-page">
      <p class="font-bold" style="margin-bottom: 8px;">LIABILITY AND CHARGES</p>
      <ul style="list-style-type: none; padding-left: 0;">
        <li><strong>6.1</strong> The Agent must accept financial responsibility for all transactions made under his name or account.</li>
        <li><strong>6.2</strong> If the Agent cancels the reservation the Tour Operator has to apply the following cancellation rules:
          <ul style="list-style-type: disc; padding-left: 32px; margin-top: 8px;">
            <li>30 days before the date of tour departure - 12% loss of the total price of the travel services.</li>
            <li>15-30 days before the date of tour departure - 20% loss of the total price of the travel services.</li>
            <li>5-10 days before the date of tour departure - 70% loss of the total price of the travel services.</li>
            <li>Within 5 days before the date of tour departure - 100% loss of the total price of the travel services.</li>
          </ul>
        </li>
        <li><strong>6.3</strong> The Tour Operator can apply additional charges to the Agent prior to selling the travel services.</li>
        <li><strong>6.4 Modification of Tour Services:</strong> Any modification, upgrade, addition, or alteration in the approved tour itinerary requested by the Agent or the Actual Guest shall be entertained only after receipt of the additional payment applicable for such excess services. The Tour Operator shall not be obligated to provide any modified or additional service unless the corresponding charges are fully paid in advance.</li>
        <li><strong>6.5 Unauthorized Commitments by Sub-Agent:</strong> The Tour Operator shall not be liable for any false representation, assurance, promise, commitment, or undertaking made by the Agent/Sub-Agent to any guest which is not expressly mentioned in the official tour itinerary, booking confirmation, or written communication issued by the Tour Operator.</li>
        <li><strong>6.6 Statutory Documents of Agent:</strong> The Agent/Sub-Agent shall provide copies of its valid PAN Card, Trade License, GST Registration Certificate (if applicable), and such other statutory registrations and documents as may be required by the Tour Operator before commencement of this Agreement. Failure to provide such documents may result in suspension or termination of the Agreement.</li>
        <li><strong>6.7 Withholding of Payments:</strong> The Tour Operator reserves the right to withhold any commission, incentive, refund, or other amount payable to the Agent if any statutory liability, tax liability, regulatory non-compliance, or legal obligation attributable to the Agent is found pending or not duly complied with under any Central Government or State Government law.</li>
        <li><strong>6.8 Damage to Property by Guests:</strong> The Tour Operator shall not be responsible or liable for any loss, damage, destruction, or misuse of hotel, resort, transport, or any third-party property caused by the Actual Guest. The Agent and/or the Actual Guest shall be solely responsible for compensating such damages as determined by the concerned service provider.</li>
      </ul>
    </div>

    <!-- PAGE 5 -->
    <div class="a4-page">
      <ul style="list-style-type: none; padding-left: 0; margin-bottom: 30px;">
        <li><strong>6.9 Misconduct and Harassment:</strong> Any act of harassment, abuse, intimidation, misconduct, or inappropriate behavior by the Actual Guest towards hotel staff, tour staff, drivers, guides, or any service provider personnel shall be treated as a serious breach of tour conditions. The concerned guest may be removed from the tour and shall be solely liable for any legal, civil, or criminal consequences arising therefrom.</li>
        <li><strong>6.10 Indemnity:</strong> The Agent shall indemnify and keep indemnified the Tour Operator against all losses, claims, damages, penalties, legal costs, liabilities, and expenses arising from any misrepresentation, false commitment, negligence, fraud, statutory violation, or breach of this Agreement by the Agent, Sub-Agent, or their representatives.</li>
        <li><strong>6.11 Customer Verification:</strong> The Agent shall be responsible for collecting and verifying the identity and contact details of the Actual Guest and shall provide accurate information to the Tour Operator. Any loss arising from incorrect information supplied by the Agent shall be borne by the Agent.</li>
      </ul>

      <p class="font-bold" style="margin-bottom: 8px;">HIGHER FORCES</p>
      <ul style="list-style-type: none; padding-left: 0; margin-bottom: 30px;">
        <li><strong>7.1</strong> In the case of partial or complete breach of contract, caused by unforeseeable events such as fire, war, natural disaster, or any other acts of God, as well as legal actions taken by the state, which may have an impact on the fulfillment of the contract the parties, are not responsible for this agreement.</li>
        <li><strong>7.2</strong> In the event of unforeseen forces the Tour Operator reimburse all the funds except for its actual expenses incurred till the moment it has occurred.</li>
        <li><strong>7.3</strong> The Party which is unable to fulfill its responsibilities because of the unforeseen forces is obliged to inform the other party immediately but not later than 3 days from the moment the unforeseen forces has occurred. Failure to inform the other Party about the unforeseen forces the agreement shall remain in full forces and effect it does not release the liabilities for this agreement.</li>
        <li><strong>7.4</strong> In the event of unforeseen forces if the Tour Operator is bound to cancel the tour then the Tour Operator cannot be held liable.</li>
      </ul>

      <p class="font-bold" style="margin-bottom: 8px;">DURATION AND TERMINATION</p>
      <ul style="list-style-type: none; padding-left: 0;">
        <li><strong>8.1</strong> This agreement comes into force on the date above.</li>
        <li><strong>8.2</strong> This agreement is initially made for 1 year.</li>
        <li><strong>8.3</strong> Either party can notify in writing the other at least 3 month notice that they do not want to continue.</li>
        <li><strong>8.4</strong> Either party can terminate this agreement with immediate effect when:</li>
        <li><strong>8.5</strong> The other party hasn’t fulfilled the duties of the agreement.</li>
        <li><strong>8.6</strong> The party falls short of payment after due days.</li>
        <li><strong>8.7</strong> One party has no means of payment or is declared bankrupt.</li>
        <li><strong>8.8 Termination:</strong> In the event of sudden termination of this agreement under this or any other provision of this agreement, there shall be no liability of any party to this Agreement, all financial means will be credited the Tour Operator.</li>
        <li><strong>8.9 Survival of Liability:</strong> Termination of this Agreement shall not affect any rights, obligations, liabilities, indemnities, recoveries, or claims accrued prior to such termination.</li>
      </ul>
    </div>

    <!-- PAGE 6 -->
    <div class="a4-page">
      <p class="font-bold" style="margin-bottom: 8px;">LEGAL JURISDICTION AND GOVERNING LAW</p>
      <ul style="list-style-type: none; padding-left: 0; margin-bottom: 30px;">
        <li><strong>9.1</strong> Alternations to this agreement have to be made in writing and signed by both parties to become valid. No oral supplementary agreement is valid.</li>
        <li><strong>9.2</strong> This Agreement shall be governed, construed, interpreted, and enforced in accordance with the Polish Laws.</li>
        <li><strong>9.3</strong> Any dispute or matters which arise between the Agent and The Tour Operator will be dealt within the jurisdiction of Berhampore at Murshidabad (West Bengal).</li>
        <li><strong>9.4 Dispute Resolution:</strong> In the event of any dispute, difference, claim, or controversy arising out of or relating to this Agreement, the parties shall first attempt to resolve the matter amicably through mutual discussion. Failing such resolution, the dispute shall be subject to the exclusive jurisdiction of the competent courts at Berhampore, Murshidabad, West Bengal, India.</li>
        <li><strong>9.5 Arbitration:</strong> Any dispute arising out of or relating to this Agreement which cannot be resolved amicably shall be referred to a sole Arbitrator appointed by the Tour Operator and the arbitration proceedings shall be conducted in accordance with the provisions of the Arbitration and Conciliation Act, 1996. The seat of arbitration shall be Berhampore, Murshidabad, West Bengal.</li>
      </ul>

      <p class="font-bold uppercase" style="margin-top: 30px; margin-bottom: 60px;">
        IN WITNESSES WHEREOF the parties hereto hereby put their signatures on this Agreement on the date herein above mentioned.
      </p>

      <!-- Signature Blocks -->
      <div style="display: flex; flex-direction: column; width: 100%; margin-top: 40px; gap: 60px;">
        <!-- Row 1 -->
        <div style="display: flex; flex-direction: row; justify-content: space-between; align-items: flex-end; width: 100%;">
          <div style="width: 50%;">
            <p class="font-bold" style="margin-bottom: 16px;">IN PRESENCE OF</p>
            <div style="display: flex; align-items: flex-start; gap: 12px; margin-left: 16px;">
              <span class="font-bold" style="margin-top: 4px;">1)</span>
              <div style="display: flex; flex-direction: column; gap: 20px; width: 100%;">
                <div style="display: flex; align-items: flex-end; gap: 8px;">
                  <span class="font-bold" style="white-space: nowrap;">Name:-</span> 
                  <span style="border-bottom: 1px solid black; flex: 1; display: inline-block;"></span>
                </div>
                <div style="display: flex; align-items: flex-end; gap: 8px;">
                  <span class="font-bold" style="white-space: nowrap;">Address:-</span> 
                  <span style="border-bottom: 1px solid black; flex: 1; display: inline-block;"></span>
                </div>
              </div>
            </div>
          </div>
          <div style="width: 45%; text-align: center;">
            <div style="border-bottom: 1.5px solid black; width: 100%; margin-bottom: 8px;"></div>
            <p class="font-bold">(Signature of First Part)</p>
          </div>
        </div>

        <!-- Row 2 -->
        <div style="display: flex; flex-direction: row; justify-content: space-between; align-items: flex-end; width: 100%;">
          <div style="width: 50%;">
            <div style="display: flex; align-items: flex-start; gap: 12px; margin-left: 16px;">
              <span class="font-bold" style="margin-top: 4px;">2)</span>
              <div style="display: flex; flex-direction: column; gap: 20px; width: 100%;">
                <div style="display: flex; align-items: flex-end; gap: 8px;">
                  <span class="font-bold" style="white-space: nowrap;">Name:-</span> 
                  <span style="border-bottom: 1px solid black; flex: 1; display: inline-block;"></span>
                </div>
                <div style="display: flex; align-items: flex-end; gap: 8px;">
                  <span class="font-bold" style="white-space: nowrap;">Address:-</span> 
                  <span style="border-bottom: 1px solid black; flex: 1; display: inline-block;"></span>
                </div>
              </div>
            </div>
          </div>
          <div style="width: 45%; text-align: center;">
            <div style="border-bottom: 1.5px solid black; width: 100%; margin-bottom: 8px;"></div>
            <p class="font-bold">(Signature of Second part)</p>
          </div>
        </div>
      </div>
    </div>

    <!-- PAGE 7 -->
    <div class="a4-page">
      <h2 style="font-size: 20px; text-align: center; margin-bottom: 40px; margin-top: 24px;">Annexure-1</h2>
      <p class="font-bold" style="margin-bottom: 30px;">Security Deposit:</p>
      <p style="margin-bottom: 36px;">
        Interest free Security deposit amount Rs.................................. is just reference.
      </p>
      <div style="display: flex; flex-direction: column; gap: 36px; padding-left: 8px;">
        <div style="display: flex; gap: 20px; align-items: flex-start;">
          <span class="font-bold">1)</span>
          <p>The <span class="underline font-bold">above said</span> amount of Security Deposit is subject to change at any time at the sole discretion of the company as per business requirement.</p>
        </div>
        <div style="display: flex; gap: 20px; align-items: flex-start;">
          <span class="font-bold">2)</span>
          <p>Security Deposit may be changed as per business policy.</p>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
  };

  // Handle Save as PDF & Print
  const handlePrint = async () => {
    try {
      setIsPrinting(true);
      const html = generatePrintHtml();
      const jobName = `Travel_Agent_Agreement_${clientUserName.replace(/\\s+/g, '_')}`;

      if (RNPrintModule?.printHtml) {
        await RNPrintModule.printHtml(html, jobName);
      } else if (originalFileUrl) {
        Linking.openURL(originalFileUrl);
      } else {
        Alert.alert('Print Ready', 'Agreement document prepared for printing.');
      }
    } catch (err: any) {
      Alert.alert('Print Error', err?.message || 'Could not open print preview.');
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.topHeader}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onBack}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather name="arrow-left" size={20} color="#0F172A" />
        </TouchableOpacity>
        <View style={{ flex: 1, paddingHorizontal: 10 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Business Agreement
          </Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            Review the original agreement and upload signed copy
          </Text>
        </View>
        <View style={{ width: 10 }} />
      </View>

      {/* TABS NAVIGATION */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => setActiveTab('original')}
          style={[styles.tabItem, activeTab === 'original' && styles.tabItemActive]}
        >
          <Text style={[styles.tabLabel, activeTab === 'original' && styles.tabLabelActive]}>
            Original Agreement
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => setActiveTab('upload')}
          style={[styles.tabItem, activeTab === 'upload' && styles.tabItemActive]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={[styles.tabLabel, activeTab === 'upload' && styles.tabLabelActive]}>
              Upload Signed Document
            </Text>
            {isApproved ? (
              <View style={[styles.dotIndicator, { backgroundColor: BRAND_GREEN }]} />
            ) : myDocuments?.signedAgreementFile ? (
              <View style={[styles.dotIndicator, { backgroundColor: BRAND_AMBER }]} />
            ) : null}
          </View>
        </TouchableOpacity>
      </View>

      {/* MAIN CONTENT AREA */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={BRAND_ORANGE} />
          <Text style={styles.loadingText}>Loading Agreement Details...</Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* =========================================
              TAB 1: ORIGINAL AGREEMENT
          ========================================= */}
          {activeTab === 'original' && (
            <View style={styles.tabContent}>
              {/* Action Bar */}
              <View style={styles.docHeaderRow}>
                <View style={{ flex: 1, marginRight: 10 }}>
                  <Text style={styles.docSectionTitle}>Master Agreement Copy</Text>
                  <Text style={styles.docSectionSub}>
                    Please read carefully, download, and sign before uploading.
                  </Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handlePrint}
                  disabled={isPrinting}
                  style={styles.printBtn}
                >
                  {isPrinting ? (
                    <ActivityIndicator size="small" color={BRAND_ORANGE} />
                  ) : (
                    <>
                      <Feather name="download" size={15} color={BRAND_ORANGE} />
                      <Text style={styles.printBtnText}>Save / Print</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>

              {/* Document Preview Header Bar */}
              <View style={styles.previewContainer}>
                <View style={styles.previewTopBar}>
                  <Text style={styles.previewTopBarText}>DOCUMENT PREVIEW (A4 FORMAT)</Text>
                </View>

                {/* ================= A4 PAGE 1 ================= */}
                <View style={styles.a4Page}>
                  <View style={styles.pageOneSpacer} />
                  <View style={{ marginTop: 'auto', marginBottom: 20 }}>
                    <Text style={styles.a4MainTitle}>THE TRAVEL AGENT AGREEMENT</Text>
                    <Text style={styles.a4TextJustify}>
                      This agreement is made at Berhampore on the date{' '}
                      <Text style={styles.fontBold}>{formattedDate}</Text> Between The{' '}
                      <Text style={styles.fontBold}>SINGDHA SRIJON TOURS PRIVATE LIMITED</Text> having its registered office at 89/G/1, R.N. Tagore Road, Laldighi, P.O: Berhampore, P.S.: Berhampore, Dist: Murshidabad, Pin: 742101 West Bengal, India, hereinafter called the{' '}
                      <Text style={styles.fontBold}>Tour Operator</Text> (which expression, unless repugnant to the context or meaning thereof, will include his successors and assigns) of the{' '}
                      <Text style={styles.fontBold}>FIRST PART</Text>.
                    </Text>
                  </View>
                </View>

                {/* ================= A4 PAGE 2 ================= */}
                <View style={styles.a4Page}>
                  <Text style={styles.a4AndText}>AND</Text>
                  <Text style={styles.a4TextJustify}>
                    <Text style={styles.fontBold}>{agencyName}</Text> the Travel Agency whose registered office is located at{' '}
                    <Text style={styles.fontBold}>{fullAddress}</Text> hereinafter called the Travel Agent represented by{' '}
                    <Text style={styles.fontBold}>{contactPerson}</Text> who is an authorized signatory of the company for the purpose of this agreement.
                  </Text>

                  <Text style={[styles.a4TextJustify, { marginTop: 16 }]}>
                    <Text style={styles.fontBold}>WHEREAS</Text> the First Part is carrying on business of conducting package tour within the territory of India and also outside of India as the Tour Operator also provide assistance in Booking, Travel Tickets, in reservations for accommodation in hotels guest houses, resorts, in Booking of Transport services and in booking in visit to guest houses and all other types of lodging with bed and breakfast or mere lodgings, visit to safari parks, national parks, museums, bird sanctuaries, reservations including on line reservations for conducting tours by buses, airlines, ships, boats, cabs, hovercrafts, whether by way of excursion or otherwise.
                  </Text>

                  <Text style={[styles.a4TextJustify, { marginTop: 16 }]}>
                    <Text style={styles.fontBold}>WHEREAS</Text> for the smooth running of business the tour Operator intents to appoint agent for performing such duties which are mentioned below. The Second Part agreed with such proposal of the First part and both the parties do hereby execute this agreement on the term & conditions as mentioned below.
                  </Text>

                  <Text style={[styles.a4SectionHeader, { marginTop: 20 }]}>SUBJECT OF THE AGREEMENT:</Text>
                  <Text style={styles.a4TextJustify}>
                    The parties hereby agree as follows: the Second Part is a mere agent in booking of the service provided by the First Part Tour Operator time to time in lieu of commission.
                  </Text>

                  <Text style={[styles.a4SectionHeader, { marginTop: 20 }]}>DUTIES OF THE AGENT</Text>
                  <View style={styles.bulletList}>
                    <View style={styles.bulletItem}>
                      <Text style={styles.bulletDot}>•</Text>
                      <Text style={styles.bulletText}>To advertise the travel services of the Tour Operator at his expense.</Text>
                    </View>
                    <View style={styles.bulletItem}>
                      <Text style={styles.bulletDot}>•</Text>
                      <Text style={styles.bulletText}>Agent accepts such engagement and for the period herein specified agree to endeavor to find buyers for the travel services within its Territory. The Territory of the Agent shall not be limited.</Text>
                    </View>
                    <View style={styles.bulletItem}>
                      <Text style={styles.bulletDot}>•</Text>
                      <Text style={styles.bulletText}>To pay the Tour Operator for the agreed travel services after receiving the written confirmation in the stipulated time.</Text>
                    </View>
                    <View style={styles.bulletItem}>
                      <Text style={styles.bulletDot}>•</Text>
                      <Text style={styles.bulletText}>To pay the Tour Operator for the travel services according to its indicated rates.</Text>
                    </View>
                    <View style={styles.bulletItem}>
                      <Text style={styles.bulletDot}>•</Text>
                      <Text style={styles.bulletText}>To notify the Tour Operator by e-mail about a cancellation of booking made by client.</Text>
                    </View>
                    <View style={styles.bulletItem}>
                      <Text style={styles.bulletDot}>•</Text>
                      <Text style={styles.bulletText}>To notify the Tour Operator about any claims made by the client within 05 days from the date after the cancelation of the travel service.</Text>
                    </View>
                    <View style={styles.bulletItem}>
                      <Text style={styles.bulletDot}>•</Text>
                      <Text style={styles.bulletText}>To provide the Tour Operator all the necessary documents concerning their cooperation.</Text>
                    </View>
                    <View style={styles.bulletItem}>
                      <Text style={styles.bulletDot}>•</Text>
                      <Text style={styles.bulletText}>The agent shall inform the client about accurate facilities of the Travel services to be rendered by the Tour Operator.</Text>
                    </View>
                  </View>
                </View>

                {/* ================= A4 PAGE 3 ================= */}
                <View style={styles.a4Page}>
                  <Text style={styles.a4SectionHeader}>DUTIES OF THE TOUR OPERATOR</Text>
                  <View style={styles.clauseList}>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>3.1</Text> To provide high quality travel services to the Agent.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>3.2</Text> To provide the Agent with materials, brochures and all necessary information concerning the travel services.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>3.3</Text> To notify the agent of any reservations as for using the Tour Operator and of any visa requirements before signing the agreement.</Text>
                    <View style={{ marginTop: 4 }}>
                      <Text style={styles.a4TextJustify}>
                        <Text style={styles.fontBold}>3.4 Commission and Billing Policy:</Text> The Tour Operator shall pay the Agent a commission of 10% of the net tour cost. Such commission shall become payable only after successful completion of the scheduled tour and receipt of full payment from the guest. If any Agent requests or avails a B2B, corporate, wholesale, or specially negotiated rate, such Agent shall not be entitled to any additional discount, rebate, or commission on the net tour cost, unless otherwise agreed in writing by the Tour Operator.
                      </Text>
                      <Text style={[styles.a4TextJustify, { marginTop: 8, marginLeft: 14 }]}>Provided that:</Text>
                      <View style={{ paddingLeft: 20, marginTop: 6, gap: 6 }}>
                        <Text style={styles.a4TextJustify}>(a) Where the invoice/bill is issued directly by the Tour Operator in the name of the Actual Guest/Customer, the Agent shall be entitled to the agreed commission percentage.</Text>
                        <Text style={styles.a4TextJustify}>(b) Where the booking is made and the invoice/bill is issued by or through the Agent/Sub-Agent in its own name, no commission shall be payable by the Tour Operator and the Agent shall earn its own margin from the customer.</Text>
                        <Text style={styles.a4TextJustify}>(c) Any commission payable under this Agreement may be adjusted against outstanding dues, statutory liabilities, penalties, chargebacks, customer claims, damages, or any other amount recoverable from the Agent.</Text>
                        <Text style={styles.a4TextJustify}>(d) The Tour Operator reserves the right to withhold commission until completion of all statutory and contractual obligations by the Agent.</Text>
                      </View>
                    </View>
                  </View>

                  <Text style={[styles.a4SectionHeader, { marginTop: 22 }]}>TERMS OF BOOKINGS</Text>
                  <View style={styles.clauseList}>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>4.1</Text> Booking requests shall be made by the Agent in English with full details of the client by e-mail to support@srijontours.com</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>4.2</Text> The Tour Operator reserves the right to cancel the booking despite a written confirmation within 48 hours without giving a reason.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>4.3</Text> All reservations are subject to availability. The Tour Operator is obliged to send a written confirmation or refusal according to the Agent within 48 hours of a previewed booking.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>4.4</Text> The Tour Operator regrets that if the payment is not received on time as per clause 5.1. may cancel the booking.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>4.5</Text> The Tour Operator reserves the right to alter the travel services which does without affecting the standard and occupation. The Tour Operator will notify in writing and obtain binding acceptance of this change the Agent about the changes before selling the travel services.</Text>
                  </View>

                  <Text style={[styles.a4SectionHeader, { marginTop: 22 }]}>TERMS OF PAYMENT</Text>
                  <View style={styles.clauseList}>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>5.1</Text> The Tour Operator must receive all payment within schedule period as per the slab as mentioned in the portal for the specified tour.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>5.2</Text> To book Last Minute tours the Agent shall pay the whole amount at least 3 days before the beginning of the tour. The agent shall send the amount to the Tour Operator’s Bank account through portal service and a proof of payment shall be send to the Tour Operator to confirm this booking.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>5.3</Text> In case the Tour Operator is not getting the agreed amount from the Agent his clients lose the right and cannot use the travel services.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>5.4</Text> When making the payment the Agent shall indicate the particular travel services he wants to pay for.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>5.5</Text> The Agent is obliged to pay fine of 2% of the total agreed amount per day for the delay in payment.</Text>
                  </View>
                </View>

                {/* ================= A4 PAGE 4 ================= */}
                <View style={styles.a4Page}>
                  <Text style={styles.a4SectionHeader}>LIABILITY AND CHARGES</Text>
                  <View style={styles.clauseList}>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>6.1</Text> The Agent must accept financial responsibility for all transactions made under his name or account.</Text>
                    <View style={{ marginTop: 4 }}>
                      <Text style={styles.a4TextJustify}><Text style={styles.fontBold}>6.2</Text> If the Agent cancels the reservation the Tour Operator has to apply the following cancellation rules:</Text>
                      <View style={{ paddingLeft: 20, marginTop: 6, gap: 5 }}>
                        <Text style={styles.a4TextJustify}>• 30 days before the date of tour departure - 12% loss of the total price of the travel services.</Text>
                        <Text style={styles.a4TextJustify}>• 15-30 days before the date of tour departure - 20% loss of the total price of the travel services.</Text>
                        <Text style={styles.a4TextJustify}>• 5-10 days before the date of tour departure - 70% loss of the total price of the travel services.</Text>
                        <Text style={styles.a4TextJustify}>• Within 5 days before the date of tour departure - 100% loss of the total price of the travel services.</Text>
                      </View>
                    </View>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>6.3</Text> The Tour Operator can apply additional charges to the Agent prior to selling the travel services.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>6.4 Modification of Tour Services:</Text> Any modification, upgrade, addition, or alteration in the approved tour itinerary requested by the Agent or the Actual Guest shall be entertained only after receipt of the additional payment applicable for such excess services. The Tour Operator shall not be obligated to provide any modified or additional service unless the corresponding charges are fully paid in advance.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>6.5 Unauthorized Commitments by Sub-Agent:</Text> The Tour Operator shall not be liable for any false representation, assurance, promise, commitment, or undertaking made by the Agent/Sub-Agent to any guest which is not expressly mentioned in the official tour itinerary, booking confirmation, or written communication issued by the Tour Operator.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>6.6 Statutory Documents of Agent:</Text> The Agent/Sub-Agent shall provide copies of its valid PAN Card, Trade License, GST Registration Certificate (if applicable), and such other statutory registrations and documents as may be required by the Tour Operator before commencement of this Agreement. Failure to provide such documents may result in suspension or termination of the Agreement.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>6.7 Withholding of Payments:</Text> The Tour Operator reserves the right to withhold any commission, incentive, refund, or other amount payable to the Agent if any statutory liability, tax liability, regulatory non-compliance, or legal obligation attributable to the Agent is found pending or not duly complied with under any Central Government or State Government law.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>6.8 Damage to Property by Guests:</Text> The Tour Operator shall not be responsible or liable for any loss, damage, destruction, or misuse of hotel, resort, transport, or any third-party property caused by the Actual Guest. The Agent and/or the Actual Guest shall be solely responsible for compensating such damages as determined by the concerned service provider.</Text>
                  </View>
                </View>

                {/* ================= A4 PAGE 5 ================= */}
                <View style={styles.a4Page}>
                  <View style={styles.clauseList}>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>6.9 Misconduct and Harassment:</Text> Any act of harassment, abuse, intimidation, misconduct, or inappropriate behavior by the Actual Guest towards hotel staff, tour staff, drivers, guides, or any service provider personnel shall be treated as a serious breach of tour conditions. The concerned guest may be removed from the tour and shall be solely liable for any legal, civil, or criminal consequences arising therefrom.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>6.10 Indemnity:</Text> The Agent shall indemnify and keep indemnified the Tour Operator against all losses, claims, damages, penalties, legal costs, liabilities, and expenses arising from any misrepresentation, false commitment, negligence, fraud, statutory violation, or breach of this Agreement by the Agent, Sub-Agent, or their representatives.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>6.11 Customer Verification:</Text> The Agent shall be responsible for collecting and verifying the identity and contact details of the Actual Guest and shall provide accurate information to the Tour Operator. Any loss arising from incorrect information supplied by the Agent shall be borne by the Agent.</Text>
                  </View>

                  <Text style={[styles.a4SectionHeader, { marginTop: 22 }]}>HIGHER FORCES</Text>
                  <View style={styles.clauseList}>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>7.1</Text> In the case of partial or complete breach of contract, caused by unforeseeable events such as fire, war, natural disaster, or any other acts of God, as well as legal actions taken by the state, which may have an impact on the fulfillment of the contract the parties, are not responsible for this agreement.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>7.2</Text> In the event of unforeseen forces the Tour Operator reimburse all the funds except for its actual expenses incurred till the moment it has occurred.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>7.3</Text> The Party which is unable to fulfill its responsibilities because of the unforeseen forces is obliged to inform the other party immediately but not later than 3 days from the moment the unforeseen forces has occurred. Failure to inform the other Party about the unforeseen forces the agreement shall remain in full forces and effect it does not release the liabilities for this agreement.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>7.4</Text> In the event of unforeseen forces if the Tour Operator is bound to cancel the tour then the Tour Operator cannot be held liable.</Text>
                  </View>

                  <Text style={[styles.a4SectionHeader, { marginTop: 22 }]}>DURATION AND TERMINATION</Text>
                  <View style={styles.clauseList}>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>8.1</Text> This agreement comes into force on the date above.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>8.2</Text> This agreement is initially made for 1 year.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>8.3</Text> Either party can notify in writing the other at least 3 month notice that they do not want to continue.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>8.4</Text> Either party can terminate this agreement with immediate effect when:</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>8.5</Text> The other party hasn’t fulfilled the duties of the agreement.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>8.6</Text> The party falls short of payment after due days.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>8.7</Text> One party has no means of payment or is declared bankrupt.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>8.8 Termination:</Text> In the event of sudden termination of this agreement under this or any other provision of this agreement, there shall be no liability of any party to this Agreement, all financial means will be credited the Tour Operator.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>8.9 Survival of Liability:</Text> Termination of this Agreement shall not affect any rights, obligations, liabilities, indemnities, recoveries, or claims accrued prior to such termination.</Text>
                  </View>
                </View>

                {/* ================= A4 PAGE 6 ================= */}
                <View style={styles.a4Page}>
                  <Text style={styles.a4SectionHeader}>LEGAL JURISDICTION AND GOVERNING LAW</Text>
                  <View style={styles.clauseList}>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>9.1</Text> Alternations to this agreement have to be made in writing and signed by both parties to become valid. No oral supplementary agreement is valid.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>9.2</Text> This Agreement shall be governed, construed, interpreted, and enforced in accordance with the Polish Laws.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>9.3</Text> Any dispute or matters which arise between the Agent and The Tour Operator will be dealt within the jurisdiction of Berhampore at Murshidabad (West Bengal).</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>9.4 Dispute Resolution:</Text> In the event of any dispute, difference, claim, or controversy arising out of or relating to this Agreement, the parties shall first attempt to resolve the matter amicably through mutual discussion. Failing such resolution, the dispute shall be subject to the exclusive jurisdiction of the competent courts at Berhampore, Murshidabad, West Bengal, India.</Text>
                    <Text style={styles.clauseItem}><Text style={styles.fontBold}>9.5 Arbitration:</Text> Any dispute arising out of or relating to this Agreement which cannot be resolved amicably shall be referred to a sole Arbitrator appointed by the Tour Operator and the arbitration proceedings shall be conducted in accordance with the provisions of the Arbitration and Conciliation Act, 1996. The seat of arbitration shall be Berhampore, Murshidabad, West Bengal.</Text>
                  </View>

                  <Text style={[styles.a4SectionHeader, { marginTop: 24, textAlign: 'center' }]}>
                    IN WITNESSES WHEREOF THE PARTIES HERETO HEREBY PUT THEIR SIGNATURES ON THIS AGREEMENT ON THE DATE HEREIN ABOVE MENTIONED.
                  </Text>

                  {/* Signature Blocks */}
                  <View style={styles.signaturesContainer}>
                    {/* ROW 1 */}
                    <View style={styles.signatureRow}>
                      <View style={{ flex: 1, paddingRight: 12 }}>
                        <Text style={styles.fontBold}>IN PRESENCE OF</Text>
                        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                          <Text style={styles.fontBold}>1)</Text>
                          <View style={{ flex: 1, gap: 10 }}>
                            <View style={styles.signatureFieldRow}>
                              <Text style={styles.fontBold}>Name:- </Text>
                              <View style={styles.signatureUnderline} />
                            </View>
                            <View style={styles.signatureFieldRow}>
                              <Text style={styles.fontBold}>Address:- </Text>
                              <View style={styles.signatureUnderline} />
                            </View>
                          </View>
                        </View>
                      </View>
                      <View style={{ flex: 1, alignItems: 'center' }}>
                        <View style={styles.signatureLine} />
                        <Text style={[styles.fontBold, { marginTop: 6, fontSize: 13 }]}>
                          (Signature of First Part)
                        </Text>
                      </View>
                    </View>

                    {/* ROW 2 */}
                    <View style={styles.signatureRow}>
                      <View style={{ flex: 1, paddingRight: 12 }}>
                        <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                          <Text style={styles.fontBold}>2)</Text>
                          <View style={{ flex: 1, gap: 10 }}>
                            <View style={styles.signatureFieldRow}>
                              <Text style={styles.fontBold}>Name:- </Text>
                              <View style={styles.signatureUnderline} />
                            </View>
                            <View style={styles.signatureFieldRow}>
                              <Text style={styles.fontBold}>Address:- </Text>
                              <View style={styles.signatureUnderline} />
                            </View>
                          </View>
                        </View>
                      </View>
                      <View style={{ flex: 1, alignItems: 'center' }}>
                        <View style={styles.signatureLine} />
                        <Text style={[styles.fontBold, { marginTop: 6, fontSize: 13 }]}>
                          (Signature of Second part)
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* ================= A4 PAGE 7 (Annexure-1) ================= */}
                <View style={styles.a4Page}>
                  <Text style={[styles.a4MainTitle, { marginTop: 16, marginBottom: 26 }]}>
                    Annexure-1
                  </Text>
                  <Text style={[styles.fontBold, { marginBottom: 16, fontSize: 15 }]}>
                    Security Deposit:
                  </Text>
                  <Text style={[styles.a4TextJustify, { marginBottom: 22 }]}>
                    Interest free Security deposit amount Rs.................................. is just reference.
                  </Text>
                  <View style={{ gap: 20, paddingLeft: 6 }}>
                    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
                      <Text style={styles.fontBold}>1)</Text>
                      <Text style={[styles.a4TextJustify, { flex: 1 }]}>
                        The <Text style={[styles.fontBold, { textDecorationLine: 'underline' }]}>above said</Text> amount of Security Deposit is subject to change at any time at the sole discretion of the company as per business requirement.
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
                      <Text style={styles.fontBold}>2)</Text>
                      <Text style={[styles.a4TextJustify, { flex: 1 }]}>
                        Security Deposit may be changed as per business policy.
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* =========================================
              TAB 2: UPLOAD SIGNED AGREEMENT
          ========================================= */}
          {activeTab === 'upload' && (
            <View style={styles.tabContent}>
              <View style={styles.uploadCard}>
                {/* Status Bar */}
                <View style={styles.uploadHeaderRow}>
                  <Text style={styles.docSectionTitle}>Submit Your Signed Copy</Text>
                  {isApproved ? (
                    <View style={[styles.statusBadge, { backgroundColor: '#DCFCE7', borderColor: '#BBF7D0' }]}>
                      <Ionicons name="checkmark-circle" size={14} color={BRAND_GREEN} />
                      <Text style={[styles.statusBadgeText, { color: BRAND_GREEN }]}>Approved</Text>
                    </View>
                  ) : myDocuments?.signedAgreementFile ? (
                    <View style={[styles.statusBadge, { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }]}>
                      <Ionicons name="time-outline" size={14} color={BRAND_AMBER} />
                      <Text style={[styles.statusBadgeText, { color: BRAND_AMBER }]}>Under Review</Text>
                    </View>
                  ) : (
                    <View style={[styles.statusBadge, { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' }]}>
                      <Text style={[styles.statusBadgeText, { color: '#64748B' }]}>Pending Upload</Text>
                    </View>
                  )}
                </View>

                {isApproved ? (
                  /* ================= VERIFIED STATE ================= */
                  <View style={styles.verifiedBox}>
                    <View style={styles.verifiedIconCircle}>
                      <Ionicons name="checkmark-circle" size={56} color={BRAND_GREEN} />
                    </View>
                    <Text style={styles.verifiedTitle}>Agreement Verified!</Text>
                    <Text style={styles.verifiedDesc}>
                      Your signed agreement has been successfully verified by the administration. You do not need to upload it again.
                    </Text>
                    {existingSignedFileUrl && (
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => Linking.openURL(existingSignedFileUrl)}
                        style={styles.viewApprovedBtn}
                      >
                        <Feather name="eye" size={16} color={BRAND_GREEN} />
                        <Text style={styles.viewApprovedBtnText}>View Approved Copy</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ) : (
                  /* ================= UPLOAD STATE ================= */
                  <View style={{ marginTop: 14 }}>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => setPickerModalVisible(true)}
                      style={[
                        styles.uploadDashedBox,
                        (selectedFile || existingSignedFileUrl) && styles.uploadDashedBoxActive,
                      ]}
                    >
                      {selectedFile || existingSignedFileUrl ? (
                        <View style={{ alignItems: 'center', width: '100%', position: 'relative' }}>
                          {selectedFile && (
                            <TouchableOpacity
                              activeOpacity={0.7}
                              onPress={cancelSelection}
                              style={styles.removeSelectedBtn}
                            >
                              <Feather name="x" size={16} color="#FFFFFF" />
                            </TouchableOpacity>
                          )}

                          <View style={styles.previewBox}>
                            {((selectedFile?.name || selectedFile?.uri || existingSignedFileUrl)?.toLowerCase().includes('.pdf')) ? (
                              <View style={styles.pdfPreviewBox}>
                                <Ionicons name="document-text" size={48} color="#DC2626" />
                                <Text style={styles.pdfBadgeText}>PDF Document</Text>
                              </View>
                            ) : (
                              <Image
                                source={{ uri: selectedFile ? selectedFile.uri : existingSignedFileUrl }}
                                style={styles.imagePreview}
                                resizeMode="cover"
                              />
                            )}
                          </View>

                          <Text style={styles.previewStatusLabel}>
                            {selectedFile ? 'File ready to submit' : 'Previously Uploaded Document'}
                          </Text>

                          {!selectedFile && (
                            <View style={{ flexDirection: 'row', gap: 12, marginTop: 10 }}>
                              <TouchableOpacity
                                activeOpacity={0.7}
                                onPress={() => setPickerModalVisible(true)}
                                style={styles.smallActionBtn}
                              >
                                <Feather name="upload-cloud" size={14} color={BRAND_ORANGE} />
                                <Text style={styles.smallActionText}>Change</Text>
                              </TouchableOpacity>
                              {existingSignedFileUrl && (
                                <TouchableOpacity
                                  activeOpacity={0.7}
                                  onPress={() => Linking.openURL(existingSignedFileUrl)}
                                  style={[styles.smallActionBtn, { borderColor: '#3B82F6' }]}
                                >
                                  <Feather name="external-link" size={14} color="#3B82F6" />
                                  <Text style={[styles.smallActionText, { color: '#3B82F6' }]}>View</Text>
                                </TouchableOpacity>
                              )}
                            </View>
                          )}
                        </View>
                      ) : (
                        /* Empty Upload State */
                        <View style={{ alignItems: 'center' }}>
                          <View style={styles.uploadIconCircle}>
                            <Feather name="upload-cloud" size={32} color={BRAND_ORANGE} />
                          </View>
                          <Text style={styles.uploadTitle}>Tap to select signed agreement</Text>
                          <Text style={styles.uploadSub}>Take a photo or choose from gallery (Max. 5MB)</Text>
                        </View>
                      )}
                    </TouchableOpacity>

                    {/* Submit Button */}
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={handleUploadSubmit}
                      disabled={!selectedFile || uploadingDoc}
                      style={[
                        styles.submitBtn,
                        (!selectedFile || uploadingDoc) && styles.submitBtnDisabled,
                      ]}
                    >
                      {uploadingDoc ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <ActivityIndicator size="small" color="#FFFFFF" />
                          <Text style={styles.submitBtnText}>Uploading...</Text>
                        </View>
                      ) : (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <Feather name="upload-cloud" size={18} color="#FFFFFF" />
                          <Text style={styles.submitBtnText}>Submit Signed Agreement</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          )}
        </ScrollView>
      )}

      {/* Camera / Gallery Picker Modal */}
      <Modal
        visible={pickerModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setPickerModalVisible(false)}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Choose File Source</Text>
            <Text style={styles.modalSub}>Select where to pick your signed agreement document</Text>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleLaunchCamera}
              style={styles.modalOption}
            >
              <View style={[styles.modalOptionIcon, { backgroundColor: '#FFEDD5' }]}>
                <Feather name="camera" size={20} color={BRAND_ORANGE} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalOptionTitle}>Take Photo</Text>
                <Text style={styles.modalOptionSub}>Capture agreement using camera</Text>
              </View>
              <Feather name="chevron-right" size={18} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleLaunchGallery}
              style={styles.modalOption}
            >
              <View style={[styles.modalOptionIcon, { backgroundColor: '#DBEAFE' }]}>
                <Feather name="image" size={20} color="#2563EB" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalOptionTitle}>Choose from Gallery</Text>
                <Text style={styles.modalOptionSub}>Select photo or scan from library</Text>
              </View>
              <Feather name="chevron-right" size={18} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setPickerModalVisible(false)}
              style={styles.modalCancelBtn}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? Math.max(StatusBar.currentHeight || 0, 36) + 16 : 16,
    paddingBottom: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingHorizontal: 12,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabItemActive: {
    borderBottomColor: BRAND_ORANGE,
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
  },
  tabLabelActive: {
    color: BRAND_ORANGE,
  },
  dotIndicator: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '700',
    color: BRAND_ORANGE,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 110,
  },
  tabContent: {
    flex: 1,
  },
  docHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  docSectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  docSectionSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  printBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  printBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: BRAND_ORANGE,
  },
  previewContainer: {
    backgroundColor: '#334155',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  previewTopBar: {
    backgroundColor: '#0F172A',
    paddingVertical: 8,
    alignItems: 'center',
  },
  previewTopBarText: {
    color: '#F8FAFC',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  a4Page: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 8,
    marginVertical: 10,
    padding: 18,
    borderRadius: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  pageOneSpacer: {
    height: 120,
  },
  a4MainTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    textAlign: 'center',
    textDecorationLine: 'underline',
    textTransform: 'uppercase',
    color: '#000000',
    marginBottom: 18,
    letterSpacing: 0.6,
  },
  a4AndText: {
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#000000',
    marginBottom: 16,
    paddingTop: 8,
  },
  a4SectionHeader: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  a4TextJustify: {
    fontSize: 13,
    lineHeight: 20,
    color: '#000000',
    textAlign: 'justify',
  },
  fontBold: {
    fontWeight: 'bold',
    color: '#000000',
  },
  bulletList: {
    marginTop: 8,
    gap: 8,
  },
  bulletItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bulletDot: {
    fontSize: 16,
    color: '#000000',
    lineHeight: 20,
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    color: '#000000',
    textAlign: 'justify',
  },
  clauseList: {
    gap: 10,
  },
  clauseItem: {
    fontSize: 13,
    lineHeight: 20,
    color: '#000000',
    textAlign: 'justify',
  },
  signaturesContainer: {
    marginTop: 26,
    gap: 36,
  },
  signatureRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  signatureFieldRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  signatureUnderline: {
    flex: 1,
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
    height: 14,
  },
  signatureLine: {
    width: '100%',
    borderBottomWidth: 1.5,
    borderBottomColor: '#000000',
    marginBottom: 4,
  },
  uploadCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  uploadHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  verifiedBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
    backgroundColor: '#F0FDF4',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DCFCE7',
    marginTop: 16,
  },
  verifiedIconCircle: {
    marginBottom: 12,
  },
  verifiedTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#15803D',
  },
  verifiedDesc: {
    fontSize: 12,
    color: '#166534',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  viewApprovedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 18,
  },
  viewApprovedBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: BRAND_GREEN,
  },
  uploadDashedBox: {
    borderWidth: 2,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    minHeight: 220,
  },
  uploadDashedBoxActive: {
    borderColor: '#FDBA74',
    backgroundColor: '#FFF7ED',
  },
  uploadIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FFEDD5',
  },
  uploadTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  uploadSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
  },
  previewBox: {
    width: 170,
    height: 220,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  pdfPreviewBox: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  pdfBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DC2626',
  },
  removeSelectedBtn: {
    position: 'absolute',
    top: -8,
    right: 20,
    zIndex: 10,
    backgroundColor: '#EF4444',
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  previewStatusLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginTop: 12,
  },
  smallActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BRAND_ORANGE,
    backgroundColor: '#FFFFFF',
  },
  smallActionText: {
    fontSize: 11,
    fontWeight: '700',
    color: BRAND_ORANGE,
  },
  submitBtn: {
    backgroundColor: BRAND_ORANGE,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  submitBtnDisabled: {
    backgroundColor: '#CBD5E1',
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 34,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 16,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalOptionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOptionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalOptionSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  modalCancelBtn: {
    marginTop: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
  },
});
