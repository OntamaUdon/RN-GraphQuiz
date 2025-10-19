import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { WebView } from 'react-native-webview';

// Simple KaTeX renderer that loads KaTeX from CDN.
// Web: injects KaTeX script and uses renderToString into a div.
// Native: uses a small WebView that loads KaTeX from CDN and renders the expression.
export default function MathView({ latex, style, displayMode = false }) {
  const text = String(latex || '');
  const webContainerRef = useRef(null);

  // CDN resources for KaTeX
  const CDN_KATEX_CSS = 'https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.css';
  const CDN_KATEX_JS = 'https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.js';

  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;

    let cancelled = false;

    // Load a CSS file dynamically into document.head if not already present
    function loadCss(href) {
      return new Promise((resolve) => {
        if (document.querySelector(`link[href="${href}"]`)) return resolve(true);
        const l = document.createElement('link');
        l.rel = 'stylesheet';
        l.href = href;
        l.onload = () => resolve(true);
        l.onerror = () => resolve(false);
        document.head.appendChild(l);
      });
    }

    // Load a script tag dynamically into document.head if not already present
    function loadScript(src) {
      return new Promise((resolve) => {
        if (document.querySelector(`script[src="${src}"]`)) return resolve(true);
        const s = document.createElement('script');
        s.src = src;
        s.async = true;
        s.onload = () => resolve(true);
        s.onerror = () => resolve(false);
        document.head.appendChild(s);
      });
    }

    const renderMath = () => {
      const node = webContainerRef.current;
      if (!node) return;
      try {
        if (window.katex && window.katex.renderToString) {
          node.innerHTML = window.katex.renderToString(text, { throwOnError: false, displayMode });
        } else {
          node.textContent = text;
        }
      } catch (e) {
        node.textContent = text;
      }
    };

    // ensure placeholder text is visible until KaTeX loads
    const node = webContainerRef.current;
    if (node) node.textContent = text;

    (async () => {
      await loadCss(CDN_KATEX_CSS);
      await loadScript(CDN_KATEX_JS);
      if (cancelled) return;
      renderMath();
    })();

    return () => {
      cancelled = true;
    };
  }, [text]);

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.container, style]}>
        <div ref={webContainerRef} style={{ width: '100%' }} />
      </View>
    );
  }

  // For native, use a compact WebView that loads KaTeX from CDN and renders the
  // expression into the #k div. If katex throws, fall back to rendering the
  // plain text content.
  const html = `<!doctype html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width,initial-scale=1"/>
        <link rel="stylesheet" href="${CDN_KATEX_CSS}">
        <style>body{margin:0;padding:0;background:transparent;color:#111;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial;font-size:16px}</style>
      </head>
      <body>
        <div id="k">${text}</div>
        <script src="${CDN_KATEX_JS}"></script>
        <script>
          try{
            var k=document.getElementById('k');
            k.innerHTML = katex.renderToString(${JSON.stringify(text)}, {throwOnError:false, displayMode: ${JSON.stringify(displayMode)}});
          }catch(e){
            document.body.textContent = ${JSON.stringify(text)};
          }
        </script>
      </body>
    </html>`;

  return (
    <View style={[styles.container, style]}>
      <WebView
        originWhitelist={["*"]}
        source={{ html }}
        scrollEnabled={false}
        style={{ backgroundColor: 'transparent' }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ container: { width: '100%', height: 34, justifyContent: 'center' } });
