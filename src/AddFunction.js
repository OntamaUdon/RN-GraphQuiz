import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, ActivityIndicator, Platform } from 'react-native';
import Constants from 'expo-constants';
import MathView from './MathView';
import { LEVEL1_FUNCTIONS, LEVEL2_FUNCTIONS, LEVEL3_FUNCTIONS, postPublicFunction, fetchPublicFunctions, canReachPublicFunctions } from './quizUtils';
import { useTranslation } from './i18n';
import Graph from './Graph';
import { latexToJs } from './exprToJs';

async function showRewardedAdOnce() {
  if (Platform.OS === 'web') return { status: 'unavailable' };
  if (Constants.appOwnership === 'expo') return { status: 'unavailable' }; // Expo Go ではリワード広告が利用できない
  let Ads = null;
  try {
    Ads = require('expo-ads-admob');
  } catch (err) {
    console.warn('AdMob module unavailable', err);
    return { status: 'unavailable', error: err };
  }
  if (!Ads || !Ads.AdMobRewarded) return { status: 'unavailable' };

  const { AdMobRewarded, TestIds } = Ads;
  if (!AdMobRewarded) return { status: 'unavailable' };
  const adUnitId = __DEV__ && TestIds && TestIds.REWARDED ? TestIds.REWARDED : 'ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx';

  try {
    if (typeof AdMobRewarded.removeAllListeners === 'function') {
      AdMobRewarded.removeAllListeners();
    }
    if (typeof AdMobRewarded.setAdUnitID === 'function') {
      await AdMobRewarded.setAdUnitID(adUnitId);
    }
    const subscriptions = [];
    const rewardedState = { earned: false };

    const addListener = (eventName, handler) => {
      if (typeof AdMobRewarded.addEventListener === 'function') {
        const sub = AdMobRewarded.addEventListener(eventName, handler);
        subscriptions.push(sub);
      }
    };

    const cleanup = () => {
      if (typeof AdMobRewarded.removeAllListeners === 'function') {
        AdMobRewarded.removeAllListeners();
      }
      subscriptions.forEach((sub) => {
        if (sub && typeof sub.remove === 'function') {
          try { sub.remove(); } catch (err) { /* ignore */ }
        }
      });
      subscriptions.length = 0;
    };

    const outcome = await new Promise((resolve) => {
      addListener('rewardedVideoDidRewardUser', () => {
        rewardedState.earned = true;
      });
      addListener('rewardedVideoDidFailToLoad', () => {
        cleanup();
        resolve('error');
      });
      addListener('rewardedVideoDidFailToPresent', () => {
        cleanup();
        resolve('error');
      });
      addListener('rewardedVideoDidClose', () => {
        cleanup();
        resolve(rewardedState.earned ? 'rewarded' : 'closed_no_reward');
      });

      const requestPromise = (() => {
        if (typeof AdMobRewarded.requestAdAsync === 'function') {
          return AdMobRewarded.requestAdAsync({ servePersonalizedAds: false });
        }
        if (typeof AdMobRewarded.requestAd === 'function') {
          return AdMobRewarded.requestAd({ servePersonalizedAds: false });
        }
        return Promise.resolve();
      })();

      requestPromise
        .then(() => {
          if (typeof AdMobRewarded.showAdAsync === 'function') {
            return AdMobRewarded.showAdAsync();
          }
          if (typeof AdMobRewarded.showAd === 'function') {
            return AdMobRewarded.showAd();
          }
          throw new Error('No showAd method available');
        })
        .catch((err) => {
          console.warn('Rewarded ad request/show failed', err);
          cleanup();
          resolve('error');
        });
    });

    return { status: outcome };
  } catch (err) {
    console.warn('Failed to show rewarded ad', err);
    if (typeof AdMobRewarded.dismissAdAsync === 'function') {
      try {
        await AdMobRewarded.dismissAdAsync();
      } catch (dismissErr) {
        console.warn('dismissAdAsync failed', dismissErr);
      }
    }
    return { status: 'error', error: err };
  }
}

export default function AddFunction({ onDone }) {
  const [expr, setExpr] = useState('x');
  const [evalExpr, setEvalExpr] = useState('x');
  // domain fields removed — not needed
  const [compileError, setCompileError] = useState(null);
  const [convertMessage, setConvertMessage] = useState(null);
  const [playing, setPlaying] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [publishMessage, setPublishMessage] = useState(null);
  const { t } = useTranslation();

  // build a preview function for the graph: compile if possible, but always return a safe wrapper
  // that catches runtime errors (ReferenceError for undefined symbols like 'a') and returns NaN.
  const makePreviewFn = (source) => {
    try {
      const raw = new Function('x', `return (${source});`);
      return (x) => {
        try {
          const v = raw(x);
          if (typeof v !== 'number' || !isFinite(v)) return NaN;
          return v;
        } catch (e) {
          return NaN;
        }
      };
    } catch (e) {
      return (x) => NaN;
    }
  };

  const validateEvalExpr = (value) => {
    if (!value || !value.trim()) {
      setCompileError(t('add.compileMissingEval'));
      return false;
    }
    try {
      // eslint-disable-next-line no-new-func
      new Function('x', `return (${value});`);
      setCompileError(null);
      return true;
    } catch (e) {
      setCompileError(t('add.compileFailedDetail', { error: e.message || e }));
      return false;
    }
  };

  const convertDisplayToEval = (value) => {
    if (!value || !value.trim()) {
      setEvalExpr('');
      setConvertMessage(null);
      setCompileError(t('add.compileMissingDisplay'));
      return;
    }

    const result = latexToJs(value);
    if (!result.ok) {
      const msg = t('add.convertError', { error: result.error });
      setConvertMessage({ type: 'error', text: msg });
      setCompileError(msg);
      return;
    }

    setEvalExpr(result.jsExpr);
    const ok = validateEvalExpr(result.jsExpr);
    setConvertMessage({ type: ok ? 'success' : 'error', text: ok ? t('add.convertSuccess') : t('add.convertFail') });
  };

  const handleExprChange = (value) => {
    setExpr(value);
    convertDisplayToEval(value);
  };

  useEffect(() => {
    convertDisplayToEval(expr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t]);

  const handleSave = async () => {
    if (publishing) return;
    // naive parse: create fn by evaluating 'x' expression using Function constructor
    // Note: in production this should be sandboxed. Here we support simple JS expressions of x.
    let fn = null;
    if (!validateEvalExpr(evalExpr)) {
      alert(t('add.compileFailed'));
      return;
    }
    try {
      // eslint-disable-next-line no-new-func
      fn = new Function('x', `return (${evalExpr});`);
    } catch (e) {
      console.warn('failed to compile evaluation expression', e);
      alert(t('add.compileFailedHint'));
      setCompileError(t('add.compileFailedDetail', { error: e.message || e }));
      return;
    }
    // duplication check: compare expr against existing pools
    const exists = (LEVEL1_FUNCTIONS.concat(LEVEL2_FUNCTIONS, LEVEL3_FUNCTIONS)).find((e) => e.expr === expr);
    if (exists) {
      alert(t('add.duplicate'));
      return;
    }
    const entry = { expr, fn };
    // サーバーへ公開のみ行う（ローカルには保存しない）
    setPublishing(true);
    setPublishMessage(null);
    try {
      const reachable = await canReachPublicFunctions();
      if (!reachable) {
        setPublishMessage({ ok: false, text: t('add.serverUnavailable') });
        return;
      }

      const adResult = await showRewardedAdOnce();
      if (adResult.status === 'error') {
        setPublishMessage({ ok: false, text: t('add.adFailed') });
        return;
      }
      if (adResult.status === 'closed_no_reward') {
        setPublishMessage({ ok: false, text: t('add.adIncomplete') });
        return;
      }

      const res = await postPublicFunction(entry);
      if (res && res.clusterId) {
        setPublishMessage({ ok: true, text: t('add.success') });
        try {
          await fetchPublicFunctions();
        } catch (refreshErr) {
          console.warn('refresh after publish failed', refreshErr);
        }
      } else if (res && res.ok === false) {
        setPublishMessage({ ok: false, text: t('add.reject') });
      } else {
        setPublishMessage({ ok: false, text: t('add.fail') });
      }
    } catch (e) {
      console.warn('postPublicFunction error', e);
      setPublishMessage({ ok: false, text: t('add.error') });
    } finally {
      setPublishing(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => onDone && onDone()}
          style={styles.backButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.backText}>{t('common.back')}</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{t('add.title')}</Text>
        <View style={{ width: 56 }} />
      </View>
      {/* id 入力は廃止: expr を識別子として扱います */}
      <View style={styles.row}>
        <Text style={styles.label}>{t('add.displayLabel')}</Text>
        <TextInput
          style={[styles.input, { height: 40 }]}
          value={expr}
          onChangeText={handleExprChange}
        />
        <Text style={{ marginTop: 6, color: '#666' }}>{t('add.displayNote')}</Text>
      </View>
      <View style={{ marginVertical: 12 }}>
        <Text style={{ fontWeight: '700', marginBottom: 6 }}>{t('add.preview')}</Text>
        <MathView latex={expr} />
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>{t('add.evalLabel')}</Text>
        <TextInput
          style={[styles.input, { height: 40, backgroundColor: '#f5f7ff' }]}
          value={evalExpr}
          editable={false}
        />
        {convertMessage ? (
          <Text style={{ color: convertMessage.type === 'error' ? 'red' : '#0b7d07', marginTop: 6 }}>{convertMessage.text}</Text>
        ) : null}
        {compileError ? <Text style={{ color: 'red', marginTop: 6 }}>{compileError}</Text> : null}
      </View>
      <View style={{ marginBottom: 12, width: '100%' }}>
        <Graph func={makePreviewFn(evalExpr)} duration={3000} playing={playing} reset={false} />
      </View>
      <TouchableOpacity style={[styles.primary, (compileError || publishing) ? styles.primaryDisabled : null]} onPress={handleSave} disabled={!!compileError || publishing}>
        {publishing ? (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <ActivityIndicator size="small" color="#fff" />
            <Text style={{ color: '#fff', fontWeight: '800', marginLeft: 8 }}>{t('add.submitting')}</Text>
          </View>
        ) : (
          <Text style={{ color: '#fff', fontWeight: '800' }}>{t('add.submit')}</Text>
        )}
      </TouchableOpacity>
      {publishMessage ? (
        <Text style={{ marginTop: 8, color: publishMessage.ok ? '#0b7d07' : 'red' }}>{publishMessage.text}</Text>
      ) : null}
      <TouchableOpacity style={[styles.secondary, { marginTop: 12 }]} onPress={() => onDone && onDone()}>
        <Text style={{ fontWeight: '700' }}>{t('common.cancel')}</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  backButton: { paddingVertical: 4, paddingHorizontal: 6 },
  backText: { fontSize: 16, color: '#0b3d91', fontWeight: '700' },
  title: { fontSize: 22, fontWeight: '800', textAlign: 'center', flex: 1 },
  row: { marginBottom: 10 },
  label: { marginBottom: 6, fontWeight: '700' },
  input: { borderWidth: 1, borderColor: '#eee', padding: 8, borderRadius: 8, backgroundColor: '#fafafa' },
  primary: { backgroundColor: '#0b3d91', padding: 12, borderRadius: 10, alignItems: 'center' },
  primaryDisabled: { opacity: 0.5 },
  secondary: { padding: 12, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: '#eee' }
});
