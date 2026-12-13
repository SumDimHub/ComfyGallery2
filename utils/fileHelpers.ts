
import { ComfyMetadata, FolderNode, GalleryImage } from '../types';
import JSZip from 'jszip';

const getFileExtension = (file: File) => file.name.split('.').pop()?.toLowerCase() ?? '';

const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'avif']);
const VIDEO_EXTENSIONS = new Set(['mp4', 'webm', 'mov', 'm4v', 'ogv', 'ogg']);

export const isImage = (file: File) => IMAGE_EXTENSIONS.has(getFileExtension(file));
export const isVideo = (file: File) => file.type.startsWith('video/') || VIDEO_EXTENSIONS.has(getFileExtension(file));

export const readFileAsBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const readFileAsArrayBuffer = (file: File): Promise<ArrayBuffer> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
};

// Helper to safely access widgets_values by index or name if available
const getWidgetValue = (node: any, index: number) => {
    if (node.widgets_values && Array.isArray(node.widgets_values) && node.widgets_values.length > index) {
        return node.widgets_values[index];
    }
    return null;
};

// Search for model filename (prioritize extensions)
const findModelFilename = (nodes: any[]): string | null => {
    // 1. Priority: Checkpoint Loaders and UNET Loaders
    // We explicitly exclude CLIP, VAE, ControlNet, LoRA to prevent misidentification of text encoders/etc as the main model
    const mainLoaders = nodes.filter(n => {
        const type = (n.type || n.class_type || "").toLowerCase();
        const isLoader = type.includes("checkpoint") || type.includes("unet") || type.includes("loader");
        // Exclude common auxiliary model loaders
        const isExcluded = type.includes("clip") || type.includes("vae") || type.includes("controlnet") || type.includes("lora") || type.includes("save") || type.includes("ipadapter");
        
        return isLoader && !isExcluded;
    });

    // Sort to prioritize Checkpoint/UNET over generic "loader" which might still slip through
    mainLoaders.sort((a, b) => {
        const typeA = (a.type || a.class_type || "").toLowerCase();
        const typeB = (b.type || b.class_type || "").toLowerCase();
        const scoreA = (typeA.includes("checkpoint") || typeA.includes("unet")) ? 1 : 0;
        const scoreB = (typeB.includes("checkpoint") || typeB.includes("unet")) ? 1 : 0;
        return scoreB - scoreA;
    });

    for (const node of mainLoaders) {
        // Workflow mode (widgets_values)
        if (node.widgets_values) {
            const val = node.widgets_values.find((v: any) => typeof v === 'string' && (v.endsWith('.safetensors') || v.endsWith('.ckpt') || v.endsWith('.pt') || v.endsWith('.gguf')));
            if (val) return val;
        }
        // API mode (inputs)
        if (node.inputs) {
            if (node.inputs.ckpt_name) return node.inputs.ckpt_name;
            if (node.inputs.unet_name) return node.inputs.unet_name;
            if (node.inputs.model_name) return node.inputs.model_name;
        }
    }
    
    // 2. Fallback: If no dedicated loader found, scan all nodes for specific input keys common in API formats
    for (const node of nodes) {
        if (node.inputs) {
             if (node.inputs.ckpt_name) return node.inputs.ckpt_name;
             if (node.inputs.unet_name) return node.inputs.unet_name;
        }
    }

    return null;
};

// Search for CLIP/Text Encoder filename
const findClipFilename = (nodes: any[]): string | null => {
    for (const node of nodes) {
        // Workflow mode
        if (node.widgets_values) {
             const t = (node.type || node.class_type || "").toLowerCase();
             // Look for CLIPLoader, DualCLIPLoader, or generic loaders that might be CLIP
             if (t.includes("clip") && t.includes("loader")) {
                 // Try to find a string ending in common model extensions or containing 'clip'
                 const val = node.widgets_values.find((v: any) => typeof v === 'string' && (v.toLowerCase().includes("clip") || v.endsWith('.safetensors') || v.endsWith('.bin') || v.endsWith('.pt')));
                 if (val) return val;
             }
        }
        // API mode
        if (node.inputs) {
             if (node.inputs.clip_name) return node.inputs.clip_name;
        }
    }
    return null;
}

// Search for Resolution
const findResolution = (nodes: any[]): string | null => {
    // 1. Look for EmptyLatentImage
    const latent = nodes.find(n => (n.type === 'EmptyLatentImage' || n.class_type === 'EmptyLatentImage'));
    if (latent) {
        let w, h;
        if (latent.widgets_values) { // Workflow
            w = latent.widgets_values[0];
            h = latent.widgets_values[1];
        } else if (latent.inputs) { // API
            w = latent.inputs.width;
            h = latent.inputs.height;
        }
        if (w && h) return `${w}x${h}`;
    }

    // 2. Generic scan for width/height keys with valid resolutions
    for (const node of nodes) {
        const inputs = node.inputs || {};
        const width = inputs.width || (node.widgets_values && typeof node.widgets_values[0] === 'number' ? node.widgets_values[0] : 0);
        const height = inputs.height || (node.widgets_values && typeof node.widgets_values[1] === 'number' ? node.widgets_values[1] : 0);
        
        // Simple heuristic: values > 256 and divisible by 8 or 64 are likely resolutions
        if (typeof width === 'number' && typeof height === 'number' && width >= 256 && height >= 256) {
             return `${width}x${height}`;
        }
    }
    return null;
};

// Cache for parsed metadata to avoid expensive re-parsing of large JSON objects
const metadataCache = new WeakMap<object, any>();

// Shared parser logic
export const parseComfyMetadata = (input: any) => {
    if (!input || typeof input !== 'object') return null;
    
    // Return cached result if available
    if (metadataCache.has(input)) {
        return metadataCache.get(input);
    }
    
    const details: any = {
        model: 'Unknown',
        clip: null,
        seed: null,
        cfg: null,
        steps: null,
        sampler: null,
        scheduler: null,
        resolution: null,
        positive: '',
        negative: ''
    };

    try {
        let nodes: any[] = [];
        let isWorkflow = false;

        // Determine if input is API Prompt (Object) or Workflow (JSON with nodes array)
        if (input.nodes && Array.isArray(input.nodes)) {
            nodes = input.nodes;
            isWorkflow = true;
        } else {
            // Assume API format where keys are node IDs
            nodes = Object.values(input);
        }

        // Common extraction
        const foundModel = findModelFilename(nodes);
        if (foundModel) details.model = foundModel;

        const foundClip = findClipFilename(nodes);
        if (foundClip) details.clip = foundClip;

        const foundRes = findResolution(nodes);
        if (foundRes) details.resolution = foundRes;

        // KSampler extraction
        const ksampler = nodes.find(n => {
            const t = (n.type || n.class_type || "").toLowerCase();
            return t.includes("ksampler");
        });

        if (ksampler) {
            if (isWorkflow) {
                 // Heuristic for standard KSampler widget order: seed is often 0 or 1
                 // [seed, control_after_generate, steps, cfg, sampler_name, scheduler, denoise]
                 if (ksampler.widgets_values) {
                     details.seed = ksampler.widgets_values[0];
                     details.steps = ksampler.widgets_values[2];
                     details.cfg = ksampler.widgets_values[3];
                     details.sampler = ksampler.widgets_values[4];
                     details.scheduler = ksampler.widgets_values[5];
                 }
            } else {
                if (ksampler.inputs) {
                    details.seed = ksampler.inputs.seed ?? ksampler.inputs.noise_seed;
                    details.steps = ksampler.inputs.steps;
                    details.cfg = ksampler.inputs.cfg;
                    details.sampler = ksampler.inputs.sampler_name;
                    details.scheduler = ksampler.inputs.scheduler;
                }
            }
        }

        // Text Prompts
        // Looking for CLIPTextEncode nodes.
        // In workflow, it's hard to know which is positive/negative without link tracing.
        // We will just grab the first two distinct text values.
        const textNodes = nodes.filter(n => {
             const t = (n.type || n.class_type || "").toLowerCase();
             return t.includes("cliptext") || t.includes("prompts");
        });

        const texts: string[] = [];
        textNodes.forEach(n => {
            let text = "";
            if (n.widgets_values) text = n.widgets_values[0];
            else if (n.inputs) text = n.inputs.text || n.inputs.string; // 'string' is sometimes used in primitive nodes
            
            if (typeof text === 'string' && text.length > 5 && !texts.includes(text)) {
                texts.push(text);
            }
        });

        if (texts.length > 0) details.positive = texts[0]; 
        if (texts.length > 1) details.negative = texts[1]; 

    } catch (e) {
        console.error("Metadata parse error", e);
    }
    
    // Cache the result
    metadataCache.set(input, details);
    
    return details;
};

export const extractComfyMetadata = async (file: File): Promise<ComfyMetadata> => {
  if (!isImage(file) || getFileExtension(file) !== 'png') return {};
  const metadata: ComfyMetadata = {};
  if (file.size < 8) return metadata;

  // Read only PNG headers and metadata chunks. Avoid copying the entire image into memory.
  const signature = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const expectedSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (!expectedSignature.every((value, index) => signature[index] === value)) return metadata;

  const decoder = new TextDecoder('utf-8');
  const MAX_METADATA_CHUNK = 16 * 1024 * 1024;
  const MAX_TOTAL_METADATA_BYTES = 16 * 1024 * 1024;
  const MAX_DECOMPRESSED_METADATA_BYTES = 16 * 1024 * 1024;
  let totalMetadataBytes = 0;
  let offset = 8;

  const decodeJson = (keyword: string, text: string) => {
    if (keyword !== 'prompt' && keyword !== 'workflow') return;
    try {
      const parsed = JSON.parse(text);
      if (keyword === 'prompt') metadata.prompt = parsed;
      else metadata.workflow = parsed;
    } catch { /* Ignore malformed metadata without failing the import. */ }
  };

  const decompress = async (compressed: Uint8Array): Promise<string | null> => {
    if (typeof DecompressionStream === 'undefined') return null;
    try {
      const raw = compressed.buffer.slice(compressed.byteOffset, compressed.byteOffset + compressed.byteLength) as ArrayBuffer;
      const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'));
      const reader = stream.getReader();
      const chunks: Uint8Array[] = [];
      let totalBytes = 0;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          totalBytes += value.byteLength;
          if (totalBytes > MAX_DECOMPRESSED_METADATA_BYTES) {
            await reader.cancel();
            return null;
          }
          chunks.push(value);
        }
      } finally {
        reader.releaseLock();
      }
      const output = new Uint8Array(totalBytes);
      let outputOffset = 0;
      for (const chunk of chunks) {
        output.set(chunk, outputOffset);
        outputOffset += chunk.byteLength;
      }
      return decoder.decode(output);
    } catch { return null; }
  };

  while (offset + 12 <= file.size) {
    const header = new Uint8Array(await file.slice(offset, offset + 8).arrayBuffer());
    const length = new DataView(header.buffer, header.byteOffset, header.byteLength).getUint32(0);
    const chunkEnd = offset + 12 + length;
    if (length > MAX_METADATA_CHUNK || chunkEnd > file.size) break;

    const type = String.fromCharCode(header[4], header[5], header[6], header[7]);
    if (type === 'tEXt' || type === 'zTXt' || type === 'iTXt') {
      totalMetadataBytes += length;
      if (totalMetadataBytes > MAX_TOTAL_METADATA_BYTES) break;

      const chunk = new Uint8Array(await file.slice(offset + 8, offset + 8 + length).arrayBuffer());
      const keywordEnd = chunk.indexOf(0);
      if (keywordEnd > 0) {
        const keyword = decoder.decode(chunk.subarray(0, keywordEnd));
        let text: string | null = null;
        if (type === 'tEXt') {
          text = decoder.decode(chunk.subarray(keywordEnd + 1));
        } else if (type === 'zTXt' && keywordEnd + 2 <= chunk.length && chunk[keywordEnd + 1] === 0) {
          text = await decompress(chunk.subarray(keywordEnd + 2));
        } else if (type === 'iTXt' && keywordEnd + 3 <= chunk.length) {
          const compressionFlag = chunk[keywordEnd + 1];
          const compressionMethod = chunk[keywordEnd + 2];
          let cursor = keywordEnd + 3;
          const languageEnd = chunk.indexOf(0, cursor);
          if (languageEnd !== -1) {
            cursor = languageEnd + 1;
            const translatedEnd = chunk.indexOf(0, cursor);
            if (translatedEnd !== -1) {
              cursor = translatedEnd + 1;
              if (compressionFlag === 0) text = decoder.decode(chunk.subarray(cursor));
              else if (compressionFlag === 1 && compressionMethod === 0) text = await decompress(chunk.subarray(cursor));
            }
          }
        }
        if (text !== null) decodeJson(keyword, text);
      }
    }

    offset = chunkEnd;
    if (type === 'IEND') break;
  }
  return metadata;
};
export const buildFolderTree = (images: GalleryImage[]): FolderNode => {
  const root: FolderNode = { name: 'Root', path: '', children: [], files: [] };

  images.forEach(img => {
    const fullPath = (img.file.webkitRelativePath || `Uploads/${img.name}`);
    const parts = fullPath.split('/');
    parts.pop();

    let current = root;
    let currentPath = '';

    parts.forEach(part => {
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      let child = current.children.find(c => c.name === part);
      if (!child) {
        child = { name: part, path: currentPath, children: [], files: [] };
        current.children.push(child);
      }
      current = child;
    });

    current.files.push(img.id);
  });

  return root;
};

export const createZipArchive = async (images: GalleryImage[]): Promise<Blob> => {
    const zip = new JSZip();
    for (const img of images) {
        const path = img.file.webkitRelativePath || img.name;
        zip.file(path, img.file);
        if (img.metadata?.workflow) {
            const jsonName = path.replace(/\.[^/.]+$/, "") + "_workflow.json";
            zip.file(jsonName, JSON.stringify(img.metadata.workflow, null, 2));
        }
    }
    return await zip.generateAsync({ type: "blob" });
};

export const stitchImagesToCanvas = async (images: GalleryImage[]): Promise<string> => {
    // Basic Grid Stitcher
    const loadedImages = await Promise.all(images.filter(i => i.type === 'image').map(i => {
        return new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = i.url;
        });
    }));

    if (loadedImages.length === 0) throw new Error("No valid images to stitch");

    const count = loadedImages.length;
    const cols = Math.ceil(Math.sqrt(count));
    const rows = Math.ceil(count / cols);
    
    // Assume all images are roughly same size for grid calculation, or max size
    const maxWidth = Math.max(...loadedImages.map(i => i.width));
    const maxHeight = Math.max(...loadedImages.map(i => i.height));
    
    const canvas = document.createElement('canvas');
    canvas.width = cols * maxWidth;
    canvas.height = rows * maxHeight;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) throw new Error("Canvas context failed");
    
    // Draw black background
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    loadedImages.forEach((img, idx) => {
        const c = idx % cols;
        const r = Math.floor(idx / cols);
        // Center image in its cell
        const x = c * maxWidth + (maxWidth - img.width) / 2;
        const y = r * maxHeight + (maxHeight - img.height) / 2;
        ctx.drawImage(img, x, y);
    });

    return canvas.toDataURL('image/png');
};

export const createVideoFromImages = async (images: GalleryImage[], fps: number = 2): Promise<Blob> => {
    const loadedImages = await Promise.all(images.filter(i => i.type === 'image').map(i => {
        return new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = i.url;
        });
    }));

    if (loadedImages.length === 0) throw new Error("No images to stitch");

    const canvas = document.createElement('canvas');
    // Use first image dims as reference
    canvas.width = loadedImages[0].width;
    canvas.height = loadedImages[0].height;
    const ctx = canvas.getContext('2d');
    if(!ctx) throw new Error("No canvas context");

    const stream = canvas.captureStream(30); // 30fps stream
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
    const chunks: Blob[] = [];

    recorder.ondataavailable = (e) => chunks.push(e.data);
    
    return new Promise((resolve, reject) => {
        recorder.onstop = () => {
            const blob = new Blob(chunks, { type: 'video/webm' });
            resolve(blob);
        };

        recorder.start();

        let index = 0;
        const drawFrame = () => {
            if (index >= loadedImages.length) {
                recorder.stop();
                return;
            }
            // Clear and draw fit contain
            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            const img = loadedImages[index];
            // Scale logic
            const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
            const x = (canvas.width / 2) - (img.width / 2) * scale;
            const y = (canvas.height / 2) - (img.height / 2) * scale;
            
            ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
            
            index++;
            setTimeout(drawFrame, 1000 / fps);
        };

        drawFrame();
    });
};
