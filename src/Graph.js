import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, Easing, StyleSheet, Dimensions } from 'react-native';
import Svg, { Path, Rect, Line, Text as SvgText } from 'react-native-svg';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// props:
// - func: (x:number)=>number  domain is [0,1]
// - duration: total time to reveal from left to right (ms)
// - playing: boolean
// - onStop: callback when user presses stop (optional)
// - height: height of the SVG area
export default function Graph({ func, duration = 5000, playing = true, onStop = () => {}, height = 200, xMin = -7, xMax = 7, yMin = -7, yMax = 7, reset = false }) {
  const progress = useRef(new Animated.Value(0)).current; // 0..1
  const [stopped, setStopped] = useState(!playing);

  useEffect(() => {
    if (playing && !stopped) {
      // find first valid t where func returns a finite y and not wildly divergent
      const divergenceLimitLocal = Math.max((yMax - yMin) * 5, 1);
      const STEPS_LOCAL = 400;
      let startT = 0;
      for (let i = 0; i <= STEPS_LOCAL; i++) {
        const t = i / STEPS_LOCAL;
        const realX = xMin + t * (xMax - xMin);
        const y = func(realX);
        if (Number.isFinite(y) && Math.abs(y) <= divergenceLimitLocal) {
          startT = t;
          break;
        }
      }
      // set initial visible progress to startT so reveal begins at first valid x
      progress.setValue(startT);
      const adjDuration = Math.max(1, Math.floor(duration * (1 - startT)));
      Animated.timing(progress, {
        toValue: 1,
        duration: adjDuration,
        easing: Easing.linear,
        useNativeDriver: false,
      }).start(({ finished }) => {
        if (finished) setStopped(true);
      });
    }
  }, [playing, stopped]);

  useEffect(() => {
    if (!playing) {
      progress.stopAnimation();
      setStopped(true);
    } else {
      // restart
      // compute first valid t and start from there
      const divergenceLimitLocal = Math.max((yMax - yMin) * 5, 1);
      let startT = 0;
      for (let i = 0; i <= STEPS; i++) {
        const t = i / STEPS;
        const realX = xMin + t * (xMax - xMin);
        const y = func(realX);
        if (Number.isFinite(y) && Math.abs(y) <= divergenceLimitLocal) { startT = t; break; }
      }
      progress.setValue(startT);
      setStopped(false);
      const adjDuration = Math.max(1, Math.floor(duration * (1 - startT)));
      Animated.timing(progress, {
        toValue: 1,
        duration: adjDuration,
        easing: Easing.linear,
        useNativeDriver: false,
      }).start(({ finished }) => {
        if (finished) setStopped(true);
      });
    }
  }, [playing]);

  // When parent requests reset, clear progress so nothing is drawn
  useEffect(() => {
    if (reset) {
      progress.setValue(0);
      setStopped(true);
    }
  }, [reset]);

  const points = [];
  const STEPS = 400;
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS; // 0..1 parameter
    const realX = xMin + t * (xMax - xMin);
    const y = func(realX);
    points.push({ t, x: realX, y });
  }

  // use provided yMin/yMax for scaling
  const minY = yMin;
  const maxY = yMax;
  const rangeY = maxY - minY || 1;
  const divergenceLimit = Math.max((yMax - yMin) * 5, 1); // simple guard to stop runaway values

  const path = (visibleX) => {
    const margin = 50;
    const left = margin;
    const right = SCREEN_WIDTH - margin;
    const squareSize = right - left; // use full available width for square
    const PADDING_TOP = 10;
    const PADDING_BOTTOM = 10;
    const svgHeight = squareSize + PADDING_TOP + PADDING_BOTTOM;
    const plotLeft = left;
    const plotTop = PADDING_TOP;
    let d = '';
    let started = false; // whether current subpath has started
    for (let i = 0; i <= STEPS; i++) {
      const p = points[i];
      if (p.t > visibleX) break; // only draw up to visibleX
      // treat non-finite or divergent values as gaps (don't break entirely)
      if (!Number.isFinite(p.y) || Math.abs(p.y) > divergenceLimit) {
        started = false; // end current subpath
        continue;
      }
      const px = plotLeft + p.t * squareSize;
      const py = plotTop + (1 - (p.y - minY) / rangeY) * squareSize;
      if (!started) {
        // start a new subpath
        d += `M ${px} ${py}`;
        started = true;
      } else {
        d += ` L ${px} ${py}`;
      }
    }
    return d;
  };

  const [visible, setVisible] = useState(0);

  useEffect(() => {
    const id = progress.addListener(({ value }) => setVisible(value));
    return () => progress.removeListener(id);
  }, [progress]);

  // plotting geometry (use full width for square)
  const margin = 50;
  const left = margin;
  const right = SCREEN_WIDTH - margin;
  const squareSize = right - left; // full width
  const PADDING_TOP = 10;
  const PADDING_BOTTOM = 10;
  const svgHeight = squareSize + PADDING_TOP + PADDING_BOTTOM;
  const plotLeft = left;
  const plotTop = PADDING_TOP;
  const plotRight = plotLeft + squareSize;
  const plotBottom = plotTop + squareSize;
  const xAxisValue = (xMin <= 0 && 0 <= xMax) ? 0 : (xMin + xMax) / 2;
  const yAxisValue = (yMin <= 0 && 0 <= yMax) ? 0 : (yMin + yMax) / 2;
  const xToPx = (x) => plotLeft + ((x - xMin) / (xMax - xMin)) * squareSize;
  const yToPy = (y) => plotTop + (1 - (y - yMin) / (yMax - yMin)) * squareSize;
  const vAxisX = xToPx(xAxisValue);
  const hAxisY = yToPy(yAxisValue);

  return (
    <View style={{ width: '100%', alignItems: 'center' }}>
      <Svg width={SCREEN_WIDTH} height={svgHeight}>
        <Rect x={0} y={0} width={SCREEN_WIDTH} height={svgHeight} fill="#fff" />

        {/* border */}
        <Rect x={plotLeft} y={plotTop} width={squareSize} height={squareSize} fill="none" stroke="#222" strokeWidth={1} />

        {/* grid lines every 2 units */}
        {(() => {
          const lines = [];
          // x grid (vertical lines) at multiples of 2 between xMin and xMax
          const startX = Math.ceil(xMin / 2) * 2;
          for (let x = startX; x <= xMax; x += 2) {
            const px = xToPx(x);
            const isCenter = Math.abs(x) < 1e-6;
            lines.push(
              <Line key={`gx-${x}`} x1={px} y1={plotTop} x2={px} y2={plotBottom} stroke={isCenter ? '#333' : '#e6e6e6'} strokeWidth={isCenter ? 1.5 : 1} />
            );
          }
          // y grid (horizontal lines) at multiples of 2 between yMin and yMax
          const startY = Math.ceil(yMin / 2) * 2;
          for (let y = startY; y <= yMax; y += 2) {
            const py = yToPy(y);
            const isCenter = Math.abs(y) < 1e-6;
            lines.push(
              <Line key={`gy-${y}`} x1={plotLeft} y1={py} x2={plotRight} y2={py} stroke={isCenter ? '#333' : '#e6e6e6'} strokeWidth={isCenter ? 1.5 : 1} />
            );
          }
          return lines;
        })()}

        {/* vertical axis (emphasized) */}
        <Line x1={vAxisX} y1={plotTop} x2={vAxisX} y2={plotBottom} stroke="#333" strokeWidth={1.8} />
        {/* horizontal axis (emphasized) */}
        <Line x1={plotLeft} y1={hAxisY} x2={plotRight} y2={hAxisY} stroke="#333" strokeWidth={1.8} />

        {/* ticks and labels at 2-unit multiples (show 0,2,4,6 etc) */}
        {(() => {
          const ticks = [];
          const startX = Math.ceil(xMin / 2) * 2;
          for (let x = startX; x <= xMax; x += 2) {
            const px = xToPx(x);
            const isCenter = Math.abs(x) < 1e-6;
            ticks.push(
              <React.Fragment key={`xt-${x}`}>
                <Line x1={px} y1={hAxisY - 6} x2={px} y2={hAxisY + 6} stroke={isCenter ? '#333' : '#666'} strokeWidth={1} />
                <SvgText x={px} y={hAxisY + 18} fontSize={12} fill="#222" textAnchor="middle">{x}</SvgText>
              </React.Fragment>
            );
          }
          const startY = Math.ceil(yMin / 2) * 2;
          for (let y = startY; y <= yMax; y += 2) {
            const py = yToPy(y);
            const isCenter = Math.abs(y) < 1e-6;
            ticks.push(
              <React.Fragment key={`yt-${y}`}>
                <Line x1={vAxisX - 6} y1={py} x2={vAxisX + 6} y2={py} stroke={isCenter ? '#333' : '#666'} strokeWidth={1} />
                <SvgText x={vAxisX - 10} y={py + 4} fontSize={12} fill="#222" textAnchor="end">{y}</SvgText>
              </React.Fragment>
            );
          }
          return ticks;
        })()}

        {/* (edge ticks removed) ticks are rendered along central axes above */}

        {/* Only render the path when not resetting and some progress has been made to avoid one-frame flashes */}
        {(!reset && visible > 0.001) && (
          <Path d={path(visible)} stroke="#0a84ff" strokeWidth={2} fill="none" />
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({});
