# ASTREA 館 — 演出ガイド（v4）

占いの館 `/hall` 向けの VFX・モーション・場面転換・ADV 文字・オーディオの用語と、**品よく控えめ**にするための設計基準です。

## 1. 光・空気感（VFX）

| 要素 | モジュール | 内容 |
|------|------------|------|
| 星屑 | `HallAtmosphere.tsx` | 十数個の淡い光点（CSS アニメ） |
| ビネット | 同上 | 四隅の暗がり（`box-shadow inset`） |
| 提灯揺らぎ | 同上 | 低振幅のフリッカー |
| パララックス | 同上 | ポインタ追従・数 px の視差 |
| カードのブルーム | `globals.css` | `drop-shadow` を弱く |

**OFF 条件**: ヘッダー付近の「演出控えめ ON」、`prefers-reduced-motion: reduce`、または `HallAtmosphere` の `active={false}`。

## 2. モーション（Juice）

| 要素 | 場所 | 基準 |
|------|------|------|
| 立ち絵呼吸 | `hall-motion` / `AvatarStage` | `scale` 約 1.015 |
| タロットフリップ | `HallTarotPick` | 3D めくり、表は `public/images/tarot/deck/*.webp` |
| 逆位置 | 同上 | `rotate-180` で上下反転のみ |
| 卓上ハイライト | `HallTarotTray` | 会話ターン・カード名に応じた淡い金色 |
| 押し込み | ボタン | `active:scale-[0.98]` |

## 3. 場面転換・カメラ

| 遷移 | モジュール | 演出 |
|------|------------|------|
| タイトル → 廊下 | `CurtainTransition.tsx` | 紫カーテンワイプ＋クロスフェード |
| 廊下 → 個室 | 同上 | 入室時 `hall-booth-enter` の緩いズーム |
| 会話中の奥 | CSS | テキスト枠に弱い `backdrop-blur` |

## 4. 文字・会話（ADV）

| 要素 | モジュール | 仕様 |
|------|------------|------|
| タイプライター | `TypewriterDialogue.tsx` | 最新の占い師行のみ。クリック／タップで全文表示 |
| ZETA 風分離 | `hall-script-parser` + `HallAdvMessage` | `*…*` はト書き（薄・斜体） |
| 金色ハイライト | `hall-adv-highlight.tsx` | 大アルカナ名・持ち帰り系キーワード |

過去ログは即時全文表示（タイプライターなし）。

## 5. オーディオ

### BGM（`public/audio/bgm/`）

| ファイル | 割当 |
|----------|------|
| `00-hall-corridor.mp3` | タイトル後の廊下・入口 |
| `01-astrea-starlight.mp3` | 静｜アストレア |
| `02-shinjuku-mother.mp3` | 動｜新宿の母 |
| `03-wizard-study.mp3` | 導｜ミチ |
| `04-midnight-tarot-palm.mp3` | 陽・手相 |

実装: `src/lib/hall/audioEngine.ts` — 廊下⇔ブースはクロスフェード（既定音量 0.32 前後）。

### SFX（`public/audio/sfx/`）

| パス | 用途 |
|------|------|
| `sfx-card-shuffle.mp3` | タロット初回めくり前 |
| `sfx-card-flip.mp3` | カード 1 枚めくり |
| `sfx-curtain-open.mp3` | カーテン転換 |
| `sfx-crystal-chime.mp3` | 鑑定開始・5 往復完了 |
| `sfx-night-ambience.mp3` | 環境ループ（ごく弱め） |

ファイル欠損時は **例外を出さずスキップ**（`play()` の失敗は握りつぶし）。

### トグル仕様（`HallExperienceControls.tsx`）

- **音楽 OFF/ON**: `localStorage` キー `astrea-hall-audio-muted`。OFF 時 BGM・SFX・環境音は無音。
- **演出控えめ OFF/ON**: キー `astrea-hall-effects-reduced`。パーティクル・タイプライター・カーテンを簡略化し、`hall-motion` を抑制。
- **TTS ダッキング**: 読み上げ中 BGM 音量を約 30% に下げ、終了後に戻す。

### ユーザー操作と再生解禁

Web Audio ポリシーに合わせ、**「館に入る」（タイトル）** または **鑑定開始** で `audioEngine.unlock()` を呼びます。`?debug=1` / `?skipTitle=1` はタイトルを飛ばしますが、鑑定開始まで BGM は解禁されない場合があります。

## 関連テスト

- `src/lib/tarot-art.test.ts` — 22 枚デッキパス
- `src/lib/hall/hall-audio-constants.test.ts` — BGM/SFX パスと音量式
- `src/lib/hall/typewriter.test.ts` — タイプライター条件