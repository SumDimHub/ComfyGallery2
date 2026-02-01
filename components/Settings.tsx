import React, { useState } from 'react';
import { 
    X, Monitor, Check, Image as ImageIcon, Trash2, Upload, LayoutGrid, Eye, Palette, 
    Lock, Columns, HardDrive, Network, Volume2, FolderInput, RefreshCw, Zap, Layers, 
    Cpu, ShieldAlert, Command, AppWindow, Keyboard, Clock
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
    { id: 'ios18', label: 'iOS', desc: 'SF Pro, Frosted Glass', color: 'bg-[#1c1c1e]', icon: Command }, // Approximate Apple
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

const Settings: React.FC<SettingsProps> = ({ onClose, settings, onUpdateSettings, onRefreshLibrary }) => {
  const [activeSection, setActiveSection] = useState('general');
  const [newPassword, setNewPassword] = useState('');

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

  return (
    <div className="h-full flex flex-col animate-in slide-in-from-right backdrop-blur-3xl bg-black/50">
      <div className="flex items-center justify-between p-8 border-b border-white/10 shrink-0">
        <h2 className="text-3xl font-bold text-white tracking-tight flex items-center gap-4"><Monitor size={32} /> Settings</h2>
        <button onClick={onClose} className="p-3 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition hover-glow">
          <X size={24} />
        </button>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 px-8 py-4 border-b border-white/10 overflow-x-auto custom-scrollbar">
          {['general', 'interface', 'optimization', 'storage', 'system', 'shortcuts', 'about'].map(sec => (
              <button 
                  key={sec}
                  onClick={() => setActiveSection(sec)}
                  className={`px-6 py-2.5 rounded-full capitalize transition-all font-medium text-sm flex items-center gap-2 whitespace-nowrap ${activeSection === sec ? 'bg-primary text-white shadow-lg shadow-[var(--accent-glow)]' : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'}`}
              >
                  {sec}
              </button>
          ))}
      </div>

      <div className="flex-1 p-10 overflow-y-auto custom-scrollbar">
            {activeSection === 'general' && (
                <div className="space-y-10 max-w-4xl mx-auto">
                    {/* Theme Mode Section */}
                    <div className="space-y-4">
                        <label className="text-lg font-bold text-[var(--text-main)]">Theme Mode</label>
                        <div className="flex gap-4">
                            <button onClick={() => onUpdateSettings({...settings, theme: 'light'})} className={`flex-1 p-4 rounded-xl border-2 transition-all font-medium ${settings.theme === 'light' ? 'border-primary bg-primary/10 text-primary' : 'border-white/10 text-gray-500 hover:border-white/30'}`}>Light</button>
                            <button onClick={() => onUpdateSettings({...settings, theme: 'dark'})} className={`flex-1 p-4 rounded-xl border-2 transition-all font-medium ${settings.theme === 'dark' ? 'border-blue-500 bg-blue-500/10 text-white shadow-[0_0_15px_rgba(59,130,246,0.3)]' : 'border-white/10 text-gray-500 hover:border-white/30'}`}>Dark</button>
                            <button onClick={() => onUpdateSettings({...settings, theme: 'auto'})} className={`flex-1 p-4 rounded-xl border-2 transition-all font-medium ${settings.theme === 'auto' ? 'border-purple-500 bg-purple-500/10 text-purple-400' : 'border-white/10 text-gray-500 hover:border-white/30'}`}>Auto</button>
                        </div>
                    </div>

                    {/* Visual Style Grid */}
                    <div className="space-y-4">
                        <label className="text-lg font-bold text-[var(--text-main)]">Visual Style</label>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                            {VISUAL_STYLES.map(t => {
                                const isSelected = settings.theme === t.id;
                                // Apply the purple highlight to ALL selected items
                                const activeClass = 'border-purple-500 bg-purple-500/10 text-purple-400 shadow-[0_0_15px_rgba(147,51,234,0.3)]';
                                const inactiveClass = 'border-white/10 hover:border-white/30 bg-white/5 text-gray-400';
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

                    {/* Content Safety - NSFW Blur */}
                     <div className="space-y-4">
                        <label className="text-lg font-bold text-[var(--text-main)] flex items-center gap-2"><ShieldAlert size={20} className="text-red-500"/> Content Safety</label>
                        <div className="bg-white/5 p-6 rounded-3xl border border-white/10 flex items-center justify-between">
                            <div>
                                <span className="block text-base font-medium text-[var(--text-main)]">NSFW Blur</span>
                                <span className="text-xs text-gray-500">Blur sensitive content in the gallery grid.</span>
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
                    {/* Primary Color */}
                    <div className="space-y-4">
                        <label className="text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2"><Palette size={16} /> Primary UI Color</label>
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
                        
                        {/* Custom Gradient Picker (UI Accent) */}
                        {settings.primaryColor === 'custom' && (
                            <div className="bg-white/5 p-4 rounded-2xl border border-white/10 flex items-center gap-6 animate-in fade-in slide-in-from-top-2">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-gray-400 uppercase">Start Color</label>
                                    <div className="flex items-center gap-2">
                                        <div className="relative w-8 h-8 rounded-full overflow-hidden border border-white/20">
                                            <input type="color" value={settings.customGradientStart} onChange={(e) => onUpdateSettings({...settings, customGradientStart: e.target.value})} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] h-[150%] p-0 m-0 cursor-pointer border-0" />
                                        </div>
                                        <span className="text-xs font-mono text-gray-300">{settings.customGradientStart}</span>
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-gray-400 uppercase">End Color</label>
                                    <div className="flex items-center gap-2">
                                        <div className="relative w-8 h-8 rounded-full overflow-hidden border border-white/20">
                                            <input type="color" value={settings.customGradientEnd} onChange={(e) => onUpdateSettings({...settings, customGradientEnd: e.target.value})} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] h-[150%] p-0 m-0 cursor-pointer border-0" />
                                        </div>
                                        <span className="text-xs font-mono text-gray-300">{settings.customGradientEnd}</span>
                                    </div>
                                </div>
                                <div className="flex-1 text-right">
                                    <span className="text-xs text-gray-500 italic">Changes apply instantly</span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Layouts */}
                    <div className="space-y-4">
                        <label className="text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2"><Columns size={16} /> UI Layout</label>
                        <div className="grid grid-cols-2 gap-4">
                            {LAYOUTS.map(l => (
                                <button key={l.id} onClick={() => onUpdateSettings({...settings, layout: l.id as any})} className={`p-4 border rounded-2xl transition-all text-left flex flex-col gap-1 ${settings.layout === l.id ? 'border-primary bg-primary/10 text-[var(--text-main)]' : 'border-white/10 bg-white/5 text-gray-400 hover:border-white/30'}`}>
                                    <span className="font-bold text-sm">{l.label}</span>
                                    <span className="text-xs opacity-60">{l.desc}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Glass Effect */}
                    <div className="space-y-4">
                        <label className="text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2"><Eye size={16} /> Glass Effect</label>
                        <div className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-6">
                             <div className="flex items-center gap-4"><span className="text-sm text-gray-400 w-24">Opacity</span><input type="range" min="20" max="100" value={settings.uiTransparency} onChange={(e) => onUpdateSettings({...settings, uiTransparency: Number(e.target.value)})} className="flex-1 h-2 bg-gray-700 rounded-full appearance-none cursor-pointer accent-blue-500" /><span className="text-xs font-mono w-10 text-right text-[var(--text-main)]">{100 - settings.uiTransparency}%</span></div>
                             <div className="flex items-center gap-4"><span className="text-sm text-gray-400 w-24">Tint</span><input type="range" min="0" max="90" value={settings.uiTintStrength} onChange={(e) => onUpdateSettings({...settings, uiTintStrength: Number(e.target.value)})} className="flex-1 h-2 bg-gray-700 rounded-full appearance-none cursor-pointer accent-pink-500" /><span className="text-xs font-mono w-10 text-right text-[var(--text-main)]">{settings.uiTintStrength}%</span></div>
                        </div>
                    </div>

                    {/* Background Customization */}
                    <div className="space-y-4">
                        <label className="text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2"><ImageIcon size={16} /> App Background</label>
                        
                        {/* Custom Gradient Background Toggle & Picker */}
                        <div className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-6">
                            <label className="flex items-center justify-between cursor-pointer group">
                                <div><span className="block text-base font-medium text-[var(--text-main)] group-hover:text-primary transition">Gradient Background</span><span className="text-xs text-gray-500">Use a custom color gradient.</span></div>
                                <input type="checkbox" checked={settings.enableCustomBackgroundGradient} onChange={(e) => onUpdateSettings({...settings, enableCustomBackgroundGradient: e.target.checked, customBackgroundImage: null})} className="accent-primary w-5 h-5 cursor-pointer" />
                            </label>

                            {settings.enableCustomBackgroundGradient && (
                                <div className="pt-4 border-t border-white/10 animate-in fade-in slide-in-from-top-2">
                                     <div className="flex items-center gap-6">
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-bold text-gray-400 uppercase">Start</label>
                                            <div className="flex items-center gap-2">
                                                <div className="relative w-8 h-8 rounded-full overflow-hidden border border-white/20">
                                                    <input type="color" value={settings.backgroundGradientStart} onChange={(e) => onUpdateSettings({...settings, backgroundGradientStart: e.target.value})} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] h-[150%] p-0 m-0 cursor-pointer border-0" />
                                                </div>
                                            </div>
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-bold text-gray-400 uppercase">End</label>
                                            <div className="flex items-center gap-2">
                                                <div className="relative w-8 h-8 rounded-full overflow-hidden border border-white/20">
                                                    <input type="color" value={settings.backgroundGradientEnd} onChange={(e) => onUpdateSettings({...settings, backgroundGradientEnd: e.target.value})} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] h-[150%] p-0 m-0 cursor-pointer border-0" />
                                                </div>
                                            </div>
                                        </div>
                                         <div className="flex-1 space-y-1">
                                            <label className="text-[10px] font-bold text-gray-400 uppercase">Angle: {settings.backgroundGradientAngle}°</label>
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
                                    <div className="flex items-center gap-3"><Upload size={20} className="text-gray-400 group-hover:text-primary" /><span className="text-sm text-gray-500">Upload custom background image</span></div>
                                    <input type="file" className="hidden" accept="image/*" onChange={handleBackgroundUpload} />
                                </label>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* OPTIMIZATION SECTION */}
            {activeSection === 'optimization' && (
                <div className="space-y-6 max-w-3xl mx-auto">
                    <label className="text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2"><Zap size={16} /> Core Optimization</label>
                    <div className="space-y-4">
                        <div className="bg-white/5 p-6 rounded-3xl border border-white/10 flex items-center justify-between group">
                            <div className="flex-1 pr-4">
                                <span className="block text-base font-medium text-[var(--text-main)] group-hover:text-primary transition flex items-center gap-2"><Layers size={18} className="text-blue-400"/> Virtual Scrolling</span>
                                <span className="text-xs text-gray-500 block mt-1">Crucial for large libraries (&gt;1000 images). Reduces DOM load.</span>
                            </div>
                            <input type="checkbox" checked={settings.virtualScrolling} onChange={(e) => onUpdateSettings({...settings, virtualScrolling: e.target.checked})} className="accent-primary w-6 h-6 cursor-pointer" />
                        </div>

                        <div className="bg-white/5 p-6 rounded-3xl border border-white/10 flex items-center justify-between group">
                            <div className="flex-1 pr-4">
                                <span className="block text-base font-medium text-[var(--text-main)] group-hover:text-primary transition flex items-center gap-2"><HardDrive size={18} className="text-green-400"/> Memory Saver</span>
                                <span className="text-xs text-gray-500 block mt-1">Aggressively revokes object URLs off-screen.</span>
                            </div>
                            <input type="checkbox" checked={settings.memorySaver} onChange={(e) => onUpdateSettings({...settings, memorySaver: e.target.checked})} className="accent-primary w-6 h-6 cursor-pointer" />
                        </div>

                        <div className="bg-white/5 p-6 rounded-3xl border border-white/10 flex items-center justify-between group">
                            <div className="flex-1 pr-4">
                                <span className="block text-base font-medium text-[var(--text-main)] group-hover:text-primary transition flex items-center gap-2"><Cpu size={18} className="text-purple-400"/> Hardware Acceleration</span>
                                <span className="text-xs text-gray-500 block mt-1">Enable GPU acceleration (translate3d).</span>
                            </div>
                            <input type="checkbox" checked={settings.hardwareAcceleration} onChange={(e) => onUpdateSettings({...settings, hardwareAcceleration: e.target.checked})} className="accent-primary w-6 h-6 cursor-pointer" />
                        </div>
                    </div>
                    
                    <label className="text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2 mt-8"><Trash2 size={16} /> Maintenance</label>
                    <div className="bg-white/5 p-8 rounded-3xl border border-white/10">
                        <button onClick={handleClearCache} className="w-full py-3 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 hover:text-red-300 rounded-xl font-medium transition flex items-center justify-center gap-2">
                            <RefreshCw size={16} /> Clear Temporary App Cache
                        </button>
                    </div>
                </div>
            )}

            {/* STORAGE & SYSTEM & SHORTCUTS */}
            {activeSection === 'storage' && (
                 <div className="space-y-6 max-w-3xl mx-auto">
                      <label className="text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2"><HardDrive size={16} /> Library & Storage</label>
                      <div className="bg-white/5 p-8 rounded-3xl border border-white/10 space-y-6">
                          <div className="space-y-2">
                              <label className="text-sm text-gray-300">Default Output Folder</label>
                              <div className="flex gap-2">
                                  <div className="relative flex-1">
                                      <FolderInput className="absolute left-3 top-3 text-gray-500" size={16} />
                                      <input type="text" value={settings.defaultOutputFolder} onChange={(e) => onUpdateSettings({...settings, defaultOutputFolder: e.target.value})} placeholder="C:/Users/Comfy/Output" className="w-full bg-black/30 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white focus:border-primary outline-none" />
                                  </div>
                              </div>
                          </div>
                          <div className="h-px bg-white/10 w-full" />
                          <label className="flex items-center justify-between cursor-pointer group">
                                <div><span className="block text-base font-medium text-[var(--text-main)] group-hover:text-primary transition">SSD Safe Mode (RAM Only)</span><span className="text-xs text-gray-500">Prevents browser caching to disk.</span></div>
                                <input type="checkbox" checked={settings.ssdSafeMode} onChange={(e) => onUpdateSettings({...settings, ssdSafeMode: e.target.checked})} className="accent-primary w-5 h-5 cursor-pointer" />
                          </label>
                           <div className="h-px bg-white/10 w-full" />
                           <div className="flex gap-4">
                               <button onClick={onRefreshLibrary} className="flex-1 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-sm font-medium text-gray-300 hover:text-white flex items-center justify-center gap-2 transition">
                                    <RefreshCw size={16} /> Refresh Library
                               </button>
                               <button onClick={onRefreshLibrary} className="flex-1 py-3 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 rounded-xl text-sm font-medium text-blue-300 hover:text-white flex items-center justify-center gap-2 transition">
                                    <Zap size={16} /> Re-index Metadata
                               </button>
                           </div>
                      </div>
                 </div>
            )}

            {activeSection === 'system' && (
                <div className="space-y-6 max-w-3xl mx-auto">
                     <label className="text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2"><LayoutGrid size={16} /> System & Audio</label>
                     <div className="bg-white/5 p-8 rounded-3xl border border-white/10 space-y-6">
                            <label className="flex items-center justify-between cursor-pointer group">
                                <div><span className="block text-base font-medium text-[var(--text-main)] group-hover:text-primary transition">Performance Mode</span><span className="text-sm text-gray-500">Disables UI blurs.</span></div>
                                <input type="checkbox" checked={settings.performanceMode} onChange={(e) => onUpdateSettings({...settings, performanceMode: e.target.checked})} className="accent-primary w-5 h-5 cursor-pointer" />
                            </label>
                            <div className="h-px bg-white/10 w-full" />
                            <div className="space-y-2">
                                <label className="flex items-center gap-2 text-sm text-gray-400"><Clock size={16} /> Auto-Lock Timeout</label>
                                <div className="flex items-center gap-4">
                                    <input type="range" min="60000" max="1800000" step="60000" value={settings.autoLockTimeout} onChange={(e) => onUpdateSettings({...settings, autoLockTimeout: Number(e.target.value)})} className="flex-1 h-2 bg-gray-700 rounded-full appearance-none cursor-pointer accent-primary" />
                                    <span className="text-xs font-mono text-[var(--text-main)] w-16 text-right">{Math.round(settings.autoLockTimeout / 60000)} min</span>
                                </div>
                            </div>
                            <div className="h-px bg-white/10 w-full" />
                            <label className="flex items-center justify-between cursor-pointer group">
                                <div className="flex items-center gap-3"><div className="p-2 bg-blue-500/20 rounded-lg text-blue-400"><Volume2 size={16} /></div><div><span className="block text-base font-medium text-[var(--text-main)] group-hover:text-primary transition">System Jingles</span><span className="text-sm text-gray-500">Startup/Shutdown.</span></div></div>
                                <input type="checkbox" checked={settings.enableSystemSounds} onChange={(e) => onUpdateSettings({...settings, enableSystemSounds: e.target.checked})} className="accent-primary w-5 h-5 cursor-pointer" />
                            </label>
                            <label className="flex items-center justify-between cursor-pointer group">
                                <div className="flex items-center gap-3"><div className="p-2 bg-purple-500/20 rounded-lg text-purple-400"><Volume2 size={16} /></div><div><span className="block text-base font-medium text-[var(--text-main)] group-hover:text-primary transition">Interface Sounds</span><span className="text-sm text-gray-500">Clicks.</span></div></div>
                                <input type="checkbox" checked={settings.enableInterfaceSounds} onChange={(e) => onUpdateSettings({...settings, enableInterfaceSounds: e.target.checked})} className="accent-primary w-5 h-5 cursor-pointer" />
                            </label>
                            <div className="h-px bg-white/10 w-full" />
                            <label className="flex items-center justify-between cursor-pointer group">
                                <div className="flex items-center gap-3"><div className="p-2 bg-green-500/20 rounded-lg text-green-400"><Network size={16} /></div><div><span className="block text-base font-medium text-[var(--text-main)] group-hover:text-primary transition">Tailscale Share</span><span className="text-sm text-gray-500">Expose gallery.</span></div></div>
                                <input type="checkbox" checked={settings.tailscaleShare} onChange={(e) => onUpdateSettings({...settings, tailscaleShare: e.target.checked})} className="accent-primary w-5 h-5 cursor-pointer" />
                            </label>
                     </div>
                </div>
            )}
            
            {activeSection === 'shortcuts' && (
                <div className="space-y-6 max-w-3xl mx-auto">
                    <label className="text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2"><Keyboard size={16} /> Keyboard Shortcuts</label>
                    <div className="bg-white/5 p-8 rounded-3xl border border-white/10 grid grid-cols-2 gap-x-8 gap-y-4">
                         <div className="flex justify-between items-center"><span className="text-gray-300 text-sm">Select All</span><kbd className="bg-black/30 border border-white/10 px-2 py-1 rounded text-xs text-gray-400 font-mono">Ctrl + A</kbd></div>
                         <div className="flex justify-between items-center"><span className="text-gray-300 text-sm">Deselect All</span><kbd className="bg-black/30 border border-white/10 px-2 py-1 rounded text-xs text-gray-400 font-mono">Esc</kbd></div>
                         <div className="flex justify-between items-center"><span className="text-gray-300 text-sm">Delete Selected</span><kbd className="bg-black/30 border border-white/10 px-2 py-1 rounded text-xs text-gray-400 font-mono">Del</kbd></div>
                         <div className="flex justify-between items-center"><span className="text-gray-300 text-sm">Next Image</span><kbd className="bg-black/30 border border-white/10 px-2 py-1 rounded text-xs text-gray-400 font-mono">→</kbd></div>
                         <div className="flex justify-between items-center"><span className="text-gray-300 text-sm">Prev Image</span><kbd className="bg-black/30 border border-white/10 px-2 py-1 rounded text-xs text-gray-400 font-mono">←</kbd></div>
                         <div className="flex justify-between items-center"><span className="text-gray-300 text-sm">Play/Pause Video</span><kbd className="bg-black/30 border border-white/10 px-2 py-1 rounded text-xs text-gray-400 font-mono">Space</kbd></div>
                         <div className="flex justify-between items-center"><span className="text-gray-300 text-sm">Multi-select</span><kbd className="bg-black/30 border border-white/10 px-2 py-1 rounded text-xs text-gray-400 font-mono">Shift + Click</kbd></div>
                         <div className="flex justify-between items-center"><span className="text-gray-300 text-sm">Toggle Selection</span><kbd className="bg-black/30 border border-white/10 px-2 py-1 rounded text-xs text-gray-400 font-mono">Ctrl + Click</kbd></div>
                    </div>
                </div>
            )}

             {activeSection === 'about' && (
                 <div className="max-w-3xl mx-auto text-center py-16">
                     <div className="w-24 h-24 bg-primary rounded-[2rem] mx-auto mb-8 flex items-center justify-center shadow-2xl shadow-[var(--accent-glow)]">
                         <Monitor size={48} className="text-white animate-transform-icon" />
                     </div>
                     <h3 className="text-4xl font-black text-[var(--text-main)] mb-2">ComfyGallery 2</h3>
                     <p className="text-gray-500 text-base mb-10">Tauri Standalone Edition</p>
                 </div>
             )}
        </div>
    </div>
  );
};

export default Settings;