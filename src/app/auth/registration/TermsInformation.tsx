//@ts-nocheck
import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

export default function TermsInformation({
  formData,
  setFormData,
  onSubmit,
  onBack,
}: any) {
  const { agreed } = formData;
  const setAgreed = (v: boolean) => setFormData({ ...formData, agreed: v });
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);

  const handleScroll = (event: any) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const isCloseToBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 50;
    if (isCloseToBottom) {
      setHasScrolledToBottom(true);
    }
  };

  const handleSubmitRegistration = () => {
    if (!agreed) {
      Alert.alert(
        'Terms Required',
        'Please agree to the Terms & Conditions to complete registration.',
      );
      return;
    }
    onSubmit();
  };

  return (
    <SafeAreaView
      className="flex-1 bg-[#fffbf7]"
      edges={['top', 'left', 'right']}
    >
      {/* Header Section */}
      <View className="flex-row items-center justify-between px-5 py-4 bg-transparent">
        <TouchableOpacity
          onPress={onBack}
          className="p-2 bg-orange-500 rounded-full shadow-sm"
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-back" size={18} color="#ffffff" />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={handleSubmitRegistration}
          className="p-2 bg-orange-500 rounded-full shadow-sm"
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-forward" size={18} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 35 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-xl font-bold text-[#1e2530] mb-3">
          Profile Registration
        </Text>

        {/* Bug Fix: Replaced <div> with <View> */}
        <View className="flex-row justify-between items-center mb-4">
          <Text className="text-xs text-gray-500 font-medium">Step 3 of 3</Text>
          <Text className="text-xs font-bold text-orange-600">
            Terms & Consents
          </Text>
        </View>

        <Text className="text-lg font-bold text-[#1e2530] mb-1">
          Secure Usage Guidelines
        </Text>
        <Text className="text-xs text-gray-500 mb-4">
          Read and accept the T&C to complete registration.
        </Text>

        {/* Warning Notification Banner */}
        <View className="flex-row items-center bg-orange-50 border border-orange-200 rounded-2xl p-4 mb-4">
          <Feather name="clock" size={18} color="#f97316" />
          <Text className="text-xs text-orange-700 font-medium ml-3 flex-1">
            Please scroll down to read the "Terms & Conditions" and accept to
            proceed further.
          </Text>
        </View>

        {/* T&C Document Card */}
        <View className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm mb-5">
          <View className="flex-row items-center mb-4 pb-3 border-b border-gray-100">
            <Feather name="shield" size={18} color="#f97316" />
            <Text className="text-xs font-bold text-[#1e2530] ml-2">
              Secure Usage Guidelines, T&C and Consent
            </Text>
          </View>

          <ScrollView
            className="mt-4 max-h-[350px] overflow-hidden rounded-lg border border-gray-200 bg-gray-50/50 p-4 shadow-inner"
            onScroll={handleScroll}
            scrollEventThrottle={16}
            nestedScrollEnabled={true}
          >
            <Text className="font-bold text-gray-800 text-[14px] mb-2">Terms & Conditions</Text>
            <Text className="font-bold text-gray-800 text-xs mb-1">Secure and Safe Guidelines:</Text>

            <Text className="text-xs text-gray-600 mb-2">
              The First Part is carrying on business of conducting package tour within the territory of India and also outside of India as the Tour Operator also provide assistance in Booking, Travel Tickets, in reservations for accommodation in hotels guest houses, resorts, in Booking of Transport services and in booking in visit to guest houses and all other types of lodging with bed and breakfast or mere lodgings, visit to safari parks, national parks, museums, bird sanctuaries, reservations including on line reservations for conducting tours by buses, airlines, ships, boats, cabs, hovercrafts, whether by way of excursion or otherwise.
            </Text>

            <Text className="text-xs text-gray-600 mb-2">
              WHEREAS for the smooth running of business the tour Operator intents to appoint agent for performing such duties which are mentioned below. The Second Part agreed with such proposal of the First part and both the parties do hereby execute this agreement on the term & conditions as mentioned below.
            </Text>

            <Text className="font-bold text-gray-800 text-xs mt-3 mb-1">1. SUBJECT OF THE AGREEMENT:</Text>
            <Text className="text-xs text-gray-600 mb-2">
              1.1. The parties hereby agree as follows: the Second Part is a mere agent in booking of the service provided by the First Part Tour Operator time to time in lieu of commission.
            </Text>

            <Text className="font-bold text-gray-800 text-xs mt-3 mb-1">2. DUTIES</Text>
            <View className="pl-3 mb-2 space-y-1">
              <Text className="text-xs text-gray-600">• 2.1. DUTIES OF THE AGENT</Text>
              <Text className="text-xs text-gray-600">• 2.2. To advertise the travel services of the Tour Operator at his expense</Text>
              <Text className="text-xs text-gray-600">• 2.3. Agent accepts such engagement and for the period herein specified agree to endeavor to find buyers for the travel services within its Territory. The Territory of the Agent shall not be limited.</Text>
              <Text className="text-xs text-gray-600">• 2.4. To pay the Tour Operator for the agreed travel services after receiving the written confirmation in the stipulated time</Text>
              <Text className="text-xs text-gray-600">• 2.5. To pay the Tour Operator for the travel services according to its indicated rates</Text>
              <Text className="text-xs text-gray-600">• 2.6. To notify the Tour Operator by e-mail about a cancellation of booking made by client</Text>
              <Text className="text-xs text-gray-600">• 2.7. To notify the Tour Operator about any claims made by the client within 05 days from the date after the cancelation of the travel service</Text>
              <Text className="text-xs text-gray-600">• 2.8. To provide the Tour Operator all the necessary documents concerning their cooperation</Text>
              <Text className="text-xs text-gray-600">• 2.9. The agent shall inform the client about accurate facilities of the Travel services to be rendered by the Tour Operator</Text>
            </View>

            <Text className="font-bold text-gray-800 text-xs mt-3 mb-1">3. DUTIES OF THE TOUR OPERATOR</Text>
            <View className="pl-3 mb-2 space-y-1">
              <Text className="text-xs text-gray-600">• 3.1. To provide high quality travel services to the Agent</Text>
              <Text className="text-xs text-gray-600">• 3.2. To provide the Agent with materials, brochures and all necessary information concerning the travel services</Text>
              <Text className="text-xs text-gray-600">• 3.3. To notify the agent of any reservations as for using the Tour Operator and of any visa requirements before signing the agreement</Text>
              <Text className="text-xs text-gray-600">• 3.4. Commission and Billing Policy: The Tour Operator shall pay the Agent a commission of 10% of the net tour cost Such commission shall become payable only after successful completion of the scheduled tour and receipt of full payment from the guest</Text>
            </View>
            <Text className="text-xs text-gray-600 mb-1">Provided that:</Text>
            <View className="pl-3 mb-2 space-y-1">
              <Text className="text-xs text-gray-600">(a) Where the invoice/bill is issued directly by the Tour Operator in the name of the Actual Guest/Customer, the Agent shall be entitled to the agreed commission percentage</Text>
              <Text className="text-xs text-gray-600">(b) Where the booking is made and the invoice/bill is issued by or through the Agent/Sub-Agent in its own name, no commission shall be payable by the Tour Operator and the Agent shall earn its own margin from the customer</Text>
              <Text className="text-xs text-gray-600">(c) Any commission payable under this Agreement may be adjusted against outstanding dues, statutory liabilities, penalties, chargebacks, customer claims, damages, or any other amount recoverable from the Agent</Text>
              <Text className="text-xs text-gray-600">(d) The Tour Operator reserves the right to withhold commission until completion of all statutory and contractual obligations by the Agent</Text>
            </View>

            <Text className="font-bold text-gray-800 text-xs mt-3 mb-1">4. TERMS OF BOOKINGS</Text>
            <View className="pl-3 mb-2 space-y-1">
              <Text className="text-xs text-gray-600">• 4.1. Booking requests shall be made by the Agent in English with full details of the client by e-mail to support@srijontours.com</Text>
              <Text className="text-xs text-gray-600">• 4.2. The Tour Operator reserves the right to cancel the booking despite a written confirmation within 48 hours without giving a reason</Text>
              <Text className="text-xs text-gray-600">• 4.3. All reservations are subject to availability The Tour Operator is obliged to send a written confirmation or refusal according to the Agent within 48 hours of a previewed booking</Text>
              <Text className="text-xs text-gray-600">• 4.4. The Tour Operator regrets that if the payment is not received on time as per clause 5.1. may cancel the booking</Text>
              <Text className="text-xs text-gray-600">• 4.5. The Tour Operator reserves the right to alter the travel services which does without affecting the standard and occupation The Tour Operator will notify in writing and obtain binding acceptance of this change the Agent about the changes before selling the travel services</Text>
            </View>

            <Text className="font-bold text-gray-800 text-xs mt-3 mb-1">5. TERMS OF PAYMENT</Text>
            <View className="pl-3 mb-2 space-y-1">
              <Text className="text-xs text-gray-600">• 5.1. The Tour Operator must receive all payment within schedule period as per the slab as mentioned in the portal for the specified tour</Text>
              <Text className="text-xs text-gray-600">• 5.2. To book Last Minute tours the Agent shall pay the whole amount at least 3 days before the beginning of the tour The agent shall send the amount to the Tour Operator’s Bank account through portal service and a proof of payment shall be send to the Tour Operator to confirm this booking</Text>
              <Text className="text-xs text-gray-600">• 5.3. In case the Tour Operator is not getting the agreed amount from the Agent his clients lose the right and cannot use the travel services</Text>
              <Text className="text-xs text-gray-600">• 5.4. When making the payment the Agent shall indicate the particular travel services he wants to pay for</Text>
              <Text className="text-xs text-gray-600">• 5.5. The Agent is obliged to pay fine of 2% of the total agreed amount per day for the delay in payment</Text>
            </View>

            <Text className="font-bold text-gray-800 text-xs mt-3 mb-1">6. LIABILITY AND CHARGES</Text>
            <View className="pl-3 mb-2 space-y-1">
              <Text className="text-xs text-gray-600">• 6.1. The Agent must accept financial responsibility for all transactions made under his name or account</Text>
              <Text className="text-xs text-gray-600">• 6.2. If the Agent cancels the reservation the Tour Operator has to apply the following cancellation rules: 30 days before the date of tour departure - 12% loss of the total price of the travel services 15- 30 days before the date of tour departure - 20% loss of the total price of the travel services 5-10 days before the date of tour departure - 70% loss of the total price of the travel services Within 5 days before the date of tour departure - 100% loss of the total price of the travel services</Text>
              <Text className="text-xs text-gray-600">• 6.3. The Tour Operator can apply additional charges to the Agent prior to selling the travel services</Text>
              <Text className="text-xs text-gray-600">• 6.4. Modification of Tour Services: Any modification, upgrade, addition, or alteration in the approved tour itinerary requested by the Agent or the Actual Guest shall be entertained only after receipt of the additional payment applicable for such excess services The Tour Operator shall not be obligated to provide any modified or additional service unless the corresponding charges are fully paid in advance</Text>
              <Text className="text-xs text-gray-600">• 6.5. Unauthorized Commitments by Sub-Agent: The Tour Operator shall not be liable for any false representation, assurance, promise, commitment, or undertaking made by the Agent/Sub-Agent to any guest which is not expressly mentioned in the official tour itinerary, booking confirmation, or written communication issued by the Tour Operator</Text>
              <Text className="text-xs text-gray-600">• 6.6. Statutory Documents of Agent: The Agent/Sub-Agent shall provide copies of its valid PAN Card, Trade License, GST Registration Certificate (if applicable), and such other statutory registrations and documents as may be required by the Tour Operator before commencement of this Agreement Failure to provide such documents may result in suspension or termination of the Agreement</Text>
              <Text className="text-xs text-gray-600">• 6.7. Withholding of Payments: The Tour Operator reserves the right to withhold any commission, incentive, refund, or other amount payable to the Agent if any statutory liability, tax liability, regulatory non-compliance, or legal obligation attributable to the Agent is found pending or not duly complied with under any Central Government or State Government law</Text>
              <Text className="text-xs text-gray-600">• 6.8. Damage to Property by Guests: The Tour Operator shall not be responsible or liable for any loss, damage, destruction, or misuse of hotel, resort, transport, or any third-party property caused by the Actual Guest The Agent and/or the Actual Guest shall be solely responsible for compensating such damages as determined by the concerned service provider</Text>
              <Text className="text-xs text-gray-600">• 6.9. Misconduct and Harassment: Any act of harassment, abuse, intimidation, misconduct, or inappropriate behavior by the Actual Guest towards hotel staff, tour staff, drivers, guides, or any service provider personnel shall be treated as a serious breach of tour conditions The concerned guest may be removed from the tour and shall be solely liable for any legal, civil, or criminal consequences arising therefrom</Text>
              <Text className="text-xs text-gray-600">• 6.10. Indemnity: The Agent shall indemnify and keep indemnified the Tour Operator against all losses, claims, damages, penalties, legal costs, liabilities, and expenses arising from any misrepresentation, false commitment, negligence, fraud, statutory violation, or breach of this Agreement by the Agent, Sub-Agent, or their representatives</Text>
              <Text className="text-xs text-gray-600">• 6.11. Customer Verification: The Agent shall be responsible for collecting and verifying the identity and contact details of the Actual Guest and shall provide accurate information to the Tour Operator Any loss arising from incorrect information supplied by the Agent shall be borne by the Agent</Text>
            </View>

            <Text className="font-bold text-gray-800 text-xs mt-3 mb-1">7. HIGHER FORCES</Text>
            <View className="pl-3 mb-2 space-y-1">
              <Text className="text-xs text-gray-600">• 7.1. In the case of partial or complete breach of contract, caused by unforeseeable events such as fire, war, natural disaster, or any other acts of God, as well as legal actions taken by the state, which may have an impact on the fulfillment of the contract the parties, are not responsible for this agreement</Text>
              <Text className="text-xs text-gray-600">• 7.2. In the event of unforeseen forces the Tour Operator reimburse all the funds except for its actual expenses incurred till the moment it has occurred</Text>
              <Text className="text-xs text-gray-600">• 7.3. The Party which is unable to fulfill its responsibilities because of the unforeseen forces is obliged to inform the other party immediately but not later than 3 days from the moment the unforeseen forces has occurred Failure to inform the other Party about the unforeseen forces the agreement shall remain in full forces and effect it does not release the liabilities for this agreement</Text>
              <Text className="text-xs text-gray-600">• 7.4. In the event of unforeseen forces if the Tour Operator is bound to cancel the tour then the Tour Operator cannot be held liable</Text>
            </View>

            <Text className="font-bold text-gray-800 text-xs mt-3 mb-1">8. DURATION AND TERMINATION</Text>
            <View className="pl-3 mb-2 space-y-1">
              <Text className="text-xs text-gray-600">• 8.1. This agreement comes into force on the date above</Text>
              <Text className="text-xs text-gray-600">• 8.2. This agreement is initially made for 1 year</Text>
              <Text className="text-xs text-gray-600">• 8.3. Either party can notify in writing the other at least 3 month notice that they do not want to continue</Text>
              <Text className="text-xs text-gray-600">• 8.4. Either party can terminate this agreement with immediate effect when: </Text>
              <Text className="text-xs text-gray-600">• 8.5 The other party hasn’t fulfilled the duties of the agreement</Text>
              <Text className="text-xs text-gray-600">• 8.6 The party falls short of payment after due days</Text>
              <Text className="text-xs text-gray-600">• 8.7 One party has no means of payment or is declared bankrupt</Text>
              <Text className="text-xs text-gray-600">• 8.8. Termination. In the event of sudden termination of this agreement under this or any other provision of this agreement, there shall be no liability of any party to this Agreement, all financial means will be credited the Tour Operator</Text>
              <Text className="text-xs text-gray-600">• 8.9 Survival of Liability: Termination of this Agreement shall not affect any rights, obligations, liabilities, indemnities, recoveries, or claims accrued prior to such termination</Text>
            </View>

            <Text className="font-bold text-gray-800 text-xs mt-3 mb-1">9. LEGAL JURISDICTION AND GOVERNING LAW</Text>
            <View className="pl-3 mb-2 space-y-1">
              <Text className="text-xs text-gray-600">• 9.1. Alternations to this agreement have to be made in writing and signed by both parties to become valid No oral supplementary agreement is valid</Text>
              <Text className="text-xs text-gray-600">• 9.2. This Agreement shall be governed, construed, interpreted, and enforced in accordance with the Polish Laws</Text>
              <Text className="text-xs text-gray-600">• 9.3. Any dispute or matters which arise between the Agent and The Tour Operator will be dealt within the jurisdiction of Berhampore at Murshidabad (West Bengal)</Text>
              <Text className="text-xs text-gray-600">• 9.4 Dispute Resolution: In the event of any dispute, difference, claim, or controversy arising out of or relating to this Agreement, the parties shall first attempt to resolve the matter amicably through mutual discussion Failing such resolution, the dispute shall be subject to the exclusive jurisdiction of the competent courts at Berhampore, Murshidabad, West Bengal, India</Text>
              <Text className="text-xs text-gray-600">• 9.5 Arbitration: Any dispute arising out of or relating to this Agreement which cannot be resolved amicably shall be referred to a sole Arbitrator appointed by the Tour Operator and the arbitration proceedings shall be conducted in accordance with the provisions of the Arbitration and Conciliation Act, 1996 The seat of arbitration shall be Berhampore, Murshidabad, West Bengal</Text>
            </View>
          </ScrollView>
        </View>

        {/* Checkbox Agreement */}
        <TouchableOpacity
          onPress={() => {
            if (hasScrolledToBottom) {
              setAgreed(!agreed);
            } else {
              Alert.alert('Scroll required', 'Please scroll to the bottom to read the complete Terms & Conditions.');
            }
          }}
          disabled={!hasScrolledToBottom}
          className="flex-row items-center mb-6 px-1"
          style={{ opacity: hasScrolledToBottom ? 1 : 0.5 }}
          activeOpacity={0.8}
        >
          <View
            className={`w-5 h-5 rounded-md border items-center justify-center mr-3 ${agreed
              ? 'bg-orange-500 border-orange-500'
              : 'border-gray-300 bg-white'
              }`}
          >
            {agreed && <Feather name="check" size={12} color="#ffffff" />}
          </View>
          <Text className="text-xs font-bold text-[#1e2530]">
            I agree with the Terms & Conditions{' '}
            <Text className="text-red-500">*</Text>
          </Text>
        </TouchableOpacity>

        {/* Submit Button */}
        <TouchableOpacity
          onPress={handleSubmitRegistration}
          disabled={!agreed}
          style={{ opacity: agreed ? 1 : 0.5 }}
          className="bg-orange-500 rounded-2xl py-4 flex-row items-center justify-center shadow-sm"
          activeOpacity={0.8}
        >
          <Feather name="check" size={16} color="#ffffff" />
          <Text className="text-md font-bold text-white ml-2 tracking-wide">
            Submit Registration
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
