// src/components/screens/Lobby.tsx
import React from 'react';
import { ArrowLeft, LogIn, Plus, Radio } from 'lucide-react';
import type { RoomData } from '../../utils/firebase';
import type { ScreenName } from '../../types';

interface LobbyProps {
  roomsList: RoomData[];
  handleCreateRoom: () => void;
  handleJoinRoom: (id: string) => void;
  setScreen: (screen: ScreenName) => void;
}

export const Lobby: React.FC<LobbyProps> = ({
  roomsList,
  handleCreateRoom,
  handleJoinRoom,
  setScreen,
}) => (
  <div className="screen-shell">
    <div className="screen-topbar">
      <button type="button" className="btn btn-outline btn-sm" onClick={() => setScreen('deckBuilder')}>
        <ArrowLeft size={16} aria-hidden="true" />
        <span>デッキ作成に戻る</span>
      </button>
      <div />
    </div>

    <main className="center-card-stage">
      <section className="lobby-panel" aria-labelledby="lobby-title">
        <div className="lobby-header">
          <div>
            <h1 id="lobby-title" className="lobby-title">
              対戦ロビー
            </h1>
          </div>
          <button type="button" className="btn btn-primary" onClick={handleCreateRoom}>
            <Plus size={18} aria-hidden="true" />
            <span>部屋を作る</span>
          </button>
        </div>

        <div className="room-list-box" role="list" aria-label="待機中のルーム一覧">
          {roomsList.length === 0 ? (
            <div className="deck-empty-msg">
              <Radio size={24} style={{ marginBottom: '6px', opacity: 0.6 }} aria-hidden="true" />
              <div>現在、待機中の部屋はありません。「部屋を作る」から募集を開始できます。</div>
            </div>
          ) : (
            roomsList.map((room) => (
              <div key={room.id} className="room-row" role="listitem">
                <div className="room-row-info">
                  <span className="room-row-name">{room.roomName}</span>
                  <span className="room-row-id">ROOM ID: {room.id}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => room.id && handleJoinRoom(room.id)}
                >
                  <LogIn size={15} aria-hidden="true" />
                  <span>参加する</span>
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </main>
  </div>
);