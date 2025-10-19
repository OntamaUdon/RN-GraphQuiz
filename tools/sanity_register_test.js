const path = require('path');
const quiz = require('../src/quizUtils.js');

console.log('Loaded functions counts:', quiz.LEVEL1_FUNCTIONS.length, quiz.LEVEL2_FUNCTIONS.length);
const newFunc = { expr: 'x+1', fn: x => x + 1 };
const ok = quiz.registerFunction(newFunc, 1);
console.log('register ok?', ok);
console.log('After register counts:', quiz.LEVEL1_FUNCTIONS.length);
// sample the newly registered function (if possible)
try {
  const fentry = quiz.LEVEL1_FUNCTIONS.find(e => e.expr === 'x+1');
  console.log('found entry:', !!fentry, fentry && fentry.expr);
} catch (e) {
  console.error('sample error', e);
}
