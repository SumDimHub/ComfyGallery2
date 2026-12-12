
import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { 
  LayoutGrid, Upload, Settings, Search, Trash2, CheckSquare, X, Check, Wand2, Loader2,
  Folder, FolderOpen, Video, SplitSquareHorizontal, Lock, ChevronRight, ChevronDown, 
  Shuffle, Archive, Keyboard, Scissors, List, Filter, RefreshCw, ScanEye, MousePointer2, 
  Sparkles, Globe, MapPin, Copy, FileText, Square, Monitor, Smartphone, Tablet, Film, GripVertical,
  PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, Heart, Repeat, Plus, Music,
  LogOut, FolderInput, Command, Clock, Cpu, FileJson, Download, Grid, ShieldAlert, Zap,
  EyeIcon, Power, Database, ImageIcon, Play, Pause, Table, ShieldCheck, Fingerprint, Brain, Aperture
} from './components/Icons';
import ImageViewer from './components/ImageViewer';
import SettingsPanel from './components/Settings';
import { GalleryImage, Tab, AppSettings, DEFAULT_SETTINGS, FolderNode, ViewMode, Playlist, FilterState, ContextMenuState } from './types';
import { extractComfyMetadata, readFileAsBase64, isVideo, buildFolderTree, createZipArchive, parseComfyMetadata, stitchImagesToCanvas, createVideoFromImages } from './utils/fileHelpers';
import { playSound } from './utils/soundUtils';
import { v4 as uuidv4 } from 'uuid';
import { motion, AnimatePresence } from 'framer-motion';

// --- Color Utils ---
const getColorHex = (name: string): string => {
    switch (name) {
        case 'purple': return '#9333ea';
        case 'green': return '#22c55e';
        case 'red': return '#ef4444';
        case 'orange': return '#f97316';
        case 'pink': return '#ec4899';
        case 'cyan': return '#06b6d4';
        case 'hyper': return '#6366f1'; 
        default: return '#3b82f6'; // blue
    }
};

const getGradientValue = (name: string): string | null => {
    switch (name) {
        case 'hyper': return 'linear-gradient(135deg, #6366f1, #ec4899)';
        default: return null;
    }
}

// --- Explorer Row Component (List View) ---
const ExplorerRow = React.memo(({ 
    img, 
    isSelected, 
    isActive, 
    onContextMenu, 
    onClick 
}: { 
    img: GalleryImage, 
    isSelected: boolean, 
    isActive: boolean, 
    onContextMenu: (e: React.MouseEvent) => void,
    onClick: (e: React.MouseEvent) => void
}) => {
    return (
        <div 
            className={`
                group flex items-center px-4 py-2 border-b border-white/5 transition-all cursor-pointer relative overflow-hidden
                ${isSelected ? 'bg-primary/20 hover:bg-primary/30' : 'hover:bg-white/5'}
                ${isActive ? 'bg-white/5' : ''}
            `}
            onClick={onClick}
            onContextMenu={onContextMenu}
        >
             {/* Thumbnail */}
             <div className="w-10 h-10 shrink-0 rounded-lg overflow-hidden bg-black/40 relative border border-white/10 shadow-sm mr-4 group-hover:scale-105 transition-transform">
                 {img.type === 'video' ? (
                     <video src={img.url} className="w-full h-full object-cover" muted />
                 ) : img.type === 'json' ? (
                     <div className="flex items-center justify-center w-full h-full"><FileJson size={18} className="text-yellow-500"/></div>
                 ) : (
                     <img src={img.url} className="w-full h-full object-cover" loading="lazy" />
                 )}
                 {isSelected && <div className="absolute inset-0 bg-primary/20 flex items-center justify-center"><Check size={16} className="text-white drop-shadow-md" strokeWidth={3} /></div>}
             </div>
             
             {/* Name */}
             <div className="flex-1 min-w-0 mr-4">
                 <div className={`font-medium text-sm truncate ${isSelected ? 'text-white' : 'text-[var(--text-main)]'}`}>{img.name}</div>
                 <div className="flex items-center gap-2 mt-0.5">
                     {img.isFavorite && <Heart size={10} className="text-red-500" fill="currentColor"/>}
                     {(img.metadata?.workflow || img.metadata?.prompt) && <div className="text-[9px] px-1.5 rounded-sm bg-white/10 text-[var(--text-dim)] uppercase tracking-wide">Meta</div>}
                 </div>
             </div>

             {/* Metadata Columns */}
             <div className="w-40 px-2 text-xs text-[var(--text-dim)] hidden md:block font-mono">
                 {new Date(img.file.lastModified).toLocaleString()}
             </div>
             <div className="w-24 px-2 text-xs text-[var(--text-dim)] hidden sm:block uppercase">
                 {img.type}
             </div>
             <div className="w-24 px-2 text-xs text-[var(--text-dim)] text-right hidden sm:block font-mono">
                 {(img.file.size / 1024 / 1024).toFixed(2)} MB
             </div>
             
             {/* Hover Actions */}
             <div className="absolute right-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 bg-black/60 backdrop-blur rounded-lg p-1">
                 <button className="p-1 hover:bg-white/20 rounded text-gray-300 hover:text-white"><EyeIcon size={14}/></button>
             </div>
        </div>
    )
});

// --- Optimized Image Card Component (Adaptive) ---
const ImageCard = React.memo(({ 
    img, 
    isSelected, 
    isActive, 
    onContextMenu, 
    onClick, 
    performanceMode,
    layout,
    memorySaver,
    hardwareAcceleration,
    nsfwBlur,
    videoAutoplay,
    thumbnailMode
}: { 
    img: GalleryImage, 
    isSelected: boolean, 
    isActive: boolean, 
    onContextMenu: (e: React.MouseEvent) => void,
    onClick: (e: React.MouseEvent) => void,
    performanceMode: boolean,
    layout: string,
    memorySaver: boolean,
    hardwareAcceleration: boolean,
    nsfwBlur: boolean,
    videoAutoplay: boolean,
    thumbnailMode: 'normal' | 'compact'
}) => {
    const [localUrl, setLocalUrl] = useState<string | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isVisible, setIsVisible] = useState(false);

    // Optimized Lazy Loading Logic
    useEffect(() => {
        // If memory saver is off and we are already visible/loaded, do nothing (keep loaded)
        if (!memorySaver && isVisible && localUrl) return;

        const observer = new IntersectionObserver((entries) => {
            const isIntersecting = entries[0].isIntersecting;
            
            if (memorySaver) {
                // In memory saver mode, we toggle visibility to unmount video elements
                setIsVisible(isIntersecting);
                if (isIntersecting && !localUrl) {
                    setLocalUrl(img.url || URL.createObjectURL(img.file));
                }
            } else {
                // Standard mode: Load once and keep
                if (isIntersecting) {
                    setIsVisible(true);
                    setLocalUrl(img.url || URL.createObjectURL(img.file));
                    observer.disconnect();
                }
            }
        }, { rootMargin: '300px' });

        if (containerRef.current) observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, [memorySaver, img.url, img.file, isVisible, localUrl]);

    // Autoplay Logic
    useEffect(() => {
        if (img.type === 'video' && videoRef.current) {
            if (isVisible && videoAutoplay && localUrl) {
                videoRef.current.play().catch(() => {});
            } else {
                videoRef.current.pause();
            }
        }
    }, [isVisible, videoAutoplay, localUrl, img.type]);

    return (
        <motion.div 
            ref={containerRef}
            onContextMenu={onContextMenu}
            onClick={onClick}
            className={`
                relative border transition-all duration-300 group cursor-pointer inline-block w-full mb-4 break-inside-avoid
                ${layout === 'compact' ? 'rounded-md' : 'rounded-[1rem]'}
                ${isSelected ? 'border-primary shadow-[0_0_0_4px_rgba(0,0,0,0.5),0_0_0_6px_var(--accent)]' : 'border-[var(--border-color)] hover:border-[var(--text-dim)] hover:shadow-lg'}
                ${isActive ? 'ring-2 ring-white/50' : ''}
                bg-[var(--bg-card)]
                ${hardwareAcceleration ? 'transform-gpu translate-z-0' : ''}
                overflow-hidden
            `}
            style={{ 
                willChange: hardwareAcceleration ? 'transform, opacity' : 'auto',
                contain: 'content',
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden'
            }}
        >
            {isVisible && localUrl ? (
                <>
                    <div className={`w-full transition-all duration-500 overflow-hidden ${layout === 'compact' ? 'rounded-md' : 'rounded-[1rem]'} ${nsfwBlur ? 'blur-xl group-hover:blur-0' : ''} ${thumbnailMode === 'compact' ? 'aspect-square' : ''}`}>
                        {img.type === 'video' ? (
                            <div className="w-full h-full relative">
                                <motion.video 
                                    layoutId={`media-${img.id}`}
                                    ref={videoRef}
                                    src={localUrl} 
                                    className={`w-full ${thumbnailMode === 'compact' ? 'h-full object-cover' : 'h-auto object-contain'} opacity-80 group-hover:opacity-100 transition-opacity`} 
                                    muted 
                                    loop 
                                    preload="metadata"
                                    playsInline
                                    disablePictureInPicture
                                    onMouseOver={e => !performanceMode && !videoAutoplay && e.currentTarget.play()} 
                                    onMouseOut={e => {
                                        if(!videoAutoplay) {
                                            e.currentTarget.pause(); 
                                        }
                                    }} 
                                />
                                <div className="absolute top-2 right-2 bg-black/60 backdrop-blur rounded-full p-2"><Film size={12} className="text-white" /></div>
                            </div>
                        ) : img.type === 'json' ? (
                            <div className="w-full h-full aspect-[4/5] flex flex-col items-center justify-center bg-white/5 group-hover:bg-white/10 transition-colors gap-3 p-4">
                                <FileJson size={48} className="text-yellow-500 opacity-80" />
                                <span className="text-[10px] font-mono text-[var(--text-dim)] border border-white/10 px-2 py-1 rounded-md">JSON</span>
                            </div>
                        ) : (
                            <motion.img 
                                layoutId={`media-${img.id}`}
                                src={localUrl} 
                                className={`w-full ${thumbnailMode === 'compact' ? 'h-full object-cover' : 'h-auto object-contain'} transition-opacity duration-500 ${!performanceMode ? 'hover:brightness-110' : ''}`} 
                                loading="lazy" 
                            />
                        )}
                    </div>
                    
                    <div className="absolute top-2 left-2 flex gap-1 pointer-events-none z-10">
                         {(img.metadata?.workflow || img.type === 'json') && <div className="p-1.5 bg-green-500/80 backdrop-blur rounded-full text-white shadow-sm"><FileText size={12} /></div>}
                         {img.isFavorite && <div className="p-1.5 bg-red-500/80 backdrop-blur rounded-full text-white shadow-sm"><Heart size={12} fill="currentColor" /></div>}
                         {isSelected && <div className="p-1.5 bg-primary text-white rounded-full shadow-sm animate-in zoom-in"><Check size={12} strokeWidth={4} /></div>}
                         {nsfwBlur && <div className="p-1.5 bg-red-500 text-white rounded-full shadow-sm"><EyeIcon size={12} /></div>}
                    </div>
                </>
            ) : (
                <div className={`w-full bg-white/5 animate-pulse rounded-[1rem] ${thumbnailMode === 'compact' ? 'aspect-square' : 'h-40'}`} />
            )}
        </motion.div>
    );
});

// --- Shutdown Screen Component ---
const ShutdownScreen = () => {
    const [logs, setLogs] = useState<string[]>([]);
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        const sequence = [
            { text: "Stopping background services...", time: 0 },
            { text: "Syncing library databases...", time: 800 },
            { text: "Releasing GPU resources...", time: 1500 },
            { text: "Saving user preferences...", time: 2200 },
            { text: "Closing secure session...", time: 3000 },
            { text: "System halted.", time: 3800 },
        ];

        sequence.forEach((step, index) => {
            setTimeout(() => {
                setLogs(prev => [...prev, `> ${step.text}`]);
                setProgress(((index + 1) / sequence.length) * 100);
            }, step.time);
        });

        setTimeout(() => {
            try {
                window.close();
                document.body.innerHTML = `
                    <div style="height:100vh;width:100vw;background:#000;color:#333;display:flex;align-items:center;justify-content:center;font-family:monospace;flex-direction:column;gap:20px;">
                        <div style="color:#ef4444;font-size:24px;">System Halted</div>
                        <div style="font-size:12px;">It is now safe to close this window.</div>
                    </div>
                `;
            } catch (e) {
                console.error("Shutdown failed", e);
            }
        }, 4500);
    }, []);

    return (
        <div className="h-screen w-screen bg-[#050505] flex flex-col items-center justify-center relative overflow-hidden font-mono select-none" style={{cursor: 'none'}}>
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_#1a1a1a_0%,_#000000_100%)] z-0"></div>
            <div className="absolute inset-0 z-0 opacity-20" style={{backgroundImage: 'linear-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.05) 1px, transparent 1px)', backgroundSize: '40px 40px'}}></div>
            <div className="z-10 flex flex-col items-center w-full max-w-lg p-10 space-y-12">
                <div className="relative">
                    <div className="w-24 h-24 bg-white/5 rounded-3xl border border-white/10 flex items-center justify-center shadow-[0_0_50px_-10px_rgba(239,68,68,0.3)]">
                        <Power size={40} className="text-red-500 animate-pulse" />
                    </div>
                    <div className="absolute -inset-4 border border-white/5 rounded-[2rem] animate-spin-slow opacity-50"></div>
                </div>
                <div className="w-full space-y-3">
                    <div className="flex justify-between text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">
                        <span>Shutting Down</span>
                        <span>{Math.round(progress)}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-gray-900 rounded-full overflow-hidden border border-white/5">
                        <div className="h-full bg-gradient-to-r from-red-600 to-red-400 transition-all duration-300 ease-out shadow-[0_0_10px_rgba(239,68,68,0.5)]" style={{ width: `${progress}%` }} />
                    </div>
                </div>
                <div className="w-full h-32 font-mono text-[11px] text-gray-400 space-y-1.5 flex flex-col items-start justify-end opacity-80">
                    {logs.map((log, i) => (
                        <div key={i} className="w-full truncate border-l-2 border-transparent animate-in slide-in-from-bottom-2 fade-in duration-300 first:border-red-500 pl-2">
                            <span className="text-gray-600 mr-2">[{new Date().toLocaleTimeString('en-US', {hour12: false, hour:'2-digit', minute:'2-digit', second:'2-digit'})}]</span>
                            {log}
                        </div>
                    ))}
                </div>
            </div>
            <div className="absolute bottom-8 text-[9px] text-gray-700 tracking-widest uppercase">ComfyGallery System v3.0</div>
        </div>
    );
};

type ViewType = 'folder' | 'favorites' | 'playlist';

export const App: React.FC = () => {
  // --- Global State ---
  const [settings, setSettings] = useState<AppSettings>(() => {
      try {
          const saved = localStorage.getItem('comfyGallerySettings');
          return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
      } catch (e) {
          console.warn("Failed to load settings", e);
          return DEFAULT_SETTINGS;
      }
  });

  const [isAuthenticated, setIsAuthenticated] = useState(!settings.enablePassword || !localStorage.getItem('comfyGalleryPassword'));
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState(false);
  const [isShutdown, setIsShutdown] = useState(false);
  const [showShortcutHelp, setShowShortcutHelp] = useState(false);
  const [viewportMode, setViewportMode] = useState<'pc' | 'tablet' | 'mobile'>('pc');
  
  // Auto-save settings
  useEffect(() => {
      const timer = setTimeout(() => {
          try {
              localStorage.setItem('comfyGallerySettings', JSON.stringify(settings));
          } catch (e) {
              console.error("Failed to save settings to localStorage", e);
          }
      }, 1000);
      return () => clearTimeout(timer);
  }, [settings]);

  const [activeTab, setActiveTab] = useState<Tab>(Tab.GALLERY);
  
  // --- Layout State ---
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true);
  const [rightSidebarOpen, setRightSidebarOpen] = useState(false); 
  const [leftSidebarWidth, setLeftSidebarWidth] = useState(280);
  const [rightSidebarWidth, setRightSidebarWidth] = useState(380);
  const [isResizing, setIsResizing] = useState(false); 
  const isResizingLeft = useRef(false);
  const isResizingRight = useRef(false);
  
  // --- Data State ---
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [folderTree, setFolderTree] = useState<FolderNode>({ name: 'Root', path: '', children: [], files: [] });
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  
  // --- Navigation State ---
  const [activeView, setActiveView] = useState<ViewType>('folder');
  const [activeFolderPath, setActiveFolderPath] = useState<string>(''); 
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);

  // --- UI State ---
  const [selectedMetadataImageId, setSelectedMetadataImageId] = useState<string | null>(null);
  const [fullscreenImageId, setFullscreenImageId] = useState<string | null>(null);
  const [comparisonTargetId, setComparisonTargetId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({ visible: false, x: 0, y: 0 });
  const [playlistModalOpen, setPlaylistModalOpen] = useState(false);
  const [playlistTargetIds, setPlaylistTargetIds] = useState<string[]>([]);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  
  // --- Filter State ---
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
      startDate: '',
      endDate: '',
      mediaType: 'all',
      fileExtensions: [],
      hasMetadata: false,
      favoritesOnly: false,
      searchScope: 'local'
  });
  const filterRef = useRef<HTMLDivElement>(null);

  // --- Selection ---
  const [selectedImageIds, setSelectedImageIds] = useState<Set<string>>(new Set());
  const [lastSelectedId, setLastSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest'|'oldest'|'nameAsc'|'nameDesc'>('newest');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const clickTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // --- Filtering & Sorting Logic ---
  const filteredImages = useMemo(() => {
    let result = [...images];
    
    // EXCLUSION LOGIC
    if (settings.excludedPaths.length > 0) {
        result = result.filter(img => {
            return !settings.excludedPaths.some(exPath => {
                const normalizedPath = img.path.replace(/\\/g, '/').replace(/\/+$/, '');
                const normalizedExcluded = exPath.replace(/\\/g, '/').replace(/\/+$/, '');
                return normalizedPath === normalizedExcluded || normalizedPath.startsWith(`${normalizedExcluded}/`);
            });
        });
    }

    if (filters.searchScope === 'local') {
        if (activeView === 'playlist' && activePlaylistId) {
            const playlist = playlists.find(p => p.id === activePlaylistId);
            if (playlist) {
                const ids = new Set(playlist.items);
                result = result.filter(img => ids.has(img.id));
            } else result = [];
        } else if (activeView === 'favorites') {
            result = result.filter(img => favoriteIds.has(img.id));
        } else if (activeView === 'folder' && activeFolderPath) {
             result = result.filter(img => {
                const imgDir = (img.file.webkitRelativePath || 'Imports').split('/').slice(0, -1).join('/');
                return imgDir === activeFolderPath || imgDir.startsWith(`${activeFolderPath}/`);
            });
        }
    }
    result = result.map(img => ({...img, isFavorite: favoriteIds.has(img.id)}));
    if (filters.mediaType !== 'all') result = result.filter(img => img.type === filters.mediaType);
    if (filters.startDate) {
        const [y, m, d] = filters.startDate.split('-').map(Number);
        const start = new Date(y, m - 1, d, 0, 0, 0).getTime();
        result = result.filter(img => (img.file.lastModified || img.createdAt) >= start);
    }
    if (filters.endDate) {
        const [y, m, d] = filters.endDate.split('-').map(Number);
        const end = new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
        result = result.filter(img => (img.file.lastModified || img.createdAt) <= end);
    }
    if (filters.hasMetadata) result = result.filter(img => img.metadata && (img.metadata.workflow || img.metadata.prompt));
    if (filters.favoritesOnly && activeView !== 'favorites') result = result.filter(img => favoriteIds.has(img.id));
    if (searchQuery) {
        const q = searchQuery.toLowerCase().trim();
        result = result.filter(img => img.name.toLowerCase().includes(q) || JSON.stringify(img.metadata).toLowerCase().includes(q));
    }
    if (settings.shuffle) {
        // Fisher-Yates avoids the biased comparator-based shuffle.
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
    }
    else {
        result = result.sort((a, b) => {
            if (sortOrder === 'newest') return b.createdAt - a.createdAt;
            if (sortOrder === 'oldest') return a.createdAt - b.createdAt;
            if (sortOrder === 'nameAsc') return a.name.localeCompare(b.name);
            return b.name.localeCompare(a.name);
        });
    }
    return result;
  }, [images, activeView, activePlaylistId, activeFolderPath, searchQuery, sortOrder, settings.shuffle, filters, favoriteIds, playlists, settings.excludedPaths]);


  // --- Dynamic UI Adaptation based on Viewport ---
  useEffect(() => {
    const handleResize = () => {
        const width = window.innerWidth;
        if (width < 640) { // sm
            setViewportMode('mobile');
        } else if (width < 1024) { // lg
            setViewportMode('tablet');
        } else {
            setViewportMode('pc');
        }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    // Viewport changes should adapt navigation, not overwrite the user's saved layout.
    if (viewportMode === 'mobile') {
        setLeftSidebarOpen(false);
        setRightSidebarOpen(false);
    } else if (viewportMode === 'tablet') {
        setLeftSidebarOpen(false);
    } else {
        setLeftSidebarOpen(true);
    }
  }, [viewportMode]);

  // --- Auto Logout Timer ---
  useEffect(() => {
      if (!isAuthenticated || !settings.enablePassword) return; 
      let timer: ReturnType<typeof setTimeout>;
      const resetTimer = () => {
          clearTimeout(timer);
          timer = setTimeout(() => { handleLogOff(); }, settings.autoLockTimeout);
      };
      window.addEventListener('mousemove', resetTimer);
      window.addEventListener('keypress', resetTimer);
      window.addEventListener('click', resetTimer);
      resetTimer();
      return () => {
          clearTimeout(timer);
          window.removeEventListener('mousemove', resetTimer);
          window.removeEventListener('keypress', resetTimer);
          window.removeEventListener('click', resetTimer);
      };
  }, [isAuthenticated, settings.autoLockTimeout, settings.enablePassword]);

  // --- Filter Click Outside ---
  useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
          if (filterRef.current && filterRef.current.contains(event.target as Node)) return;
          if (showFilters) setShowFilters(false);
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showFilters]);

  const handleRemoveImage = (id: string) => {
      const img = images.find(i => i.id === id);
      if (img && img.url) URL.revokeObjectURL(img.url);
      setImages(prev => { const next = prev.filter(i => i.id !== id); setFolderTree(buildFolderTree(next)); return next; });
  };
  const toggleFavorite = (id: string) => {
      setFavoriteIds(prev => { const newSet = new Set(prev); if(newSet.has(id)) newSet.delete(id); else newSet.add(id); return newSet; });
  };
  const handleRemoveSelected = () => {
      setImages(prev => {
          const remaining = prev.filter(img => { if (selectedImageIds.has(img.id)) { if(img.url) URL.revokeObjectURL(img.url); return false; } return true; });
          setFolderTree(buildFolderTree(remaining)); return remaining;
      });
      setSelectedImageIds(new Set()); setLastSelectedId(null); handleSound('success');
  };

  useEffect(() => {
    const applyTheme = () => {
        let themeToApply = settings.theme;
        if (themeToApply === 'auto') themeToApply = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        document.body.className = `theme-${themeToApply}`;
        const root = document.documentElement;
        let accent = settings.primaryColor === 'custom' ? settings.customGradientStart : getColorHex(settings.primaryColor);
        let gradient = settings.primaryColor === 'custom' ? `linear-gradient(135deg, ${settings.customGradientStart}, ${settings.customGradientEnd})` : (getGradientValue(settings.primaryColor) || accent);
        root.style.setProperty('--accent', accent);
        root.style.setProperty('--accent-glow', accent + '80');
        root.style.setProperty('--accent-bg', gradient);
        
        let glowStrength = '0px';
        let hoverTransform = 'none';
        
        if (settings.hoverEffect === 'strong') {
            glowStrength = '25px';
            hoverTransform = 'translateY(-2px)';
        } else if (settings.hoverEffect === 'subtle') {
            glowStrength = '12px';
            hoverTransform = 'translateY(-1px)';
        }
        
        root.style.setProperty('--glow-strength', glowStrength);
        root.style.setProperty('--hover-transform', hoverTransform);
    };
    applyTheme();
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => { if (settings.theme === 'auto') applyTheme(); };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [settings.theme, settings.primaryColor, settings.customGradientStart, settings.customGradientEnd, settings.hoverEffect]);

  const handleSound = useCallback((type: any) => { 
      if ((type === 'click' || type === 'hover') && !settings.enableInterfaceSounds) return;
      if ((type === 'login' || type === 'logout') && !settings.enableSystemSounds) return;
      playSound(type); 
  }, [settings.enableInterfaceSounds, settings.enableSystemSounds]);

  const handleContextMenu = useCallback((e: React.MouseEvent, imageId?: string) => { 
      e.preventDefault(); 
      e.stopPropagation();
      setContextMenu({ visible: true, x: e.clientX, y: e.clientY, targetId: imageId }); 
  }, []);
  
  const closeContextMenu = () => { setContextMenu(prev => ({ ...prev, visible: false })); setSortMenuOpen(false); };
  const toggleSelection = useCallback((id: string) => { setSelectedImageIds(prev => { const newSet = new Set(prev); if (newSet.has(id)) newSet.delete(id); else newSet.add(id); return newSet; }); }, []);
  const selectAll = useCallback(() => { setSelectedImageIds(new Set(filteredImages.map(i => i.id))); closeContextMenu(); }, [filteredImages]);
  const deselectAll = useCallback(() => { setSelectedImageIds(new Set()); closeContextMenu(); }, []);

  // --- Revised Click Handling: Single vs Double Click ---
  const handleImageClick = (e: React.MouseEvent, id: string) => {
      e.stopPropagation(); 
      handleSound('click');

      // Modifier keys: Immediate Selection logic, bypass sidebar logic
      if (e.shiftKey && lastSelectedId) {
          const startIdx = filteredImages.findIndex(i => i.id === lastSelectedId);
          const endIdx = filteredImages.findIndex(i => i.id === id);
          if (startIdx !== -1 && endIdx !== -1) {
              const min = Math.min(startIdx, endIdx);
              const max = Math.max(startIdx, endIdx);
              const range = filteredImages.slice(min, max + 1);
              setSelectedImageIds(prev => { const newSet = new Set(prev); range.forEach(item => newSet.add(item.id)); return newSet; });
          }
          return;
      } else if (e.ctrlKey || e.metaKey) { 
          toggleSelection(id); 
          setLastSelectedId(id);
          return;
      }

      // Check for Double Click
      if (clickTimeoutRef.current) {
          clearTimeout(clickTimeoutRef.current);
          clickTimeoutRef.current = null;
          // Double Click Action: Open Viewer
          setFullscreenImageId(id);
          return;
      }

      // Single Click Action: Select & Open Inspector (Delayed)
      setSelectedImageIds(new Set([id])); 
      setLastSelectedId(id); 
      setSelectedMetadataImageId(id); 

      // Delay opening sidebar to wait for potential double click
      clickTimeoutRef.current = setTimeout(() => {
          clickTimeoutRef.current = null;
          // Only open if not already open
          if (!rightSidebarOpen && viewportMode !== 'mobile') {
              setRightSidebarOpen(true);
          }
      }, 250); // 250ms wait window
  };

  const processFiles = async (files: File[]) => {
    // Bound concurrent reads/parsing to avoid transient memory spikes on large imports.
    const newImages = new Array<GalleryImage>(files.length);
    let nextIndex = 0;
    const worker = async () => {
      while (true) {
        const index = nextIndex++;
        if (index >= files.length) return;
        const file = files[index];
        try {
          if (file.name.toLowerCase().endsWith('.json') || file.type === 'application/json') {
            let metadata: any = {};
            try {
              const json = JSON.parse(await file.text());
              if (json?.nodes && Array.isArray(json.nodes)) metadata.workflow = json;
              else metadata.prompt = json;
            } catch (error) { console.warn(`Skipping invalid workflow JSON: ${file.name}`, error); }
            newImages[index] = { id: uuidv4(), file, url: '', name: file.name, type: 'json', path: file.webkitRelativePath || 'Imports', metadata, createdAt: Date.now(), isProcessing: false };
            continue;
          }
          const type = isVideo(file) ? 'video' : 'image';
          let metadata;
          if (type === 'image') {
            try { metadata = await extractComfyMetadata(file); }
            catch (error) { console.warn(`Could not read metadata from ${file.name}`, error); }
          }
          newImages[index] = { id: uuidv4(), file, url: URL.createObjectURL(file), name: file.name, type, path: file.webkitRelativePath || 'Imports', metadata, createdAt: Date.now(), isProcessing: false };
        } catch (error) { console.error(`Failed to import ${file.name}`, error); }
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, files.length) }, () => worker()));
    const imported = newImages.filter((image): image is GalleryImage => Boolean(image));
    if (imported.length === 0) return;
    setImages(prev => { const updated = [...prev, ...imported]; setFolderTree(buildFolderTree(updated)); return updated; });
    handleSound('success');
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => { if (event.target.files) await processFiles(Array.from(event.target.files) as File[]); if (fileInputRef.current) fileInputRef.current.value = ''; if (folderInputRef.current) folderInputRef.current.value = ''; };
  const handleLogin = (e: React.FormEvent) => { 
      e.preventDefault(); 
      const storedPass = localStorage.getItem('comfyGalleryPassword');
      if (storedPass && passwordInput === storedPass) { handleSound('login'); setIsAuthenticated(true); } 
      else { handleSound('error'); setAuthError(true); setTimeout(() => setAuthError(false), 500); } 
  };
  const handleLogOff = () => { handleSound('logout'); setIsAuthenticated(false); setPasswordInput(''); };
  const handleShutdown = () => { handleSound('logout'); setIsShutdown(true); };

  const getContainerClass = () => {
      switch (settings.layout) {
          case 'full': return 'gap-0';
          case 'compact': return 'gap-1';
          default: return 'gap-4'; 
      }
  };

  const getPanelClass = () => {
      switch (settings.layout) {
          case 'full': return '';
          case 'compact': return 'rounded-lg';
          default: return 'rounded-[1.5rem]'; 
      }
  };

  // --- Handlers (Existing) ---
  const handleRefreshLibrary = () => {
      handleSound('click');
      if (confirm("Reload all items? This clears current view caches.")) {
          setImages(prev => prev.map(img => ({...img, url: img.url || URL.createObjectURL(img.file)})));
      }
  };

  const handleReIndex = async () => {
      handleSound('click');
      alert("Re-indexing metadata for " + images.length + " items...");
      handleSound('success');
  }

  const handleCreatePlaylist = () => {
    const name = prompt("Enter playlist name:");
    if (name) {
        const newPlaylist: Playlist = { id: uuidv4(), name, items: [] };
        setPlaylists(prev => [...prev, newPlaylist]);
        handleSound('success');
    }
  };
  const handleAddToPlaylist = (playlistId: string) => {
      if (playlistTargetIds.length === 0) return;
      setPlaylists(prev => prev.map(p => {
          if (p.id === playlistId) {
              const newItems = Array.from(new Set([...p.items, ...playlistTargetIds]));
              return { ...p, items: newItems };
          }
          return p;
      }));
      setPlaylistModalOpen(false);
      setPlaylistTargetIds([]);
      handleSound('success');
  };
  const openPlaylistModal = (ids: string[]) => {
      setPlaylistTargetIds(ids);
      setPlaylistModalOpen(true);
      closeContextMenu();
  };
  const handleStitchImages = async (ids: string[]) => {
      if(ids.length === 0) return;
      const targets = images.filter(i => ids.includes(i.id) && i.type === 'image');
      if (targets.length === 0) { alert("Please select images to stitch."); return; }
      try {
          const dataUrl = await stitchImagesToCanvas(targets);
          const link = document.createElement('a');
          link.download = `stitch_${Date.now()}.png`;
          link.href = dataUrl;
          link.click();
          handleSound('success');
      } catch (e) { alert("Failed to stitch images."); }
      closeContextMenu();
  };

  const handleVideoStitch = async (ids: string[]) => {
      if(ids.length === 0) return;
      const targets = images.filter(i => ids.includes(i.id) && i.type === 'image');
      if (targets.length === 0) { alert("Please select images."); return; }
      try {
          const blob = await createVideoFromImages(targets);
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `video_stitch_${Date.now()}.webm`;
          link.click();
          window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          handleSound('success');
      } catch (e) { alert("Failed to create video."); }
      closeContextMenu();
  };

  const handleArchive = async (ids: string[]) => {
      if(ids.length === 0) return;
      const targets = images.filter(i => ids.includes(i.id));
      try {
          const blob = await createZipArchive(targets);
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `archive_${Date.now()}.zip`;
          link.click();
          window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          handleSound('success');
      } catch(e) { alert("Failed to archive."); }
      closeContextMenu();
  };

  const handleDownload = (img: GalleryImage) => {
      const link = document.createElement('a');
      link.href = img.url;
      link.download = img.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      handleSound('success');
      closeContextMenu();
  };
  const handleCopyImage = async (img: GalleryImage) => {
    if (img.type !== 'image') { alert("Copying only supported for images."); return; }
    try {
        const response = await fetch(img.url);
        const blob = await response.blob();
        await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
        handleSound('success');
    } catch (err) { alert("Failed to copy image."); }
    closeContextMenu();
  };

  const handleCompareTwo = (id1: string, id2: string) => {
      setComparisonTargetId(id2);
      setFullscreenImageId(id1);
      closeContextMenu();
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
        if (isResizingLeft.current) setLeftSidebarWidth(Math.max(200, Math.min(600, e.clientX)));
        if (isResizingRight.current) setRightSidebarWidth(Math.max(250, Math.min(800, window.innerWidth - e.clientX)));
    };
    const handleMouseUp = () => { 
        if (isResizingLeft.current || isResizingRight.current) {
            setIsResizing(false); 
        }
        isResizingLeft.current = false; 
        isResizingRight.current = false; 
        document.body.style.cursor = 'default'; 
        document.body.style.userSelect = 'auto'; 
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => { window.removeEventListener('mousemove', handleMouseMove); window.removeEventListener('mouseup', handleMouseUp); };
  }, []);
  const startResizingLeft = () => { isResizingLeft.current = true; setIsResizing(true); document.body.style.cursor = 'col-resize'; document.body.style.userSelect = 'none'; };
  const startResizingRight = () => { isResizingRight.current = true; setIsResizing(true); document.body.style.cursor = 'col-resize'; document.body.style.userSelect = 'none'; };

  const activeMetadataImage = useMemo(() => images.find(i => i.id === selectedMetadataImageId), [images, selectedMetadataImageId]);
  const activeFullscreenImage = useMemo(() => images.find(i => i.id === fullscreenImageId), [images, fullscreenImageId]);
  const parsedInspectorMetadata = useMemo(() => {
      if (!activeMetadataImage) return null;
      if (activeMetadataImage.metadata?.prompt) return parseComfyMetadata(activeMetadataImage.metadata.prompt);
      if (activeMetadataImage.metadata?.workflow) return parseComfyMetadata(activeMetadataImage.metadata.workflow);
      return null;
  }, [activeMetadataImage]);

  useEffect(() => {
      const handleGlobalKeyDown = (e: KeyboardEvent) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'a') { e.preventDefault(); setSelectedImageIds(new Set(filteredImages.map(i => i.id))); setContextMenu({ visible: false, x: 0, y: 0 }); }
          if (e.key === 'Escape') { e.preventDefault(); setSelectedImageIds(new Set()); setContextMenu({ visible: false, x: 0, y: 0 }); if (activeFullscreenImage) setFullscreenImageId(null); setPlaylistModalOpen(false); setShowShortcutHelp(false); setActiveTab(Tab.GALLERY); setSortMenuOpen(false); }
          if (e.key === 'Delete' && selectedImageIds.size > 0) { if (confirm(`Delete ${selectedImageIds.size} images?`)) handleRemoveSelected(); }
      };
      window.addEventListener('keydown', handleGlobalKeyDown); return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [filteredImages, activeFullscreenImage, selectedImageIds]);

  if (isShutdown) return <ShutdownScreen />;

  // Auth Screen logic
  if (!isAuthenticated) return (
      <div className="h-screen flex items-center justify-center bg-[#050505] relative overflow-hidden font-sans select-none w-full">
          {/* Animated Background */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_#1a1a1a_0%,_#000000_100%)] z-0"></div>
          <div className="absolute inset-0 z-0 opacity-30" style={{backgroundImage: 'linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px)', backgroundSize: '30px 30px'}}></div>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.4 }}
            transition={{ duration: 2, repeat: Infinity, repeatType: "reverse" }}
            className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-purple-900/20 rounded-full blur-[120px]"
          />
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.3 }}
            transition={{ duration: 3, repeat: Infinity, repeatType: "reverse", delay: 1 }}
            className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-blue-900/20 rounded-full blur-[120px]"
          />
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="z-20 flex flex-col items-center w-full max-w-md space-y-8 my-auto p-6"
          >
                <div className={`relative z-10 w-full bg-black/40 backdrop-blur-2xl rounded-[2rem] border border-white/10 shadow-2xl flex flex-col overflow-hidden ${authError ? 'animate-shake ring-2 ring-red-500/50' : 'ring-1 ring-white/5'}`}>
                    {/* Decorative Top Highlight */}
                    <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
                    
                    <div className="p-10 pb-6 flex flex-col items-center justify-center relative">
                        <motion.div 
                            initial={{ scale: 0, rotate: -180 }}
                            animate={{ scale: 1, rotate: 0 }}
                            transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.2 }}
                            className="w-28 h-28 mb-6 relative flex items-center justify-center"
                        >
                            {/* Outer Rotating Ring */}
                            <motion.div 
                                animate={{ rotate: 360 }}
                                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                                className="absolute inset-0 rounded-full border border-dashed border-white/20"
                            />
                            
                            {/* Main Icon Container */}
                            <div className="absolute inset-2 bg-gradient-to-br from-primary/20 to-purple-600/20 rounded-full flex items-center justify-center shadow-[0_0_40px_rgba(var(--primary-rgb),0.3)] border border-white/10 group overflow-hidden backdrop-blur-sm">
                                <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                                
                                {/* Central Gallery Icon */}
                                <LayoutGrid className="text-primary group-hover:scale-110 transition-transform duration-500 drop-shadow-[0_0_15px_rgba(var(--primary-rgb),0.6)] relative z-10" size={48} strokeWidth={1.5} />
                                
                                {/* Background Glow Animation */}
                                <motion.div
                                    animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
                                    transition={{ duration: 3, repeat: Infinity }}
                                    className="absolute inset-0 bg-primary/10 blur-xl z-0"
                                />
                            </div>

                            {/* Floating Badge (Gallery/Image) */}
                            <motion.div 
                                initial={{ scale: 0, x: 20, y: -20 }}
                                animate={{ scale: 1, x: 0, y: 0 }}
                                transition={{ delay: 0.5, type: "spring", stiffness: 300, damping: 15 }}
                                className="absolute -top-1 -right-1 bg-black/60 backdrop-blur-md border border-white/10 p-2 rounded-full shadow-lg z-20"
                            >
                                <ImageIcon size={16} className="text-white" />
                            </motion.div>

                            {/* Floating Badge (Magic/Generative) */}
                            <motion.div 
                                initial={{ scale: 0, x: -20, y: 20 }}
                                animate={{ scale: 1, x: 0, y: 0 }}
                                transition={{ delay: 0.6, type: "spring", stiffness: 300, damping: 15 }}
                                className="absolute -bottom-1 -left-1 bg-black/60 backdrop-blur-md border border-white/10 p-2 rounded-full shadow-lg z-20"
                            >
                                <Sparkles size={16} className="text-yellow-400 animate-pulse" />
                            </motion.div>
                        </motion.div>

                        <motion.h1 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                            className="text-4xl font-bold text-white mb-2 tracking-tight text-center bg-clip-text text-transparent bg-gradient-to-b from-white to-white/60"
                        >
                            ComfyGallery
                        </motion.h1>
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.4 }}
                            className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/5"
                        >
                            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                            <span className="text-[10px] text-gray-400 uppercase tracking-widest font-medium">AI Generation Vault</span>
                        </motion.div>
                    </div>

                    <div className="p-10 pt-2">
                        <form onSubmit={handleLogin} className="w-full space-y-5">
                            <motion.div
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.5 }}
                            >
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <Lock size={18} className="text-gray-500 group-focus-within:text-primary transition-colors" />
                                    </div>
                                    <input 
                                        type="password" 
                                        autoFocus 
                                        value={passwordInput} 
                                        onChange={(e) => setPasswordInput(e.target.value)} 
                                        placeholder="Enter Access Key" 
                                        className="w-full bg-white/5 border border-white/10 text-white pl-12 pr-4 py-4 rounded-xl focus:border-primary/50 focus:bg-white/10 focus:ring-1 focus:ring-primary/20 outline-none transition-all placeholder-gray-600 text-sm font-medium tracking-wide" 
                                    />
                                </div>
                            </motion.div>
                            
                            <motion.button 
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.6 }}
                                type="submit" 
                                className="w-full bg-white text-black font-bold py-4 rounded-xl hover:bg-gray-100 active:scale-[0.98] transition-all shadow-lg hover:shadow-white/20 text-sm uppercase tracking-wide flex items-center justify-center gap-3 group relative overflow-hidden"
                            >
                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-black/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
                                <Fingerprint size={20} className="text-black/70 group-hover:text-black transition-colors" />
                                <span>Unlock Vault</span>
                                <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform ml-1" />
                            </motion.button>
                        </form>
                    </div>
                </div>
                
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.4 }}
                    transition={{ delay: 0.8 }}
                    className="flex flex-col items-center gap-2"
                >
                    <div className="flex items-center gap-4 text-[10px] text-gray-600 font-mono tracking-tight uppercase">
                        <span className="flex items-center gap-1"><Cpu size={10}/> System Ready</span>
                        <span className="w-px h-3 bg-gray-800"></span>
                        <span className="flex items-center gap-1"><ShieldCheck size={10}/> Encrypted</span>
                    </div>
                </motion.div>
          </motion.div>
      </div>
  );

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/50 overflow-hidden">
        {/* Changed overflow-hidden to overflow-visible here to allow shadows to bleed */}
        <div 
            className={`flex flex-col p-3 text-[var(--text-main)] overflow-visible transition-all duration-700 ease-in-out w-full h-full ${getContainerClass()}`}
            onClick={closeContextMenu} 
            onContextMenu={(e) => handleContextMenu(e)}
            style={{ 
                '--ui-opacity': settings.uiTransparency / 100, 
                '--ui-tint': settings.uiTintStrength / 100, 
                backgroundImage: settings.customBackgroundImage 
                    ? `url(${settings.customBackgroundImage})` 
                    : settings.enableCustomBackgroundGradient 
                        ? `linear-gradient(${settings.backgroundGradientAngle}deg, ${settings.backgroundGradientStart}, ${settings.backgroundGradientEnd})` 
                        : undefined 
            } as React.CSSProperties}
        >
            
            {/* Floating Header - Using Grid to fix overlap */}
            <header className={`h-16 shrink-0 grid grid-cols-[auto_1fr_auto] md:grid-cols-[1fr_auto_1fr] items-center px-4 gap-4 z-30 relative glass-panel overflow-visible ${getPanelClass()}`} data-tauri-drag-region>
                {/* Left Section */}
                <div className="flex items-center gap-4 pointer-events-auto relative z-10 justify-self-start min-w-0">
                    <button onClick={() => setLeftSidebarOpen(!leftSidebarOpen)} className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-[var(--text-dim)] hover:text-[var(--text-main)] transition shadow-sm border border-transparent hover:border-white/5 hover-glow shrink-0">
                        {leftSidebarOpen ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
                    </button>
                    <div className="flex items-center gap-3 select-none hidden md:flex">
                        <div className="relative w-8 h-8 flex items-center justify-center bg-primary rounded-lg shadow-glow ring-1 ring-white/10">
                            <Sparkles className="text-white animate-transform-icon" size={16} />
                        </div>
                        <h1 className="font-bold text-base tracking-tight text-[var(--text-main)] whitespace-nowrap">
                            ComfyGallery 2
                        </h1>
                    </div>
                </div>

                {/* Center Section: Search & Filters - Centered in Grid */}
                <div className="w-full max-w-4xl mx-auto pointer-events-auto z-50 flex justify-center justify-self-center col-start-2" ref={filterRef}>
                    <div className="w-full relative flex items-center bg-black/20 border border-white/5 rounded-2xl focus-within:border-primary focus-within:bg-black/40 transition-all">
                        <Search className="absolute left-4 text-[var(--text-dim)] group-focus-within:text-primary transition-colors pointer-events-none" size={16} />
                        <input 
                            type="text" 
                            value={searchQuery} 
                            onChange={(e) => setSearchQuery(e.target.value)} 
                            placeholder={filters.searchScope === 'local' ? "Search current view..." : "Search entire library..."}
                            className="w-full bg-transparent border-none py-2.5 pl-11 pr-24 text-sm focus:outline-none text-[var(--text-main)] placeholder-[var(--text-dim)] min-w-0" 
                        />
                        
                        {/* Scope Toggle & Filter Trigger */}
                        <div className="absolute right-1 flex items-center gap-1">
                            <button 
                                onClick={() => setFilters({...filters, searchScope: filters.searchScope === 'local' ? 'global' : 'local'})} 
                                className={`hidden sm:flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${filters.searchScope === 'global' ? 'bg-purple-500/20 text-purple-400' : 'bg-white/5 text-[var(--text-dim)] hover:text-[var(--text-main)]'}`}
                                title={filters.searchScope === 'local' ? "Switch to Global Search" : "Switch to Local Search"}
                            >
                                {filters.searchScope === 'local' ? <FolderOpen size={12} /> : <Globe size={12} />}
                                {filters.searchScope === 'local' ? 'Local' : 'Global'}
                            </button>
                            <div className="w-px h-4 bg-white/10 mx-1 hidden sm:block"></div>
                            <button 
                                onClick={(e) => { e.stopPropagation(); setShowFilters(!showFilters); }} 
                                className={`p-1.5 rounded-lg transition-all ${showFilters ? 'bg-primary/20 text-primary' : 'text-[var(--text-dim)] hover:text-[var(--text-main)] hover:bg-white/5'}`}
                            >
                                <Filter size={16} />
                            </button>
                        </div>
                    </div>
                    {/* ... Dropdown Filters (Same as before) ... */}
                    <AnimatePresence>
                    {showFilters && (
                        <motion.div 
                            initial={{ opacity: 0, y: -20, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -20, scale: 0.95 }}
                            transition={{ duration: 0.3, type: "spring", bounce: 0.3 }}
                            className="absolute top-full mt-4 left-0 w-full p-6 rounded-[2rem] shadow-2xl shadow-black/50 border border-white/10 bg-[#121212]/90 backdrop-blur-2xl z-[60] ring-1 ring-white/5 origin-top"
                        >
                            <div className="flex items-center justify-between mb-6 border-b border-white/5 pb-2">
                                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">Advanced Filters</h3>
                                <button onClick={() => setFilters({startDate: '', endDate: '', mediaType: 'all', fileExtensions: [], hasMetadata: false, favoritesOnly: false, searchScope: 'local'})} className="text-[10px] text-primary hover:text-white transition">Clear All</button>
                            </div>
                            <div className="grid grid-cols-3 gap-8">
                                {/* Column 1: Time */}
                                <div className="space-y-4">
                                    <label className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-gray-500">
                                        <Clock size={12}/> Timeframe
                                    </label>
                                    <div className="space-y-3">
                                        <div className="relative group">
                                            <span className="absolute -top-2 left-2 px-1 bg-[#121212] text-[10px] text-gray-500 group-focus-within:text-primary transition-colors">From</span>
                                            <input type="date" value={filters.startDate} onChange={e => setFilters({...filters, startDate: e.target.value})} className="w-full p-3 rounded-xl border bg-black/40 border-white/10 text-xs text-white outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all placeholder-transparent" />
                                        </div>
                                        <div className="relative group">
                                            <span className="absolute -top-2 left-2 px-1 bg-[#121212] text-[10px] text-gray-500 group-focus-within:text-primary transition-colors">To</span>
                                            <input type="date" value={filters.endDate} onChange={e => setFilters({...filters, endDate: e.target.value})} className="w-full p-3 rounded-xl border bg-black/40 border-white/10 text-xs text-white outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all" />
                                        </div>
                                    </div>
                                </div>
                                
                                {/* Column 2: Types */}
                                <div className="space-y-4">
                                    <label className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-gray-500">
                                        <Grid size={12}/> Media Type
                                    </label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {[
                                            { id: 'all', label: 'All', icon: LayoutGrid },
                                            { id: 'image', label: 'Images', icon: ImageIcon },
                                            { id: 'video', label: 'Videos', icon: Video },
                                            { id: 'json', label: 'Workflows', icon: FileJson }
                                        ].map(type => (
                                            <button 
                                                key={type.id}
                                                onClick={() => setFilters({...filters, mediaType: type.id as any})} 
                                                className={`py-2.5 rounded-xl text-xs font-medium border transition-all capitalize flex items-center justify-center gap-2 ${filters.mediaType === type.id ? 'bg-primary border-primary text-white shadow-lg shadow-primary/20' : 'bg-white/5 border-white/5 text-gray-400 hover:text-white hover:bg-white/10'}`}
                                            >
                                                <type.icon size={14} />
                                                {type.label}
                                            </button>
                                        ))}
                                    </div>
                                    <div className="flex gap-2 pt-2 border-t border-white/5">
                                        <button onClick={() => setFilters({...filters, favoritesOnly: !filters.favoritesOnly})} className={`flex-1 py-2 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-2 border transition-all ${filters.favoritesOnly ? 'bg-red-500/20 border-red-500 text-red-400' : 'bg-white/5 border-white/5 text-gray-400 hover:text-white'}`}><Heart size={14} fill={filters.favoritesOnly ? "currentColor" : "none"} /> Favs</button>
                                        <button onClick={() => setFilters({...filters, hasMetadata: !filters.hasMetadata})} className={`flex-1 py-2 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-2 border transition-all ${filters.hasMetadata ? 'bg-primary/20 border-primary text-primary' : 'bg-white/5 border-white/5 text-gray-400 hover:text-white'}`}><FileText size={14} /> Meta</button>
                                    </div>
                                </div>
                                
                                {/* Column 3: Scope */}
                                <div className="space-y-4">
                                    <label className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-gray-500">
                                        <Search size={12}/> Scope
                                    </label>
                                    <div className="flex gap-2 h-24">
                                        <button onClick={() => setFilters({...filters, searchScope: 'local'})} className={`flex-1 rounded-xl text-xs flex flex-col items-center justify-center gap-2 border transition-all ${filters.searchScope === 'local' ? 'bg-primary/10 border-primary text-primary' : 'bg-white/5 border-white/5 text-gray-400 hover:text-white hover:bg-white/10'}`}>
                                            <div className={`p-2 rounded-full ${filters.searchScope === 'local' ? 'bg-primary text-white' : 'bg-white/5 text-gray-500'}`}><FolderOpen size={16} /></div>
                                            <span>Local</span>
                                            <span className="text-[9px] text-gray-600">Current View</span>
                                        </button>
                                        <button onClick={() => setFilters({...filters, searchScope: 'global'})} className={`flex-1 rounded-xl text-xs flex flex-col items-center justify-center gap-2 border transition-all ${filters.searchScope === 'global' ? 'bg-purple-500/10 border-purple-500 text-purple-400' : 'bg-white/5 border-white/5 text-gray-400 hover:text-white hover:bg-white/10'}`}>
                                            <div className={`p-2 rounded-full ${filters.searchScope === 'global' ? 'bg-purple-500 text-white' : 'bg-white/5 text-gray-500'}`}><Globe size={16} /></div>
                                            <span>Global</span>
                                            <span className="text-[9px] text-gray-600">Entire Library</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}
                    </AnimatePresence>
                </div>

                {/* Right Section: Tools (Same as before) */}
                <div className="flex items-center gap-2 pointer-events-auto relative z-10 justify-end justify-self-end min-w-0 col-start-3">
                    <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar shrink-0">
                        {/* ... Existing buttons ... */}
                        <button onClick={() => setSettings({...settings, nsfwBlur: !settings.nsfwBlur})} className={`p-2.5 rounded-xl transition-all border border-transparent hover-glow shrink-0 ${settings.nsfwBlur ? 'bg-red-500/20 text-red-500 border-red-500/30' : 'text-[var(--text-dim)] hover:text-[var(--text-main)] hover:bg-white/10'}`} title="Toggle NSFW Blur">
                            <EyeIcon size={20} />
                        </button>
                        <button onClick={handleRefreshLibrary} className="p-2.5 rounded-xl text-[var(--text-dim)] hover:text-[var(--text-main)] hover:bg-white/10 border border-transparent transition hover-glow shrink-0" title="Refresh Library">
                            <RefreshCw size={20} />
                        </button>
                        <button onClick={handleReIndex} className="p-2.5 rounded-xl text-[var(--text-dim)] hover:text-[var(--text-main)] hover:bg-white/10 border border-transparent transition hover-glow shrink-0 hidden sm:block" title="Re-index Metadata">
                            <Database size={20} />
                        </button>
                        <button onClick={() => { setShowShortcutHelp(!showShortcutHelp); handleSound('click'); }} className={`p-2.5 rounded-xl transition-all border border-transparent hover-glow shrink-0 hidden sm:block ${showShortcutHelp ? 'bg-white text-black' : 'text-[var(--text-dim)] hover:text-[var(--text-main)] hover:bg-white/10'}`} title="Keyboard Shortcuts">
                            <Keyboard size={20} />
                        </button>
                        <button onClick={() => { setActiveTab(activeTab === Tab.SETTINGS ? Tab.GALLERY : Tab.SETTINGS); setShowShortcutHelp(false); handleSound('click'); }} className={`p-2.5 rounded-xl transition-all border border-transparent hover-glow shrink-0 ${activeTab === Tab.SETTINGS && !showShortcutHelp ? 'bg-white text-black shadow-lg scale-105' : 'text-[var(--text-dim)] hover:bg-white/10 hover:text-[var(--text-main)] hover:border-white/10'}`} title="Settings">
                            <Settings size={20} />
                        </button>
                        
                        <button onClick={() => setRightSidebarOpen(!rightSidebarOpen)} className={`p-2.5 rounded-xl transition-all border border-transparent hover-glow shrink-0 ${rightSidebarOpen ? 'bg-white/10 text-white border-white/10' : 'text-[var(--text-dim)] hover:text-[var(--text-main)] hover:bg-white/10'}`}>
                            {rightSidebarOpen ? <PanelRightClose size={20} /> : <PanelRightOpen size={20} />}
                        </button>
                        
                        <div className="w-px h-6 bg-white/10 mx-1 hidden sm:block"></div>
                        
                        <button onClick={handleLogOff} className="p-2.5 rounded-xl text-yellow-400 hover:bg-yellow-500/10 hover:text-yellow-300 transition border border-transparent hover:border-yellow-500/20 group hover-glow shrink-0" title="Log Off">
                            <LogOut size={20} className="group-hover:scale-110 transition-transform" />
                        </button>
                        <button onClick={handleShutdown} className="p-2.5 rounded-xl text-red-500 hover:bg-red-500/10 hover:text-red-400 transition border border-transparent hover:border-red-500/20 group hover-glow shrink-0" title="Shutdown">
                            <Power size={20} className="group-hover:scale-110 transition-transform" />
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Body */}
            <div className={`flex-1 flex overflow-visible relative mx-auto transition-all duration-500 ease-in-out w-full ${getContainerClass()}`}>
                {activeTab === Tab.SETTINGS ? (
                    <div className={`flex-1 glass-panel overflow-hidden ${getPanelClass()}`}><SettingsPanel settings={settings} onUpdateSettings={setSettings} onClose={() => setActiveTab(Tab.GALLERY)} onRefreshLibrary={handleRefreshLibrary} /></div>
                ) : (
                    <div className={`flex flex-1 overflow-hidden relative ${getContainerClass()} ${settings.layout === 'full' ? '' : (settings.layout === 'reverse' ? 'flex-row-reverse' : 'flex-row')}`}>
                        {/* Left Sidebar (Same as before) */}
                        <AnimatePresence mode="wait">
                            {leftSidebarOpen && settings.layout !== 'minimal' && (
                                <motion.div 
                                    initial={{ width: 0, opacity: 0 }}
                                    animate={{ width: leftSidebarWidth, opacity: 1 }}
                                    exit={{ width: 0, opacity: 0 }}
                                    transition={{ duration: isResizing ? 0 : 0.4, ease: [0.32, 0.72, 0, 1] }}
                                    style={{ width: leftSidebarWidth, overflow: 'hidden', whiteSpace: 'nowrap' }} 
                                    className={`flex flex-col shrink-0 glass-panel ${getPanelClass()} relative z-20`}
                                >
                                    <div className="p-5 border-b border-[var(--border-color)] font-bold text-xs uppercase opacity-50 tracking-widest flex items-center justify-between">
                                        <span className="flex items-center gap-2 text-[var(--text-main)]"><Folder size={14} /> Library</span>
                                    </div>
                                    <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
                                        <div className="space-y-1">
                                            <div className="px-4 py-2 text-[10px] font-bold text-[var(--text-dim)] uppercase tracking-wider">Collections</div>
                                            <button onClick={() => { setActiveView('favorites'); handleSound('click'); }} className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-all flex items-center gap-3 ${activeView === 'favorites' ? 'bg-primary text-white shadow-lg' : 'text-[var(--text-dim)] hover:text-[var(--text-main)] hover:bg-white/5'}`}>
                                                <Heart size={16} fill={activeView === 'favorites' ? "currentColor" : "none"} /> Favorites <span className="ml-auto text-[10px] opacity-60 bg-black/20 px-2 py-0.5 rounded-full">{favoriteIds.size}</span>
                                            </button>
                                        </div>
                                        <div className="h-px bg-white/5 my-4 mx-4"></div>
                                        <div className="space-y-1">
                                            <div className="px-4 py-2 text-[10px] font-bold text-[var(--text-dim)] uppercase tracking-wider">Playlists</div>
                                            <div className="flex items-center justify-between px-4 mb-2">
                                                <span className="text-xs text-[var(--text-dim)]">Your Mixes</span>
                                                <button onClick={handleCreatePlaylist} className="p-1 hover:bg-white/10 rounded-full text-[var(--text-dim)] hover:text-[var(--text-main)]"><Plus size={14}/></button>
                                            </div>
                                            {playlists.map(p => (
                                                <button key={p.id} onClick={() => { setActiveView('playlist'); setActivePlaylistId(p.id); handleSound('click'); }} className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-all flex items-center gap-3 ${activeView === 'playlist' && activePlaylistId === p.id ? 'bg-primary text-white shadow-lg' : 'text-[var(--text-dim)] hover:text-[var(--text-main)] hover:bg-white/5'}`}>
                                                    <List size={16} /> {p.name} <span className="ml-auto text-[10px] opacity-60 bg-black/20 px-2 py-0.5 rounded-full">{p.items.length}</span>
                                                </button>
                                            ))}
                                        </div>
                                        <div className="h-px bg-white/5 my-4 mx-4"></div>
                                        <div className="space-y-1">
                                            <div className="px-4 py-2 text-[10px] font-bold text-[var(--text-dim)] uppercase tracking-wider">Folders</div>
                                            {(() => {
                                                const renderFolder = (node: FolderNode, level = 0) => (
                                                    <div key={node.path} className="select-none mb-1">
                                                        <div className={`flex items-center gap-3 px-4 py-2.5 rounded-xl cursor-pointer text-sm font-medium transition-all ${activeView === 'folder' && activeFolderPath === node.path ? 'bg-primary text-white shadow-lg' : 'text-[var(--text-dim)] hover:text-[var(--text-main)] hover:bg-white/5'}`} style={{ paddingLeft: `${level * 16 + 16}px` }} onClick={() => { setActiveView('folder'); setActiveFolderPath(node.path); handleSound('click'); }}>
                                                            <FolderOpen size={16} className={(activeView === 'folder' && activeFolderPath === node.path) ? 'text-white' : 'text-yellow-500'} />
                                                            <span className="truncate">{node.name}</span>
                                                        </div>
                                                        {node.children.map(c => renderFolder(c, level + 1))}
                                                    </div>
                                                );
                                                return renderFolder(folderTree);
                                            })()}
                                        </div>
                                    </div>
                                    <div className="p-4 border-t border-[var(--border-color)] grid grid-cols-2 gap-2">
                                        <button onClick={() => fileInputRef.current?.click()} className="py-3 bg-white/5 border border-white/5 rounded-xl hover:bg-white/10 transition flex flex-col items-center justify-center gap-1 text-xs font-medium text-[var(--text-main)]"><Upload size={16} /> Files</button>
                                        <button onClick={() => folderInputRef.current?.click()} className="py-3 bg-white/5 border border-white/5 rounded-xl hover:bg-white/10 transition flex flex-col items-center justify-center gap-1 text-xs font-medium text-[var(--text-dim)] hover:text-[var(--text-main)]"><FolderInput size={16} /> Folder</button>
                                    </div>
                                    <div className="resizer absolute top-0 right-0 h-full w-1 cursor-col-resize hover:bg-primary/50 z-50" onMouseDown={startResizingLeft} />
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Image Grid/List Area */}
                        <div className={`flex-1 relative flex flex-col z-10 ${getPanelClass()}`}>
                            {/* Inner Glass Panel Wrapper with Content Clipping */}
                            <div className={`absolute inset-0 flex flex-col glass-panel overflow-hidden ${getPanelClass()}`}>
                                <div className="h-12 border-b border-[var(--border-color)] flex items-center px-6 text-xs font-medium text-[var(--text-dim)] justify-between shrink-0">
                                    <div className="flex items-center gap-3">
                                        <span className="text-[var(--text-main)] bg-white/5 px-3 py-1 rounded-lg">{filteredImages.length} Assets</span>
                                        {selectedImageIds.size > 0 && <span className="text-primary bg-primary/10 px-3 py-1 rounded-lg animate-in fade-in">{selectedImageIds.size} Selected</span>}
                                    </div>
                                    {activeView === 'favorites' && <span className="text-red-400 flex items-center gap-1"><Heart size={12} fill="currentColor" /> Favorites</span>}
                                </div>

                                <div ref={scrollContainerRef} className="flex-1 overflow-y-auto custom-scrollbar relative" onClick={() => { closeContextMenu(); setRightSidebarOpen(false); }}>
                                    {settings.viewMode === 'grid' ? (
                                        <div 
                                            style={{ 
                                                columnCount: settings.gridSize,
                                                columnGap: '1rem' 
                                            }}
                                            className="p-6 pb-24"
                                        >
                                            {filteredImages.map(img => (
                                                <ImageCard 
                                                    key={img.id}
                                                    img={img}
                                                    isSelected={selectedImageIds.has(img.id)}
                                                    isActive={activeMetadataImage?.id === img.id}
                                                    performanceMode={settings.performanceMode}
                                                    layout={settings.layout}
                                                    memorySaver={settings.memorySaver}
                                                    hardwareAcceleration={settings.hardwareAcceleration}
                                                    nsfwBlur={settings.nsfwBlur}
                                                    videoAutoplay={settings.videoAutoplay}
                                                    thumbnailMode={settings.thumbnailMode}
                                                    onContextMenu={(e) => handleContextMenu(e, img.id)}
                                                    onClick={(e) => handleImageClick(e, img.id)}
                                                />
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="flex flex-col min-w-full pb-24">
                                            {/* List Header */}
                                            <div className="flex items-center px-4 py-3 border-b border-white/10 text-[10px] font-bold text-[var(--text-dim)] uppercase tracking-wider sticky top-0 bg-[#121212]/95 backdrop-blur z-20 shadow-sm">
                                                <div className="w-10 shrink-0 mr-4 text-center">Preview</div>
                                                <div className="flex-1 mr-4 cursor-pointer hover:text-white transition-colors" onClick={() => { setSortOrder(sortOrder === 'nameAsc' ? 'nameDesc' : 'nameAsc'); handleSound('click'); }}>Name {sortOrder === 'nameAsc' && '↑'} {sortOrder === 'nameDesc' && '↓'}</div>
                                                <div className="w-40 px-2 cursor-pointer hover:text-white hidden md:block transition-colors" onClick={() => { setSortOrder(sortOrder === 'newest' ? 'oldest' : 'newest'); handleSound('click'); }}>Date Modified {sortOrder === 'newest' && '↓'} {sortOrder === 'oldest' && '↑'}</div>
                                                <div className="w-24 px-2 hidden sm:block">Type</div>
                                                <div className="w-24 px-2 text-right hidden sm:block">Size</div>
                                                <div className="w-8"></div>
                                            </div>
                                            <div className="flex-1">
                                                {filteredImages.map(img => (
                                                    <ExplorerRow 
                                                        key={img.id} 
                                                        img={img} 
                                                        isSelected={selectedImageIds.has(img.id)}
                                                        isActive={activeMetadataImage?.id === img.id}
                                                        onContextMenu={(e) => handleContextMenu(e, img.id)}
                                                        onClick={(e) => handleImageClick(e, img.id)}
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                            
                            {/* Floating Action Dock - Absolute Centered to Panel but OUTSIDE the clipping container */}
                            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-[#1a1a1a]/95 backdrop-blur-xl border border-white/10 px-4 py-2 rounded-full flex items-center gap-4 shadow-2xl z-50 transition-transform hover:scale-105">
                                <div className="flex items-center gap-2">
                                    <button onClick={selectAll} className="p-2 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition" title="Select All"><CheckSquare size={18} /></button>
                                    <button onClick={deselectAll} className="p-2 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition" title="Deselect"><Square size={18} /></button>
                                </div>
                                
                                {/* Context-Aware Actions in Dock */}
                                {selectedImageIds.size > 0 && (
                                    <>
                                        <div className="h-6 w-px bg-white/10"></div>
                                        {selectedImageIds.size === 2 && (
                                            <button onClick={() => {
                                                const ids = Array.from(selectedImageIds) as string[];
                                                handleCompareTwo(ids[0], ids[1]);
                                            }} className="p-2 hover:bg-white/10 rounded-full text-blue-400 hover:text-blue-200 transition" title="Compare"><SplitSquareHorizontal size={18} /></button>
                                        )}
                                        <button onClick={() => handleArchive(Array.from(selectedImageIds))} className="p-2 hover:bg-white/10 rounded-full text-yellow-400 hover:text-yellow-200 transition" title="Archive"><Archive size={18} /></button>
                                        <button onClick={() => handleStitchImages(Array.from(selectedImageIds))} className="p-2 hover:bg-white/10 rounded-full text-purple-400 hover:text-purple-200 transition" title="Stitch Image"><Scissors size={18} /></button>
                                        <button onClick={() => handleVideoStitch(Array.from(selectedImageIds))} className="p-2 hover:bg-white/10 rounded-full text-red-400 hover:text-red-200 transition" title="Stitch Video"><Film size={18} /></button>
                                        
                                        {/* Added Delete Button to Dock */}
                                        <button onClick={() => { if(confirm(`Permanently delete ${selectedImageIds.size} selected items?`)) handleRemoveSelected(); }} className="p-2 hover:bg-white/10 rounded-full text-red-500 hover:text-red-300 transition" title="Delete Selected"><Trash2 size={18} /></button>
                                    </>
                                )}

                                <div className="h-6 w-px bg-white/10"></div>
                                {/* Added View Toggles to Main Dock */}
                                <div className="flex bg-white/5 rounded-full p-0.5 border border-white/5">
                                    <button 
                                        onClick={() => { setSettings({...settings, viewMode: 'grid'}); handleSound('click'); }}
                                        className={`p-2 rounded-full transition ${settings.viewMode === 'grid' ? 'bg-primary text-white shadow-md' : 'text-gray-400 hover:text-white'}`}
                                        title="Grid View"
                                    >
                                        <LayoutGrid size={18} />
                                    </button>
                                    <button 
                                        onClick={() => { setSettings({...settings, viewMode: 'list'}); handleSound('click'); }}
                                        className={`p-2 rounded-full transition ${settings.viewMode === 'list' ? 'bg-primary text-white shadow-md' : 'text-gray-400 hover:text-white'}`}
                                        title="List View"
                                    >
                                        <Table size={18} />
                                    </button>
                                </div>

                                {settings.viewMode === 'grid' && (
                                    <>
                                        <div className="h-6 w-px bg-white/10"></div>
                                        <div className="flex items-center gap-3">
                                            <Grid size={16} className="text-gray-400" />
                                            <input type="range" min="1" max="8" step="1" value={settings.gridSize} onChange={(e) => setSettings({...settings, gridSize: Number(e.target.value)})} className="w-24 h-1.5 bg-gray-700 rounded-full appearance-none accent-primary cursor-pointer" />
                                        </div>
                                    </>
                                )}

                                <div className="h-6 w-px bg-white/10"></div>
                                
                                {/* Custom Sort Dropdown */}
                                <div className="relative" onClick={(e) => e.stopPropagation()}>
                                    <button 
                                        onClick={() => setSortMenuOpen(!sortMenuOpen)}
                                        className="flex items-center gap-2 text-sm font-medium text-gray-300 hover:text-white transition-colors px-2 py-1"
                                    >
                                        {sortOrder === 'newest' ? 'Newest' : sortOrder === 'oldest' ? 'Oldest' : sortOrder === 'nameAsc' ? 'Name A-Z' : 'Name Z-A'}
                                        <ChevronDown size={14} className={`transition-transform duration-300 ${sortMenuOpen ? 'rotate-180' : ''}`} />
                                    </button>
                                    {sortMenuOpen && (
                                        <AnimatePresence>
                                            <motion.div 
                                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                                transition={{ duration: 0.2 }}
                                                className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-40 p-1 bg-[#1a1a1a]/95 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl flex flex-col z-[60]"
                                            >
                                                {[
                                                    {id: 'newest', label: 'Newest'},
                                                    {id: 'oldest', label: 'Oldest'},
                                                    {id: 'nameAsc', label: 'Name A-Z'},
                                                    {id: 'nameDesc', label: 'Name Z-A'}
                                                ].map(opt => (
                                                    <button 
                                                        key={opt.id}
                                                        onClick={() => { setSortOrder(opt.id as any); setSortMenuOpen(false); }}
                                                        className={`text-left px-3 py-2.5 rounded-lg text-xs font-medium transition-all flex items-center justify-between ${sortOrder === opt.id ? 'bg-white/10 text-white' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}
                                                    >
                                                        {opt.label}
                                                        {sortOrder === opt.id && <Check size={12} className="text-primary"/>}
                                                    </button>
                                                ))}
                                            </motion.div>
                                        </AnimatePresence>
                                    )}
                                </div>

                            </div>
                        </div>

                        {/* Metadata Sidebar (Right) */}
                        <AnimatePresence mode="wait">
                            {rightSidebarOpen && activeMetadataImage && (
                                <motion.div 
                                    initial={{ width: 0, opacity: 0 }}
                                    animate={{ width: rightSidebarWidth, opacity: 1 }}
                                    exit={{ width: 0, opacity: 0 }}
                                    transition={{ duration: isResizing ? 0 : 0.4, ease: [0.32, 0.72, 0, 1] }}
                                    style={{ width: rightSidebarWidth, overflow: 'hidden', whiteSpace: 'nowrap' }}
                                    className={`glass-panel ${getPanelClass()} flex flex-col shrink-0 relative transition-colors shadow-2xl z-20`}
                                >
                                    <div className={`resizer absolute top-0 h-full w-1 cursor-col-resize hover:bg-primary/50 z-50 ${settings.layout === 'reverse' ? 'right-0' : 'left-0'}`} onMouseDown={startResizingRight} />
                                    <div className="p-5 border-b border-[var(--border-color)] flex items-center justify-between">
                                        <h3 className="font-bold text-sm tracking-wide text-[var(--text-main)]">Inspector</h3>
                                        <button onClick={() => setRightSidebarOpen(false)} className="p-1 hover:bg-white/10 rounded-full transition"><X size={18} /></button>
                                    </div>
                                    <div className="p-6 overflow-y-auto flex-1 space-y-6 custom-scrollbar">
                                        <div className="rounded-[1.5rem] overflow-hidden bg-black/50 border border-[var(--border-color)] shadow-inner flex items-center justify-center p-2 relative group">
                                            {activeMetadataImage.type === 'video' ? (
                                                <video src={activeMetadataImage.url} controls className="w-full h-auto max-h-[400px] object-contain rounded-xl" />
                                            ) : activeMetadataImage.type === 'json' ? (
                                                <div className="flex flex-col items-center gap-2 text-[var(--text-dim)] py-12"><FileJson size={48} /><span className="text-xs">Workflow</span></div>
                                            ) : (
                                                <img src={activeMetadataImage.url} className="w-full h-auto max-h-[400px] object-contain rounded-xl" />
                                            )}
                                            <div className="absolute top-4 right-4 bg-black/60 text-white text-[10px] font-mono px-2 py-1 rounded-md backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity">
                                                {(activeMetadataImage.file.size/1024/1024).toFixed(2)} MB
                                            </div>
                                        </div>
                                        {activeMetadataImage.type !== 'json' && (
                                            <button onClick={() => setFullscreenImageId(activeMetadataImage.id)} className="w-full py-3 bg-primary hover:brightness-110 text-white rounded-xl text-sm font-bold shadow-lg shadow-[var(--accent-glow)] transition-all hover:scale-[1.02] hover-glow">Open Viewer</button>
                                        )}
                                        {parsedInspectorMetadata ? (
                                            <div className="space-y-4">
                                                {/* ... (Metadata display) ... */}
                                                <div className="flex items-center gap-2 text-primary text-xs font-bold uppercase tracking-wider"><Cpu size={14} /> Generation Data</div>
                                                <div className="grid grid-cols-2 gap-3">
                                                    <div className="bg-white/5 p-3 rounded-2xl border border-white/5"><span className="text-[10px] text-gray-500 uppercase block mb-1">Seed</span><span className="text-xs font-mono text-[var(--text-main)] break-all">{parsedInspectorMetadata.seed ?? 'N/A'}</span></div>
                                                    <div className="bg-white/5 p-3 rounded-2xl border border-white/5"><span className="text-[10px] text-gray-500 uppercase block mb-1">CFG / Steps</span><span className="text-xs font-mono text-[var(--text-main)]">{parsedInspectorMetadata.cfg ?? '?'} / {parsedInspectorMetadata.steps ?? '?'}</span></div>
                                                    <div className="bg-white/5 p-3 rounded-2xl border border-white/5 col-span-2"><span className="text-[10px] text-gray-500 uppercase block mb-1">Model</span><span className="text-xs font-mono text-yellow-300 break-all">{parsedInspectorMetadata.model}</span></div>
                                                    {parsedInspectorMetadata.clip && <div className="bg-white/5 p-3 rounded-2xl border border-white/5 col-span-2"><span className="text-[10px] text-gray-500 uppercase block mb-1">CLIP / Text Encoder</span><span className="text-xs font-mono text-blue-300 break-all">{parsedInspectorMetadata.clip}</span></div>}
                                                    {parsedInspectorMetadata.resolution && <div className="bg-white/5 p-3 rounded-2xl border border-white/5 col-span-2"><span className="text-[10px] text-gray-500 uppercase block mb-1">Resolution</span><span className="text-xs font-mono text-blue-300">{parsedInspectorMetadata.resolution}</span></div>}
                                                </div>
                                                {parsedInspectorMetadata.positive && (
                                                    <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-2xl text-[11px] text-green-200 leading-relaxed max-h-32 overflow-y-auto custom-scrollbar relative group">
                                                        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100"><span className="text-[9px] uppercase font-bold text-green-500">Positive</span></div>
                                                        {parsedInspectorMetadata.positive}
                                                    </div>
                                                )}
                                                {parsedInspectorMetadata.negative && (
                                                    <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl text-[11px] text-red-200 leading-relaxed max-h-32 overflow-y-auto custom-scrollbar relative group">
                                                        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100"><span className="text-[9px] uppercase font-bold text-red-500">Negative</span></div>
                                                        {parsedInspectorMetadata.negative}
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            (activeMetadataImage.metadata?.prompt || activeMetadataImage.metadata?.workflow) ? 
                                            <div className="space-y-2"><span className="text-xs font-bold text-[var(--text-dim)] uppercase tracking-wider">Raw Metadata</span><div className="p-4 bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] text-[10px] font-mono leading-relaxed max-h-80 overflow-auto custom-scrollbar shadow-inner text-green-100/80">{JSON.stringify(activeMetadataImage.metadata?.prompt || activeMetadataImage.metadata?.workflow, null, 2)}</div></div>
                                            : <div className="text-xs text-center text-[var(--text-dim)]">No Metadata</div>
                                        )}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                )}
            </div>
            {/* ImageViewer and other modals */}
            <AnimatePresence>
                {activeFullscreenImage && (
                    <ImageViewer 
                        image={activeFullscreenImage} 
                        allImages={filteredImages} 
                        onClose={() => { setFullscreenImageId(null); setComparisonTargetId(null); }} 
                        initialCompareWith={comparisonTargetId} 
                        onUpdateImage={(id, updates) => setImages(prev => prev.map(i => i.id === id ? { ...i, ...updates } : i))} 
                        onSelect={setFullscreenImageId} 
                        onAddToPlaylist={(id) => openPlaylistModal([id])} 
                        enableSounds={settings.enableInterfaceSounds} 
                        onToggleFavorite={() => toggleFavorite(activeFullscreenImage.id)} 
                    />
                )}
            </AnimatePresence>
            
            <AnimatePresence>
            {showShortcutHelp && (
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm" 
                    onClick={() => setShowShortcutHelp(false)}
                >
                    <motion.div 
                        initial={{ scale: 0.9, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 20 }}
                        transition={{ duration: 0.3, type: "spring", bounce: 0.3 }}
                        className="bg-[#1c1c1e] w-full max-w-2xl rounded-[2rem] border border-white/10 shadow-2xl p-8 relative" 
                        onClick={e => e.stopPropagation()}
                    >
                        <button onClick={() => setShowShortcutHelp(false)} className="absolute top-6 right-6 text-gray-400 hover:text-white"><X size={24}/></button>
                        <h2 className="text-2xl font-bold text-white mb-8 flex items-center gap-3"><Keyboard size={32} /> Keyboard Shortcuts</h2>
                        <div className="grid grid-cols-2 gap-x-12 gap-y-4">
                            <div className="flex justify-between items-center py-2 border-b border-white/5"><span className="text-gray-300 text-sm">Select All</span><kbd className="bg-black/30 border border-white/10 px-2 py-1 rounded text-xs text-gray-400 font-mono">Ctrl + A</kbd></div>
                            <div className="flex justify-between items-center py-2 border-b border-white/5"><span className="text-gray-300 text-sm">Deselect All</span><kbd className="bg-black/30 border border-white/10 px-2 py-1 rounded text-xs text-gray-400 font-mono">Esc</kbd></div>
                            <div className="flex justify-between items-center py-2 border-b border-white/5"><span className="text-gray-300 text-sm">Delete Selected</span><kbd className="bg-black/30 border border-white/10 px-2 py-1 rounded text-xs text-gray-400 font-mono">Del</kbd></div>
                            <div className="flex justify-between items-center py-2 border-b border-white/5"><span className="text-gray-300 text-sm">Next Image</span><kbd className="bg-black/30 border border-white/10 px-2 py-1 rounded text-xs text-gray-400 font-mono">→</kbd></div>
                            <div className="flex justify-between items-center py-2 border-b border-white/5"><span className="text-gray-300 text-sm">Prev Image</span><kbd className="bg-black/30 border border-white/10 px-2 py-1 rounded text-xs text-gray-400 font-mono">←</kbd></div>
                            <div className="flex justify-between items-center py-2 border-b border-white/5"><span className="text-gray-300 text-sm">Play/Pause Video</span><kbd className="bg-black/30 border border-white/10 px-2 py-1 rounded text-xs text-gray-400 font-mono">Space</kbd></div>
                            <div className="flex justify-between items-center py-2 border-b border-white/5"><span className="text-gray-300 text-sm">Multi-select</span><kbd className="bg-black/30 border border-white/10 px-2 py-1 rounded text-xs text-gray-400 font-mono">Shift + Click</kbd></div>
                            <div className="flex justify-between items-center py-2 border-b border-white/5"><span className="text-gray-300 text-sm">Toggle Selection</span><kbd className="bg-black/30 border border-white/10 px-2 py-1 rounded text-xs text-gray-400 font-mono">Ctrl + Click</kbd></div>
                        </div>
                    </motion.div>
                </motion.div>
            )}
            </AnimatePresence>

            <AnimatePresence>
            {contextMenu.visible && (
                <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.1 }}
                    className="context-menu" 
                    style={{ top: contextMenu.y, left: contextMenu.x }}
                >
                    {contextMenu.targetId ? (
                        <>
                            <div className="context-menu-item" onClick={() => { toggleFavorite(contextMenu.targetId!); closeContextMenu(); }}><Heart size={16} fill={favoriteIds.has(contextMenu.targetId!) ? "currentColor" : "none"} className={favoriteIds.has(contextMenu.targetId!) ? "text-red-500" : ""} /> {favoriteIds.has(contextMenu.targetId!) ? "Remove Favorite" : "Add to Favorites"}</div>
                            <div className="context-menu-item" onClick={() => openPlaylistModal(selectedImageIds.size > 0 ? Array.from(selectedImageIds) as string[] : [contextMenu.targetId!])}><List size={16} /> Add to Playlist</div>
                            <div className="context-menu-item" onClick={() => handleStitchImages(selectedImageIds.size > 0 ? Array.from(selectedImageIds) as string[] : [contextMenu.targetId!])}><Scissors size={16} /> Stitch Image Grid</div>
                            <div className="context-menu-item" onClick={() => handleVideoStitch(selectedImageIds.size > 0 ? Array.from(selectedImageIds) as string[] : [contextMenu.targetId!])}><Film size={16} /> Stitch to Video</div>
                            <div className="context-menu-item" onClick={() => handleArchive(selectedImageIds.size > 0 ? Array.from(selectedImageIds) as string[] : [contextMenu.targetId!])}><Archive size={16} /> Archive to Zip</div>
                            <div className="context-menu-item" onClick={() => { const img = images.find(i => i.id === contextMenu.targetId); if(img) handleDownload(img); }}><Download size={16} /> Download File</div>
                            <div className="context-menu-item" onClick={() => { const img = images.find(i => i.id === contextMenu.targetId); if(img) handleCopyImage(img); }}><Copy size={16} /> Copy to Clipboard</div>
                            <div className="h-px bg-[var(--border-color)] my-1"></div>
                            <div className="context-menu-item" onClick={() => { setSelectedMetadataImageId(contextMenu.targetId!); setRightSidebarOpen(true); closeContextMenu(); }}><ScanEye size={16} /> Inspect Metadata</div>
                        </>
                    ) : (
                        <>
                            {selectedImageIds.size === 2 && (
                                <div className="context-menu-item" onClick={() => { 
                                    const ids = Array.from(selectedImageIds) as string[];
                                    handleCompareTwo(ids[0], ids[1]);
                                }}><SplitSquareHorizontal size={16} /> Compare Selected</div>
                            )}
                            <div className="context-menu-item" onClick={() => handleArchive(Array.from(selectedImageIds) as string[])}><Archive size={16} /> Archive Selected</div>
                            <div className="context-menu-item" onClick={() => handleVideoStitch(Array.from(selectedImageIds) as string[])}><Film size={16} /> Stitch Selected to Video</div>
                        </>
                    )}
                    
                    <div className="h-px bg-[var(--border-color)] my-1"></div>
                    <div className="context-menu-item" onClick={() => setSelectedImageIds(new Set(filteredImages.map(i => i.id)))}><CheckSquare size={16} /> Select All</div>
                    <div className="context-menu-item" onClick={deselectAll}><Square size={16} /> Deselect All</div>

                    <div className="h-px bg-[var(--border-color)] my-1"></div>
                    
                    {selectedImageIds.size > 0 && (
                        <div className="context-menu-item danger" onClick={() => { if(confirm(`Permanently delete ${selectedImageIds.size} selected items?`)) { handleRemoveSelected(); closeContextMenu(); } }}>
                            <Trash2 size={16} className="text-red-500" /> <span className="text-red-500">Delete {selectedImageIds.size} Selected</span>
                        </div>
                    )}
                    
                    {contextMenu.targetId && (!selectedImageIds.has(contextMenu.targetId) || selectedImageIds.size === 0) && (
                        <div className="context-menu-item danger" onClick={() => { if(confirm('Permanently delete this file?')) { handleRemoveImage(contextMenu.targetId!); closeContextMenu(); } }}>
                            <Trash2 size={16} className="text-red-500" /> <span className="text-red-500">Delete This File</span>
                        </div>
                    )}
                </motion.div>
            )}
            </AnimatePresence>
            
            <AnimatePresence>
            {playlistModalOpen && (
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm"
                >
                    <motion.div 
                        initial={{ scale: 0.9, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 20 }}
                        transition={{ duration: 0.3, type: "spring", bounce: 0.3 }}
                        className="bg-[#1c1c1e] w-80 rounded-[2rem] border border-white/10 shadow-2xl p-6 relative"
                    >
                        <button onClick={() => setPlaylistModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white"><X size={20}/></button>
                        <h3 className="text-lg font-bold text-white mb-4">Add to Playlist</h3>
                        <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar mb-4">
                            {playlists.map(p => (
                                <button key={p.id} onClick={() => handleAddToPlaylist(p.id)} className="w-full p-4 rounded-2xl bg-white/5 hover:bg-white/10 flex items-center justify-between group transition"><span className="font-medium text-gray-200">{p.name}</span><span className="text-xs text-gray-500 group-hover:text-gray-300">{p.items.length} items</span></button>
                            ))}
                            {playlists.length === 0 && <div className="text-center text-gray-500 py-4 text-sm">No playlists created</div>}
                        </div>
                        <button onClick={handleCreatePlaylist} className="w-full py-3 bg-primary hover:brightness-110 text-white rounded-xl font-bold flex items-center justify-center gap-2"><Plus size={18} /> Create New Playlist</button>
                    </motion.div>
                </motion.div>
            )}
            </AnimatePresence>

            <input type="file" multiple ref={fileInputRef} className="hidden" onChange={handleFileUpload} accept="image/*,video/*,application/json,.json" />
            <input type="file" ref={folderInputRef} className="hidden" onChange={handleFileUpload} {...{webkitdirectory: "", directory: ""} as any} />
        </div>
    </div>
  );
};
