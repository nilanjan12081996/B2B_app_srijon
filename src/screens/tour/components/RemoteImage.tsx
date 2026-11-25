import React, { memo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  View,
  Text,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { C } from './theme';

export const RemoteImage = memo(function RemoteImage({
  uri,
  seed,
  style,
  children,
}: {
  uri: string;
  seed: string;
  style?: any;
  children?: React.ReactNode;
}) {
  const [src, setSrc] = useState(uri);
  const [loaded, setLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const triedCdn = useRef(false);

  React.useEffect(() => {
    if (!uri || uri.includes('unsplash.com') || uri.includes('picsum.photos')) {
      setSrc('');
      setHasError(true);
      setLoaded(true);
    } else {
      setSrc(uri);
      setLoaded(false);
      setHasError(false);
      triedCdn.current = false;
    }
  }, [uri]);

  if (hasError || !src) {
    return (
      <View style={[style, styles.fallbackContainer]}>
        <View style={styles.fallbackContent}>
          <Feather name="image" size={30} color="#9CA3AF" />
          <Text style={styles.fallbackText}>No Image Available</Text>
        </View>
        {children}
      </View>
    );
  }

  return (
    <View style={[style, { backgroundColor: '#F1E7DC', overflow: 'hidden' }]}>
      <Image
        source={{ uri: src }}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
        onLoad={() => setLoaded(true)}
        onError={() => {
          // If local server or default URL failed, try production CDN which redirects to S3
          if (!triedCdn.current && src && !src.includes('crm.srijontours.com')) {
            triedCdn.current = true;
            if (
              !src.includes('unsplash.com') &&
              !src.includes('pexels.com')
            ) {
              if (src.includes('/images/')) {
                const relPath = src.substring(
                  src.indexOf('/images/') + '/images/'.length
                );
                if (relPath) {
                  setSrc(`https://crm.srijontours.com/images/${relPath}`);
                  return;
                }
              } else {
                const filename = src.split('/').pop();
                if (filename) {
                  setSrc(`https://crm.srijontours.com/images/${filename}`);
                  return;
                }
              }
            }
          }

          // If CDN also fails or not applicable, show "No Image Available" - NO static/demo image!
          setHasError(true);
          setLoaded(true);
        }}
      />
      {!loaded && (
        <View
          style={[
            StyleSheet.absoluteFill,
            { alignItems: 'center', justifyContent: 'center' },
          ]}
        >
          <ActivityIndicator color={C.primary} />
        </View>
      )}
      {children}
    </View>
  );
});

const styles = StyleSheet.create({
  fallbackContainer: {
    backgroundColor: '#F3F4F6',
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackText: {
    marginTop: 6,
    fontSize: 11,
    fontWeight: '700',
    color: '#6B7280',
    letterSpacing: 0.2,
  },
});
