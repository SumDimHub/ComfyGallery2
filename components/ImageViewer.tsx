import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  X, ChevronLeft, ChevronRight, ChevronDown, Download, Copy, Wand2, Loader2, 
  Play, Pause, Volume2, VolumeX, Columns, Repeat, Repeat1, Shuffle,
  List, Scissors, Layers, FileJson, Cpu, Box, Hash, TextCursorInput, Monitor,
  Music, Heart, Check, SplitSquareHorizontal, Maximize2
} from './Icons';
import { GalleryImage, LoopMode } from '../types';
import { readFileAsBase64, parseComfyMetadata } from '../utils/fileHelpers';
import { playSound } from '../utils/soundUtils';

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
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [loopMode, setLoopMode] = useState<LoopMode>(LoopMode.LOOP);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [playbackDirection, setPlaybackDirection] = useState(1); // 1 = forward, -1 = reverse

  const currentIndex = allImages.findIndex(i => i.id === image.id);
  const compareImage = allImages.find(i => i.id === compareImageId);
  
  const parsedMetadata = useMemo(() => parseComfyMetadata(image.metadata?.prompt), [image]);

  useEffect(() => {
    setIsPlaying(false);
    setPlaybackDirection(1);
  }, [image]);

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
  }, [onClose, currentIndex, allImages, image]);

  // Ping Pong Loop Logic
  useEffect(() => {
      if(image.type !== 'video' || !videoRef.current || loopMode !== LoopMode.BANGARANG) return;

      const vid = videoRef.current;
      let interval: any;

      if(isPlaying) {
          interval = setInterval(() => {
             if(playbackDirection === 1 && vid.currentTime >= vid.duration - 0.1) {
                 setPlaybackDirection(-1);
                 vid.pause();
             } else if (playbackDirection === -1 && vid.currentTime <= 0.1) {
                 setPlaybackDirection(1);
                 vid.play();
             } else if (playbackDirection === -1) {
                 vid.currentTime = Math.max(0, vid.currentTime - (0.05 * playbackRate));
             }
          }, 50); // Tick 20fps for reverse check/update
      }

      return () => clearInterval(interval);
  }, [isPlaying, loopMode, playbackDirection, image.type, playbackRate]);

  const handleSound = (type: 'click' | 'hover' | 'success') => {
      if (enableSounds) playSound(type);
  };

  const handleNext = () => {
    handleSound('click');
    const nextIdx = (currentIndex + 1) % allImages.length;
    onSelect(allImages[nextIdx].id);
  };

  const handlePrev = () => {
    handleSound('click');
    const prevIdx = (currentIndex - 1 + allImages.length) % allImages.length;
    onSelect(allImages[prevIdx].id);
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
          videoRef.current.pause();
      } else {
          if(playbackDirection === 1) videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    handleSound('success');
  };

  const cycleLoopMode = () => {
      if (loopMode === LoopMode.NONE) setLoopMode(LoopMode.LOOP);
      else if (loopMode === LoopMode.LOOP) setLoopMode(LoopMode.BANGARANG);
      else setLoopMode(LoopMode.NONE);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#000000]/98 backdrop-blur-3xl flex flex-col animate-in fade-in duration-300">
        {/* Top Bar - Floating Island Style */}
        <div className="absolute top-6 left-6 right-6 h-20 z-30 pointer-events-none">
             {/* Left: Close, Favorite & Title */}
             <div className="absolute left-0 top-1/2 -translate-y-1/2 pointer-events-auto flex items-center gap-4 bg-[#1a1a1a]/80 backdrop-blur-xl px-6 py-3 rounded-full border border-white/10 shadow-2xl">
                 <button onClick={onClose} className="p-3 bg-white/5 hover:bg-white/20 rounded-full text-white transition-all hover:scale-110 border border-white/5">
                    <X size={24} />
                 </button>
                 <div className="h-8 w-px bg-white/10"></div>
                 <button onClick={() => { handleSound('click'); onToggleFavorite(); }} className="p-3 bg-white/5 hover:bg-white/20 rounded-full transition-all hover:scale-110 border border-white/5 group">
                    <Heart size={20} fill={image.isFavorite ? "currentColor" : "none"} className={image.isFavorite ? "text-red-500" : "text-gray-400 group-hover:text-red-400"} />
                 </button>
                 <span className="text-white font-bold text-lg tracking-wide drop-shadow-md ml-2">{image.name}</span>
             </div>
             
             {/* Center: Comparison Slider Controls (Only visible in comparison mode) */}
             {isComparisonMode && (
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-auto flex items-center gap-2 bg-[#1a1a1a]/80 backdrop-blur-xl rounded-full p-2 border border-white/10 shadow-xl">
                    <button onClick={() => setComparisonType('slider')} className={`p-3 rounded-full transition-all ${comparisonType === 'slider' ? 'bg-primary text-white shadow-glow' : 'text-gray-400 hover:text-white'}`} title="Slider"><Layers size={20} /></button>
                    <button onClick={() => setComparisonType('side-by-side')} className={`p-3 rounded-full transition-all ${comparisonType === 'side-by-side' ? 'bg-primary text-white shadow-glow' : 'text-gray-400 hover:text-white'}`} title="Side by Side"><Columns size={20} /></button>
                </div>
             )}
        </div>

        <div className="flex-1 flex overflow-hidden relative">
            {/* Main Canvas */}
            <div className="w-[72%] h-full flex items-center justify-center relative p-12 group">
                <button onClick={handlePrev} className="absolute left-10 p-6 bg-black/40 hover:bg-black/80 backdrop-blur-xl rounded-full text-white/50 hover:text-white hover:scale-110 transition-all duration-300 z-20 shadow-2xl border border-white/5"><ChevronLeft size={40} /></button>
                <button onClick={handleNext} className="absolute right-10 p-6 bg-black/40 hover:bg-black/80 backdrop-blur-xl rounded-full text-white/50 hover:text-white hover:scale-110 transition-all duration-300 z-20 shadow-2xl border border-white/5"><ChevronRight size={40} /></button>

                <div className="relative max-w-full max-h-full shadow-[0_30px_100px_-20px_rgba(0,0,0,1)] rounded-[2rem] overflow-hidden transition-transform duration-500 ease-out transform group-hover:scale-[1.005]">
                     {isComparisonMode && compareImage ? (
                         comparisonType === 'slider' ? (
                             <div className="relative w-full h-full group/compare">
                                 <img src={image.url} className="max-h-[80vh] object-contain" />
                                 <div className="absolute top-4 left-4 bg-black/60 px-3 py-1 rounded-lg text-white font-mono text-xs backdrop-blur-md border border-white/10 pointer-events-none opacity-0 group-hover/compare:opacity-100 transition-opacity">A: {image.name}</div>
                                 
                                 <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}>
                                     <img src={compareImage.url} className="max-h-[80vh] object-contain w-full h-full" />
                                     <div className="absolute top-4 right-4 bg-black/60 px-3 py-1 rounded-lg text-white font-mono text-xs backdrop-blur-md border border-white/10 pointer-events-none opacity-0 group-hover/compare:opacity-100 transition-opacity">B: {compareImage.name}</div>
                                 </div>
                                 <input type="range" min="0" max="100" value={sliderPosition} onChange={e => setSliderPosition(Number(e.target.value))} className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-30" />
                                 <div className="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_20px_white] z-20 pointer-events-none" style={{ left: `${sliderPosition}%` }} />
                             </div>
                         ) : (
                             <div className="flex gap-4 w-full h-full items-center justify-center">
                                 <div className="relative max-h-[80vh] max-w-[48%] group/imgA">
                                     <img src={image.url} className="max-h-full max-w-full object-contain rounded-2xl border border-white/10" />
                                     <div className="absolute top-4 left-4 bg-black/60 px-3 py-1 rounded-lg text-white font-mono text-xs backdrop-blur-md border border-white/10 opacity-0 group-hover/imgA:opacity-100 transition-opacity">A: {image.name}</div>
                                 </div>
                                 <div className="relative max-h-[80vh] max-w-[48%] group/imgB">
                                     <img src={compareImage.url} className="max-h-full max-w-full object-contain rounded-2xl border border-white/10" />
                                     <div className="absolute top-4 right-4 bg-black/60 px-3 py-1 rounded-lg text-white font-mono text-xs backdrop-blur-md border border-white/10 opacity-0 group-hover/imgB:opacity-100 transition-opacity">B: {compareImage.name}</div>
                                 </div>
                             </div>
                         )
                     ) : (
                         image.type === 'video' ? (
                            <div className="relative group/video">
                                <video ref={videoRef} src={image.url} className="max-h-[80vh] max-w-full rounded-[2rem]" loop={loopMode === LoopMode.LOOP} muted={isMuted} onClick={togglePlay} />
                                {!isPlaying && <div className="absolute inset-0 flex items-center justify-center pointer-events-none"><div className="w-24 h-24 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-glow-lg"><Play size={48} className="text-white fill-white ml-2" /></div></div>}
                                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-[#0a0a0a]/90 backdrop-blur-xl border border-white/10 px-8 py-4 rounded-full flex items-center gap-6 opacity-0 group-hover/video:opacity-100 transition-all duration-300 translate-y-6 group-hover/video:translate-y-0 shadow-2xl">
                                    <button onClick={togglePlay} className="text-white hover:text-primary transition hover:scale-110">{isPlaying ? <Pause size={28} /> : <Play size={28} />}</button>
                                    <div className="h-8 w-px bg-white/10" />
                                    <button onClick={cycleLoopMode} className={`hover:scale-110 transition flex flex-col items-center ${loopMode !== LoopMode.NONE ? 'text-primary' : 'text-gray-400'}`} title={loopMode === LoopMode.BANGARANG ? "Ping Pong Loop" : (loopMode === LoopMode.LOOP ? "Repeat" : "No Loop")}>
                                        {loopMode === LoopMode.BANGARANG ? <Shuffle size={24} /> : <Repeat size={24} />}
                                    </button>
                                    <div className="flex items-center gap-3 bg-white/5 px-4 py-2 rounded-full border border-white/5">
                                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">Speed</span>
                                        <input type="range" min="0.5" max="2" step="0.25" value={playbackRate} onChange={e => {setPlaybackRate(Number(e.target.value)); if(videoRef.current) videoRef.current.playbackRate = Number(e.target.value);}} className="w-24 h-1.5 rounded-full appearance-none bg-gray-600 accent-primary cursor-pointer" />
                                        <span className="text-[10px] font-mono text-white w-6 text-right">{playbackRate}x</span>
                                    </div>
                                    <div className="h-8 w-px bg-white/10" />
                                    <button onClick={() => { setIsMuted(!isMuted); if(videoRef.current) videoRef.current.muted = !isMuted; }} className="text-white hover:text-primary transition hover:scale-110">{isMuted ? <VolumeX size={24} /> : <Volume2 size={24} />}</button>
                                </div>
                            </div>
                         ) : (
                             <img src={image.url} className="max-h-[80vh] max-w-full object-contain rounded-[2rem] shadow-2xl" />
                         )
                     )}
                </div>

                {/* Filmstrip - Floating Pill */}
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 pointer-events-none">
                    <div className="bg-[#1a1a1a]/80 backdrop-blur-2xl border border-white/10 rounded-full p-3 flex gap-4 pointer-events-auto overflow-x-auto shadow-2xl max-w-4xl custom-scrollbar items-center">
                        {allImages.map(img => (
                            <button key={img.id} onClick={() => { handleSound('hover'); isComparisonMode ? setCompareImageId(img.id) : onSelect(img.id); }} className={`relative h-16 w-16 flex-shrink-0 rounded-2xl overflow-hidden border-2 transition-all hover:scale-110 ${img.id === image.id ? 'border-primary shadow-glow ring-2 ring-primary/20 scale-105' : 'border-transparent opacity-50 hover:opacity-100'}`}>
                                <img src={img.url} className="w-full h-full object-cover" />
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Sidebar (Right) - Floating Panel */}
            <div className="w-[28%] h-full p-6 relative z-20">
                <div className="w-full h-full bg-[#1c1c1e]/90 backdrop-blur-3xl border border-white/10 rounded-[2rem] shadow-2xl flex flex-col overflow-hidden">
                    {/* Integrated Controls */}
                    <div className="p-6 border-b border-white/5 space-y-4">
                        <div className="flex gap-3">
                            <button onClick={() => { handleSound('click'); onAddToPlaylist(image.id); }} className="flex-1 py-4 hover:bg-white/10 rounded-2xl text-gray-300 hover:text-white transition flex items-center justify-center gap-2 bg-black/20 border border-white/5 hover:border-white/20" title="Add to Playlist"><List size={18} /> <span className="text-xs font-bold">Playlist</span></button>
                            <button onClick={() => { handleSound('click'); setIsComparisonMode(!isComparisonMode); }} className={`flex-1 py-4 rounded-2xl transition flex items-center justify-center gap-2 border border-white/5 ${isComparisonMode ? 'bg-primary text-white shadow-lg' : 'bg-black/20 hover:bg-white/10 text-gray-300 hover:text-white'}`} title="Comparison Mode"><SplitSquareHorizontal size={18} /> <span className="text-xs font-bold">Compare</span></button>
                        </div>
                    </div>

                    <div className="flex border-b border-white/5 bg-black/10 px-6 pt-2">
                        {['info', 'workflow'].map(tab => (
                            <button key={tab} onClick={() => { handleSound('click'); setActiveTab(tab as any); }} className={`flex-1 py-4 text-xs font-bold uppercase tracking-wider transition-colors relative rounded-t-xl ${activeTab === tab ? 'text-white bg-white/5' : 'text-gray-500 hover:text-gray-300'}`}>
                                {tab}
                                {activeTab === tab && <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-primary rounded-full shadow-glow" />}
                            </button>
                        ))}
                    </div>

                    <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                        {activeTab === 'info' && (
                            <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                                <h2 className="text-2xl font-bold text-white leading-tight">{image.name}</h2>
                                <div className="p-6 rounded-3xl bg-black/20 border border-white/5 space-y-3">
                                    <div className="flex justify-between text-xs text-gray-400"><span>Size</span><span className="text-white font-mono">{(image.file.size/1024/1024).toFixed(2)} MB</span></div>
                                    <div className="flex justify-between text-xs text-gray-400"><span>Date</span><span className="text-white font-mono">{new Date(image.createdAt).toLocaleDateString()}</span></div>
                                    {parsedMetadata?.resolution && <div className="flex justify-between text-xs text-gray-400"><span>Resolution</span><span className="text-white font-mono">{parsedMetadata.resolution}</span></div>}
                                </div>
                                {parsedMetadata ? (
                                    <div className="space-y-4">
                                        <div className="flex items-center gap-2 text-primary text-xs font-bold uppercase tracking-wider"><Cpu size={14} /> Generation Data</div>
                                        <div className="grid grid-cols-2 gap-3">
                                             <div className="bg-white/5 p-4 rounded-2xl border border-white/5"><span className="text-[10px] text-gray-500 uppercase block mb-1">Seed</span><span className="text-xs font-mono text-white break-all">{parsedMetadata.seed ?? 'N/A'}</span></div>
                                             <div className="bg-white/5 p-4 rounded-2xl border border-white/5"><span className="text-[10px] text-gray-500 uppercase block mb-1">CFG / Steps</span><span className="text-xs font-mono text-white">{parsedMetadata.cfg ?? '?'} / {parsedMetadata.steps ?? '?'}</span></div>
                                             <div className="bg-white/5 p-4 rounded-2xl border border-white/5 col-span-2"><span className="text-[10px] text-gray-500 uppercase block mb-1">Diffusion Model</span><span className="text-xs font-mono text-yellow-300 break-all">{parsedMetadata.model}</span></div>
                                             <div className="bg-white/5 p-4 rounded-2xl border border-white/5 col-span-2"><span className="text-[10px] text-gray-500 uppercase block mb-1">Sampler</span><span className="text-xs font-mono text-purple-300">{parsedMetadata.sampler} ({parsedMetadata.scheduler})</span></div>
                                        </div>
                                        {parsedMetadata.positive && <div className="p-4 bg-green-900/20 border border-green-500/30 rounded-2xl text-[11px] text-green-200 leading-relaxed max-h-32 overflow-y-auto custom-scrollbar">{parsedMetadata.positive}</div>}
                                        {parsedMetadata.negative && <div className="p-4 bg-red-900/20 border border-red-500/30 rounded-2xl text-[11px] text-red-200 leading-relaxed max-h-32 overflow-y-auto custom-scrollbar">{parsedMetadata.negative}</div>}
                                    </div>
                                ) : <div className="p-8 border border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center text-gray-500 gap-2"><FileJson size={32} /><span className="text-xs">No parsable metadata.</span></div>}
                            </div>
                        )}
                        {activeTab === 'workflow' && (
                            <div className="space-y-8 animate-in slide-in-from-right-4 duration-300">
                                {image.metadata?.workflow ? (
                                     <div className="group h-full flex flex-col">
                                        <div className="flex items-center justify-between mb-3"><span className="text-xs font-bold text-primary uppercase tracking-wider">Workflow Graph</span><button onClick={() => handleCopy(JSON.stringify(image.metadata!.workflow))} className="opacity-0 group-hover:opacity-100 transition"><Copy size={14} className="text-gray-400 hover:text-white" /></button></div>
                                        <div className="p-5 bg-black/30 rounded-3xl border border-primary/20 text-[10px] font-mono text-purple-100/80 overflow-auto custom-scrollbar flex-1 shadow-inner">{JSON.stringify(image.metadata.workflow, null, 2)}</div>
                                        <button className="w-full mt-6 py-4 rounded-2xl bg-primary/10 hover:bg-primary/30 text-primary hover:brightness-125 border border-primary/20 transition flex items-center justify-center gap-2 text-xs font-bold tracking-wide"><Download size={16} /> DOWNLOAD JSON</button>
                                     </div>
                                ) : <div className="text-center text-gray-500 py-12 flex flex-col items-center gap-2"><div className="p-3 rounded-full bg-white/5"><FileJson size={24} /></div><span>No ComfyUI Metadata</span></div>}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    </div>
  );
};

export default ImageViewer;