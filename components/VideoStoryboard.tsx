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

const VideoStoryboard: React.FC<VideoStoryboardProps> = ({ src, name, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [frames, setFrames] = useState<string[]>([]);
  const [storyboardUrl, setStoryboardUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let outputUrl: string | null = null;

    const generate = async () => {
      const video = videoRef.current;
      if (!video) return;

      try {
        if (video.readyState < HTMLMediaElement.HAVE_METADATA) {
          await new Promise<void>((resolve, reject) => {
            const onLoaded = () => { cleanup(); resolve(); };
            const onError = () => { cleanup(); reject(new Error('This video could not be decoded by the system video player.')); };
            const cleanup = () => {
              video.removeEventListener('loadedmetadata', onLoaded);
              video.removeEventListener('error', onError);
            };
            video.addEventListener('loadedmetadata', onLoaded, { once: true });
            video.addEventListener('error', onError, { once: true });
            video.load();
          });
        }

        if (!Number.isFinite(video.duration) || video.duration <= 0) {
          throw new Error('The video duration is unavailable.');
        }

        const canvas = document.createElement('canvas');
        canvas.width = CELL_WIDTH * 4;
        canvas.height = CELL_HEIGHT * 2;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Could not create the storyboard canvas.');

        context.fillStyle = '#101216';
        context.fillRect(0, 0, canvas.width, canvas.height);
        const captured: string[] = [];

        for (let index = 0; index < FRAME_COUNT; index += 1) {
          if (cancelled) return;
          const timestamp = video.duration * ((index + 0.5) / FRAME_COUNT);
          await new Promise<void>((resolve, reject) => {
            const onSeeked = () => { cleanup(); resolve(); };
            const onError = () => { cleanup(); reject(new Error('A video frame could not be decoded.')); };
            const cleanup = () => {
              video.removeEventListener('seeked', onSeeked);
              video.removeEventListener('error', onError);
            };
            video.addEventListener('seeked', onSeeked, { once: true });
            video.addEventListener('error', onError, { once: true });
            video.currentTime = timestamp;
          });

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
          captured.push(canvas.toDataURL('image/jpeg', 0.82));
        }

        if (cancelled) return;
        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(value => value ? resolve(value) : reject(new Error('Could not encode the storyboard image.')), 'image/png');
        });
        if (cancelled) return;
        outputUrl = URL.createObjectURL(blob);
        setFrames(captured);
        setStoryboardUrl(outputUrl);
        setStatus('ready');
      } catch (cause) {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : 'Storyboard generation failed.');
          setStatus('error');
        }
      }
    };

    generate();
    return () => {
      cancelled = true;
      if (outputUrl) URL.revokeObjectURL(outputUrl);
    };
  }, [src]);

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
      <video ref={videoRef} src={src} muted playsInline preload="metadata" className="hidden" />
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
            <button type="button" onClick={download} disabled={status !== 'ready'} className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm hover:bg-white/15 disabled:opacity-40">
              <Download size={16} /> Export PNG
            </button>
            <button type="button" onClick={onClose} aria-label="Close storyboard" className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white">
              <X size={20} />
            </button>
          </div>
        </div>
        {status === 'loading' && <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-gray-300"><Loader2 size={20} className="animate-spin" /> Extracting 8 representative frames…</div>}
        {status === 'error' && <p role="alert" className="rounded-lg bg-red-500/10 p-4 text-sm text-red-200">{error}</p>}
        {status === 'ready' && (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {frames.map((frame, index) => (
                <figure key={index} className="overflow-hidden rounded-lg border border-white/10 bg-black/30">
                  <img src={frame} alt={`Storyboard frame ${index + 1}`} className="aspect-video w-full object-contain" />
                  <figcaption className="px-2 py-1.5 text-xs text-gray-400">Frame {index + 1}</figcaption>
                </figure>
              ))}
            </div>
            <p className="mt-3 text-xs text-gray-500">Eight evenly spaced frames. The original video is unchanged.</p>
          </>
        )}
      </div>
    </div>
  );
};

export default VideoStoryboard;
