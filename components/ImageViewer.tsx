
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  X, ChevronLeft, ChevronRight, ChevronDown, Download, Copy, Wand2, Loader2, 
  Play, Pause, Volume2, VolumeX, Columns, Repeat, Repeat1, Shuffle,
  List, Scissors, Layers, FileJson, Cpu, Box, Hash, TextCursorInput, Monitor,
  Music, Heart, Check, SplitSquareHorizontal, Maximize2, Zap, Film
} from './Icons';
import { GalleryImage, LoopMode } from '../types';
import { readFileAsBase64, parseComfyMetadata } from '../utils/fileHelpers';
import { playSound } from '../utils/soundUtils';
import { motion, AnimatePresence } from 'motion/react';
import VideoStoryboard from './VideoStoryboard';

interface ImageViewerProps {
  image: GalleryImage;
  allImages: GalleryImage[];
  onClose: () => void;
  onUpdateImage: (id: string, updates: Partial<GalleryImage>) => void;
  onSelect: (id: string) => void;
  onAddToPlaylist: (imageId: string) => void;
  onToggleFavorite: () => void;
  enableSounds: boolean;
  initialCompareWith?: string | null;
}

const ImageViewer: React.FC<ImageViewerProps> = ({ 
  image, allImages, onClose, onUpdateImage, onSelect, onAddToPlaylist, onToggleFavorite, enableSounds, initialCompareWith
}) => {
  const [activeTab, setActiveTab] = useState<'info' | 'workflow'>('info');
  
  const [isComparisonMode, setIsComparisonMode] = useState(!!initialCompareWith);
  const [comparisonType, setComparisonType] = useState<'side-by-side' | 'slider'>('slider');
  const [compareImageId, setCompareImageId] = useState<string | null>(initialCompareWith || null);
  const [sliderPosition, setSliderPosition] = useState(50);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [loopMode, setLoopMode] = useState<LoopMode>(LoopMode.LOOP);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [playbackDirection, setPlaybackDirection] = useState(1); // 1 = forward, -1 = reverse
  const [showStoryboard, setShowStoryboard] = useState(false);

  const currentIndex = allImages.findIndex(i => i.id === image.id);
  const compareImage = allImages.find(i => i.id === compareImageId && i.id !== image.id && i.type === 'image');
  
  const parsedMetadata = useMemo(() => parseComfyMetadata(image.metadata?.prompt || image.metadata?.workflow), [image]);

  // Determine window of thumbnails to show (Virtual "River")
  const THUMBNAIL_WINDOW = 30; // Show 15 before and 15 after
  const thumbnailSliceStart = Math.max(0, currentIndex - THUMBNAIL_WINDOW);
  const thumbnailSliceEnd = Math.min(allImages.length, currentIndex + THUMBNAIL_WINDOW + 1);
  const thumbnailSlice = allImages.slice(thumbnailSliceStart, thumbnailSliceEnd);

  // Auto-scroll active thumbnail into view
  useEffect(() => {
      if (scrollRef.current) {
          const activeNode = scrollRef.current.querySelector(`[data-id="${image.id}"]`);
          if (activeNode) {
              activeNode.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
          }
      }
  }, [image.id]);

  // Reset playback state on image change
  useEffect(() => {
    setIsPlaying(false);
    setPlaybackDirection(1);
  }, [image.id]);

  // Enforce playback rate
  useEffect(() => {
      if (videoRef.current) {
          videoRef.current.playbackRate = Math.abs(playbackRate);
      }
  }, [image.id, playbackRate]);

  const handleNext = () => {
    if (enableSounds) playSound('click');
    const nextIndex = (currentIndex + 1) % allImages.length;
    onSelect(allImages[nextIndex].id);
  };

  const handlePrev = () => {
    if (enableSounds) playSound('click');
    const prevIndex = (currentIndex - 1 + allImages.length) % allImages.length;
    onSelect(allImages[prevIndex].id);
  };

  const togglePlay = () => {
      if (videoRef.current) {
          if (isPlaying) videoRef.current.pause();
          else videoRef.current.play();
          setIsPlaying(!isPlaying);
      }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === ' ' && image.type === 'video') {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, currentIndex, allImages, image, isPlaying, enableSounds]);

  // Ping Pong Loop Logic (Optimized with requestAnimationFrame)
  useEffect(() => {
      if(image.type !== 'video' || !videoRef.current || loopMode !== LoopMode.BANGARANG) return;

      const vid = videoRef.current;
      let animationFrameId: number;
      let lastTime = performance.now();

      const animate = (time: number) => {
          if (!isPlaying) {
              lastTime = time;
              animationFrameId = requestAnimationFrame(animate);
              return;
          }

          const deltaTime = (time - lastTime) / 1000; // Convert to seconds
          lastTime = time;

          if (playbackDirection === 1) {
              // Forward playback is handled natively by the video element
              // We just check for the turn-around point
              if (vid.currentTime >= vid.duration - 0.1) {
                  setPlaybackDirection(-1);
                  vid.pause(); // Pause native playback to take manual control
              } else if (vid.paused && isPlaying) {
                  vid.play().catch(() => {});
              }
          } else {
              // Reverse playback (Manual)
              vid.pause(); // Ensure native playback is stopped
              vid.currentTime = Math.max(0, vid.currentTime - (deltaTime * Math.abs(playbackRate)));
              
              if (vid.currentTime <= 0.1) {
                  setPlaybackDirection(1);
                  vid.play().catch(() => {});
              }
          }

          animationFrameId = requestAnimationFrame(animate);
      };

      if (isPlaying) {
          animationFrameId = requestAnimationFrame(animate);
      }

      return () => cancelAnimationFrame(animationFrameId);
  }, [isPlaying, loopMode, image.type, playbackDirection, playbackRate]);

  return (
    <motion.div 
        initial={{ backgroundColor: "rgba(0,0,0,0)" }}
        animate={{ backgroundColor: "rgba(0,0,0,0.95)" }}
        exit={{ backgroundColor: "rgba(0,0,0,0)", transition: { duration: 0.2 } }}
        transition={{ duration: 0.3 }}
        className="fixed inset-0 z-[60] backdrop-blur-xl flex flex-col"
    >
        {/* Header */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-white/10 shrink-0 z-20">
            <div className="flex items-center gap-4">
                <span className="text-white font-bold truncate max-w-md">{image.name}</span>
                <div className="flex bg-white/10 rounded-lg p-1">
                    <button onClick={() => setActiveTab('info')} className={`px-3 py-1 text-xs font-bold rounded-md transition ${activeTab === 'info' ? 'bg-white/10 text-white' : 'text-gray-400 hover:text-white'}`}>Info</button>
                    <button onClick={() => setActiveTab('workflow')} className={`px-3 py-1 text-xs font-bold rounded-md transition ${activeTab === 'workflow' ? 'bg-white/10 text-white' : 'text-gray-400 hover:text-white'}`}>Workflow</button>
                </div>
            </div>
            <div className="flex items-center gap-2">
                <button onClick={onToggleFavorite} className={`p-2 rounded-full hover:bg-white/10 transition ${image.isFavorite ? 'text-red-500' : 'text-gray-400'}`}>
                    <Heart size={20} fill={image.isFavorite ? "currentColor" : "none"} />
                </button>
                <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition">
                    <X size={24} />
                </button>
            </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden">
            {/* Image Canvas */}
            <div className="flex-1 relative flex flex-col items-center justify-center overflow-hidden group">
                <div className="flex-1 w-full relative flex items-center justify-center p-4">
                    <button onClick={handlePrev} className="absolute left-4 p-3 rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition hover:bg-white/20 z-10">
                        <ChevronLeft size={32} />
                    </button>
                    
                    {/* Media Display */}
                    {isComparisonMode && compareImage ? (
                        <div className="relative w-full h-full max-w-6xl mx-auto flex items-center justify-center">
                            {comparisonType === 'side-by-side' ? (
                                <div className="grid grid-cols-2 gap-3 w-full h-full min-h-0">
                                    <figure className="relative flex flex-col min-w-0 min-h-0 bg-black/30 rounded-xl overflow-hidden border border-white/10">
                                        <img src={image.url} alt={image.name} className="w-full h-full min-h-0 object-contain" draggable={false} />
                                        <figcaption className="absolute bottom-3 left-3 rounded-md bg-black/75 px-3 py-1 text-xs text-white">Current</figcaption>
                                    </figure>
                                    <figure className="relative flex flex-col min-w-0 min-h-0 bg-black/30 rounded-xl overflow-hidden border border-white/10">
                                        <img src={compareImage.url} alt={compareImage.name} className="w-full h-full min-h-0 object-contain" draggable={false} />
                                        <figcaption className="absolute bottom-3 left-3 rounded-md bg-black/75 px-3 py-1 text-xs text-white">Compare</figcaption>
                                    </figure>
                                </div>
                            ) : (
                                <div className="relative w-full h-full">
                                    <img src={image.url} alt={image.name} className="absolute inset-0 w-full h-full object-contain" draggable={false} />
                                    <div className="absolute inset-0 w-full h-full overflow-hidden bg-black" style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}>
                                        <img src={compareImage.url} alt={compareImage.name} className="absolute inset-0 w-full h-full object-contain" draggable={false} />
                                    </div>
                                    <div className="absolute inset-y-0 w-1 bg-white cursor-ew-resize z-20 hover:scale-x-150 transition-transform shadow-[0_0_10px_black]" style={{ left: `${sliderPosition}%` }} />
                                    <input type="range" min="0" max="100" aria-label="Image comparison slider" value={sliderPosition} onChange={(e) => setSliderPosition(Number(e.target.value))} className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-30" />
                                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/80 px-4 py-2 rounded-full text-xs font-bold text-white pointer-events-none z-40">Drag to compare</div>
                                </div>
                            )}
                        </div>
                    ) : (
                        image.type === 'video' ? (
                            <motion.video 
                                layoutId={`media-${image.id}`}
                                ref={videoRef}
                                src={image.url} 
                                className="max-w-full max-h-full object-contain shadow-2xl" 
                                loop={loopMode === LoopMode.LOOP}
                                muted={isMuted}
                                onClick={togglePlay}
                                playsInline
                                autoPlay={isPlaying}
                            />
                        ) : (
                            <motion.img 
                                layoutId={`media-${image.id}`}
                                key={image.id}
                                src={image.url} 
                                className="max-w-full max-h-full object-contain shadow-2xl" 
                                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                            />
                        )
                    )}

                    <button onClick={handleNext} className="absolute right-4 p-3 rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition hover:bg-white/20 z-10">
                        <ChevronRight size={32} />
                    </button>
                </div>
                
                {/* Video Controls */}
                {image.type === 'video' && (
                    <motion.div 
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 20, opacity: 0 }}
                        transition={{ delay: 0.1 }}
                        className="absolute bottom-24 left-1/2 -translate-x-1/2 bg-[#1c1c1e]/90 backdrop-blur-md border border-white/10 px-6 py-3 rounded-2xl flex items-center gap-6 shadow-2xl transition-transform hover:scale-105 z-20"
                    >
                        <button onClick={togglePlay} className="text-white hover:text-primary transition">
                            {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" />}
                        </button>
                        <div className="h-4 w-px bg-white/10"></div>
                        <button onClick={() => setLoopMode(loopMode === LoopMode.NONE ? LoopMode.LOOP : (loopMode === LoopMode.LOOP ? LoopMode.BANGARANG : LoopMode.NONE))} className={`transition ${loopMode !== LoopMode.NONE ? 'text-primary' : 'text-gray-500'}`} title={`Loop Mode: ${loopMode}`}>
                            {loopMode === LoopMode.BANGARANG ? <Repeat1 size={20} /> : <Repeat size={20} />}
                        </button>
                        <button onClick={() => setIsMuted(!isMuted)} className={`transition ${isMuted ? 'text-red-400' : 'text-white'}`}>
                            {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                        </button>
                        <button onClick={() => { videoRef.current?.pause(); setIsPlaying(false); setShowStoryboard(true); }} className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20" title="Extract a video storyboard">
                            <Film size={16} /> Storyboard
                        </button>
                    </motion.div>
                )}

                {/* River Thumbnails */}
                <motion.div 
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    exit={{ y: "100%" }}
                    transition={{ type: "spring", damping: 25, stiffness: 200 }}
                    className="h-20 w-full bg-black/40 backdrop-blur-md border-t border-white/10 flex items-center justify-center shrink-0 relative z-30"
                >
                    <div ref={scrollRef} className="flex gap-2 overflow-x-auto px-4 w-full h-full items-center custom-scrollbar scroll-smooth">
                        {thumbnailSliceStart > 0 && <div className="text-xs text-gray-500 px-2">...</div>}
                        {thumbnailSlice.map(img => (
                            <button 
                                key={img.id} 
                                data-id={img.id}
                                onClick={() => onSelect(img.id)} 
                                className={`w-12 h-12 shrink-0 rounded-lg overflow-hidden border-2 transition-all duration-300 relative group ${image.id === img.id ? 'border-primary scale-110 shadow-[0_0_15px_var(--accent)] z-10' : 'border-white/10 opacity-60 hover:opacity-100 hover:border-white/50 hover:scale-105'}`}
                            >
                                {img.type === 'video' ? (
                                    <video src={img.url} className="w-full h-full object-cover" muted preload="metadata" playsInline />
                                ) : (
                                    <img src={img.url} className="w-full h-full object-cover" />
                                )}
                                {img.type === 'video' && <div className="absolute inset-0 flex items-center justify-center bg-black/30"><Play size={10} fill="white" className="text-white"/></div>}
                            </button>
                        ))}
                        {thumbnailSliceEnd < allImages.length && <div className="text-xs text-gray-500 px-2">...</div>}
                    </div>
                </motion.div>
            </div>

            {/* Sidebar (Info/Workflow) */}
            <motion.div 
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="w-[400px] bg-[#121212] border-l border-white/10 flex flex-col shrink-0"
            >
                 {activeTab === 'info' ? (
                     <div className="p-6 overflow-y-auto custom-scrollbar space-y-6">
                        {parsedMetadata ? (
                            <>
                                <div className="space-y-2">
                                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Generation Details</h3>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="bg-white/5 p-3 rounded-xl"><span className="text-[10px] text-gray-500 block">Model</span><span className="text-xs font-mono text-yellow-300 break-all">{parsedMetadata.model}</span></div>
                                        <div className="bg-white/5 p-3 rounded-xl"><span className="text-[10px] text-gray-500 block">Sampler</span><span className="text-xs font-mono text-blue-300">{parsedMetadata.sampler}</span></div>
                                        <div className="bg-white/5 p-3 rounded-xl"><span className="text-[10px] text-gray-500 block">Seed</span><span className="text-xs font-mono text-white">{parsedMetadata.seed}</span></div>
                                        <div className="bg-white/5 p-3 rounded-xl"><span className="text-[10px] text-gray-500 block">Steps / CFG</span><span className="text-xs font-mono text-white">{parsedMetadata.steps} / {parsedMetadata.cfg}</span></div>
                                    </div>
                                </div>
                                {parsedMetadata.positive && (
                                <div className="space-y-2">
                                    <h3 className="text-xs font-bold text-green-500 uppercase tracking-wider">Positive Prompt</h3>
                                    <div className="p-4 bg-green-900/10 border border-green-500/20 rounded-xl text-xs text-green-100/80 leading-relaxed font-mono max-h-48 overflow-y-auto">
                                        {parsedMetadata.positive}
                                    </div>
                                </div>
                                )}
                                {parsedMetadata.negative && (
                                <div className="space-y-2">
                                    <h3 className="text-xs font-bold text-red-500 uppercase tracking-wider">Negative Prompt</h3>
                                    <div className="p-4 bg-red-900/10 border border-red-500/20 rounded-xl text-xs text-red-100/80 leading-relaxed font-mono max-h-48 overflow-y-auto">
                                        {parsedMetadata.negative}
                                    </div>
                                </div>
                                )}
                            </>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-64 text-gray-500">
                                <FileJson size={32} className="mb-2 opacity-50"/>
                                <span className="text-sm">No metadata found</span>
                            </div>
                        )}
                        
                        {/* Comparison Tools Panel */}
                        {image.type === 'image' && (
                            <div className="pt-6 border-t border-white/10 space-y-4">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Comparison</h3>
                                    <button onClick={() => setIsComparisonMode(!isComparisonMode)} className={`text-[10px] px-2 py-1 rounded border transition ${isComparisonMode ? 'bg-primary border-primary text-white' : 'border-white/10 text-gray-400'}`}>
                                        {isComparisonMode ? 'Active' : 'Enable'}
                                    </button>
                                </div>
                                {isComparisonMode && (
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] text-gray-500 mr-auto">Comparison layout</span>
                                            <button onClick={() => setComparisonType('slider')} aria-pressed={comparisonType === 'slider'} className={`text-[10px] px-2 py-1 rounded border ${comparisonType === 'slider' ? 'bg-primary border-primary text-white' : 'border-white/10 text-gray-400'}`}>Slider</button>
                                            <button onClick={() => setComparisonType('side-by-side')} aria-pressed={comparisonType === 'side-by-side'} className={`text-[10px] px-2 py-1 rounded border ${comparisonType === 'side-by-side' ? 'bg-primary border-primary text-white' : 'border-white/10 text-gray-400'}`}>Side by side</button>
                                        </div>
                                        <div className="text-[10px] text-gray-500">Compare with:</div>
                                        <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
                                            {allImages.slice(Math.max(0, currentIndex - 5), currentIndex + 6).filter(candidate => candidate.id !== image.id && candidate.type === 'image').map(img => (
                                                <button key={img.id} onClick={() => setCompareImageId(img.id)} aria-label={`Compare with ${img.name}`} aria-pressed={compareImageId === img.id} className={`w-12 h-12 shrink-0 rounded-lg overflow-hidden border-2 transition ${compareImageId === img.id ? 'border-primary' : 'border-transparent opacity-50 hover:opacity-100'}`}>
                                                    <img src={img.url} alt="" className="w-full h-full object-cover" />
                                                </button>
                                            ))}
                                        </div>
                                        {!compareImage && <p className="text-[10px] text-gray-500">Choose another image to start comparing.</p>}
                                    </div>
                                )}
                            </div>
                        )}
                     </div>
                 ) : (
                     <div className="p-6 h-full overflow-hidden flex flex-col">
                         <div className="flex-1 overflow-auto custom-scrollbar bg-black/30 rounded-xl p-4 border border-white/5 font-mono text-[10px] text-gray-400">
                             <pre>{JSON.stringify(image.metadata?.workflow || image.metadata?.prompt, null, 2)}</pre>
                         </div>
                     </div>
                 )}
            </motion.div>
        </div>
        {showStoryboard && <VideoStoryboard src={image.url} name={image.name} onClose={() => setShowStoryboard(false)} />}
    </motion.div>
  );
};

export default ImageViewer;
