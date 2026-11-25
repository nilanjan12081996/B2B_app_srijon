//@ts-nocheck
import React, { useState } from 'react';
import { Alert } from 'react-native';

import BusinessInformation from './BusinessInformation';
import ContactInformation from './ContactInformation';
import TermsInformation from './TermsInformation';
import RegistrationSuccess from './RegistrationSuccess';
import { useDispatch } from 'react-redux';
import { registerVendor } from '../../../slice/authSlice';

export default function Registration({ navigation }: any) {
  const [step, setStep] = useState(1);
  const dispatch = useDispatch();
  const [formData, setFormData] = useState({
    // Business Information
    vendorType: 'B2B',
    vendorName: '',
    businessLegalName: '',
    ownerName: '',
    dob: '',
    email: '',
    password: '',
    confirmPassword: '',
    // Contact Information
    mobile: '',
    country: '',
    state: '',
    city: '',
    pincode: '',
    location: '',
    address: '',
    // Terms
    agreed: false,
  });

  const handleNext = () => setStep(step + 1);
  const handleBack = () => setStep(step - 1);

  const handleSubmit = async () => {
    try {
      if (formData.password !== formData.confirmPassword) {
        Alert.alert('Error', 'Passwords do not match');
        return;
      }

      const payload = {
        vType: formData.vendorType || 'B2B',
        vName: formData.vendorName,
        businessLegalName: formData.businessLegalName || null,
        vOwnerName: formData.ownerName,
        vEmail: formData.email,
        vPass: formData.password,
        vMobile: formData.mobile,
        vDob: formData.dob || null,
        countryId: formData.country,
        stateId: formData.state,
        cityId: formData.city,
        vPincode: formData.pincode,
        gMapLocation: formData.location || null,
        vAddress: formData.address,
        isActive: 'Y',
        taxPreference: 'Taxable',
        msmeRegistered: false,
      };

      await dispatch(registerVendor(payload)).unwrap();

      // Go to success page
      setStep(4);
    } catch (error: any) {
      console.error(error);
      Alert.alert(
        'Registration Failed',
        typeof error === 'string' ? error : error?.message || 'Something went wrong'
      );
    }
  };

  return (
    <>
      {step === 1 && (
        <BusinessInformation
          formData={formData}
          setFormData={setFormData}
          onNext={handleNext}
          navigation={navigation}
        />
      )}
      {step === 2 && (
        <ContactInformation
          formData={formData}
          setFormData={setFormData}
          onNext={handleNext}
          onBack={handleBack}
        />
      )}
      {step === 3 && (
        <TermsInformation
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleSubmit}
          onBack={handleBack}
        />
      )}
      {step === 4 && (
        <RegistrationSuccess
          onDashboard={() => navigation.navigate('Login')}
          onRegisterAnother={() => {
            setFormData({
              vendorType: 'B2B',
              vendorName: '',
              businessLegalName: '',
              ownerName: '',
              dob: '',
              email: '',
              password: '',
              confirmPassword: '',
              mobile: '',
              country: '',
              state: '',
              city: '',
              pincode: '',
              location: '',
              address: '',
              agreed: false,
            });
            setStep(1);
          }}
        />
      )}
    </>
  );
}
