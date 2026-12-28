// frontend/src/components/ui/BGMController.tsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  Music,
  X,
  Volume2,
  VolumeX,
  SkipBack,
  SkipForward,
  Bell,
  BellOff,
  BookOpen,
  Shuffle,
} from 'lucide-react';
import { useBGM } from '../../context/BGMContext';
import { isValidYouTubeVideoId, sanitizeText } from '../../utils/security';
import {
  getSfxVolume,
  isSfxMuted,
  playSfx,
  setSfxMuted,
  setSfxVolume,
} from '../../utils/soundEffects';
import { HowToPlayModal } from './HowToPlayModal';
import type { YouTubeVideo } from '../../utils/youtube';

const API_URL = 'https://nyanpre-hasu-song-quiz-api.hf.space/api/songs';

function pickRandomVideo(vids: YouTubeVideo[], excludeVideoId?: string): YouTubeVideo {
  if (vids.length <= 1) return vids[0];
  const candidates = excludeVideoId ? vids.filter((v) => v.videoId !== excludeVideoId) : vids;
  const pool = candidates.length > 0 ? candidates : vids;
  return pool[Math.floor(Math.random() * pool.length)];
}

export const BGMController: React.FC = () => {
  const { isPlaying, setIsPlaying, currentVideo, setCurrentVideo, volume, setVolume } = useBGM();
  const [videos, setVideos] = useState<YouTubeVideo[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [sfxMutedState, setSfxMutedState] = useState<boolean>(() => isSfxMuted());
  const [sfxVolState, setSfxVolState] = useState<number>(() => getSfxVolume());

  const playerRef = useRef<any>(null);
  const videosRef = useRef<YouTubeVideo[]>([]);
  const currentVideoRef = useRef<YouTubeVideo | null>(null);
  const historyRef = useRef<YouTubeVideo[]>([]);

  useEffect(() => {
    videosRef.current = videos;
  }, [videos]);
  useEffect(() => {
    currentVideoRef.current = currentVideo;
  }, [currentVideo]);

  // 1. Fetch curated song list and pick a RANDOM initial song
  useEffect(() => {
    const controller = new AbortController();
    fetch(API_URL, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (!Array.isArray(data)) {
          setCurrentVideo({ videoId: '', title: 'プレイリスト読込失敗' });
          return;
        }
        const validated: YouTubeVideo[] = data
          .filter((item) => item && isValidYouTubeVideoId(item.videoId))
          .map((item) => ({
            videoId: item.videoId,
            title: sanitizeText(item.title, 120, 'Untitled'),
          }));

        if (validated.length > 0) {
          setVideos(validated);
          const randomFirst = pickRandomVideo(validated);
          setCurrentVideo(randomFirst);
        } else {
          setCurrentVideo({ videoId: '', title: 'プレイリストが空です' });
        }
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        console.error('BGM API Error:', err);
        setCurrentVideo({ videoId: '', title: 'BGMサーバー通信エラー' });
      });

    return () => controller.abort();
  }, [setCurrentVideo]);

  const loadAndPlay = useCallback(
    (target: YouTubeVideo) => {
      setCurrentVideo(target);
      if (playerRef.current && isValidYouTubeVideoId(target.videoId)) {
        playerRef.current.loadVideoById(target.videoId);
        playerRef.current.playVideo();
        setIsPlaying(true);
      }
    },
    [setCurrentVideo, setIsPlaying]
  );

  // Random next track (with history stack for previous button)
  const playNextRandomVideo = useCallback(() => {
    const vids = videosRef.current;
    const curr = currentVideoRef.current;
    if (vids.length === 0) return;

    if (curr && isValidYouTubeVideoId(curr.videoId)) {
      historyRef.current = [...historyRef.current.slice(-19), curr];
    }
    const nextVid = pickRandomVideo(vids, curr?.videoId);
    loadAndPlay(nextVid);
  }, [loadAndPlay]);

  const playPrevVideo = useCallback(() => {
    const prev = historyRef.current.pop();
    if (prev) {
      loadAndPlay(prev);
      return;
    }
    playNextRandomVideo();
  }, [loadAndPlay, playNextRandomVideo]);

  // 2. Initialize YouTube IFrame API once first valid random video arrives
  useEffect(() => {
    if (!currentVideo || !isValidYouTubeVideoId(currentVideo.videoId) || playerRef.current) return;

    if (!document.getElementById('yt-iframe-script')) {
      const tag = document.createElement('script');
      tag.id = 'yt-iframe-script';
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }

    const initPlayer = () => {
      if (playerRef.current || !currentVideoRef.current) return;

      playerRef.current = new (window as any).YT.Player('bgm-yt-player', {
        height: '1',
        width: '1',
        videoId: currentVideoRef.current.videoId,
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          rel: 0,
        },
        events: {
          onReady: (event: any) => {
            setIsReady(true);
            event.target.setVolume(volume * 100);
          },
          onStateChange: (event: any) => {
            if (event.data === 1) setIsPlaying(true);
            else if (event.data === 2) setIsPlaying(false);
            else if (event.data === 0) playNextRandomVideo();
          },
          onError: (event: any) => {
            console.warn('BGM playback error:', event.data, currentVideoRef.current?.title);
            playNextRandomVideo();
          },
        },
      });
    };

    if ((window as any).YT && (window as any).YT.Player) {
      initPlayer();
    } else {
      (window as any).onYouTubeIframeAPIReady = initPlayer;
    }
  }, [currentVideo, playNextRandomVideo, setIsPlaying, volume]);

  // Destroy player on unmount
  useEffect(() => {
    return () => {
      if (playerRef.current && typeof playerRef.current.destroy === 'function') {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore destroy errors
        }
        playerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (isReady && playerRef.current) {
      playerRef.current.setVolume(volume * 100);
    }
  }, [volume, isReady]);

  const togglePlay = () => {
    if (!playerRef.current || !isReady) return;
    if (isPlaying) playerRef.current.pauseVideo();
    else playerRef.current.playVideo();
  };

  const handleSelectVideo = (vid: YouTubeVideo) => {
    if (!isValidYouTubeVideoId(vid.videoId)) return;
    if (currentVideoRef.current && isValidYouTubeVideoId(currentVideoRef.current.videoId)) {
      historyRef.current = [...historyRef.current.slice(-19), currentVideoRef.current];
    }
    loadAndPlay(vid);
  };

  const handleToggleSfxMute = () => {
    const next = !sfxMutedState;
    setSfxMutedState(next);
    setSfxMuted(next);
    if (!next) playSfx('turn');
  };

  const handleSfxVolumeChange = (val: number) => {
    setSfxVolState(val);
    setSfxVolume(val);
    if (val > 0 && sfxMutedState) {
      setSfxMutedState(false);
      setSfxMuted(false);
    }
  };

  return (
    <>
      <div className="bgm-hidden-host" aria-hidden="true">
        <div id="bgm-yt-player" />
      </div>

      {/* Global How-to-Play Modal accessible from any screen */}
      <HowToPlayModal isOpen={showHowToPlay} onClose={() => setShowHowToPlay(false)} />

      <div className="bgm-dock">
        {isExpanded && (
          <div className="bgm-panel" role="region" aria-label="BGM・効果音プレイヤー">
            <div className="bgm-panel-header">
              <div className="bgm-panel-title">
                <Music size={15} aria-hidden="true" />
                <span>BGM / 効果音</span>
                <span className="bgm-shuffle-badge" title="ランダム再生中">
                  <Shuffle size={11} aria-hidden="true" />
                  <span>ランダム</span>
                </span>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                style={{ minWidth: '28px', minHeight: '28px', padding: '4px' }}
                onClick={() => setIsExpanded(false)}
                aria-label="オーディオパネルを閉じる"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="bgm-now-playing">
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                style={{ minWidth: '28px', minHeight: '28px', padding: '4px' }}
                onClick={playPrevVideo}
                disabled={!isReady || videos.length <= 1}
                aria-label="前の曲へ"
                title="前の曲へ"
              >
                <SkipBack size={15} aria-hidden="true" />
              </button>

              <button
                type="button"
                className={`btn btn-icon ${isPlaying ? 'btn-destructive' : 'btn-accent'}`}
                style={{ minWidth: '32px', minHeight: '32px', padding: '4px' }}
                onClick={togglePlay}
                disabled={!currentVideo || !currentVideo.videoId || !isReady}
                aria-label={isPlaying ? 'BGMを一時停止' : 'BGMを再生'}
              >
                {isPlaying ? (
                  <Pause size={15} aria-hidden="true" />
                ) : (
                  <Play size={15} aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                className="btn btn-ghost btn-icon"
                style={{ minWidth: '28px', minHeight: '28px', padding: '4px' }}
                onClick={playNextRandomVideo}
                disabled={!isReady || videos.length <= 1}
                aria-label="次の曲へ（ランダム）"
                title="次の曲へ（ランダム）"
              >
                <SkipForward size={15} aria-hidden="true" />
              </button>

              <div className="bgm-track-title">
                {currentVideo ? (isReady ? currentVideo.title : 'Buffering...') : 'Loading...'}
              </div>
            </div>

            {/* BGM Volume */}
            <div className="bgm-volume-row">
              <span className="bgm-vol-label">BGM</span>
              {volume === 0 ? (
                <VolumeX size={14} aria-hidden="true" />
              ) : (
                <Volume2 size={14} aria-hidden="true" />
              )}
              <input
                type="range"
                className="bgm-volume-slider"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                aria-label="BGM音量"
              />
            </div>

            {/* SFX Volume & Mute */}
            <div className="bgm-volume-row">
              <span className="bgm-vol-label">SE</span>
              <button
                type="button"
                className="bgm-mute-btn"
                onClick={handleToggleSfxMute}
                aria-label={sfxMutedState ? '効果音ミュート解除' : '効果音をミュート'}
                title={sfxMutedState ? '効果音ミュート解除' : '効果音をミュート'}
              >
                {sfxMutedState || sfxVolState === 0 ? (
                  <BellOff size={14} aria-hidden="true" />
                ) : (
                  <Bell size={14} aria-hidden="true" />
                )}
              </button>
              <input
                type="range"
                className="bgm-volume-slider"
                min={0}
                max={0.8}
                step={0.04}
                value={sfxMutedState ? 0 : sfxVolState}
                onChange={(e) => handleSfxVolumeChange(parseFloat(e.target.value))}
                aria-label="効果音音量"
              />
            </div>

            <div className="bgm-list-label">曲を選択 ({videos.length}曲)</div>
            <div className="bgm-list">
              {videos.map((vid) => {
                const active = currentVideo?.videoId === vid.videoId;
                return (
                  <button
                    key={vid.videoId}
                    type="button"
                    className={`bgm-track-item ${active ? 'is-active' : ''}`}
                    onClick={() => handleSelectVideo(vid)}
                  >
                    <div className="bgm-track-name">{vid.title}</div>
                  </button>
                );
              })}
              {videos.length === 0 && (
                <div className="bgm-error-text">プレイリストを取得できませんでした</div>
              )}
            </div>
          </div>
        )}

        {/* Always-accessible Bottom-Left Floating Action Icons (BGM + How-to-Play) */}
        <div className="global-dock-buttons">
          <button
            type="button"
            className={`bgm-fab ${isPlaying ? 'is-playing' : ''}`}
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-label="BGM・効果音設定を開く"
            title="BGM・効果音設定"
            aria-expanded={isExpanded}
          >
            <Music size={20} strokeWidth={2.2} className="bgm-fab-icon" aria-hidden="true" />
          </button>

          <button
            type="button"
            className="guide-fab"
            onClick={() => {
              setIsExpanded(false);
              setShowHowToPlay(true);
            }}
            aria-label="遊び方ガイドを開く"
            title="遊び方ガイド"
          >
            <BookOpen size={19} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </div>
    </>
  );
};