import React, { useRef } from 'react';
import { 
  Type, 
  Image as ImageIcon, 
  Eraser, 
  Download, 
  Sparkles, 
  Upload,
  Link as LinkIcon,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

interface ToolbarProps {
  onAddText: () => void;
  onAddMask: () => void;
  onAddImage: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSave: () => void;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onUrlUpload: () => void;
  onAiAnalysis: () => void;
  scale: number;
  setScale: (s: number) => void;
  currentPage: number;
  totalPages: number;
  setPage: (p: number) => void;
}

const Toolbar: React.FC<ToolbarProps> = ({
  onAddText,
  onAddMask,
  onAddImage,
  onSave,
  onUpload,
  onUrlUpload,
  onAiAnalysis,
  scale,
  setScale,
  currentPage,
  totalPages,
  setPage
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="h-16 border-b border-gray-800 bg-gray-900 flex items-center px-4 justify-between z-20 shrink-0 shadow-md">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 mr-4 border-r border-gray-700 pr-4">
           <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
             DocuGenius
           </h1>
        </div>

        <div className="flex items-center gap-2">
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 rounded-md text-sm font-medium transition-colors text-gray-200"
              title="Upload PDF from computer"
            >
              <Upload size={16} />
              <span className="hidden sm:inline">Upload</span>
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              accept="application/pdf" 
              className="hidden" 
              onChange={onUpload}
            />

            <button 
              onClick={onUrlUpload}
              className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 rounded-md text-sm font-medium transition-colors text-gray-200"
              title="Load PDF from URL"
            >
              <LinkIcon size={16} />
              <span className="hidden sm:inline">Link</span>
            </button>
        </div>
      </div>

      <div className="flex items-center gap-3 bg-gray-800/50 p-1.5 rounded-lg border border-gray-700/50">
        <button 
            onClick={() => setPage(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1}
            className="p-1.5 hover:bg-gray-700 rounded disabled:opacity-30 transition-colors text-gray-300"
        >
            <ChevronLeft size={18} />
        </button>
        <span className="text-sm font-mono w-16 text-center text-gray-300">
            {currentPage} / {totalPages || 1}
        </span>
        <button 
            onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage >= totalPages}
            className="p-1.5 hover:bg-gray-700 rounded disabled:opacity-30 transition-colors text-gray-300"
        >
            <ChevronRight size={18} />
        </button>
      </div>

      <div className="flex items-center gap-2">
         {/* Edit Tools */}
         <div className="flex items-center gap-1 bg-gray-800 p-1 rounded-lg mr-2 border border-gray-700">
            <button 
                onClick={onAddText}
                className="flex flex-col items-center justify-center w-10 h-10 hover:bg-gray-700 rounded text-gray-300 hover:text-white transition-colors"
                title="Add Text"
            >
                <Type size={18} />
                <span className="text-[9px] mt-0.5 font-medium">Text</span>
            </button>
            <button 
                onClick={() => imageInputRef.current?.click()}
                className="flex flex-col items-center justify-center w-10 h-10 hover:bg-gray-700 rounded text-gray-300 hover:text-white transition-colors"
                title="Add Image"
            >
                <ImageIcon size={18} />
                <span className="text-[9px] mt-0.5 font-medium">Img</span>
            </button>
            <input 
              type="file" 
              ref={imageInputRef} 
              accept="image/*" 
              className="hidden" 
              onChange={onAddImage}
            />
            <button 
                onClick={onAddMask}
                className="flex flex-col items-center justify-center w-10 h-10 hover:bg-gray-700 rounded text-gray-300 hover:text-white transition-colors"
                title="Redact / Eraser"
            >
                <Eraser size={18} />
                <span className="text-[9px] mt-0.5 font-medium">Mask</span>
            </button>
         </div>

         {/* AI Tools */}
         <button 
            onClick={onAiAnalysis}
            className="flex items-center gap-2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-sm font-medium transition-all shadow-lg shadow-indigo-500/20 mr-2"
        >
            <Sparkles size={16} />
            <span className="hidden sm:inline">AI Assistant</span>
        </button>

         {/* Zoom */}
         <div className="flex items-center gap-1 bg-gray-800 p-1 rounded-lg mr-2 border border-gray-700">
             <button onClick={() => setScale(Math.max(0.5, scale - 0.1))} className="p-1 hover:bg-gray-700 rounded text-gray-300"><ZoomOut size={16}/></button>
             <span className="text-xs w-9 text-center text-gray-300">{Math.round(scale * 100)}%</span>
             <button onClick={() => setScale(Math.min(3, scale + 0.1))} className="p-1 hover:bg-gray-700 rounded text-gray-300"><ZoomIn size={16}/></button>
         </div>

         <button 
          onClick={onSave}
          className="flex items-center gap-2 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-md text-sm font-medium transition-colors shadow-lg shadow-emerald-500/20"
        >
          <Download size={16} />
          <span className="hidden sm:inline">Save</span>
        </button>
      </div>
    </div>
  );
};

export default Toolbar;