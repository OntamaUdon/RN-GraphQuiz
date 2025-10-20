# RN-GraphQuiz

シンプルなReact Native（Expo）クイズアプリ。
グラフが左から時間経過で表示され、早押しボタンで停止して4択から関数を当てます。

必要な依存:
- react-native-svg

Expoプロジェクトとして動作する想定です。開発環境でまだインストールしていない場合は:

PowerShellで:

```powershell
npm install
expo install react-native-svg
expo start
```

注意:
- `src/Graph.js` は `react-native-svg` を用いて波形を描画しています。
- ここでは簡易な関数セットを用意しています。関数や難易度拡張は `App.js` の `FUNCTIONS` を編集してください。
- 表示範囲はデフォルトで x∈[-7,7], y∈[-7,7] に固定しています（`src/Graph.js` の props で変更可）。

Offline KaTeX (オフライン数式レンダリング)

`MathView` コンポーネントは KaTeX を用いて LaTeX をレンダリングします。デフォルトでは CDN を参照しますが、オフラインでの利用や信頼性向上のために KaTeX の必要ファイルをローカルにダウンロードして使うことができます。

1) KaTeX のローカル資産をダウンロード（プロジェクトルートで一度だけ実行）:

```powershell
node scripts/download_katex.js
```

2) スクリプトは `assets/katex/` に以下のファイルを保存します:
- katex.min.css
- katex.min.js
- auto-render.min.js

3) `MathView` はまず `assets/katex/` のファイルを読み込み、存在しなければ CDN にフォールバックします。Expo の開発サーバー下では WebView が `/assets/...` を参照できるため、ダウンロード後はオフラインでも数式が表示されます。

注意点:
- この方法は開発・テスト用途に適しています。アプリをストア向けにビルドする際は、KaTeX の資産をビルド時にバンドルする別の手法（inline化やネイティブバンドル）を検討してください。
- スクリプトは Node.js を要求します。

