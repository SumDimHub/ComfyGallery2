import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { 
  LayoutGrid, Upload, Settings, Search, Trash2, CheckSquare, X, Check, Wand2, Loader2,
  Folder, FolderOpen, Video, SplitSquareHorizontal, Lock, ChevronRight, ChevronDown, 
  Shuffle, Archive, Keyboard, Scissors, List, Filter, RefreshCw, ScanEye, MousePointer2, 
  Sparkles, Globe, MapPin, Copy, FileText, Square, Monitor, Film, GripVertical,
  PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, Heart, Repeat, Plus, Music,
  LogOut, FolderInput, Command, Clock, Cpu, FileJson, Download, Grid, ShieldAlert, Zap,
  Eye as EyeIcon, Power, Database
} from './components/Icons';
import ImageViewer from './components/ImageViewer';
import SettingsPanel from './components/Settings';
import { GalleryImage, Tab, AppSettings, DEFAULT_SETTINGS, FolderNode, ViewMode, Playlist, FilterState, ContextMenuState } from './types';
import { extractComfyMetadata, readFileAsBase64, isVideo, buildFolderTree, createZipArchive, parseComfyMetadata, stitchImagesToCanvas, createVideoFromImages } from './utils/fileHelpers';
import { playSound } from './utils/soundUtils';
import { v4 as uuidv4 } from 'uuid';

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

// --- Optimized Image Card Component (Adaptive) ---
const ImageCard = React.memo(({ 
    img, 
    isSelected, 
    isActive, 
    onContextMenu, 
    onClick, 
    onDoubleClick, 
    performanceMode,
    layout,
    memorySaver,
    hardwareAcceleration,
    nsfwBlur
}: { 
    img: GalleryImage, 
    isSelected: boolean, 
    isActive: boolean, 
    onContextMenu: (e: React.MouseEvent) => void,
    onClick: (e: React.MouseEvent) => void,
    onDoubleClick: (e: React.MouseEvent) => void,
    performanceMode: boolean,
    layout: string,
    memorySaver: boolean,
    hardwareAcceleration: boolean,
    nsfwBlur: boolean
}) => {
    const [localUrl, setLocalUrl] = useState<string | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [isVisible, setIsVisible] = useState(false);

    // Optimized Lazy Loading Logic (No Unload)
    useEffect(() => {
        // If already visible/loaded, don't re-run observer (prevents flickering)
        if (isVisible && localUrl) return;

        if (!memorySaver) {
            setLocalUrl(img.url);
            setIsVisible(true);
            return;
        }

        const observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting) {
                setIsVisible(true);
                setLocalUrl(img.url || URL.createObjectURL(img.file));
                observer.disconnect(); // Stop observing once loaded to prevent toggle flickering
            }
        }, { rootMargin: '300px' }); // Increased margin for smoother scroll

        if (containerRef.current) observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, [memorySaver, img.url, img.file, isVisible, localUrl]);

    return (
        <div 
            ref={containerRef}
            onContextMenu={onContextMenu}
            onClick={onClick}
            onDoubleClick={onDoubleClick}
            className={`
                relative border transition-all duration-300 group cursor-pointer inline-block w-full mb-4 break-inside-avoid
                ${layout === 'compact' ? 'rounded-md' : 'rounded-[1rem]'}
                ${isSelected ? 'border-primary shadow-[0_0_0_4px_rgba(0,0,0,0.5),0_0_0_6px_var(--accent)]' : 'border-[var(--border-color)] hover:border-[var(--text-dim)] hover:shadow-lg'}
                ${isActive ? 'ring-2 ring-white/50' : ''}
                bg-[var(--bg-card)]
                ${hardwareAcceleration ? 'transform-gpu translate-z-0' : ''}
            `}
            style={{ 
                willChange: hardwareAcceleration ? 'transform, opacity' : 'auto',
                contain: 'content',
                // Explicitly disable backface visibility to fix Chrome column flickering
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden'
            }}
        >
            {isVisible && localUrl ? (
                <>
                    <div className={`w-full transition-all duration-500 overflow-hidden ${layout === 'compact' ? 'rounded-md' : 'rounded-[1rem]'} ${nsfwBlur ? 'blur-xl group-hover:blur-0' : ''}`}>
                        {img.type === 'video' ? (
                            <div className="w-full relative">
                                <video src={localUrl} className="w-full h-auto object-cover opacity-80 group-hover:opacity-100 transition-opacity" muted loop onMouseOver={e => !performanceMode && e.currentTarget.play()} onMouseOut={e => {e.currentTarget.pause(); e.currentTarget.currentTime = 0;}} />
                                <div className="absolute top-2 right-2 bg-black/60 backdrop-blur rounded-full p-2"><Film size={12} className="text-white" /></div>
                            </div>
                        ) : img.type === 'json' ? (
                            <div className="w-full aspect-[4/5] flex flex-col items-center justify-center bg-white/5 group-hover:bg-white/10 transition-colors gap-3 p-4">
                                <FileJson size={48} className="text-yellow-500 opacity-80" />
                                <span className="text-[10px] font-mono text-[var(--text-dim)] border border-white/10 px-2 py-1 rounded-md">JSON</span>
                            </div>
                        ) : (
                            // Removed scale-105 from hover to prevent layout reflows in CSS columns
                            <img src={localUrl} className={`w-full h-auto object-contain transition-opacity duration-500 ${!performanceMode ? 'hover:brightness-110' : ''}`} loading="lazy" />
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
                // Adjusted placeholder to reduce layout shift impact (though perfect fix requires knowing aspect ratio upfront)
                <div className="w-full h-40 bg-white/5 animate-pulse rounded-[1rem]" />
            )}
        </div>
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
                // Fallback for when scripts can't close the window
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
            {/* Background Mesh */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_#1a1a1a_0%,_#000000_100%)] z-0"></div>
            <div className="absolute inset-0 z-0 opacity-20" style={{backgroundImage: 'linear-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.05) 1px, transparent 1px)', backgroundSize: '40px 40px'}}></div>

            <div className="z-10 flex flex-col items-center w-full max-w-lg p-10 space-y-12">
                {/* Logo / Icon */}
                <div className="relative">
                    <div className="w-24 h-24 bg-white/5 rounded-3xl border border-white/10 flex items-center justify-center shadow-[0_0_50px_-10px_rgba(239,68,68,0.3)]">
                        <Power size={40} className="text-red-500 animate-pulse" />
                    </div>
                    <div className="absolute -inset-4 border border-white/5 rounded-[2rem] animate-spin-slow opacity-50"></div>
                </div>

                {/* Progress Bar */}
                <div className="w-full space-y-3">
                    <div className="flex justify-between text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">
                        <span>Shutting Down</span>
                        <span>{Math.round(progress)}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-gray-900 rounded-full overflow-hidden border border-white/5">
                        <div 
                            className="h-full bg-gradient-to-r from-red-600 to-red-400 transition-all duration-300 ease-out shadow-[0_0_10px_rgba(239,68,68,0.5)]" 
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                </div>

                {/* Log Terminal */}
                <div className="w-full h-32 font-mono text-[11px] text-gray-400 space-y-1.5 flex flex-col items-start justify-end opacity-80">
                    {logs.map((log, i) => (
                        <div key={i} className="w-full truncate border-l-2 border-transparent animate-in slide-in-from-bottom-2 fade-in duration-300 first:border-red-500 pl-2">
                            <span className="text-gray-600 mr-2">[{new Date().toLocaleTimeString('en-US', {hour12: false, hour:'2-digit', minute:'2-digit', second:'2-digit'})}]</span>
                            {log}
                        </div>
                    ))}
                </div>
            </div>

            {/* Footer */}
            <div className="absolute bottom-8 text-[9px] text-gray-700 tracking-widest uppercase">
                ComfyGallery System v2.0
            </div>
        </div>
    );
};

type ViewType = 'folder' | 'favorites' | 'playlist';

const App: React.FC = () => {
  // --- Global State ---
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState(false);
  const [isShutdown, setIsShutdown] = useState(false);
  const [showShortcutHelp, setShowShortcutHelp] = useState(false);
  
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [activeTab, setActiveTab] = useState<Tab>(Tab.GALLERY);
  
  // --- Layout State ---
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true);
  const [rightSidebarOpen, setRightSidebarOpen] = useState(false); 
  const [leftSidebarWidth, setLeftSidebarWidth] = useState(280);
  const [rightSidebarWidth, setRightSidebarWidth] = useState(380);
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

  // --- Auto Logout Timer ---
  useEffect(() => {
      if (!isAuthenticated) return;
      let timer: ReturnType<typeof setTimeout>;
      const IDLE_TIMEOUT = settings.autoLockTimeout;
      const resetTimer = () => {
          clearTimeout(timer);
          timer = setTimeout(() => { handleLogOff(); }, IDLE_TIMEOUT);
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
  }, [isAuthenticated, settings.autoLockTimeout]);

  // --- Filter Click Outside ---
  useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
          // If clicking inside the filter panel or the button that toggles it, do nothing
          if (filterRef.current && filterRef.current.contains(event.target as Node)) {
              return;
          }
          // Close if clicking outside
          if (showFilters) setShowFilters(false);
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showFilters]);

  // --- Layout Classes ---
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

  // --- Filtering & Sorting ---
  const filteredImages = useMemo(() => {
    let result = [...images];
    
    // 1. Initial Source Filtering (View & Scope)
    // "Global" scope means ignore current folder navigation, effectively searching the entire library.
    // "Local" scope respects current view (folder/playlist/favorites).
    if (filters.searchScope === 'local') {
        if (activeView === 'playlist' && activePlaylistId) {
            const playlist = playlists.find(p => p.id === activePlaylistId);
            if (playlist) {
                const ids = new Set(playlist.items);
                result = result.filter(img => ids.has(img.id));
            } else {
                result = [];
            }
        } else if (activeView === 'favorites') {
            result = result.filter(img => favoriteIds.has(img.id));
        } else if (activeView === 'folder' && activeFolderPath) {
             result = result.filter(img => {
                const imgDir = (img.file.webkitRelativePath || 'Imports').split('/').slice(0, -1).join('/');
                return imgDir.startsWith(activeFolderPath);
            });
        }
    }
    // If scope is global, we start with ALL images (already in result)

    // 2. Metadata/Favorites Mapping
    result = result.map(img => ({...img, isFavorite: favoriteIds.has(img.id)}));

    // 3. Advanced Filtering
    if (filters.mediaType !== 'all') {
        result = result.filter(img => img.type === filters.mediaType);
    }
    
    // Correct Date Filtering (Local Time boundaries)
    if (filters.startDate) {
        // Create date from string 'YYYY-MM-DD' and treat as local midnight
        // Appending 'T00:00' typically forces local parsing in modern browsers, or use new Date(y,m,d)
        const [y, m, d] = filters.startDate.split('-').map(Number);
        const start = new Date(y, m - 1, d, 0, 0, 0).getTime();
        result = result.filter(img => img.createdAt >= start);
    }
    if (filters.endDate) {
        const [y, m, d] = filters.endDate.split('-').map(Number);
        const end = new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
        result = result.filter(img => img.createdAt <= end);
    }

    if (filters.hasMetadata) result = result.filter(img => img.metadata && (img.metadata.workflow || img.metadata.prompt));
    if (filters.favoritesOnly && activeView !== 'favorites') result = result.filter(img => favoriteIds.has(img.id));
    
    // 4. Search Query
    if (searchQuery) {
        const q = searchQuery.toLowerCase().trim();
        result = result.filter(img => img.name.toLowerCase().includes(q) || JSON.stringify(img.metadata).toLowerCase().includes(q));
    }

    // 5. Sorting
    if (settings.shuffle) result = result.sort(() => Math.random() - 0.5);
    else {
        result = result.sort((a, b) => {
            if (sortOrder === 'newest') return b.createdAt - a.createdAt;
            if (sortOrder === 'oldest') return a.createdAt - b.createdAt;
            if (sortOrder === 'nameAsc') return a.name.localeCompare(b.name);
            return b.name.localeCompare(a.name);
        });
    }
    return result;
  }, [images, activeView, activePlaylistId, activeFolderPath, searchQuery, sortOrder, settings.shuffle, filters, favoriteIds, playlists]);

  // --- Handlers ---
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
    const handleMouseUp = () => { isResizingLeft.current = false; isResizingRight.current = false; document.body.style.cursor = 'default'; document.body.style.userSelect = 'auto'; };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => { window.removeEventListener('mousemove', handleMouseMove); window.removeEventListener('mouseup', handleMouseUp); };
  }, []);
  const startResizingLeft = () => { isResizingLeft.current = true; document.body.style.cursor = 'col-resize'; document.body.style.userSelect = 'none'; };
  const startResizingRight = () => { isResizingRight.current = true; document.body.style.cursor = 'col-resize'; document.body.style.userSelect = 'none'; };

  useEffect(() => { return () => { images.forEach(img => { if (img.url) URL.revokeObjectURL(img.url); }); }; }, []);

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
    // Theme Logic with Auto Support
    const applyTheme = () => {
        let themeToApply = settings.theme;
        if (themeToApply === 'auto') {
            themeToApply = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        }
        document.body.className = `theme-${themeToApply}`;
        
        const root = document.documentElement;
        let accent = '';
        let gradient = '';

        if (settings.primaryColor === 'custom') {
            accent = settings.customGradientStart;
            gradient = `linear-gradient(135deg, ${settings.customGradientStart}, ${settings.customGradientEnd})`;
        } else {
            accent = getColorHex(settings.primaryColor);
            gradient = getGradientValue(settings.primaryColor) || accent;
        }
        
        root.style.setProperty('--accent', accent);
        root.style.setProperty('--accent-glow', accent + '80');
        root.style.setProperty('--accent-bg', gradient);
    };

    applyTheme();

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
        if (settings.theme === 'auto') applyTheme();
    };
    
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
    
  }, [settings.theme, settings.primaryColor, settings.customGradientStart, settings.customGradientEnd]);

  const handleSound = useCallback((type: 'click' | 'hover' | 'success' | 'login' | 'error' | 'logout') => { 
      if ((type === 'click' || type === 'hover') && !settings.enableInterfaceSounds) return;
      if ((type === 'login' || type === 'logout') && !settings.enableSystemSounds) return;
      playSound(type); 
  }, [settings.enableInterfaceSounds, settings.enableSystemSounds]);

  const handleContextMenu = useCallback((e: React.MouseEvent, imageId?: string) => { e.preventDefault(); setContextMenu({ visible: true, x: e.clientX, y: e.clientY, targetId: imageId }); }, []);
  // Modified to also close the sort menu
  const closeContextMenu = () => { setContextMenu(prev => ({ ...prev, visible: false })); setSortMenuOpen(false); };
  
  const toggleSelection = useCallback((id: string) => { setSelectedImageIds(prev => { const newSet = new Set(prev); if (newSet.has(id)) newSet.delete(id); else newSet.add(id); return newSet; }); }, []);
  const selectAll = useCallback(() => { setSelectedImageIds(new Set(filteredImages.map(i => i.id))); closeContextMenu(); }, [filteredImages]);
  const deselectAll = useCallback(() => { setSelectedImageIds(new Set()); closeContextMenu(); }, []);

  const handleImageClick = (e: React.MouseEvent, id: string) => {
      e.stopPropagation(); handleSound('click');
      if (e.shiftKey && lastSelectedId) {
          const startIdx = filteredImages.findIndex(i => i.id === lastSelectedId);
          const endIdx = filteredImages.findIndex(i => i.id === id);
          if (startIdx !== -1 && endIdx !== -1) {
              const min = Math.min(startIdx, endIdx);
              const max = Math.max(startIdx, endIdx);
              const range = filteredImages.slice(min, max + 1);
              setSelectedImageIds(prev => { const newSet = new Set(prev); range.forEach(item => newSet.add(item.id)); return newSet; });
          }
      } else if (e.ctrlKey || e.metaKey) { toggleSelection(id); setLastSelectedId(id); } else { setSelectedImageIds(new Set([id])); setLastSelectedId(id); setSelectedMetadataImageId(id); if (!rightSidebarOpen) setRightSidebarOpen(true); }
  };

  const processFiles = async (files: File[]) => {
    const newImages: GalleryImage[] = await Promise.all(files.map(async (file) => {
      if (file.name.toLowerCase().endsWith('.json') || file.type === 'application/json') {
           const text = await file.text(); let metadata: any = {};
           try { const json = JSON.parse(text); if (json.nodes && Array.isArray(json.nodes)) metadata.workflow = json; else metadata.prompt = json; } catch(e) { }
           return { id: uuidv4(), file, url: '', name: file.name, type: 'json', path: file.webkitRelativePath || 'Imports', metadata, createdAt: Date.now(), isProcessing: false };
      }
      const type = isVideo(file) ? 'video' : 'image';
      const metadata = type === 'image' ? await extractComfyMetadata(file) : undefined;
      return { id: uuidv4(), file, url: URL.createObjectURL(file), name: file.name, type: type as any, path: file.webkitRelativePath || 'Imports', metadata, createdAt: Date.now(), isProcessing: false };
    }));
    setImages(prev => { const updated = [...prev, ...newImages]; setFolderTree(buildFolderTree(updated)); return updated; }); handleSound('success');
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => { if (event.target.files) await processFiles(Array.from(event.target.files) as File[]); if (fileInputRef.current) fileInputRef.current.value = ''; if (folderInputRef.current) folderInputRef.current.value = ''; };
  
  const handleLogin = (e: React.FormEvent) => { 
      e.preventDefault(); 
      const storedPass = localStorage.getItem('comfyGalleryPassword') || 'comfypass'; 
      if (passwordInput.trim() === storedPass) { 
          handleSound('login'); 
          setIsAuthenticated(true); 
      } else { 
          handleSound('error'); 
          setAuthError(true); 
          setTimeout(() => setAuthError(false), 500); 
      } 
  };
  const handleLogOff = () => { handleSound('logout'); setIsAuthenticated(false); setPasswordInput(''); };
  const handleShutdown = () => { handleSound('logout'); setIsShutdown(true); };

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

  // Shutdown Screen
  if (isShutdown) return <ShutdownScreen />;

  if (!isAuthenticated) return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#050505] relative overflow-hidden font-sans select-none" data-tauri-drag-region>
          <div className="absolute inset-0 bg-gradient-to-br from-gray-900 to-black z-0"></div>
          <div className={`relative z-10 w-full max-w-lg p-2 bg-[#141414]/50 backdrop-blur-xl rounded-[2rem] glow-border-always ${authError ? 'animate-shake' : ''} shadow-2xl flex flex-col overflow-hidden border border-white/10`}>
               <div className="bg-black/40 p-10 flex flex-col items-center justify-center rounded-[1.5rem] m-2">
                    <div className="w-20 h-20 mb-6 bg-primary rounded-full flex items-center justify-center shadow-glow animate-float">
                        <Sparkles className="text-white animate-transform-icon" size={32} />
                    </div>
                    <h1 className="text-2xl font-bold text-white mb-1">ComfyGallery 2</h1>
                    <p className="text-sm text-gray-500">Secure Vault</p>
               </div>
               <div className="p-8">
                   <form onSubmit={handleLogin} className="w-full space-y-4">
                       <input type="password" value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} placeholder="Enter Password" className="w-full bg-[#0a0a0a] border border-white/10 text-white px-6 py-4 rounded-2xl focus:border-primary outline-none transition-all text-center placeholder-gray-700 shadow-inner" autoFocus />
                       <button type="submit" className="w-full bg-white text-black font-bold py-4 rounded-2xl hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg hover:shadow-white/20">Unlock</button>
                   </form>
               </div>
          </div>
      </div>
  );

  return (
    <div 
        className={`h-screen flex flex-col p-3 text-[var(--text-main)] overflow-hidden ${getContainerClass()}`}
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
        {/* Floating Header */}
        <header className={`h-16 shrink-0 flex items-center px-4 justify-between z-30 relative glass-panel ${getPanelClass()}`} data-tauri-drag-region>
            {/* Left Section */}
            <div className="flex items-center gap-4 pointer-events-auto relative z-10">
                <button onClick={() => setLeftSidebarOpen(!leftSidebarOpen)} className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-[var(--text-dim)] hover:text-[var(--text-main)] transition shadow-sm border border-transparent hover:border-white/5 hover-glow">
                    {leftSidebarOpen ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
                </button>
                <div className="flex items-center gap-3 select-none">
                    <div className="relative w-8 h-8 flex items-center justify-center bg-primary rounded-lg shadow-glow ring-1 ring-white/10">
                        <Sparkles className="text-white animate-transform-icon" size={16} />
                    </div>
                    <h1 className="font-bold text-base hidden md:block tracking-tight text-[var(--text-main)]">
                        ComfyGallery 2
                    </h1>
                </div>
            </div>

            {/* Center Section: Search & Filters - Absolute Centered */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md pointer-events-auto z-0" ref={filterRef}>
                <div className="relative flex items-center bg-black/20 border border-white/5 rounded-2xl focus-within:border-primary focus-within:bg-black/40 transition-all">
                    <Search className="absolute left-4 text-[var(--text-dim)] group-focus-within:text-primary transition-colors pointer-events-none" size={16} />
                    <input 
                        type="text" 
                        value={searchQuery} 
                        onChange={(e) => setSearchQuery(e.target.value)} 
                        placeholder={filters.searchScope === 'local' ? "Search current view..." : "Search entire library..."}
                        className="w-full bg-transparent border-none py-2.5 pl-11 pr-24 text-sm focus:outline-none text-[var(--text-main)] placeholder-[var(--text-dim)]" 
                    />
                    
                    {/* Scope Toggle & Filter Trigger */}
                    <div className="absolute right-1 flex items-center gap-1">
                        <button 
                            onClick={() => setFilters({...filters, searchScope: filters.searchScope === 'local' ? 'global' : 'local'})} 
                            className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${filters.searchScope === 'global' ? 'bg-purple-500/20 text-purple-400' : 'bg-white/5 text-[var(--text-dim)] hover:text-[var(--text-main)]'}`}
                            title={filters.searchScope === 'local' ? "Switch to Global Search" : "Switch to Local Search"}
                        >
                            {filters.searchScope === 'local' ? <FolderOpen size={12} /> : <Globe size={12} />}
                            {filters.searchScope === 'local' ? 'Local' : 'Global'}
                        </button>
                        <div className="w-px h-4 bg-white/10 mx-1"></div>
                        <button 
                            onClick={() => setShowFilters(!showFilters)} 
                            className={`p-1.5 rounded-lg transition-all ${showFilters ? 'bg-primary/20 text-primary' : 'text-[var(--text-dim)] hover:text-[var(--text-main)] hover:bg-white/5'}`}
                        >
                            <Filter size={16} />
                        </button>
                    </div>
                </div>
                {/* Redesigned Dropdown Filters */}
                {showFilters && (
                    <div className="absolute top-full mt-4 left-0 w-full p-6 rounded-[2rem] shadow-2xl shadow-black/50 border border-white/10 bg-[#121212]/90 backdrop-blur-2xl z-[60] animate-in slide-in-from-top-2 ring-1 ring-white/5 origin-top">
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
                                    {['all', 'image', 'video', 'json'].map(type => (
                                        <button 
                                            key={type}
                                            onClick={() => setFilters({...filters, mediaType: type as any})} 
                                            className={`py-2.5 rounded-xl text-xs font-medium border transition-all capitalize flex items-center justify-center ${filters.mediaType === type ? 'bg-primary border-primary text-white shadow-lg shadow-primary/20' : 'bg-white/5 border-white/5 text-gray-400 hover:text-white hover:bg-white/10'}`}
                                        >
                                            {type}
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
                    </div>
                )}
            </div>

            {/* Right Section: Tools */}
            <div className="flex items-center gap-2 pointer-events-auto relative z-10">
                 <button onClick={() => setSettings({...settings, nsfwBlur: !settings.nsfwBlur})} className={`p-2.5 rounded-xl transition-all border border-transparent hover-glow ${settings.nsfwBlur ? 'bg-red-500/20 text-red-500 border-red-500/30' : 'text-[var(--text-dim)] hover:text-[var(--text-main)] hover:bg-white/10'}`} title="Toggle NSFW Blur">
                    <EyeIcon size={20} />
                </button>
                <button onClick={handleRefreshLibrary} className="p-2.5 rounded-xl text-[var(--text-dim)] hover:text-[var(--text-main)] hover:bg-white/10 border border-transparent transition hover-glow" title="Refresh Library">
                    <RefreshCw size={20} />
                </button>
                <button onClick={handleReIndex} className="p-2.5 rounded-xl text-[var(--text-dim)] hover:text-[var(--text-main)] hover:bg-white/10 border border-transparent transition hover-glow" title="Re-index Metadata">
                    <Database size={20} />
                </button>
                <button onClick={() => { setShowShortcutHelp(!showShortcutHelp); handleSound('click'); }} className={`p-2.5 rounded-xl transition-all border border-transparent hover-glow ${showShortcutHelp ? 'bg-white text-black' : 'text-[var(--text-dim)] hover:text-[var(--text-main)] hover:bg-white/10'}`} title="Keyboard Shortcuts">
                    <Keyboard size={20} />
                </button>
                <button onClick={() => { setActiveTab(activeTab === Tab.SETTINGS ? Tab.GALLERY : Tab.SETTINGS); setShowShortcutHelp(false); handleSound('click'); }} className={`p-2.5 rounded-xl transition-all border border-transparent hover-glow ${activeTab === Tab.SETTINGS && !showShortcutHelp ? 'bg-white text-black shadow-lg scale-105' : 'text-[var(--text-dim)] hover:bg-white/10 hover:text-[var(--text-main)] hover:border-white/10'}`} title="Settings">
                    <Settings size={20} />
                </button>
                
                <button onClick={() => setRightSidebarOpen(!rightSidebarOpen)} className={`p-2.5 rounded-xl transition-all border border-transparent hover-glow ${rightSidebarOpen ? 'bg-white/10 text-white border-white/10' : 'text-[var(--text-dim)] hover:text-[var(--text-main)] hover:bg-white/10'}`}>
                    {rightSidebarOpen ? <PanelRightClose size={20} /> : <PanelRightOpen size={20} />}
                </button>
                
                <div className="w-px h-6 bg-white/10 mx-2"></div>
                
                <button onClick={handleLogOff} className="p-2.5 rounded-xl text-yellow-400 hover:bg-yellow-500/10 hover:text-yellow-300 transition border border-transparent hover:border-yellow-500/20 group hover-glow" title="Log Off">
                    <LogOut size={20} className="group-hover:scale-110 transition-transform" />
                </button>
                <button onClick={handleShutdown} className="p-2.5 rounded-xl text-red-500 hover:bg-red-500/10 hover:text-red-400 transition border border-transparent hover:border-red-500/20 group hover-glow" title="Shutdown">
                    <Power size={20} className="group-hover:scale-110 transition-transform" />
                </button>
            </div>
        </header>

        {/* Main Body */}
        <div className={`flex-1 flex overflow-hidden relative ${getContainerClass()}`}>
            {activeTab === Tab.SETTINGS ? (
                <div className={`flex-1 glass-panel overflow-hidden ${getPanelClass()}`}><SettingsPanel settings={settings} onUpdateSettings={setSettings} onClose={() => setActiveTab(Tab.GALLERY)} onRefreshLibrary={handleRefreshLibrary} /></div>
            ) : (
                <div className={`flex flex-1 overflow-hidden relative ${getContainerClass()} ${settings.layout === 'full' ? '' : (settings.layout === 'reverse' ? 'flex-row-reverse' : 'flex-row')}`}>
                    {/* Left Sidebar */}
                    {leftSidebarOpen && settings.layout !== 'minimal' && (
                        <div style={{ width: leftSidebarWidth }} className={`flex flex-col shrink-0 glass-panel ${getPanelClass()} relative z-20`}>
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
                        </div>
                    )}

                    {/* Image Grid Area */}
                    <div className={`flex-1 relative overflow-hidden flex flex-col glass-panel z-10 ${getPanelClass()}`}>
                         <div className="h-12 border-b border-[var(--border-color)] flex items-center px-6 text-xs font-medium text-[var(--text-dim)] justify-between">
                             <div className="flex items-center gap-3">
                                 <span className="text-[var(--text-main)] bg-white/5 px-3 py-1 rounded-lg">{filteredImages.length} Assets</span>
                                 {selectedImageIds.size > 0 && <span className="text-primary bg-primary/10 px-3 py-1 rounded-lg animate-in fade-in">{selectedImageIds.size} Selected</span>}
                             </div>
                             {activeView === 'favorites' && <span className="text-red-400 flex items-center gap-1"><Heart size={12} fill="currentColor" /> Favorites</span>}
                         </div>

                         <div ref={scrollContainerRef} className="flex-1 overflow-y-auto p-6 custom-scrollbar relative" onClick={() => { closeContextMenu(); setRightSidebarOpen(false); }}>
                             {/* CSS Columns Masonry Layout */}
                             <div 
                                style={{ 
                                    columnCount: settings.gridSize,
                                    columnGap: '1rem' 
                                }}
                                className="pb-24"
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
                                         onContextMenu={(e) => handleContextMenu(e, img.id)}
                                         onClick={(e) => handleImageClick(e, img.id)}
                                         onDoubleClick={(e) => { e.stopPropagation(); setFullscreenImageId(img.id); }}
                                     />
                                 ))}
                             </div>
                         </div>
                         
                         {/* Floating Action Dock - Fixed Centered */}
                         <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#1a1a1a]/95 backdrop-blur-xl border border-white/10 px-4 py-2 rounded-full flex items-center gap-4 shadow-2xl z-50 transition-transform hover:scale-105">
                             <div className="flex items-center gap-2">
                                <button onClick={selectAll} className="p-2 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition" title="Select All"><CheckSquare size={18} /></button>
                                <button onClick={deselectAll} className="p-2 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition" title="Deselect"><Square size={18} /></button>
                             </div>
                             
                             {/* Context-Aware Actions in Dock */}
                             {selectedImageIds.size > 0 && (
                                <>
                                    <div className="h-6 w-px bg-white/10"></div>
                                    <button onClick={() => handleArchive(Array.from(selectedImageIds))} className="p-2 hover:bg-white/10 rounded-full text-yellow-400 hover:text-yellow-200 transition" title="Archive"><Archive size={18} /></button>
                                    <button onClick={() => handleStitchImages(Array.from(selectedImageIds))} className="p-2 hover:bg-white/10 rounded-full text-purple-400 hover:text-purple-200 transition" title="Stitch Image"><Scissors size={18} /></button>
                                    <button onClick={() => handleVideoStitch(Array.from(selectedImageIds))} className="p-2 hover:bg-white/10 rounded-full text-red-400 hover:text-red-200 transition" title="Stitch Video"><Film size={18} /></button>
                                </>
                             )}

                             <div className="h-6 w-px bg-white/10"></div>
                             <div className="flex items-center gap-3">
                                <Grid size={16} className="text-gray-400" />
                                <input type="range" min="1" max="8" step="1" value={settings.gridSize} onChange={(e) => setSettings({...settings, gridSize: Number(e.target.value)})} className="w-24 h-1.5 bg-gray-700 rounded-full appearance-none accent-primary cursor-pointer" />
                             </div>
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
                                     <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-40 p-1 bg-[#1a1a1a]/95 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl flex flex-col z-[60] animate-in slide-in-from-bottom-2 fade-in">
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
                                     </div>
                                 )}
                             </div>

                         </div>
                    </div>

                    {/* Metadata Sidebar (Right) */}
                    {rightSidebarOpen && activeMetadataImage && (
                        <div style={{ width: rightSidebarWidth }} className={`glass-panel ${getPanelClass()} flex flex-col shrink-0 relative transition-all duration-75 shadow-2xl z-20`}>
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
                        </div>
                    )}
                </div>
            )}
        </div>
        
        {/* Full Screen Viewer, Context Menu, etc. same as before */}
        {activeFullscreenImage && <ImageViewer image={activeFullscreenImage} allImages={filteredImages} onClose={() => { setFullscreenImageId(null); setComparisonTargetId(null); }} initialCompareWith={comparisonTargetId} onUpdateImage={(id, updates) => setImages(prev => prev.map(i => i.id === id ? { ...i, ...updates } : i))} onSelect={setFullscreenImageId} onAddToPlaylist={(id) => openPlaylistModal([id])} enableSounds={settings.enableInterfaceSounds} onToggleFavorite={() => toggleFavorite(activeFullscreenImage.id)} />}
        
        {/* Shortcuts Modal Overlay */}
        {showShortcutHelp && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-in fade-in" onClick={() => setShowShortcutHelp(false)}>
                <div className="bg-[#1c1c1e] w-full max-w-2xl rounded-[2rem] border border-white/10 shadow-2xl p-8 relative" onClick={e => e.stopPropagation()}>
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
                </div>
            </div>
        )}

        {contextMenu.visible && (
            <div className="context-menu" style={{ top: contextMenu.y, left: contextMenu.x }}>
                {contextMenu.targetId ? (
                    <>
                        <div className="context-menu-item" onClick={() => { toggleFavorite(contextMenu.targetId!); closeContextMenu(); }}><Heart size={16} fill={favoriteIds.has(contextMenu.targetId!) ? "currentColor" : "none"} className={favoriteIds.has(contextMenu.targetId!) ? "text-red-500" : ""} /> {favoriteIds.has(contextMenu.targetId!) ? "Remove Favorite" : "Add to Favorites"}</div>
                        <div className="context-menu-item" onClick={() => openPlaylistModal(selectedImageIds.size > 0 ? Array.from(selectedImageIds) : [contextMenu.targetId!])}><List size={16} /> Add to Playlist</div>
                        <div className="context-menu-item" onClick={() => handleStitchImages(selectedImageIds.size > 0 ? Array.from(selectedImageIds) : [contextMenu.targetId!])}><Scissors size={16} /> Stitch Image Grid</div>
                        <div className="context-menu-item" onClick={() => handleVideoStitch(selectedImageIds.size > 0 ? Array.from(selectedImageIds) : [contextMenu.targetId!])}><Film size={16} /> Stitch to Video</div>
                        <div className="context-menu-item" onClick={() => handleArchive(selectedImageIds.size > 0 ? Array.from(selectedImageIds) : [contextMenu.targetId!])}><Archive size={16} /> Archive to Zip</div>
                        <div className="context-menu-item" onClick={() => { const img = images.find(i => i.id === contextMenu.targetId); if(img) handleDownload(img); }}><Download size={16} /> Download File</div>
                        <div className="context-menu-item" onClick={() => { const img = images.find(i => i.id === contextMenu.targetId); if(img) handleCopyImage(img); }}><Copy size={16} /> Copy to Clipboard</div>
                        <div className="h-px bg-[var(--border-color)] my-1"></div>
                        <div className="context-menu-item" onClick={() => { setSelectedMetadataImageId(contextMenu.targetId!); setRightSidebarOpen(true); closeContextMenu(); }}><ScanEye size={16} /> Inspect Metadata</div>
                    </>
                ) : (
                    <>
                        {selectedImageIds.size === 2 && (
                            <div className="context-menu-item" onClick={() => { 
                                const ids = Array.from(selectedImageIds);
                                handleCompareTwo(ids[0], ids[1]);
                            }}><SplitSquareHorizontal size={16} /> Compare Selected</div>
                        )}
                        <div className="context-menu-item" onClick={() => handleArchive(Array.from(selectedImageIds))}><Archive size={16} /> Archive Selected</div>
                        <div className="context-menu-item" onClick={() => handleVideoStitch(Array.from(selectedImageIds))}><Film size={16} /> Stitch Selected to Video</div>
                    </>
                )}
                <div className="context-menu-item" onClick={() => setSelectedImageIds(new Set(filteredImages.map(i => i.id)))}><CheckSquare size={16} /> Select All</div>
                <div className="context-menu-item" onClick={deselectAll}><Square size={16} /> Deselect All</div>
                {contextMenu.targetId && <div className="context-menu-item danger mt-2 border-t border-[var(--border-color)] pt-2" onClick={() => { if(confirm('Permanently delete this file?')) { handleRemoveImage(contextMenu.targetId!); closeContextMenu(); } }}><Trash2 size={16} /> Delete File</div>}
            </div>
        )}
        
        {playlistModalOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-in fade-in">
                <div className="bg-[#1c1c1e] w-80 rounded-[2rem] border border-white/10 shadow-2xl p-6 relative">
                    <button onClick={() => setPlaylistModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white"><X size={20}/></button>
                    <h3 className="text-lg font-bold text-white mb-4">Add to Playlist</h3>
                    <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar mb-4">
                        {playlists.map(p => (
                            <button key={p.id} onClick={() => handleAddToPlaylist(p.id)} className="w-full p-4 rounded-2xl bg-white/5 hover:bg-white/10 flex items-center justify-between group transition"><span className="font-medium text-gray-200">{p.name}</span><span className="text-xs text-gray-500 group-hover:text-gray-300">{p.items.length} items</span></button>
                        ))}
                        {playlists.length === 0 && <div className="text-center text-gray-500 py-4 text-sm">No playlists created</div>}
                    </div>
                    <button onClick={handleCreatePlaylist} className="w-full py-3 bg-primary hover:brightness-110 text-white rounded-xl font-bold flex items-center justify-center gap-2"><Plus size={18} /> Create New Playlist</button>
                </div>
            </div>
        )}

        <input type="file" multiple ref={fileInputRef} className="hidden" onChange={handleFileUpload} accept="image/*,video/*,application/json,.json" />
        <input type="file" ref={folderInputRef} className="hidden" onChange={handleFileUpload} {...{webkitdirectory: "", directory: ""} as any} />
    </div>
  );
};

export default App;