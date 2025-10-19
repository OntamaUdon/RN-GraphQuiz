import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TouchableWithoutFeedback, Modal, FlatList, SafeAreaView, Platform, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MathView from './MathView';
import BackgroundMaths from './BackgroundMaths';
import Graph from './Graph';
import { DECORATIONS_PER_LEVEL, DEFAULT_DECOR_COUNT } from './constants';

import { LEVEL1_FUNCTIONS, LEVEL2_FUNCTIONS, LEVEL3_FUNCTIONS, fetchPublicFunctions, onClusterApiUrlChange } from './quizUtils';
import { useTranslation, SUPPORTED_LANGUAGES, LANGUAGE_LABELS } from './i18n';

export default function Home({ onStart, onAddFunction }) {
  const [level, setLevel] = useState(1);
  const [best, setBest] = useState(null);
  const [showFns, setShowFns] = useState(false);
  const [functionsList, setFunctionsList] = useState([]);
  const [previewEntry, setPreviewEntry] = useState(null);
  const [previewPlaying, setPreviewPlaying] = useState(true);
  const [loadingPublic, setLoadingPublic] = useState(false);
  const [languagePickerVisible, setLanguagePickerVisible] = useState(false);
  const { t, language, setLanguage } = useTranslation();

  const getListForLevel = useCallback((lvl) => {
    if (lvl === 1) return LEVEL1_FUNCTIONS.slice();
    if (lvl === 2) return LEVEL2_FUNCTIONS.slice();
    const level2Exprs = new Set(LEVEL2_FUNCTIONS.map(item => (item && item.expr) || null));
    return LEVEL3_FUNCTIONS.filter(item => {
      if (!item || !item.expr) return false;
      if (item.level != null) return item.level >= 3;
      return !level2Exprs.has(item.expr);
    });
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const key = `bestTime_level_${level}`;
        const stored = await AsyncStorage.getItem(key);
        if (mounted) setBest(stored ? parseFloat(stored) : null);
      } catch (e) {
        console.warn('AsyncStorage read error', e);
      }
    })();
    return () => { mounted = false; };
  }, [level]);

  const makeFnFromEval = (evalExpr) => {
    if (!evalExpr || typeof evalExpr !== 'string') return null;
    try {
      // wrap in return to allow expressions like "x*x" or "Math.sin(x)"
      // keep it simple and safe: no globals injection here, caller should ensure safety
      // eslint-disable-next-line no-new-func
      const f = new Function('x', `return (${evalExpr});`);
      return f;
    } catch (e) {
      console.warn('makeFnFromEval failed for', evalExpr, e);
      return null;
    }
  };

  useEffect(() => {
    setFunctionsList(getListForLevel(level));
  }, [level, getListForLevel]);

  // fetch public functions from server and refresh local list
  const fetchAndRefresh = useCallback(async () => {
    setLoadingPublic(true);
    try {
      await fetchPublicFunctions();
      setFunctionsList(getListForLevel(level));
    } catch (e) {
      console.warn('fetchPublicFunctions error', e);
    } finally {
      setLoadingPublic(false);
    }
  }, [getListForLevel, level]);

  // initial fetch on mount so cached/public list is available
  useEffect(() => {
    fetchAndRefresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const unsubscribe = onClusterApiUrlChange(({ url }) => {
      if (url) fetchAndRefresh();
    });
    return unsubscribe;
  }, [fetchAndRefresh]);
  const handleOpenLanguagePicker = useCallback(() => {
    if (!SUPPORTED_LANGUAGES.length) return;
    setLanguagePickerVisible(true);
  }, []);
  const handleSelectLanguage = useCallback((code) => {
    setLanguage(code);
    setLanguagePickerVisible(false);
  }, [setLanguage]);
  const displayLanguage = language || 'ja';
  const languageDisplay = LANGUAGE_LABELS[displayLanguage] || displayLanguage.toUpperCase();
  const languageLabel = `Language: ${languageDisplay}`;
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
    "L = \\pi r^2",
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
    "\\oint_{\\partial D} f(z) \\;dz = 2\\pi i \\sum \\text{Res}[f,a_k]",
    "e^{i\\theta} = \\cos \\theta + i \\sin \\theta",
    "\\nabla \\times \\mathbf{E} = -\\frac{\\partial \\mathbf{B}}{\\partial t}",
    "d = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}",
  ];
  const seed = Math.floor(Math.random() * formulas.length);
  // generate 20 random decorative formula specs
  // grid-based non-overlapping placement: snap to a 6x6 grid and jitter a bit
  const gridRows = 6;
  const gridCols = 6;
  const cells = [];
  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) cells.push({ r, c });
  }
  // shuffle cells and pick first 20
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  const chosen = cells.slice(0, 30);
  const decorations = chosen.map(cell => {
    const f = formulas[Math.floor(Math.random() * formulas.length)];
    // compute central percent position for the cell and jitter within ±10%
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
      <Text style={styles.title}>{t('home.title')}</Text>
      <BackgroundMaths formulas={formulas} count={DECORATIONS_PER_LEVEL[level] || DEFAULT_DECOR_COUNT} gridRows={10} gridCols={10} />
      <View style={styles.languageRow}>
        <TouchableOpacity style={styles.languageButton} onPress={handleOpenLanguagePicker} activeOpacity={0.85}>
          <Text style={styles.languageText}>{languageLabel}</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.levelRow}>
        {[1,2,3].map(l => (
          <TouchableOpacity key={l} style={[styles.levelButton, level===l && styles.levelSelected]} onPress={() => setLevel(l)}>
            <Text style={[styles.levelText, level===l && styles.levelTextSelected]}>{t('home.levelButton', { level: l })}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.spacer} />
      <Text style={styles.bestText}>{best !== null ? t('home.bestTime', { time: Number(best).toFixed(2) }) : t('home.bestTimeFallback')}</Text>
      <TouchableOpacity style={styles.primaryButton} onPress={() => onStart(level)} activeOpacity={0.9}>
        <Text style={styles.primaryButtonText}>{t('home.start')}</Text>
      </TouchableOpacity>
      <TouchableOpacity style={[styles.primaryButton, { marginTop: 10 }]} onPress={() => onAddFunction ? onAddFunction() : null} activeOpacity={0.9}>
        <Text style={styles.primaryButtonText}>{t('home.draw')}</Text>
      </TouchableOpacity>
      <TouchableOpacity style={[styles.secondaryButton]} onPress={() => setShowFns(true)} activeOpacity={0.9}>
        <Text style={styles.secondaryButtonText}>{t('home.viewFunctions')}</Text>
      </TouchableOpacity>

      <Modal visible={showFns} animationType="slide" onRequestClose={() => setShowFns(false)}>
        <SafeAreaView style={styles.modalContainer}>
          <View style={[styles.modalHeader, Platform.OS === 'android' ? { paddingTop: 12 } : null]}>
            <TouchableOpacity style={styles.backButton} onPress={() => setShowFns(false)} hitSlop={{ top: 12, left: 12, right: 12, bottom: 12 }}>
              <Text style={styles.backText}>{t('common.back')}</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>{t('home.modalTitle', { level })}</Text>
            <View style={{ width: 56, alignItems: 'flex-end', justifyContent: 'center' }}>
              {loadingPublic ? (
                <ActivityIndicator size="small" color="#0b3d91" />
              ) : (
                <TouchableOpacity onPress={() => fetchAndRefresh()} style={{ padding: 6 }}>
                  <Text style={{ color: '#0b3d91', fontWeight: '700' }}>{t('common.refresh')}</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
          {/* Preview area */}
          <View style={{ height: 320, marginBottom: 8 }}>
            {previewEntry ? (
              <View style={{ flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center' }}>
                <Graph func={previewEntry.fn || ((x)=>NaN)} duration={3000} playing={previewPlaying} reset={false} key={previewEntry.expr || 'preview'} />
                <Text style={{ marginTop: 6, color: '#274472', fontWeight: '700' }}>{t('home.previewEquation', { expr: String(previewEntry.expr) })}</Text>
              </View>
            ) : (
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#999' }}>{t('home.previewHint')}</Text>
              </View>
            )}
          </View>

          <FlatList
            data={functionsList}
            keyExtractor={(item, idx) => item.expr ? `${item.expr}-${idx}` : `fn-${idx}`}
            renderItem={({ item }) => (
              <TouchableOpacity onPress={() => {
                // if item already has a callable fn, use it; otherwise try to build from evalExpr
                let fn = item.fn;
                if (!fn && item.evalExpr) fn = makeFnFromEval(item.evalExpr);
                setPreviewEntry({ ...item, fn: fn || ((x) => NaN) });
                setPreviewPlaying(true);
              }}>
                <View style={styles.fnRow}>
                  <MathView latex={item.expr || ''} style={{ width: '100%' }} />
                </View>
              </TouchableOpacity>
            )}
          />
          <TouchableOpacity style={[styles.primaryButton, { marginTop: 16 }]} onPress={() => setShowFns(false)}>
            <Text style={styles.primaryButtonText}>{t('common.close')}</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </Modal>
      <Modal
        visible={languagePickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLanguagePickerVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setLanguagePickerVisible(false)}>
          <View style={styles.languageModalOverlay}>
            <TouchableWithoutFeedback onPress={() => {}}>
              <View style={styles.languageModal}>
                <Text style={styles.languageModalTitle}>{t('home.languagePickerTitle')}</Text>
                {SUPPORTED_LANGUAGES.map((code) => {
                  const label = LANGUAGE_LABELS[code] || code.toUpperCase();
                  const selected = code === displayLanguage;
                  return (
                    <TouchableOpacity
                      key={code}
                      style={[styles.languageOption, selected && styles.languageOptionActive]}
                      onPress={() => handleSelectLanguage(code)}
                      activeOpacity={0.85}
                    >
                      <Text style={[styles.languageOptionText, selected && styles.languageOptionTextActive]}>{label}</Text>
                    </TouchableOpacity>
                  );
                })}
                <TouchableOpacity style={styles.languageCancelButton} onPress={() => setLanguagePickerVisible(false)} activeOpacity={0.85}>
                  <Text style={styles.languageCancelText}>{t('common.cancel')}</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
}



const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#f3f6fb' },
  bgLayer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  bgItem: { position: 'absolute', justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 40, textAlign: 'center', fontWeight: '900', marginBottom: 50, color: '#0b3d91' },
  spacer: { height: 40 },
  levelRow: { flexDirection: 'row', marginTop: 18 },
  levelButton: { paddingVertical: 10, paddingHorizontal: 24, borderRadius: 999, borderWidth: 1, marginHorizontal: 10, backgroundColor: '#ffffff', borderColor: '#dfeaf8' },
  levelSelected: { backgroundColor: '#0b3d91', borderColor: '#08306b' },
  levelText: { fontSize: 16, fontWeight: '700', color: '#274472' },
  levelTextSelected: { color: '#fff', fontWeight: '900' },
  primaryButton: { backgroundColor: '#0b3d91', paddingVertical: 14, paddingHorizontal: 28, borderRadius: 12, marginTop: 8, width: 220 },
  primaryButtonText: { color: '#fff', fontSize: 18, fontWeight: '700', textAlign: 'center' },
  secondaryButton: { marginTop: 10, paddingVertical: 10, paddingHorizontal: 18, borderRadius: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: '#dfeaf8' },
  secondaryButtonText: { color: '#274472', fontWeight: '700' },
  modalContainer: { flex: 1, padding: 20, paddingTop: 8, backgroundColor: '#fff' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  backButton: { padding: 6 },
  backText: { color: '#0b3d91', fontSize: 16, fontWeight: '700' },
  modalTitle: { fontSize: 20, fontWeight: '800', textAlign: 'center', flex: 1 },
  languageRow: { width: '100%', alignItems: 'flex-end', marginBottom: 12 },
  languageButton: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 12, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#dfeaf8' },
  languageText: { color: '#0b3d91', fontWeight: '700' },
  languageModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.25)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  languageModal: { width: '80%', maxWidth: 320, backgroundColor: '#fff', borderRadius: 16, paddingVertical: 20, paddingHorizontal: 18, shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.18, shadowRadius: 12, elevation: 8 },
  languageModalTitle: { fontSize: 18, fontWeight: '800', color: '#0b3d91', textAlign: 'center', marginBottom: 10 },
  languageOption: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: '#dfeaf8', marginVertical: 4, backgroundColor: '#fff' },
  languageOptionActive: { backgroundColor: '#0b3d91', borderColor: '#08306b' },
  languageOptionText: { textAlign: 'center', fontWeight: '700', color: '#0b3d91' },
  languageOptionTextActive: { color: '#fff' },
  languageCancelButton: { marginTop: 12, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: '#dfeaf8', backgroundColor: '#f5f8ff' },
  languageCancelText: { textAlign: 'center', fontWeight: '700', color: '#274472' },
  fnRow: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', paddingHorizontal: 30 },
  fnRowText: { fontSize: 16, color: '#222' }
});
