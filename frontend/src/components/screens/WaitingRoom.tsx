// src/components/screens/WaitingRoom.tsx
import React from 'react';
import { ArrowLeft, CheckCircle2, Copy, Play } from 'lucide-react';
import { setClientReady, type RoomData } from '../../utils/firebase';
import { useFeedback } from '../../context/FeedbackContext';

interface WaitingRoomProps {
  isHost: boolean;
  playerName: string;
  roomData: RoomData | null;
  roomId: string;
  handleHostStartGame: () => void;
  onLeaveRoom: () => void;
}

export const WaitingRoom: React.FC<WaitingRoomProps> = ({
  isHost,
  playerName,
  roomData,
  roomId,
  handleHostStartGame,
  onLeaveRoom,
}) => {
  const { showToast, confirm } = useFeedback();

  const handleCopyRoomId = async () => {
    try {
      await navigator.clipboard.writeText(roomId);
      showToast(`ルームID「${roomId}」をコピーしました。`, 'success');
    } catch {
      showToast(`ルームID: ${roomId}`, 'info');
    }
  };

  const handleLeaveClick = async () => {
    const accepted = await confirm({
      title: isHost ? 'ルームを解散しますか？' : '待機室から退出しますか？',
      message: isHost
        ? 'ロビーに戻ると現在の対戦ルームは解散されます。'
        : 'ロビーに戻ります。よろしいですか？',
      confirmLabel: isHost ? '解散して戻る' : '退出する',
      destructive: isHost,
    });
    if (accepted) {
      onLeaveRoom();
    }
  };

  const handleReady = async () => {
    try {
      await setClientReady(roomId);
      showToast('準備完了をホストに通知しました。', 'success');
    } catch (error: any) {
      showToast(error?.message || '通信エラーが発生しました。', 'error');
    }
  };

  return (
    <div className="screen-shell">
      <div className="screen-topbar">
        <button type="button" className="btn btn-outline btn-sm" onClick={handleLeaveClick}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>{isHost ? 'ルームを解散' : 'ロビーへ戻る'}</span>
        </button>
        <div />
      </div>

      <main className="center-card-stage">
        <section className="waiting-panel" aria-labelledby="waiting-room-title">
          <h1 id="waiting-room-title" className="lobby-title">
            {isHost ? 'あなたの対戦ルーム' : '通信待機室'}
          </h1>

          {roomId && (
            <button
              type="button"
              className="room-code-chip"
              onClick={handleCopyRoomId}
              title="クリックしてルームIDをコピー"
            >
              <span>ROOM ID: {roomId}</span>
              <Copy size={14} aria-hidden="true" />
            </button>
          )}

          <div className="waiting-matchup">
            <div className="waiting-player-name">
              {isHost ? playerName || 'YOU' : roomData?.hostName || 'ホスト'}
            </div>
            <span className="waiting-vs">VS</span>
            <div className="waiting-player-name">
              {isHost ? roomData?.clientName || '待機中...' : playerName || 'YOU'}
            </div>
          </div>

          <div>
            {isHost ? (
              roomData?.status === 'ready' ? (
                <div className="border-beam-wrap" style={{ borderRadius: 'var(--radius-3)' }}>
                  <button type="button" className="btn btn-primary btn-lg" onClick={handleHostStartGame}>
                    <Play size={18} aria-hidden="true" />
                    <span>バトル開始</span>
                  </button>
                </div>
              ) : (
                <p className="waiting-status-note">対戦相手の参加・準備完了を待っています...</p>
              )
            ) : roomData?.status === 'waiting' ? (
              <button type="button" className="btn btn-success btn-lg" onClick={handleReady}>
                <CheckCircle2 size={18} aria-hidden="true" />
                <span>準備OK</span>
              </button>
            ) : (
              <p className="waiting-status-note">ホストのバトル開始を待っています...</p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};