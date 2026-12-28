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
import type { YouTubeVideo } from '../../utils/youtube';

const API_URL = 'https://nyanpre-hasu-song-quiz-api.hf.space/api/songs';

export const BGMController: React.FC = () => {
  const { isPlaying, setIsPlaying, currentVideo, setCurrentVideo, volume, setVolume } = useBGM();
  const [videos, setVideos] = useState<YouTubeVideo[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [sfxMutedState, setSfxMutedState] = useState<boolean>(() => isSfxMuted());
  const [sfxVolState, setSfxVolState] = useState<number>(() => getSfxVolume());

  const playerRef = useRef<any>(null);
  const videosRef = useRef<YouTubeVideo[]>([]);
  const currentVideoRef = useRef<YouTubeVideo | null>(null);

  useEffect(() => {
    videosRef.current = videos;
  }, [videos]);
  useEffect(() => {
    currentVideoRef.current = currentVideo;
  }, [currentVideo]);

  // 1. Fetch curated song list with AbortController & schema validation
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
            artist: sanitizeText(item.artist, 80, ''),
          }));

        if (validated.length > 0) {
          setVideos(validated);
          setCurrentVideo(validated[0]);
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

  const stepVideo = useCallback(
    (delta: 1 | -1) => {
      const vids = videosRef.current;
      const curr = currentVideoRef.current;
      if (vids.length === 0) return;

      const currentIndex = vids.findIndex((v) => v.videoId === curr?.videoId);
      const nextIndex = (currentIndex + delta + vids.length) % vids.length;
      const nextVid = vids[nextIndex];
      setCurrentVideo(nextVid);

      if (playerRef.current && isValidYouTubeVideoId(nextVid.videoId)) {
        playerRef.current.loadVideoById(nextVid.videoId);
        playerRef.current.playVideo();
        setIsPlaying(true);
      }
    },
    [setCurrentVideo, setIsPlaying]
  );

  const playNextVideo = useCallback(() => stepVideo(1), [stepVideo]);
  const playPrevVideo = useCallback(() => stepVideo(-1), [stepVideo]);

  // 2. Initialize YouTube IFrame API once first valid video arrives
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
            else if (event.data === 0) playNextVideo();
          },
          onError: (event: any) => {
            console.warn('BGM playback error:', event.data, currentVideoRef.current?.title);
            playNextVideo();
          },
        },
      });
    };

    if ((window as any).YT && (window as any).YT.Player) {
      initPlayer();
    } else {
      (window as any).onYouTubeIframeAPIReady = initPlayer;
    }
  }, [currentVideo, playNextVideo, setIsPlaying, volume]);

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
    setCurrentVideo(vid);
    if (playerRef.current) {
      playerRef.current.loadVideoById(vid.videoId);
      playerRef.current.playVideo();
      setIsPlaying(true);
    }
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

      <div className="bgm-dock">
        {isExpanded && (
          <div className="bgm-panel" role="region" aria-label="BGM・効果音プレイヤー">
            <div className="bgm-panel-header">
              <div className="bgm-panel-title">
                <Music size={15} aria-hidden="true" />
                <span>BGM / 効果音</span>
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
                onClick={playNextVideo}
                disabled={!isReady || videos.length <= 1}
                aria-label="次の曲へスキップ"
                title="次の曲へ"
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
                    {vid.artist && <div className="bgm-track-artist">{vid.artist}</div>}
                  </button>
                );
              })}
              {videos.length === 0 && (
                <div className="bgm-error-text">プレイリストを取得できませんでした</div>
              )}
            </div>
          </div>
        )}

        {!isExpanded && (
          <button
            type="button"
            className={`bgm-fab ${isPlaying ? 'is-playing' : ''}`}
            onClick={() => setIsExpanded(true)}
            aria-label="BGM・効果音設定を開く"
            title="BGM・効果音設定"
          >
            <Music size={18} aria-hidden="true" />
          </button>
        )}
      </div>
    </>
  );
};