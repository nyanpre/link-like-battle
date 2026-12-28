// src/components/screens/Home.tsx
import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BookOpen,
  Bot,
  ChevronRight,
  Globe,
  LogOut,
  Moon,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { logoutFromGame } from '../../utils/firebase';
import { HowToPlayModal } from '../ui/HowToPlayModal';
import { useTheme } from '../../context/ThemeContext';
import { useFeedback } from '../../context/FeedbackContext';
import type { GameMode, ScreenName } from '../../types';

interface HomeProps {
  playerName: string;
  setPlayerName: (name: string) => void;
  setGameMode: (mode: GameMode) => void;
  setScreen: (screen: ScreenName) => void;
  user: User;
}

export const Home: React.FC<HomeProps> = ({
  playerName,
  setPlayerName,
  setGameMode,
  setScreen,
  user,
}) => {
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { confirm } = useFeedback();

  const handleLogoutClick = async () => {
    const accepted = await confirm({
      title: 'アカウント切替 / ログアウト',
      message: user?.isAnonymous
        ? 'ログイン画面に戻りますか？\n※ゲストで保存したデッキデータには戻れなくなります。'
        : 'ログアウトしてログイン画面に戻りますか？',
      confirmLabel: 'ログアウトする',
      cancelLabel: 'キャンセル',
      destructive: user?.isAnonymous,
    });
    if (accepted) {
      await logoutFromGame();
    }
  };

  return (
    <div className="screen-shell">
      <HowToPlayModal isOpen={showHowToPlay} onClose={() => setShowHowToPlay(false)} />

      <header className="screen-topbar">
        <div className="user-pill">
          <UserIcon size={15} aria-hidden="true" />
          <span>{user?.isAnonymous ? 'ゲストとしてプレイ中' : user?.email || 'ログイン済み'}</span>
        </div>

        <div className="screen-topbar-group">
          <button
            type="button"
            className="btn btn-outline btn-icon"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'ライトモードへ切替' : 'ダークステージモードへ切替'}
            title={theme === 'dark' ? 'ライトモードへ切替' : 'ダークステージモードへ切替'}
          >
            {theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
          </button>

          <button type="button" className="btn btn-outline btn-sm btn-pill" onClick={handleLogoutClick}>
            <LogOut size={15} aria-hidden="true" />
            <span>アカウント切替</span>
          </button>
        </div>
      </header>

      <main className="home-main">
        <div className="home-bento">
          {/* Hero & Player Name Card */}
          <section className="bento-hero" aria-label="タイトルとプレイヤー設定">
            <div className="title-wordmark">
              <div className="title-row-top">
                <span className="title-link">Link!</span>
                <span className="title-like">Like!</span>
              </div>
              <div className="title-battle">Battle!</div>
              <p className="title-subtitle">究極のスクールアイドル楽曲カードバトル</p>
            </div>

            <div className="home-name-box">
              <label htmlFor="player-name-input" className="form-label">
                プレイヤー名
              </label>
              <input
                id="player-name-input"
                className="form-input"
                maxLength={6}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="最大6文字（未入力は YOU）"
              />
              <div className="home-name-hint">
                <span>バトル画面・対戦ロビーで表示されます</span>
                <span className="tabular-nums">{playerName.length} / 6</span>
              </div>
            </div>
          </section>

          {/* Action Bento Tiles */}
          <section className="bento-actions" aria-label="ゲームモード選択">
            <button
              type="button"
              className="mode-tile mode-tile-cpu"
              onClick={() => {
                setGameMode('cpu');
                setScreen('deckBuilder');
              }}
            >
              <div className="mode-tile-body">
                <span className="mode-tile-title">CPU戦で遊ぶ</span>
                <span className="mode-tile-desc">デッキを組んで「寮母さん」と対戦</span>
              </div>
              <Bot size={28} className="mode-tile-icon" aria-hidden="true" />
            </button>

            <button
              type="button"
              className="mode-tile mode-tile-online"
              onClick={() => {
                setGameMode('online');
                setScreen('deckBuilder');
              }}
            >
              <div className="mode-tile-body">
                <span className="mode-tile-title">通信対戦で遊ぶ</span>
                <span className="mode-tile-desc">ルーム作成・参加でリアルタイム対戦</span>
              </div>
              <Globe size={28} className="mode-tile-icon" aria-hidden="true" />
            </button>

            <button
              type="button"
              className="mode-tile mode-tile-guide"
              onClick={() => setShowHowToPlay(true)}
            >
              <div className="mode-tile-body">
                <span className="mode-tile-title">遊び方・ルールガイド</span>
                <span className="mode-tile-desc">ユニット特長・ボルテージ・トリガー解説</span>
              </div>
              <span className="screen-topbar-group">
                <BookOpen size={18} aria-hidden="true" />
                <ChevronRight size={18} aria-hidden="true" />
              </span>
            </button>
          </section>
        </div>
      </main>
    </div>
  );
};