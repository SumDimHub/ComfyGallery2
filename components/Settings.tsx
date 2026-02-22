
import React, { useState, useRef, useEffect } from 'react';
import { 
    X, Monitor, Check, Image as ImageIcon, Trash2, Upload, LayoutGrid, Eye, Palette, 
    Lock, Columns, HardDrive, Network, Volume2, FolderInput, RefreshCw, Zap, Layers, 
    Cpu, ShieldAlert, Command, AppWindow, Keyboard, Clock, Play, Plus, Video,
    Sun, Moon, Sparkles, Share2, Radio, Info
} from './Icons';
import { AppSettings, Theme } from '../types';
import { readFileAsBase64 } from '../utils/fileHelpers';

interface SettingsProps {
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (s: AppSettings) => void;
  onRefreshLibrary: () => void;
}

const VISUAL_STYLES: {id: Theme, label: string, desc: string, color: string, icon?: React.ElementType}[] = [
    { id: 'ios18', label: 'iOS', desc: 'SF Pro, Frosted Glass', color: 'bg-[#1c1c1e]', icon: Command },
    { id: 'macos', label: 'macOS Tahoe', desc: 'High blur, San Francisco', color: 'bg-[#1e1e1e]', icon: Command },
    { id: 'windows11', label: 'Windows 11', desc: 'Mica, Segoe UI, Acrylic', color: 'bg-[#202020]', icon: AppWindow },
    { id: 'oled', label: 'True Black', desc: 'Optimized for OLED', color: 'bg-black' },
    { id: 'minimal', label: 'Minimal', desc: 'Clean, flat structure', color: 'bg-white border-2 border-black' },
];

const COLORS = [
    { id: 'blue', color: '#3b82f6' },
    { id: 'purple', color: '#9333ea' },
    { id: 'green', color: '#22c55e' },
    { id: 'orange', color: '#f97316' },
    { id: 'red', color: '#ef4444' },
    { id: 'pink', color: '#ec4899' },
    { id: 'cyan', color: '#06b6d4' },
    { id: 'hyper', color: 'linear-gradient(135deg, #6366f1, #ec4899)' },
    { id: 'custom', color: 'conic-gradient(from 180deg at 50% 50%, #FF0000 0deg, #00FF00 120deg, #0000FF 240deg, #FF0000 360deg)' },
];

const LAYOUTS = [
    { id: 'modern', label: 'Modern', desc: 'Floating Island UI' },
    { id: 'full', label: 'Full', desc: 'Edge-to-edge Panels' },
    { id: 'compact', label: 'Compact', desc: 'High Density' },
    { id: 'minimal', label: 'Minimal', desc: 'Focus Mode' },
    { id: 'reverse', label: 'Reverse', desc: 'Left Handed Mode' },
];

const SHORTCUTS = [
    { category: "General", keys: ["Esc"], action: "Close / Deselect All" },
    { category: "General", keys: ["Ctrl", "A"], action: "Select All Images" },
    { category: "General", keys: ["Del"], action: "Delete Selected" },
    { category: "General", keys: ["Ctrl", "R"], action: "Refresh Library" },
    { category: "Navigation", keys: ["←"], action: "Previous Image" },
    { category: "Navigation", keys: ["→"], action: "Next Image" },
    { category: "Navigation", keys: ["Double Click"], action: "Open Viewer" },
    { category: "Media", keys: ["Space"], action: "Play / Pause Video" },
    { category: "Selection", keys: ["Click"], action: "Select Single" },
    { category: "Selection", keys: ["Ctrl", "Click"], action: "Toggle Selection" },
    { category: "Selection", keys: ["Shift", "Click"], action: "Range Select" },
];

const Settings: React.FC<SettingsProps> = ({ onClose, settings, onUpdateSettings, onRefreshLibrary }) => {
  const [activeSection, setActiveSection] = useState('general');
  const [newPassword, setNewPassword] = useState('');
  const [excludeInput, setExcludeInput] = useState('');
  const folderInputRef = useRef<HTMLInputElement>(null);

  // System Theme Detection
  const [systemTheme, setSystemTheme] = useState<'dark' | 'light'>(
    window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
        setSystemTheme(e.matches ? 'dark' : 'light');
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const handlePasswordChange = () => {
    if (newPassword.length < 4) { alert("Password too short"); return; }
    localStorage.setItem('comfyGalleryPassword', newPassword);
    alert("Password updated successfully"); setNewPassword('');
  };

  const handleBackgroundUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          try {
              const base64 = await readFileAsBase64(e.target.files[0]);
              const dataUrl = `data:${e.target.files[0].type};base64,${base64}`;
              onUpdateSettings({...settings, customBackgroundImage: dataUrl});
          } catch (err) { alert("Failed to load image"); }
      }
  };

  const handleClearCache = () => {
      if(confirm("This will revoke all active image URLs to free RAM. Images will reload when viewed. Continue?")) {
          onRefreshLibrary(); 
          alert("Temporary cache cleared.");
      }
  };

  const handleAddExcludedPath = () => {
      if (excludeInput && !settings.excludedPaths.includes(excludeInput)) {
          onUpdateSettings({...settings, excludedPaths: [...settings.excludedPaths, excludeInput]});
          setExcludeInput('');
      }
  };

  const handleRemoveExcludedPath = (path: string) => {
      onUpdateSettings({...settings, excludedPaths: settings.excludedPaths.filter(p => p !== path)});
  };

  const handleLinkFolder = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
          const path = e.target.files[0].webkitRelativePath.split('/')[0];
          if (path) {
              onUpdateSettings({...settings, defaultOutputFolder: path});
              alert(`Linked folder: ${path}`);
          }
      }
  };

  return (
    <div className="h-full flex flex-col animate-in slide-in-from-right backdrop-blur-3xl bg-black/50">
      <div className="flex items-center justify-between p-8 border-b border-white/10 shrink-0">
        <h2 className="text-3xl font-bold text-[var(--text-main)] tracking-tight flex items-center gap-4"><Monitor size={32} /> Settings</h2>
        <button onClick={onClose} className="p-3 hover:bg-white/10 rounded-full text-[var(--text-dim)] hover:text-white transition hover-glow">
          <X size={24} />
        </button>
      </div>

      <div className="flex items-center gap-2 px-8 py-4 border-b border-white/10 overflow-x-auto custom-scrollbar">
          {['general', 'interface', 'library', 'network', 'optimization', 'storage', 'system', 'shortcuts', 'about'].map(sec => (
              <button 
                  key={sec}
                  onClick={() => setActiveSection(sec)}
                  className={`px-6 py-2.5 rounded-full capitalize transition-all font-medium text-sm flex items-center gap-2 whitespace-nowrap ${activeSection === sec ? 'bg-primary text-white shadow-lg shadow-[var(--accent-glow)]' : 'bg-white/5 text-[var(--text-dim)] hover:bg-white/10 hover:text-white'}`}
              >
                  {sec}
              </button>
          ))}
      </div>

      <div className="flex-1 p-10 overflow-y-auto custom-scrollbar">
            {activeSection === 'general' && (
                <div className="space-y-10 max-w-4xl mx-auto">
                    <div className="space-y-4">
                        <label className="text-lg font-bold text-[var(--text-main)]">Theme Mode</label>
                        <div className="flex gap-4">
                            <button onClick={() => onUpdateSettings({...settings, theme: 'light'})} className={`flex-1 p-4 rounded-xl border-2 transition-all font-medium ${settings.theme === 'light' ? 'border-primary bg-primary/10 text-primary' : 'border-white/10 text-[var(--text-dim)] hover:border-white/30'}`}>Light</button>
                            <button onClick={() => onUpdateSettings({...settings, theme: 'dark'})} className={`flex-1 p-4 rounded-xl border-2 transition-all font-medium ${settings.theme === 'dark' ? 'border-blue-500 bg-blue-500/10 text-white shadow-[0_0_15px_rgba(59,130,246,0.3)]' : 'border-white/10 text-[var(--text-dim)] hover:border-white/30'}`}>Dark</button>
                            <button onClick={() => onUpdateSettings({...settings, theme: 'auto'})} className={`flex-1 p-4 rounded-xl border-2 transition-all font-medium flex flex-col items-center justify-center gap-1.5 ${settings.theme === 'auto' ? 'border-purple-500 bg-purple-500/10 text-purple-400' : 'border-white/10 text-[var(--text-dim)] hover:border-white/30'}`}>
                                <span>Auto</span>
                                <div className={`flex items-center gap-1.5 text-[10px] px-2 py-0.5 rounded-full transition-colors ${settings.theme === 'auto' ? 'bg-purple-500/20 text-purple-200' : 'bg-white/10 text-gray-400'}`}>
                                    {systemTheme === 'dark' ? <Moon size={10} /> : <Sun size={10} />}
                                    <span className="uppercase tracking-wider font-bold">{systemTheme}</span>
                                </div>
                            </button>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <label className="text-lg font-bold text-[var(--text-main)]">Visual Style</label>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                            {VISUAL_STYLES.map(t => {
                                const isSelected = settings.theme === t.id;
                                const activeClass = 'border-purple-500 bg-purple-500/10 text-purple-400 shadow-[0_0_15px_rgba(147,51,234,0.3)]';
                                const inactiveClass = 'border-white/10 hover:border-white/30 bg-white/5 text-[var(--text-dim)]';
                                const Icon = t.icon;

                                return (
                                    <button 
                                        key={t.id}
                                        onClick={() => onUpdateSettings({...settings, theme: t.id})}
                                        className={`p-5 border-2 rounded-2xl flex flex-col text-left gap-2 transition-all relative overflow-hidden group ${isSelected ? activeClass : inactiveClass}`}
                                    >
                                        <div className="flex justify-between items-start w-full">
                                            <div className="flex items-center gap-2">
                                                {Icon && <Icon size={16} />}
                                                <span className={`text-sm font-bold`}>{t.label}</span>
                                            </div>
                                            {isSelected && <Check size={14} />}
                                        </div>
                                        <span className="text-xs opacity-70">{t.desc}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                     <div className="space-y-4">
                        <label className="text-lg font-bold text-[var(--text-main)] flex items-center gap-2"><ShieldAlert size={20} className="text-red-500"/> Content Safety</label>
                        <div className="bg-white/5 p-6 rounded-3xl border border-white/10 flex items-center justify-between">
                            <div>
                                <span className="block text-base font-medium text-[var(--text-main)]">NSFW Blur</span>
                                <span className="text-xs text-[var(--text-dim)]">Blur sensitive content in the gallery grid.</span>
                            </div>
                            <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                                <input type="checkbox" name="toggle" id="nsfw-toggle" checked={settings.nsfwBlur} onChange={(e) => onUpdateSettings({...settings, nsfwBlur: e.target.checked})} className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer transition-all duration-300 transform translate-x-0 checked:translate-x-6 checked:border-primary"/>
                                <label htmlFor="nsfw-toggle" className={`toggle-label block overflow-hidden h-6 rounded-full cursor-pointer transition-colors ${settings.nsfwBlur ? 'bg-primary' : 'bg-gray-700'}`}></label>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeSection === 'interface' && (
                <div className="space-y-10 max-w-4xl mx-auto">
                    <div className="space-y-4">
                        <label className="text-sm font-bold text-[var(--text-dim)] uppercase tracking-wider flex items-center gap-2"><Palette size={16} /> Primary UI Color</label>
                        <div className="flex flex-wrap gap-4">
                            {COLORS.map(c => (
                                <button 
                                    key={c.id} 
                                    onClick={() => onUpdateSettings({...settings, primaryColor: c.id})} 
                                    className={`w-12 h-12 rounded-full transition-all border-4 ${settings.primaryColor === c.id ? 'scale-110 border-white shadow-glow' : 'border-white/10 opacity-50 hover:opacity-100 hover:scale-105'}`} 
                                    style={{ background: c.color }} 
                                    title={c.id}
                                />
                            ))}
                        </div>
                    </div>

                    <div className="space-y-4">
                        <label className="text-sm font-bold text-[var(--text-dim)] uppercase tracking-wider flex items-center gap-2"><LayoutGrid size={16} /> Gallery Layout</label>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="col-span-2 bg-white/5 p-6 rounded-3xl border border-white/10 space-y-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <span className="block text-base font-medium text-[var(--text-main)] flex items-center gap-2"><ImageIcon size={18} className="text-blue-400"/> Thumbnail Style</span>
                                        <span className="text-xs text-[var(--text-dim)]">Choose how images are displayed in the grid.</span>
                                    </div>
                                    <div className="flex bg-black/20 rounded-lg p-1 border border-white/5">
                                        <button onClick={() => onUpdateSettings({...settings, thumbnailMode: 'normal'})} className={`px-4 py-2 rounded-md text-xs font-bold transition-all ${settings.thumbnailMode === 'normal' ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-white'}`}>Normal</button>
                                        <button onClick={() => onUpdateSettings({...settings, thumbnailMode: 'compact'})} className={`px-4 py-2 rounded-md text-xs font-bold transition-all ${settings.thumbnailMode === 'compact' ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-white'}`}>Compact</button>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between border-t border-white/5 pt-4">
                                    <div>
                                        <span className="block text-base font-medium text-[var(--text-main)] flex items-center gap-2"><Video size={18} className="text-purple-400"/> Video Autoplay</span>
                                        <span className="text-xs text-[var(--text-dim)]">Automatically play videos when visible in the grid.</span>
                                    </div>
                                    <input type="checkbox" checked={settings.videoAutoplay} onChange={(e) => onUpdateSettings({...settings, videoAutoplay: e.target.checked})} className="accent-primary w-6 h-6 cursor-pointer" />
                                </div>
                            </div>
                        
                            {LAYOUTS.map(l => (
                                <button key={l.id} onClick={() => onUpdateSettings({...settings, layout: l.id as any})} className={`p-4 border rounded-2xl transition-all text-left flex flex-col gap-1 ${settings.layout === l.id ? 'border-primary bg-primary/10 text-[var(--text-main)]' : 'border-white/10 bg-white/5 text-[var(--text-dim)] hover:border-white/30'}`}>
                                    <span className="font-bold text-sm">{l.label}</span>
                                    <span className="text-xs opacity-60">{l.desc}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-4">
                        <label className="text-sm font-bold text-[var(--text-dim)] uppercase tracking-wider flex items-center gap-2"><Eye size={16} /> Glass Effect</label>
                        <div className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-6">
                             <div className="flex items-center gap-4"><span className="text-sm text-[var(--text-dim)] w-24">Opacity</span><input type="range" min="20" max="100" value={settings.uiTransparency} onChange={(e) => onUpdateSettings({...settings, uiTransparency: Number(e.target.value)})} className="flex-1 h-2 bg-gray-700 rounded-full appearance-none cursor-pointer accent-blue-500" /><span className="text-xs font-mono w-10 text-right text-[var(--text-main)]">{100 - settings.uiTransparency}%</span></div>
                             <div className="flex items-center gap-4"><span className="text-sm text-[var(--text-dim)] w-24">Tint</span><input type="range" min="0" max="90" value={settings.uiTintStrength} onChange={(e) => onUpdateSettings({...settings, uiTintStrength: Number(e.target.value)})} className="flex-1 h-2 bg-gray-700 rounded-full appearance-none cursor-pointer accent-pink-500" /><span className="text-xs font-mono w-10 text-right text-[var(--text-main)]">{settings.uiTintStrength}%</span></div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <label className="text-sm font-bold text-[var(--text-dim)] uppercase tracking-wider flex items-center gap-2"><Sparkles size={16} /> Interactive Glow</label>
                        <div className="flex bg-black/20 rounded-lg p-1 border border-white/5">
                            {(['none', 'subtle', 'strong'] as const).map((mode) => (
                                <button 
                                    key={mode}
                                    onClick={() => onUpdateSettings({...settings, hoverEffect: mode})}
                                    className={`flex-1 px-4 py-2 rounded-md text-xs font-bold transition-all capitalize ${settings.hoverEffect === mode ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-white'}`}
                                >
                                    {mode}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-4">
                        <label className="text-sm font-bold text-[var(--text-dim)] uppercase tracking-wider flex items-center gap-2"><ImageIcon size={16} /> App Background</label>
                        
                        <div className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-6">
                            <label className="flex items-center justify-between cursor-pointer group">
                                <div><span className="block text-base font-medium text-[var(--text-main)] group-hover:text-primary transition">Gradient Background</span><span className="text-xs text-[var(--text-dim)]">Use a custom color gradient.</span></div>
                                <input type="checkbox" checked={settings.enableCustomBackgroundGradient} onChange={(e) => onUpdateSettings({...settings, enableCustomBackgroundGradient: e.target.checked, customBackgroundImage: null})} className="accent-primary w-5 h-5 cursor-pointer" />
                            </label>

                            {settings.enableCustomBackgroundGradient && (
                                <div className="pt-4 border-t border-white/10 animate-in fade-in slide-in-from-top-2">
                                     <div className="flex items-center gap-6">
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-bold text-[var(--text-dim)] uppercase">Start</label>
                                            <div className="flex items-center gap-2">
                                                <div className="relative w-8 h-8 rounded-full overflow-hidden border border-white/20">
                                                    <input type="color" value={settings.backgroundGradientStart} onChange={(e) => onUpdateSettings({...settings, backgroundGradientStart: e.target.value})} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] h-[150%] p-0 m-0 cursor-pointer border-0" />
                                                </div>
                                            </div>
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-bold text-[var(--text-dim)] uppercase">End</label>
                                            <div className="flex items-center gap-2">
                                                <div className="relative w-8 h-8 rounded-full overflow-hidden border border-white/20">
                                                    <input type="color" value={settings.backgroundGradientEnd} onChange={(e) => onUpdateSettings({...settings, backgroundGradientEnd: e.target.value})} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] h-[150%] p-0 m-0 cursor-pointer border-0" />
                                                </div>
                                            </div>
                                        </div>
                                         <div className="flex-1 space-y-1">
                                            <label className="text-[10px] font-bold text-[var(--text-dim)] uppercase">Angle: {settings.backgroundGradientAngle}°</label>
                                            <input type="range" min="0" max="360" value={settings.backgroundGradientAngle} onChange={(e) => onUpdateSettings({...settings, backgroundGradientAngle: Number(e.target.value)})} className="w-full h-1.5 bg-gray-700 rounded-full appearance-none cursor-pointer accent-primary" />
                                         </div>
                                     </div>
                                </div>
                            )}
                        </div>

                        <div className="bg-white/5 p-6 rounded-3xl border border-white/10">
                            {settings.customBackgroundImage ? (
                                <div className="relative w-full h-32 rounded-xl overflow-hidden border border-white/20 group shadow-2xl">
                                    <img src={settings.customBackgroundImage} className="w-full h-full object-cover" />
                                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center backdrop-blur-sm">
                                        <button onClick={() => onUpdateSettings({...settings, customBackgroundImage: null})} className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg flex items-center gap-2 font-medium shadow-lg transition-transform hover:scale-105 text-sm"><Trash2 size={16} /> Remove</button>
                                    </div>
                                </div>
                            ) : (
                                <label className="flex items-center justify-center w-full h-24 border border-dashed border-white/20 rounded-xl cursor-pointer hover:border-primary hover:bg-primary/5 transition group">
                                    <div className="flex items-center gap-3"><Upload size={20} className="text-[var(--text-dim)] group-hover:text-primary" /><span className="text-sm text-[var(--text-dim)]">Upload custom background image</span></div>
                                    <input type="file" className="hidden" accept="image/*" onChange={handleBackgroundUpload} />
                                </label>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {activeSection === 'library' && (
                <div className="space-y-8 max-w-3xl mx-auto">
                    <label className="text-sm font-bold text-[var(--text-dim)] uppercase tracking-wider flex items-center gap-2"><FolderInput size={16} /> Library Locations</label>
                    
                    <div className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-4">
                        <div>
                            <span className="block text-base font-medium text-[var(--text-main)]">Output Folder</span>
                            <span className="text-xs text-[var(--text-dim)]">Select the default folder to load images from.</span>
                        </div>
                        <div className="flex gap-3">
                            <input type="text" readOnly value={settings.defaultOutputFolder || "No folder linked"} className="flex-1 bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-sm text-[var(--text-dim)] font-mono" />
                            <button onClick={() => folderInputRef.current?.click()} className="px-6 py-3 bg-primary hover:brightness-110 text-white rounded-xl font-bold text-sm transition shadow-lg">Link Folder</button>
                            <input type="file" ref={folderInputRef} className="hidden" onChange={handleLinkFolder} {...{webkitdirectory: "", directory: ""} as any} />
                        </div>
                    </div>

                    <div className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-4">
                        <div>
                            <span className="block text-base font-medium text-[var(--text-main)]">Excluded Folders</span>
                            <span className="text-xs text-[var(--text-dim)]">Files in these folders will be hidden from the gallery.</span>
                        </div>
                        <div className="flex gap-3">
                            <input type="text" placeholder="Folder name (e.g. 'trash')" value={excludeInput} onChange={(e) => setExcludeInput(e.target.value)} className="flex-1 bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-primary outline-none" onKeyDown={(e) => e.key === 'Enter' && handleAddExcludedPath()} />
                            <button onClick={handleAddExcludedPath} className="px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold transition"><Plus size={18} /></button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {settings.excludedPaths.map(path => (
                                <div key={path} className="flex items-center gap-2 bg-red-500/20 text-red-300 border border-red-500/30 px-3 py-1.5 rounded-lg text-xs">
                                    <span>{path}</span>
                                    <button onClick={() => handleRemoveExcludedPath(path)} className="hover:text-white"><X size={12} /></button>
                                </div>
                            ))}
                            {settings.excludedPaths.length === 0 && <span className="text-xs text-[var(--text-dim)] italic">No exclusions set.</span>}
                        </div>
                    </div>
                </div>
            )}

            {activeSection === 'network' && (
                <div className="space-y-8 max-w-3xl mx-auto">
                    <label className="text-sm font-bold text-[var(--text-dim)] uppercase tracking-wider flex items-center gap-2"><Network size={16} /> Remote Access</label>
                    <div className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <span className="block text-base font-medium text-[var(--text-main)] flex items-center gap-2"><Share2 size={18} className="text-green-400"/> Tailscale Share</span>
                                <span className="text-xs text-[var(--text-dim)]">Expose gallery via Tailscale network for remote viewing.</span>
                            </div>
                            <input type="checkbox" checked={settings.tailscaleShare} onChange={(e) => onUpdateSettings({...settings, tailscaleShare: e.target.checked})} className="accent-primary w-6 h-6 cursor-pointer" />
                        </div>
                        
                        {settings.tailscaleShare && (
                            <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                                <div className="p-4 bg-black/30 rounded-xl border border-white/10">
                                    <div className="flex items-center gap-3 text-sm text-gray-300">
                                        <Radio size={16} className="text-green-500 animate-pulse" />
                                        <span>Listening on Tailscale interface...</span>
                                    </div>
                                </div>

                                <div className="p-5 bg-blue-500/5 border border-blue-500/10 rounded-2xl space-y-3">
                                    <h4 className="text-sm font-bold text-blue-200 flex items-center gap-2"><Info size={16}/> Setup Guide for iOS & MacOS</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">1. Host (This PC)</span>
                                            <p className="text-xs text-[var(--text-dim)] leading-relaxed">
                                                Ensure the <strong>Tailscale</strong> app is installed and running. This creates a secure private network between your devices.
                                            </p>
                                        </div>
                                        <div className="space-y-2">
                                            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">2. Client (iPhone/Mac)</span>
                                            <p className="text-xs text-[var(--text-dim)] leading-relaxed">
                                                Install Tailscale from the App Store. Log in to the <strong>same account</strong> as the host.
                                            </p>
                                        </div>
                                    </div>
                                    <div className="pt-2 border-t border-blue-500/10 mt-2">
                                        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">3. Connect</span>
                                        <p className="text-xs text-[var(--text-dim)] mt-1">
                                            Open Safari on your device and navigate to your host's Tailscale IP address:
                                        </p>
                                        <div className="mt-2 p-2 bg-black/40 rounded-lg border border-white/5 flex items-center justify-between group cursor-pointer hover:border-blue-500/30 transition">
                                            <code className="text-xs font-mono text-blue-300">http://100.x.y.z:1420</code>
                                            <span className="text-[10px] text-gray-600 group-hover:text-blue-400 uppercase font-bold tracking-wider">Copy IP from Tailscale App</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {activeSection === 'optimization' && (
                <div className="space-y-6 max-w-3xl mx-auto">
                    <label className="text-sm font-bold text-[var(--text-dim)] uppercase tracking-wider flex items-center gap-2"><Zap size={16} /> Core Optimization</label>
                    <div className="space-y-4">
                        <div className="bg-white/5 p-6 rounded-3xl border border-white/10 flex items-center justify-between group">
                            <div className="flex-1 pr-4">
                                <span className="block text-base font-medium text-[var(--text-main)] group-hover:text-primary transition flex items-center gap-2"><Layers size={18} className="text-blue-400"/> Virtual Scrolling</span>
                                <span className="text-xs text-[var(--text-dim)] block mt-1">Crucial for large libraries (&gt;1000 images). Reduces DOM load.</span>
                            </div>
                            <input type="checkbox" checked={settings.virtualScrolling} onChange={(e) => onUpdateSettings({...settings, virtualScrolling: e.target.checked})} className="accent-primary w-6 h-6 cursor-pointer" />
                        </div>

                        <div className="bg-white/5 p-6 rounded-3xl border border-white/10 flex items-center justify-between group">
                            <div className="flex-1 pr-4">
                                <span className="block text-base font-medium text-[var(--text-main)] group-hover:text-primary transition flex items-center gap-2"><HardDrive size={18} className="text-green-400"/> Memory Saver</span>
                                <span className="text-xs text-[var(--text-dim)] block mt-1">Aggressively revokes object URLs off-screen.</span>
                            </div>
                            <input type="checkbox" checked={settings.memorySaver} onChange={(e) => onUpdateSettings({...settings, memorySaver: e.target.checked})} className="accent-primary w-6 h-6 cursor-pointer" />
                        </div>

                        <div className="bg-white/5 p-6 rounded-3xl border border-white/10 flex items-center justify-between group">
                            <div className="flex-1 pr-4">
                                <span className="block text-base font-medium text-[var(--text-main)] group-hover:text-primary transition flex items-center gap-2"><Cpu size={18} className="text-purple-400"/> Hardware Acceleration</span>
                                <span className="text-xs text-[var(--text-dim)] block mt-1">Enable GPU acceleration (translate3d).</span>
                            </div>
                            <input type="checkbox" checked={settings.hardwareAcceleration} onChange={(e) => onUpdateSettings({...settings, hardwareAcceleration: e.target.checked})} className="accent-primary w-6 h-6 cursor-pointer" />
                        </div>
                    </div>
                </div>
            )}

            {activeSection === 'storage' && (
                 <div className="flex flex-col items-center justify-center h-full text-[var(--text-dim)] space-y-4">
                    <HardDrive size={48} />
                    <span className="text-lg font-medium">Storage Settings</span>
                    <button onClick={handleClearCache} className="px-6 py-3 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-xl border border-red-500/20 flex items-center gap-2 transition">
                        <Trash2 size={18} /> Clear Image Cache
                    </button>
                 </div>
            )}

            {activeSection === 'system' && (
                 <div className="space-y-6 max-w-3xl mx-auto">
                    <label className="text-sm font-bold text-[var(--text-dim)] uppercase tracking-wider flex items-center gap-2"><Monitor size={16} /> System Settings</label>
                    <div className="space-y-4">
                        <div className="bg-white/5 p-6 rounded-3xl border border-white/10 flex items-center justify-between">
                            <div>
                                <span className="block text-base font-medium text-[var(--text-main)]">Interface Sounds</span>
                                <span className="text-xs text-[var(--text-dim)]">Clicks, hovers, and navigation effects.</span>
                            </div>
                            <input type="checkbox" checked={settings.enableInterfaceSounds} onChange={(e) => onUpdateSettings({...settings, enableInterfaceSounds: e.target.checked})} className="accent-primary w-6 h-6 cursor-pointer" />
                        </div>
                         <div className="bg-white/5 p-6 rounded-3xl border border-white/10 flex items-center justify-between">
                            <div>
                                <span className="block text-base font-medium text-[var(--text-main)]">System Sounds</span>
                                <span className="text-xs text-[var(--text-dim)]">Startup, shutdown, and alerts.</span>
                            </div>
                            <input type="checkbox" checked={settings.enableSystemSounds} onChange={(e) => onUpdateSettings({...settings, enableSystemSounds: e.target.checked})} className="accent-primary w-6 h-6 cursor-pointer" />
                        </div>
                        <div className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-4">
                            <div>
                                <span className="block text-base font-medium text-[var(--text-main)]">Auto-Lock Timeout</span>
                                <span className="text-xs text-[var(--text-dim)]">Automatically lock the gallery after inactivity.</span>
                            </div>
                             <div className="flex items-center gap-4">
                                <Clock size={20} className="text-[var(--text-dim)]" />
                                <input type="range" min="60000" max="1800000" step="60000" value={settings.autoLockTimeout} onChange={(e) => onUpdateSettings({...settings, autoLockTimeout: Number(e.target.value)})} className="flex-1 h-2 bg-gray-700 rounded-full appearance-none cursor-pointer accent-primary" />
                                <span className="text-xs font-mono w-16 text-right text-[var(--text-main)]">{Math.floor(settings.autoLockTimeout / 60000)} min</span>
                             </div>
                        </div>
                        
                        <div className="pt-8 border-t border-white/10 space-y-4">
                            <label className="text-sm font-bold text-[var(--text-dim)] uppercase tracking-wider flex items-center gap-2 mb-2"><Lock size={16} /> Security</label>
                            
                            <div className="bg-white/5 p-6 rounded-3xl border border-white/10 flex items-center justify-between">
                                <div>
                                    <span className="block text-base font-medium text-[var(--text-main)]">Require Password</span>
                                    <span className="text-xs text-[var(--text-dim)]">Enable password protection on startup.</span>
                                </div>
                                <input type="checkbox" checked={settings.enablePassword} onChange={(e) => onUpdateSettings({...settings, enablePassword: e.target.checked})} className="accent-primary w-6 h-6 cursor-pointer" />
                            </div>

                             <div className="flex gap-4">
                                <input type="password" placeholder="New Password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="flex-1 bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-primary outline-none" />
                                <button onClick={handlePasswordChange} className="bg-primary hover:bg-primary/80 text-white px-6 py-3 rounded-xl font-bold text-sm transition">Update Password</button>
                             </div>
                        </div>
                    </div>
                 </div>
            )}
            
            {activeSection === 'shortcuts' && (
                <div className="space-y-10 max-w-4xl mx-auto">
                    <label className="text-sm font-bold text-[var(--text-dim)] uppercase tracking-wider flex items-center gap-2"><Keyboard size={16} /> Keyboard Shortcuts</label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {['General', 'Navigation', 'Media', 'Selection'].map(category => (
                            <div key={category} className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-4">
                                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4 border-b border-white/5 pb-2">{category}</h3>
                                <div className="space-y-3">
                                    {SHORTCUTS.filter(s => s.category === category).map((shortcut, idx) => (
                                        <div key={idx} className="flex justify-between items-center group">
                                            <span className="text-sm font-medium text-gray-300 group-hover:text-white transition-colors">{shortcut.action}</span>
                                            <div className="flex gap-1">
                                                {shortcut.keys.map((key, kIdx) => (
                                                    <kbd key={kIdx} className="bg-black/40 border border-white/10 px-2 py-1 rounded-md text-[10px] font-mono text-gray-400 min-w-[24px] text-center shadow-sm">
                                                        {key}
                                                    </kbd>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeSection === 'about' && (
                 <div className="flex flex-col items-center justify-center h-full text-[var(--text-dim)] space-y-4 opacity-50">
                    <Monitor size={48} />
                    <span className="text-lg font-medium">ComfyGallery 2</span>
                    <span className="text-xs">Built for speed and aesthetics.</span>
                 </div>
            )}

      </div>
    </div>
  );
};

export default Settings;
