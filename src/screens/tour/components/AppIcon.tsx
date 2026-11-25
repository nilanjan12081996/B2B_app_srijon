import React from 'react';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { C } from './theme';
import { IconLib } from './types';

export const AppIcon = ({
  lib,
  name,
  size = 20,
  color = C.primary,
}: {
  lib: IconLib;
  name: string;
  size?: number;
  color?: string;
}) => {
  if (lib === 'mci')
    return <MaterialCommunityIcons name={name as any} size={size} color={color} />;
  if (lib === 'ion')
    return <Ionicons name={name as any} size={size} color={color} />;
  return <Feather name={name as any} size={size} color={color} />;
};

