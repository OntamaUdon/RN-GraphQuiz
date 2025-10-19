import React, { useCallback, useMemo, useState, useRef } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, TouchableOpacity, Platform } from 'react-native';
import { useEffect } from 'react';
import Graph from './src/Graph';
import ChoiceButton from './src/ChoiceButton';
import { pickQuestion, setClusterApiUrl } from './src/quizUtils';
import Home from './src/Home';
import AddFunction from './src/AddFunction';
import Result from './src/Result';
import AdBanner from './src/AdBanner';
import { DEFAULT_LIVES } from './src/constants';
import Constants from 'expo-constants';
import { TranslationProvider, useTranslation, getDefaultLanguage } from './src/i18n';

function resolveClusterApiUrl() {
  const override = process.env.EXPO_PUBLIC_CLUSTER_URL;
  const port = process.env.EXPO_PUBLIC_CLUSTER_PORT || '3000';
  if (override && override.trim()) return override.trim();

  const manifestHost = (Constants.expoConfig?.hostUri || Constants.manifest?.debuggerHost || '').split(':')[0];
  if (manifestHost) {
    const host = manifestHost.split('?')[0];
    if (host === 'localhost' || host === '127.0.0.1') {
      if (Platform.OS === 'android') return `http://10.0.2.2:${port}`;
      if (Platform.OS === 'ios') return `http://localhost:${port}`;
      return `http://127.0.0.1:${port}`;
    }
    return `http://${host}:${port}`;
  }

  if (Platform.OS === 'android') return `http://10.0.2.2:${port}`;
  if (Platform.OS === 'ios') return `http://localhost:${port}`;
  return `http://127.0.0.1:${port}`;
}

async function showInterstitialAdOnce() {
  if (Platform.OS === 'web') return false;
  if (Constants.appOwnership === 'expo') return false;
  let Ads = null;
  try {
    Ads = require('expo-ads-admob');
  } catch (err) {
    console.warn('AdMob module unavailable', err);
    return false;
  }
  if (!Ads || !Ads.AdMobInterstitial) return false;

  const { AdMobInterstitial, TestIds } = Ads;
  const adUnitId = __DEV__ && TestIds && TestIds.INTERSTITIAL ? TestIds.INTERSTITIAL : 'ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx';

  try {
    if (typeof AdMobInterstitial.removeAllListeners === 'function') {
      AdMobInterstitial.removeAllListeners();
    }
    if (typeof AdMobInterstitial.setAdUnitID === 'function') {
      await AdMobInterstitial.setAdUnitID(adUnitId);
    }
    if (typeof AdMobInterstitial.requestAdAsync === 'function') {
      await AdMobInterstitial.requestAdAsync({ servePersonalizedAds: false });
    } else if (typeof AdMobInterstitial.requestAd === 'function') {
      await AdMobInterstitial.requestAd({ servePersonalizedAds: false });
    }
    if (typeof AdMobInterstitial.showAdAsync === 'function') {
      await AdMobInterstitial.showAdAsync();
    } else if (typeof AdMobInterstitial.showAd === 'function') {
      await AdMobInterstitial.showAd();
    }
    return true;
  } catch (err) {
    console.warn('Failed to show interstitial ad', err);
    if (typeof AdMobInterstitial.dismissAdAsync === 'function') {
      try {
        await AdMobInterstitial.dismissAdAsync();
      } catch (dismissErr) {
        console.warn('dismissAdAsync failed', dismissErr);
      }
    }
    return false;
  }
}

function AppContent() {
  const [screen, setScreen] = useState('home'); // 'home' or 'quiz'
  const [level, setLevel] = useState(1);
  const [round, setRound] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState(0);
  const [asked, setAsked] = useState(0);
  const [lives, setLives] = useState(DEFAULT_LIVES);
  const [elapsedSeconds, setElapsedSeconds] = useState(null);
  const [liveSeconds, setLiveSeconds] = useState(0.0);
  const startTimeRef = useRef(null);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [countdown, setCountdown] = useState(null);
  const countdownRef = useRef(null);
  const [graphReset, setGraphReset] = useState(false);
  const { t } = useTranslation();

  const question = useMemo(() => pickQuestion(level), [round, level]);

  const startCountdown = useCallback(() => {
    setCountdown(3);
    let n = 3;
    if (countdownRef.current) clearInterval(countdownRef.current);
    countdownRef.current = setInterval(() => {
      n -= 1;
      if (n > 0) setCountdown(n);
      else {
        clearInterval(countdownRef.current);
        countdownRef.current = null;
        setCountdown(null);
        setGraphReset(false);
        setPlaying(true);
      }
    }, 500);
  }, []);

  const handleStop = useCallback(() => {
    setPlaying(false);
    setRevealed(true);
  }, []);

  const handleChoice = useCallback((choice, idx) => {
    if (!revealed) return;
    if (selectedIndex !== null) return;
    setSelectedIndex(idx);
    setAsked(a => a + 1);
  if (choice.expr === question.correct.expr) {
      setScore(s => {
        const newScore = s + 1;
        if (newScore >= 5) {
          const now = Date.now();
          const start = startTimeRef.current || now;
          const elapsedSec = Number(((now - start) / 1000).toFixed(2));
          setElapsedSeconds(elapsedSec);
          setLiveSeconds(elapsedSec);
          setTimeout(() => setScreen('result'), 300);
        }
        return newScore;
      });
    } else {
      // wrong answer: decrement lives
      setLives(lv => {
        const next = lv - 1;
        if (next <= 0) {
          // game over by running out of lives: do NOT record a time
          setElapsedSeconds(null);
          setLiveSeconds(0.0);
          setTimeout(() => setScreen('result'), 300);
        }
        return next;
      });
    }
    // start next round after a short delay: reset graph, advance round, hide choices and start countdown
    setTimeout(() => {
      setGraphReset(true);
      setRound(r => r + 1);
      setRevealed(false);
      setSelectedIndex(null);
      startCountdown();
    }, 800);
  }, [revealed, selectedIndex, question, startCountdown]);
  function startQuiz(lvl) {
    setLevel(lvl || 1);
    setScreen('quiz');
    // reset state
    setRound(0);
    setScore(0);
    setAsked(0);
    setLives(DEFAULT_LIVES);
    setPlaying(false);
    setRevealed(false);
    setSelectedIndex(null);
    // record start time and start first countdown immediately
    startTimeRef.current = Date.now();
    setElapsedSeconds(null);
    setLiveSeconds(0.0);
    startCountdown();
  }

  // update liveSeconds while quiz is active
  useEffect(() => {
    let timer = null;
    if (startTimeRef.current && screen === 'quiz') {
      timer = setInterval(() => {
        const now = Date.now();
        const start = startTimeRef.current || now;
        const secs = (now - start) / 1000;
        setLiveSeconds(Number(secs.toFixed(2)));
      }, 100);
    }
    return () => { if (timer) clearInterval(timer); };
  }, [screen]);

  // Development: set cluster API URL for local mock server.
  // On Android emulator use 10.0.2.2 to reach host's localhost.
  useEffect(() => {
    const url = resolveClusterApiUrl();
    console.log('Cluster API URL resolved to', url);
    setClusterApiUrl(url, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (screen === 'home') {
    return <Home onStart={startQuiz} onAddFunction={() => setScreen('add')} />;
  }

  if (screen === 'add') {
    return <AddFunction onDone={() => setScreen('home')} />;
  }

  if (screen === 'result') {
    return (
      <Result
        score={score}
        asked={asked}
        elapsedSeconds={elapsedSeconds}
        level={level}
        onRetry={() => startQuiz(level)}
        onHome={async () => {
          try {
            await showInterstitialAdOnce();
          } catch (err) {
            console.warn('interstitial ad error', err);
          } finally {
            setScreen('home');
          }
        }}
      />
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('app.mainTitle')}</Text>
      {/* Lives badge top-right */}
      <View style={styles.livesBadge} pointerEvents="none">
        <Text style={styles.livesHeart}>❤</Text>
        <Text style={styles.livesCount}>{lives}</Text>
      </View>

      <View style={styles.graphBox}>
        <Graph func={question.correct.fn} duration={5000} playing={playing} reset={graphReset} />
      </View>

      {/* 早押しボタンは選択肢と同じ領域に表示 */}

      <View style={styles.choicesArea}>
        {!revealed ? (
          <View style={styles.buzzArea}>
            <TouchableOpacity
              style={[styles.buzzButton, playing ? styles.buzzLive : styles.buzzIdle, countdown !== null ? styles.buzzDisabled : null]}
              onPress={() => { if (playing) handleStop(); else nextRound(); }}
              activeOpacity={0.85}
              disabled={countdown !== null}
            >
              {/* Visual-only button: large circle */}
              <View style={styles.buzzCircle} />
            </TouchableOpacity>
            {/* small next indicator shown when not playing */}
            {!playing && <View style={styles.nextTriangle} />}
          </View>
        ) : (
          <View style={styles.choices}>
            {question.choices.map((c, idx) => {
              const isCorrect = c.expr === question.correct.expr;
              const isSelected = selectedIndex === idx;
              const variant = selectedIndex !== null ? (isCorrect ? 'correct' : (isSelected ? 'incorrect' : null)) : null;
              return (
                <ChoiceButton key={idx} idx={idx} choice={c} disabled={selectedIndex !== null} onPress={() => handleChoice(c, idx)} variant={variant} />
              );
            })}
          </View>
        )}
      </View>

      {countdown !== null && (
        <View style={styles.countdownOverlay} pointerEvents="none">
          <View style={styles.countdownCircle}><Text style={styles.countdownText}>{countdown}</Text></View>
        </View>
      )}

      <View style={styles.footer}>
        <Text style={styles.scoreText}>{t('app.scoreSummary', { score, level, seconds: liveSeconds.toFixed(2) })}</Text>
        <TouchableOpacity style={styles.homeButton} onPress={() => setScreen('home')}>
          <Text style={styles.homeButtonText}>{t('app.homeButton')}</Text>
        </TouchableOpacity>
        <StatusBar style="auto" />
      </View>

      {/* Banner fixed at the very bottom */}
      <View style={styles.bannerContainer} pointerEvents="box-none">
        <AdBanner style={styles.banner} />
      </View>
    </View>
  );
}

export default function App() {
  const defaultLanguage = getDefaultLanguage();
  return (
    <TranslationProvider initialLanguage={defaultLanguage}>
      <AppContent />
    </TranslationProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f6fb',
    alignItems: 'center',
    paddingTop: 24,
  },
  title: { fontSize: 22, marginBottom: 10, fontWeight: '800', color: '#0b3d91' },
  controls: { marginTop: 12, marginBottom: 10, alignItems: 'center' },
  controlButton: { backgroundColor: '#2e6ef7', paddingVertical: 10, paddingHorizontal: 18, borderRadius: 8 },
  controlButtonText: { color: '#fff', fontWeight: '700' },
  graphBox: { width: '100%', height: 320, backgroundColor: '#eeeeee', borderRadius: 0, justifyContent: 'center', alignItems: 'center', shadowColor: '#0b3d91', shadowOpacity: 0.05, shadowRadius: 6, marginBottom: 10, borderWidth: 1, borderColor: '#e6eef8' },
  choices: { width: '100%', marginTop: 0, backgroundColor: '#ffffff', borderRadius: 10, padding: 8, minHeight: 200, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 6, zIndex: 10, borderWidth: 1, borderColor: '#e6eef8' },
  choicesArea: { width: '92%', marginTop: 0, alignItems: 'center', paddingBottom: 130 },
  countdownOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.25)'
  },
  countdownText: { fontSize: 72, fontWeight: '700', color: '#fff' },
  countdownCircle: { backgroundColor: '#333', width: 140, height: 140, borderRadius: 70, justifyContent: 'center', alignItems: 'center' },
  footer: { position: 'absolute', bottom: 108, alignItems: 'center', width: '95%' , flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20},
  bannerContainer: { position: 'absolute', left: 0, right: 0, bottom: 30, alignItems: 'center', justifyContent: 'center' },
  banner: { width: 320, height: 50 },
  scoreText: { color: '#0b3d91', fontWeight: '700' },
  homeButton: { backgroundColor: '#ffffff', paddingVertical: 8, paddingHorizontal: 8, borderRadius: 8, borderWidth: 1, borderColor: '#dfeaf8' },
  homeButtonText: { color: '#0b3d91', fontWeight: '700' },
  buzzArea: { width: '100%', alignItems: 'center', justifyContent: 'center', paddingVertical: 18, marginTop: 100 },
  buzzButton: { backgroundColor: '#ffffffff', paddingVertical: 10, paddingHorizontal: 20, borderRadius: 12, borderWidth: 1, borderColor: '#0b3d91' },
  buzzText: { color: '#0b3d91', fontSize: 16, fontWeight: '800' },
  buzzCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#5280ffff', borderWidth: 6, borderColor: 'rgba(255, 255, 255, 0.46)' },
  buzzLive: { shadowColor: '#072353ff', shadowOpacity: 0.15, shadowRadius: 10, elevation: 6 },
  buzzIdle: { backgroundColor: '#ffffffff', borderColor: '#bcd3ff' },
  buzzDisabled: { opacity: 0.45 },
  nextTriangle: { width: 0, height: 0, marginTop: 12, borderLeftWidth: 12, borderRightWidth: 12, borderBottomWidth: 18, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: '#0b3d91', transform: [{ rotate: '180deg' }] }
  ,
  // ensure badge is visible above graph: nudge slightly and raise stacking
  livesBadge: { position: 'absolute', top: 72, right: 6, backgroundColor: '#ff8b94', paddingVertical: 10, paddingHorizontal: 6, borderRadius: 18, borderWidth: 2, borderColor: '#fff', shadowColor: '#ff8b94', shadowOpacity: 0.22, shadowRadius: 8, elevation: 20, zIndex: 9999 },
  livesHeart: { color: '#fff', fontWeight: '800', fontSize: 16, textAlign: 'center', lineHeight: 18 },
  livesCount: { color: '#fff', fontWeight: '900', fontSize: 14, textAlign: 'center', marginTop: 2 }
});




