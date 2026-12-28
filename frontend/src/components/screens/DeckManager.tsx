// src/components/screens/DeckManager.tsx
import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Check, FolderOpen, Pencil, Save, X } from 'lucide-react';
import { saveDecksToDB, loadDecksFromDB } from '../../utils/firebase';
import { useFeedback } from '../../context/FeedbackContext';
import { sanitizeText } from '../../utils/security';
import type { SavedDeck } from '../../types';

interface DeckManagerProps {
  user: User;
  deckList: Record<string, number>;
  setDeckList: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  selectedUnit: string | null;
  setSelectedUnit: React.Dispatch<React.SetStateAction<string | null>>;
  currentDeckName: string;
  setCurrentDeckName: React.Dispatch<React.SetStateAction<string>>;
}

export const DeckManager: React.FC<DeckManagerProps> = ({
  user,
  deckList,
  setDeckList,
  selectedUnit,
  setSelectedUnit,
  currentDeckName,
  setCurrentDeckName,
}) => {
  const { showToast, confirm } = useFeedback();
  const [savedDecks, setSavedDecks] = useState<(SavedDeck | null)[]>([
    null,
    null,
    null,
    null,
    null,
  ]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState<'save' | 'list' | null>(null);

  const [editSlotIndex, setEditSlotIndex] = useState<number | null>(null);
  const [editDeckName, setEditDeckName] = useState('');

  useEffect(() => {
    if (!user?.uid) return;
    let active = true;
    loadDecksFromDB(user.uid)
      .then((decks) => {
        if (!active) return;
        const padded = [...decks];
        while (padded.length < 5) padded.push(null);
        setSavedDecks(padded.slice(0, 5));
      })
      .catch((err) => console.error('デッキ読込エラー:', err));
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!showModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowModal(null);
        setEditSlotIndex(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showModal]);

  const handleSaveToSlot = async (slotIndex: number) => {
    if (!selectedUnit || Object.keys(deckList).length === 0) {
      showToast('デッキが空か、ユニットが選択されていません。', 'error');
      return;
    }
    const newName = sanitizeText(currentDeckName, 15, `デッキ ${slotIndex + 1}`);
    const newDecks = [...savedDecks];
    newDecks[slotIndex] = { name: newName, unit: selectedUnit, deckList };

    setLoading(true);
    try {
      await saveDecksToDB(user.uid, newDecks);
      setSavedDecks(newDecks);
      setCurrentDeckName(newName);
      setShowModal(null);
      showToast(`スロット${slotIndex + 1}に「${newName}」を保存しました。`, 'success');
    } catch {
      showToast('デッキの保存に失敗しました。', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleLoad = async (slotIndex: number) => {
    const target = savedDecks[slotIndex];
    if (!target) return;
    const accepted = await confirm({
      title: '保存デッキを読み込みますか？',
      message: `「${target.name}」を読み込みます。\n現在の編集内容は上書きされます。`,
      confirmLabel: '読み込む',
    });
    if (accepted) {
      setSelectedUnit(target.unit);
      setDeckList(target.deckList);
      setCurrentDeckName(target.name);
      setShowModal(null);
      showToast(`「${target.name}」を読み込みました。`, 'success');
    }
  };

  const handleSaveEditName = async (slotIndex: number) => {
    const target = savedDecks[slotIndex];
    if (!target) return;

    const newName = sanitizeText(editDeckName, 15, `デッキ ${slotIndex + 1}`);
    const newDecks = [...savedDecks];
    newDecks[slotIndex] = { ...target, name: newName };

    setLoading(true);
    try {
      await saveDecksToDB(user.uid, newDecks);
      setSavedDecks(newDecks);
      setEditSlotIndex(null);
      if (currentDeckName === target.name) {
        setCurrentDeckName(newName);
      }
      showToast('デッキ名を変更しました。', 'success');
    } catch {
      showToast('名前の変更に失敗しました。', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className="btn btn-outline btn-sm"
        onClick={() => setShowModal('list')}
      >
        <FolderOpen size={14} aria-hidden="true" />
        <span>読込 / 編集</span>
      </button>
      <button
        type="button"
        className="btn btn-success btn-sm"
        onClick={() => setShowModal('save')}
      >
        <Save size={14} aria-hidden="true" />
        <span>保存</span>
      </button>

      {showModal && (
        <div
          className="dialog-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="deck-manager-title"
          onClick={() => {
            setShowModal(null);
            setEditSlotIndex(null);
          }}
        >
          <div className="dialog-panel" onClick={(e) => e.stopPropagation()}>
            <div className="dialog-header">
              <h2 id="deck-manager-title" className="dialog-title">
                {showModal === 'save' ? (
                  <>
                    <Save size={18} aria-hidden="true" />
                    <span>現在のデッキを保存（最大5枠）</span>
                  </>
                ) : (
                  <>
                    <FolderOpen size={18} aria-hidden="true" />
                    <span>保存済みデッキ一覧</span>
                  </>
                )}
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => {
                  setShowModal(null);
                  setEditSlotIndex(null);
                }}
                aria-label="閉じる"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="dialog-body">
              <div className="deck-slots-list">
                {savedDecks.map((deck, i) => (
                  <div key={i} className="deck-slot-item">
                    <div className="deck-slot-left">
                      <span className="deck-slot-index">{i + 1}</span>
                      {editSlotIndex === i ? (
                        <input
                          type="text"
                          className="form-input"
                          value={editDeckName}
                          onChange={(e) => setEditDeckName(e.target.value)}
                          maxLength={15}
                          autoFocus
                          style={{ padding: '4px 8px', fontSize: 'var(--text-sm)' }}
                        />
                      ) : (
                        <span className={`deck-slot-name ${deck ? '' : 'is-empty'}`}>
                          {deck ? `${deck.name}（${deck.unit}）` : '空きスロット'}
                        </span>
                      )}
                    </div>

                    <div className="deck-slot-actions">
                      {showModal === 'list' ? (
                        editSlotIndex === i ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-success btn-sm"
                              onClick={() => handleSaveEditName(i)}
                              disabled={loading}
                              aria-label="名前を確定"
                            >
                              <Check size={14} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setEditSlotIndex(null)}
                              disabled={loading}
                              aria-label="編集をキャンセル"
                            >
                              <X size={14} aria-hidden="true" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => {
                                setEditSlotIndex(i);
                                setEditDeckName(deck?.name || `デッキ ${i + 1}`);
                              }}
                              disabled={loading || !deck}
                            >
                              <Pencil size={13} aria-hidden="true" />
                              <span>名前</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-accent btn-sm"
                              onClick={() => handleLoad(i)}
                              disabled={loading || !deck}
                            >
                              読込
                            </button>
                          </>
                        )
                      ) : (
                        <button
                          type="button"
                          className="btn btn-success btn-sm"
                          onClick={() => handleSaveToSlot(i)}
                          disabled={loading}
                        >
                          {deck ? '上書き' : '保存'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="dialog-footer">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setShowModal(null);
                  setEditSlotIndex(null);
                }}
              >
                閉じる
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};