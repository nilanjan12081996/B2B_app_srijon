//@ts-nocheck
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, TextInput, FlatList, KeyboardAvoidingView, Platform } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

interface Option {
  label: string;
  value: string | number;
}

interface SearchableDropdownProps {
  value: string | number;
  onChange: (val: string | number) => void;
  options: Option[] | string[];
  placeholder?: string;
  disabled?: boolean;
  leftIcon?: React.ReactNode;
}

export default function SearchableDropdown({ value, onChange, options = [], placeholder = 'Select...', disabled = false, leftIcon }: SearchableDropdownProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [search, setSearch] = useState('');

  // Normalize options array
  const normalizedOptions: Option[] = options.map((opt: any) => {
    if (typeof opt === 'string') {
      return { label: opt, value: opt };
    }
    return opt;
  });

  const filteredOptions = normalizedOptions.filter(item =>
    (item?.label || '').toLowerCase().includes((search || '').toLowerCase())
  );

  const displayLabel = normalizedOptions.find(opt => String(opt.value) === String(value))?.label || placeholder;

  return (
    <>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => !disabled && setModalVisible(true)}
        className={`h-11 w-full flex-row items-center justify-between rounded-lg border px-3 mt-1 ${disabled ? 'bg-gray-100 border-gray-200' : 'bg-white border-gray-300'}`}
      >
        <View className="flex-row items-center flex-1">
          {leftIcon && <View className="mr-2">{leftIcon}</View>}
          <Text className={`text-[14px] flex-1 ${disabled ? 'text-gray-400' : value ? 'text-gray-800' : 'text-gray-400'}`} numberOfLines={1}>
            {displayLabel}
          </Text>
        </View>
        <Ionicons name="chevron-down" size={16} color={disabled ? "#d1d5db" : "#6b7280"} />
      </TouchableOpacity>

      <Modal visible={modalVisible} transparent animationType="fade">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1 justify-end bg-black/40"
        >
          <View className="bg-white rounded-t-3xl h-[60%] overflow-hidden shadow-xl">
            <View className="p-4 border-b border-gray-100 flex-row items-center justify-between bg-white">
              <Text className="text-base font-bold text-gray-800">{placeholder}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)} className="p-1 bg-gray-100 rounded-full">
                <Ionicons name="close" size={20} color="#374151" />
              </TouchableOpacity>
            </View>

            <View className="p-3 bg-gray-50 border-b border-gray-200">
              <View className="flex-row items-center bg-white rounded-xl border border-gray-300 px-3 h-11 shadow-sm">
                <Ionicons name="search" size={18} color="#9ca3af" />
                <TextInput
                  placeholder="Search..."
                  value={search}
                  onChangeText={setSearch}
                  className="flex-1 ml-2 text-[14px] text-gray-800"
                  autoFocus
                />
              </View>
            </View>

            <FlatList
              data={filteredOptions}
              keyExtractor={(item) => String(item.value)}
              contentContainerStyle={{ padding: 12, paddingBottom: 40 }}
              renderItem={({ item }) => {
                const isSelected = String(item.value) === String(value);
                return (
                  <TouchableOpacity
                    onPress={() => {
                      onChange(item.value);
                      setModalVisible(false);
                      setSearch('');
                    }}
                    className={`flex-row items-center justify-between p-3 mb-2 rounded-xl border ${isSelected ? 'bg-orange-50 border-orange-200' : 'bg-white border-transparent'}`}
                  >
                    <Text className={`text-[14px] ${isSelected ? 'font-bold text-orange-600' : 'text-gray-700'}`}>
                      {item.label}
                    </Text>
                    {isSelected && <Ionicons name="checkmark-circle" size={20} color="#f97316" />}
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <View className="py-10 items-center justify-center">
                  <Text className="text-gray-400">No results found</Text>
                </View>
              }
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
