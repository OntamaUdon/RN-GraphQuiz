import React from 'react';
import { View, Text, Platform, StyleSheet } from 'react-native';
import Constants from 'expo-constants';

export default function AdBanner({ style }) {
  // On web or when running in Expo Go (no native ad module available) show a placeholder box
  const isExpoGo = Constants.appOwnership === 'expo';
  if (Platform.OS === 'web' || isExpoGo) {
    return (
      <View style={[styles.placeholder, style]}>
        <Text style={styles.placeholderText}>バナー広告（Webプレースホルダ）</Text>
      </View>
    );
  }

  // Attempt to require the native AdMob module at runtime.
  let Ads = null;
  try {
    Ads = require('expo-ads-admob');
  } catch (e) {
    Ads = null;
  }

  if (!Ads) {
    // Module not available (Expo Go or not installed) — show placeholder
    return (
      <View style={[styles.placeholder, style]}>
        <Text style={styles.placeholderText}>バナー広告（プレースホルダ）</Text>
      </View>
    );
  }

  const { BannerAd, BannerAdSize, TestIds } = Ads;
  const adUnitId = __DEV__ ? TestIds.BANNER : 'ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx';

  return (
    <View style={[styles.container, style]} pointerEvents="box-none">
      <BannerAd
        unitId={adUnitId}
        size={BannerAdSize.BANNER}
        requestOptions={{ requestNonPersonalizedAdsOnly: true }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', alignItems: 'center', justifyContent: 'center' },
  placeholder: { width: '100%', height: 50, alignItems: 'center', justifyContent: 'center', backgroundColor: '#eef3fb', borderTopWidth: 1, borderColor: '#e6eef8' },
  placeholderText: { color: '#274472', fontWeight: '700' }
});
