import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

// Renders many decorative formulas inside a single WebView using KaTeX.
// props:
// - formulas: array of latex strings
// - count: number of decorations (default 30)
// - gridRows/gridCols: grid for non-overlap (default 6x6)
export default function BackgroundMaths({ formulas = [], count = 30, gridRows = 6, gridCols = 6 }) {
  const decorations = useMemo(() => {
    const cells = [];
    for (let r = 0; r < gridRows; r++) for (let c = 0; c < gridCols; c++) cells.push({ r, c });
    // shuffle
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }
    const chosen = cells.slice(0, Math.min(count, cells.length));
    return chosen.map(cell => {
      const f = formulas[Math.floor(Math.random() * formulas.length)];
      const cellW = 100 / gridCols;
      const cellH = 100 / gridRows;
      const left = (cell.c + 0.5) * cellW + (Math.random() * 20 - 10);
      const top = (cell.r + 0.5) * cellH + (Math.random() * 20 - 10);
  const scale = 0.9 + Math.random() * 0.6;
  // make decorations slightly more visible: increase base opacity and spread
  const opacity = 0.08 + Math.random() * 0.2;
      const size = 70 + Math.floor(Math.random() * 120);
      return { f, left, top, scale, opacity, size };
    });
  }, [formulas, count, gridRows, gridCols]);

  const html = useMemo(() => {
    const decJson = JSON.stringify(decorations);
    // build HTML that loads KaTeX and renders each formula into absolutely positioned divs
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"/>` +
      `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.css">` +
      `<style>html,body{height:100%;margin:0;background:transparent}#bg{position:relative;width:100%;height:100%;} .item{position:absolute;transform-origin:center center;pointer-events:none;color:#0b3d91}</style>` +
      `</head><body><div id="bg"></div><script src="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.js"></script><script>` +
      `const dec = ${decJson}; const bg = document.getElementById('bg'); dec.forEach((d,i)=>{const el = document.createElement('div'); el.className='item'; el.id='m'+i; el.style.left = d.left + '%'; el.style.top = d.top + '%'; el.style.opacity = d.opacity; el.style.transform = 'translate(-50%,-50%) scale('+d.scale+')'; el.style.width = d.size + 'px'; el.style.height = (d.size*0.4) + 'px'; try{katex.render(String(d.f), el, {displayMode:true,throwOnError:false});}catch(e){el.textContent = d.f;} bg.appendChild(el);});` +
      `</script></body></html>`;
  }, [decorations]);

  return (
    <View style={styles.container} pointerEvents="none">
      <WebView
        originWhitelist={["*"]}
        source={{ html }}
        scrollEnabled={false}
        style={styles.web}
        automaticallyAdjustContentInsets={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({ container: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, web: { backgroundColor: 'transparent' } });
