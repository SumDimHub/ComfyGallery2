import React, { useEffect, useRef, useState } from 'react';
import { Download, Film, Loader2, X } from './Icons';

interface VideoStoryboardProps {
  src: string;
  name: string;
  onClose: () => void;
}

const FRAME_COUNT = 8;
const CELL_WIDTH = 320;
const CELL_HEIGHT = 220;
const MAX_VIDEO_EDGE = 8192;

type StoryboardStatus = 'idle' | 'loading' | 'ready' | 'error';

const waitForEvent = (
  video: HTMLVideoElement,
  successEvent: 'loadedmetadata' | 'seeked',
  signal: AbortSignal
) => new Promise<void>((resolve, reject) => {
  let timeoutId: ReturnType<typeof setTimeout>;
  const cleanup = () => {
    clearTimeout(timeoutId);
    video.removeEventListener(successEvent, onSuccess);
    video.removeEventListener('error', onError);
    signal.removeEventListener('abort', onAbort);
  };
  const onSuccess = () => { cleanup(); resolve(); };
  const onError = () => { cleanup(); reject(new Error('This video could not be decoded by the system video player.')); };
  const onAbort = () => { cleanup(); reject(new DOMException('Storyboard generation was cancelled.', 'AbortError')); };
  timeoutId = setTimeout(() => {
    cleanup();
    reject(new Error('Video decoding took too long. Try another file or check its codec.'));
  }, 15000);
  video.addEventListener(successEvent, onSuccess, { once: true });
  video.addEventListener('error', onError, { once: true });
  signal.addEventListener('abort', onAbort, { once: true });
  if (signal.aborted) onAbort();
});

const VideoStoryboard: React.FC<VideoStoryboardProps> = ({ src, name, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const generationControllerRef = useRef<AbortController | null>(null);
  const storyboardUrlRef = useRef<string | null>(null);
  const [storyboardUrl, setStoryboardUrl] = useState<string | null>(null);
  storyboardUrlRef.current = storyboardUrl;
  const [status, setStatus] = useState<StoryboardStatus>('idle');
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      generationControllerRef.current?.abort();
      if (storyboardUrlRef.current) URL.revokeObjectURL(storyboardUrlRef.current);
      const video = videoRef.current;
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
    };
  }, []);

  const generate = async () => {
    const video = videoRef.current;
    if (!video || status === 'loading') return;

    if (storyboardUrl) {
      URL.revokeObjectURL(storyboardUrl);
      storyboardUrlRef.current = null;
      setStoryboardUrl(null);
    }
    const controller = new AbortController();
    generationControllerRef.current?.abort();
    generationControllerRef.current = controller;
    setStatus('loading');
    setError('');

    let canvas: HTMLCanvasElement | null = null;
    try {
      if (video.readyState < HTMLMediaElement.HAVE_METADATA) {
        const metadataPromise = waitForEvent(video, 'loadedmetadata', controller.signal);
        video.load();
        await metadataPromise;
      }

      if (!Number.isFinite(video.duration) || video.duration <= 0) {
        throw new Error('The video duration is unavailable.');
      }
      if (!video.videoWidth || !video.videoHeight ||
          video.videoWidth > MAX_VIDEO_EDGE || video.videoHeight > MAX_VIDEO_EDGE) {
        throw new Error('This video has unsupported or invalid dimensions.');
      }

      canvas = document.createElement('canvas');
      canvas.width = CELL_WIDTH * 4;
      canvas.height = CELL_HEIGHT * 2;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Could not create the storyboard canvas.');

      context.fillStyle = '#101216';
      context.fillRect(0, 0, canvas.width, canvas.height);

      for (let index = 0; index < FRAME_COUNT; index += 1) {
        const timestamp = Math.min(
          Math.max(0, video.duration * ((index + 0.5) / FRAME_COUNT)),
          Math.max(0, video.duration - 0.05)
        );
        const seekPromise = waitForEvent(video, 'seeked', controller.signal);
        video.currentTime = timestamp;
        await seekPromise;

        const scale = Math.min(CELL_WIDTH / video.videoWidth, (CELL_HEIGHT - 28) / video.videoHeight);
        const width = Math.max(1, Math.round(video.videoWidth * scale));
        const height = Math.max(1, Math.round(video.videoHeight * scale));
        const column = index % 4;
        const row = Math.floor(index / 4);
        const x = column * CELL_WIDTH + Math.round((CELL_WIDTH - width) / 2);
        const y = row * CELL_HEIGHT + Math.round((CELL_HEIGHT - 28 - height) / 2);
        context.drawImage(video, x, y, width, height);
        context.fillStyle = '#101216';
        context.fillRect(column * CELL_WIDTH, row * CELL_HEIGHT + CELL_HEIGHT - 28, CELL_WIDTH, 28);
        context.fillStyle = '#f3f4f6';
        context.font = '12px sans-serif';
        context.fillText(`Frame ${index + 1} · ${timestamp.toFixed(1)}s`, column * CELL_WIDTH + 10, row * CELL_HEIGHT + CELL_HEIGHT - 10);
      }

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas?.toBlob(value => value ? resolve(value) : reject(new Error('Could not encode the storyboard image.')), 'image/png');
      });
      if (controller.signal.aborted) return;
      const url = URL.createObjectURL(blob);
      storyboardUrlRef.current = url;
      setStoryboardUrl(url);
      setStatus('ready');
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError(cause instanceof Error ? cause.message : 'Storyboard generation failed.');
        setStatus('error');
      }
    } finally {
      if (generationControllerRef.current === controller) generationControllerRef.current = null;
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    }
  };

  const download = () => {
    if (!storyboardUrl) return;
    const link = document.createElement('a');
    const safeName = name.replace(/\.[^/.]+$/, '').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').slice(0, 100) || 'video';
    link.href = storyboardUrl;
    link.download = `${safeName}_storyboard.png`;
    link.click();
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 backdrop-blur-md p-4" role="dialog" aria-modal="true" aria-label="Video storyboard">
      <video ref={videoRef} src={src} muted playsInline preload="none" className="hidden" />
      <div className="w-full max-w-5xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#15171c] p-5 text-white shadow-2xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Film size={20} />
            <div className="min-w-0">
              <h2 className="font-semibold">Video storyboard</h2>
              <p className="truncate text-xs text-gray-400">{name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {status === 'ready' && (
              <button type="button" onClick={download} className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm hover:bg-white/15">
                <Download size={16} /> Export PNG
              </button>
            )}
            <button type="button" onClick={onClose} aria-label="Close storyboard" className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white">
              <X size={20} />
            </button>
          </div>
        </div>
        {status === 'idle' && (
          <div className="flex min-h-56 flex-col items-center justify-center gap-3 text-center">
            <p className="text-sm text-gray-300">Generate eight representative frames from this video. Nothing is decoded until you choose to begin.</p>
            <button type="button" onClick={generate} className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-gray-950 transition hover:bg-gray-200">
              <Film size={16} /> Generate storyboard
            </button>
          </div>
        )}
        {status === 'loading' && <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-gray-300"><Loader2 size={20} className="animate-spin" /> Extracting 8 representative frames…</div>}
        {status === 'error' && (
          <div className="space-y-3">
            <p role="alert" className="rounded-lg bg-red-500/10 p-4 text-sm text-red-200">{error}</p>
            <button type="button" onClick={generate} className="rounded-lg bg-white/10 px-3 py-2 text-sm hover:bg-white/15">Try again</button>
          </div>
        )}
        {status === 'ready' && storyboardUrl && (
          <>
            <img src={storyboardUrl} alt="Eight-frame video storyboard contact sheet" className="w-full rounded-lg border border-white/10 bg-black/30" />
            <p className="mt-3 text-xs text-gray-500">Eight evenly spaced frames. The original video is unchanged. Export is an explicit save action.</p>
          </>
        )}
      </div>
    </div>
  );
};

export default VideoStoryboard;
