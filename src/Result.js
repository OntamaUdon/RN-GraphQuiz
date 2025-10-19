import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MathView from './MathView';
import BackgroundMaths from './BackgroundMaths';
import { DECORATIONS_PER_LEVEL, DEFAULT_DECOR_COUNT } from './constants';
import { useTranslation } from './i18n';

export default function Result({ score = 0, asked = 0, elapsedSeconds = null, onRetry = () => {}, onHome = () => {}, level = 1 }) {
  const [best, setBest] = useState(null);
  const { t } = useTranslation();

  // On mount: always read stored best time so we can display it even when elapsedSeconds is null
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const stored = await AsyncStorage.getItem('bestTime');
        if (mounted) setBest(stored ? parseFloat(stored) : null);
      } catch (e) {
        console.warn('AsyncStorage read error', e);
      }
    })();
    return () => { mounted = false; };
  }, []);

  // When a valid elapsedSeconds arrives (timed finish), consider updating best
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const key = `bestTime_level_${level}`;
        const stored = await AsyncStorage.getItem(key);
        if (mounted) setBest(stored ? parseFloat(stored) : null);
        // if we have a valid elapsedSeconds (not null) and it's better than stored, update per-level
        if (elapsedSeconds !== null) {
          const asNum = Number(elapsedSeconds.toFixed(2));
          if (!stored || asNum < parseFloat(stored)) {
            await AsyncStorage.setItem(key, String(asNum));
            if (mounted) setBest(asNum);
          }
        }
      } catch (e) {
        console.warn('AsyncStorage error', e);
      }
    })();
    return () => { mounted = false; };
  }, [elapsedSeconds, level]);
  const formulas = [
    "e^{i\\pi} + 1 = 0",
    "\\int_{-\\infty}^{\\infty} e^{-x^2} \\;dx = \\sqrt{\\pi}",
    "\\nabla \\cdot \\mathbf{E} = \\frac{\\rho}{\\varepsilon_0}",
    "\\frac{d}{dx}\\sin x = \\cos x",
    "\\sum_{n=1}^{\\infty} \\frac{1}{n^2} = \\frac{\\pi^2}{6}",
    "\\Gamma(z) = \\int_0^{\\infty} t^{z-1} e^{-t} \\;dt",
    "F = G\\frac{m_1 m_2}{r^2}",
    "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}",
    "a^2 + b^2 = c^2",
    "A = \\pi r^2",
    "V - E + F = 2",
    "\\hat{f}(\\xi) = \\int_{-\\infty}^{\\infty} f(x) e^{-2\\pi i x \\xi} \\;dx",
    "e^x = \\sum_{n=0}^{\\infty} \\frac{x^n}{n!}",
    "\\zeta(s) = 2^s \\pi^{s-1} \\sin\\left(\\frac{\\pi s}{2}\\right) \\Gamma(1-s) \\zeta(1-s)",
    "(1+x)^n = \\sum_{k=0}^n \\binom{n}{k} x^k",
    "u_x = v_y, \\quad u_y = -v_x",
    "\\int_{\\partial S} \\\omega = \\int_S d\\omega",
    "\\int_V (\\nabla\\cdot F) \\;dV = \\int_{\\partial V} F\\cdot n \\;dS",
    "i\\hbar \\frac{\\partial}{\\partial t} \\Psi = -\\frac{\\hbar^2}{2m} \\nabla^2 \\Psi + V \\Psi",
    "\\rho(\\partial_t u + u\\cdot\\nabla u) = -\\nabla p + \\\mu \\nabla^2 u + f",
    "\\pi(x) \\sim \\frac{x}{\\log x}",
    "x_{n+1} = r x_n (1 - x_n)",
    "\\mathcal{L}\\{f\\}(s) = \\int_0^{\\infty} e^{-st} f(t) \\;dt",
    "A = \\sqrt{s(s-a)(s-b)(s-c)}",
    "\\sin x = \\sum_{n=0}^{\\infty} (-1)^n \\frac{x^{2n+1}}{(2n+1)!}",
    "c^2 = a^2 + b^2 - 2ab \\cos C",
    "\\lim_{z \\to z_0} \\frac{f(z)-f(z_0)}{z-z_0} = f'(z_0)",
    "e = \\sum_{n=0}^{\\infty} \\frac{1}{n!}",
    "\\prod_{p\\text{ prime}} \\frac{1}{1 - p^{-s}} = \\sum_{n=1}^{\\infty} n^{-s}",
    "S_n = \\sum_{k=1}^n k = \\frac{n(n+1)}{2}",
    "\\text{Area}_{ellipse} = \\pi a b",
  ];
  const seed = Math.floor(Math.random() * formulas.length);
  const gridRows = 6;
  const gridCols = 6;
  const cells = [];
  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) cells.push({ r, c });
  }
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  const chosen = cells.slice(0, 30);
  const decorations = chosen.map(cell => {
    const f = formulas[Math.floor(Math.random() * formulas.length)];
    const cellW = 100 / gridCols;
    const cellH = 100 / gridRows;
    const left = (cell.c + 0.5) * cellW + (Math.random() * 20 - 10);
    const top = (cell.r + 0.5) * cellH + (Math.random() * 20 - 10);
    const scale = 0.9 + Math.random() * 0.6;
    const opacity = 0.05 + Math.random() * 0.03;
    const size = 70 + Math.floor(Math.random() * 120);
    return { f, left, top, scale, opacity, size };
  });

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('result.title')}</Text>
      <View style={styles.card}>
        <Text style={styles.score}>{t('result.score', { score, asked })}</Text>
        {elapsedSeconds !== null ? (
          <Text style={styles.time}>{t('result.time', { time: Number(elapsedSeconds).toFixed(2) })}</Text>
        ) : (
          <Text style={styles.time}>{t('result.timeFallback')}</Text>
        )}
        <Text style={styles.bestPlaceholder}>{best !== null ? t('result.best', { time: Number(best).toFixed(2) }) : t('result.bestFallback')}</Text>
      </View>

      <View style={styles.buttons}>
        <TouchableOpacity style={styles.primaryButton} onPress={onRetry} activeOpacity={0.85}>
          <Text style={styles.primaryButtonText}>{t('result.retry')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.secondaryButton]} onPress={onHome} activeOpacity={0.85}>
          <Text style={styles.secondaryButtonText}>{t('result.home')}</Text>
        </TouchableOpacity>
      </View>
  <BackgroundMaths formulas={formulas} count={DECORATIONS_PER_LEVEL[level] || DEFAULT_DECOR_COUNT} gridRows={6} gridCols={6} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#f3f6fb' },
  title: { fontSize: 28, marginBottom: 18, fontWeight: '800', color: '#0b3d91' },
  card: { backgroundColor: '#ffffffff', padding: 22, borderRadius: 12, width: '86%', alignItems: 'center', marginBottom: 20, shadowColor: '#08306b', shadowOpacity: 0.03, shadowRadius: 8, borderWidth: 1, borderColor: '#e6eef8' },
  score: { fontSize: 24, marginBottom: 8, fontWeight: '800', color: '#0b3d91' },
  time: { fontSize: 18, color: '#274472' },
  bestPlaceholder: { marginTop: 10, color: '#35618a', fontWeight: '700' },
  buttons: { width: '82%', alignItems: 'center' },
  primaryButton: { backgroundColor: '#0b3d91', paddingVertical: 14, paddingHorizontal: 22, borderRadius: 12, width: '100%', marginBottom: 12 },
  primaryButtonText: { color: '#fff', textAlign: 'center', fontWeight: '800' },
  secondaryButton: { backgroundColor: '#ffffff', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 12, width: '100%', borderWidth: 1, borderColor: '#dfeaf8' },
  secondaryButtonText: { color: '#0b3d91', textAlign: 'center', fontWeight: '700' }
});
