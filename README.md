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

---

## Google Play 用署名 (キーストア) と EAS の準備

このリポジトリにはローカルで Java keystore (JKS) を生成する簡易 PowerShell スクリプト `scripts/generate_keystore.ps1` を用意しました。Windows で JDK がインストールされている環境で次のように実行してください:

```powershell
# プロジェクトルートで
.
scripts\generate_keystore.ps1 -KeystorePath "android/keystore.jks" -Alias "graphquiz" -StorePass "{storepass}" -KeyPass "{keypass}" -Dname "CN=Your Name, OU=Dev, O=Your Company, L=City, ST=State, C=JP"
```

注意: 実運用では `StorePass`/`KeyPass` は安全に保存してください（例: シークレットマネージャ、環境変数、EAS Secrets）。

EAS を使う場合の簡易手順:

1. EAS CLI をインストールしログインします。

```powershell
npm install -g eas-cli
eas login
```

2. ビルド用に EAS プロファイルを作成し、EAS に keystore をアップロードするか、EAS のマネージド署名を利用します。

```powershell
# keystore をアップロードする場合
eas credentials -p android --upload-keystore --path android/keystore.jks --alias graphquiz --keystore-password {storepass} --key-password {keypass}
```

3. プロダクションビルド

```powershell
eas build -p android --profile production
```

本手順で作成した keystore は Play Console の App Signing に使用できます。キーの保管・バックアップは厳重に行ってください。

### EAS 管理署名（簡単）

EAS に署名キー管理を任せる場合、プロセスはさらに簡単です。主要な手順:

1. EAS CLI をインストールしてログイン

```powershell
npm install -g eas-cli
eas login
```

2. EAS による署名管理の有効化は、`eas build` 実行時に対話で選べます。もしくは事前に credentials を管理することも可能です。

3. ビルド（production プロファイル）

```powershell
eas build -p android --profile production
```

4. （オプション）EAS secrets を使ってビルド時に必要な環境変数を安全に管理できます。例:

```powershell
eas secret:create --name GOOGLE_SERVICES_JSON
# 対話で値を入力
```

詳細は公式ドキュメント `https://docs.expo.dev/eas/` を参照してください。


