
export interface ComfyMetadata {
  prompt?: any;
  workflow?: any;
}

export type MediaType = 'image' | 'video' | 'json';

export interface GalleryImage {
  id: string;
  file: File;
  url: string; // Base URL (might be unused in Memory Saver mode)
  name: string;
  type: MediaType;
  path: string;
  metadata?: ComfyMetadata;
  caption?: string;
  isProcessing?: boolean;
  selected?: boolean;
  isFavorite?: boolean;
  createdAt: number;
}

export interface FolderNode {
  name: string;
  path: string;
  children: FolderNode[];
  files: string[];
}

export enum ViewMode {
  GRID = 'GRID',
  COMPARE = 'COMPARE',
  PLAYLIST = 'PLAYLIST'
}

export enum Tab {
  GALLERY = 'GALLERY',
  SETTINGS = 'SETTINGS'
}

export enum LoopMode {
  NONE = 'NONE',
  LOOP = 'LOOP',
  BANGARANG = 'BANGARANG'
}

export interface Playlist {
  id: string;
  name: string;
  items: string[];
}

export type Theme = 'dark' | 'light' | 'midnight' | 'ios18' | 'macos' | 'windows11' | 'oled' | 'minimal' | 'auto';

export interface FilterState {
    startDate: string;
    endDate: string;
    mediaType: 'all' | 'image' | 'video' | 'json';
    fileExtensions: string[];
    hasMetadata: boolean;
    favoritesOnly: boolean;
    searchScope: 'global' | 'local';
}

export interface AppSettings {
  theme: Theme;
  primaryColor: string;
  layout: 'modern' | 'full' | 'compact' | 'minimal' | 'reverse';
  viewMode: 'grid' | 'list'; // New setting for Explorer View
  gridSize: number;
  enableInterfaceSounds: boolean;
  enableSystemSounds: boolean;
  performanceMode: boolean;
  ssdSafeMode: boolean;
  tailscaleShare: boolean;
  defaultOutputFolder: string;
  shuffle: boolean;
  uiTransparency: number;
  uiTintStrength: number;
  customBackgroundImage: string | null;
  
  // Custom Gradient Colors (UI Accent)
  customGradientStart: string;
  customGradientEnd: string;

  // Custom Background Gradient
  enableCustomBackgroundGradient: boolean;
  backgroundGradientStart: string;
  backgroundGradientEnd: string;
  backgroundGradientAngle: number;
  
  // New Optimization & Content Settings
  nsfwBlur: boolean; // Replaces nsfwMode
  videoAutoplay: boolean; // New: Toggle video autoplay
  thumbnailMode: 'normal' | 'compact'; // New: Thumbnail size/style
  hoverEffect: 'none' | 'subtle' | 'strong'; // New: Interactive glow intensity
  virtualScrolling: boolean;
  memorySaver: boolean;
  hardwareAcceleration: boolean;
  
  // Library Management
  excludedPaths: string[]; // New: Folders to hide
  
  // Security
  autoLockTimeout: number; // in milliseconds
  enablePassword: boolean; // New: Optional password protection
}

export interface ContextMenuState {
    visible: boolean;
    x: number;
    y: number;
    targetId?: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'ios18',
  primaryColor: 'blue',
  layout: 'modern',
  viewMode: 'grid',
  gridSize: 5,
  enableInterfaceSounds: true,
  enableSystemSounds: true,
  performanceMode: false,
  ssdSafeMode: false,
  tailscaleShare: false,
  defaultOutputFolder: '',
  shuffle: false,
  uiTransparency: 85,
  uiTintStrength: 20,
  customBackgroundImage: null,
  
  customGradientStart: '#6366f1',
  customGradientEnd: '#ec4899',

  enableCustomBackgroundGradient: false,
  backgroundGradientStart: '#1a1a1a',
  backgroundGradientEnd: '#000000',
  backgroundGradientAngle: 135,
  
  nsfwBlur: false, // Default off
  videoAutoplay: false, // Default off
  thumbnailMode: 'normal',
  hoverEffect: 'subtle', // Default refined to subtle
  virtualScrolling: true,
  memorySaver: true,
  hardwareAcceleration: true,
  
  excludedPaths: [],
  
  autoLockTimeout: 300000, // 5 minutes default
  enablePassword: true // Default on
};
