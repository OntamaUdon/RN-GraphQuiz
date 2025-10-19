import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import MathView from './MathView';

export default function ChoiceButton({ idx, choice, disabled, onPress, variant }) {
  const letter = String.fromCharCode(65 + idx);
  const btnStyle = [styles.choiceButton];
  if (variant === 'correct') btnStyle.push(styles.correct);
  if (variant === 'incorrect') btnStyle.push(styles.incorrect);

  return (
    <TouchableOpacity style={btnStyle} onPress={onPress} disabled={disabled} activeOpacity={0.85}>
      <View style={styles.choiceInner}>
        <Text style={styles.choiceLetter}>{letter}</Text>
        <View style={styles.mathWrap}><MathView latex={choice.latex} style={styles.math} /></View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  choiceButton: {
    padding: 4,
    borderWidth: 1,
    borderColor: '#e6eef8',
    borderRadius: 10,
    marginVertical: 2,
    backgroundColor: '#ffffff',
    shadowColor: '#08306b',
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  choiceInner: { flexDirection: 'row', alignItems: 'center' },
  choiceLetter: { fontSize: 24, marginRight: 16, width: 28, textAlign: 'center', color: '#0b3d91', fontWeight: '900' },
  mathWrap: { flex: 1, backgroundColor: '#fbfdff', paddingVertical: 16, paddingHorizontal: 10, borderRadius: 6, borderWidth: 1, borderColor: '#e9f1fb' },
  math: { height: 24 },
  correct: { backgroundColor: '#eef9f6', borderColor: '#1b7a5a', borderWidth: 2 },
  incorrect: { backgroundColor: '#fff6f6', borderColor: '#b33a3a', borderWidth: 2 },
  default: { backgroundColor: '#fff', borderColor: '#e6eef8', borderWidth: 1 }
});
