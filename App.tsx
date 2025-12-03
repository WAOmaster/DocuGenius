import React, { useState, useEffect, useCallback } from 'react';
import Toolbar from './components/Toolbar';
import DraggableElement from './components/DraggableElement';
import { EditorElement, ElementType, PDFPage, AppStatus } from './types';
import { loadPdfFromUrl, readFileAsDataURL, generateAndSavePdf } from './services/pdfUtils';
import { processAiCommand, rewriteText } from './services/geminiService';
import { Loader2, MessageSquare, Send, Sparkles, AlertCircle, Upload } from 'lucide-react';

export default function App() {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [pages, setPages] = useState<PDFPage[]>([]);
  const [currentPageNum, setCurrentPageNum] = useState<number>(1);
  const [elementsByPage, setElementsByPage] = useState<Record<number, EditorElement[]>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [scale, setScale] = useState<number>(1.0);
  
  // AI Chat State
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiMessages, setAiMessages] = useState<{role: 'user'|'ai', content: string}[]>([]);
  const [aiInput, setAiInput] = useState('');
  const [isAiProcessing, setIsAiProcessing] = useState(false);

  // Load sample PDF or setup init
  useEffect(() => {
    // Initial welcome message
    setAiMessages([{ role: 'ai', content: 'Hello! I can help you analyze, regenerate, and edit your PDF documents. Upload a file or paste a link to get started.' }]);
  }, []);

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setStatus(AppStatus.LOADING_PDF);
    try {
      const dataUrl = await readFileAsDataURL(file);
      const loadedPages = await loadPdfFromUrl(dataUrl);
      setPages(loadedPages);
      setCurrentPageNum(1);
      setElementsByPage({});
      setStatus(AppStatus.READY);
      setAiMessages(prev => [...prev, { role: 'ai', content: `Loaded ${file.name} successfully with ${loadedPages.length} pages. Ready to edit!` }]);
    } catch (error) {
      console.error(error);
      setStatus(AppStatus.ERROR);
      alert("Failed to load PDF.");
    }
  };

  const handleUrlUpload = async () => {
    const url = prompt("Enter PDF URL (Note: Must support CORS):");
    if (!url) return;

    setStatus(AppStatus.LOADING_PDF);
    try {
      // Direct URL might fail CORS, but we try
      const loadedPages = await loadPdfFromUrl(url);
      setPages(loadedPages);
      setCurrentPageNum(1);
      setElementsByPage({});
      setStatus(AppStatus.READY);
      setAiMessages(prev => [...prev, { role: 'ai', content: `Loaded PDF from URL successfully with ${loadedPages.length} pages.` }]);
    } catch (error) {
      console.error(error);
      setStatus(AppStatus.ERROR);
      alert("Failed to load PDF from URL. Ensure the URL is accessible (CORS enabled).");
    }
  };

  const handleAddText = () => {
    const newElement: EditorElement = {
      id: crypto.randomUUID(),
      type: ElementType.TEXT,
      x: 50,
      y: 50,
      width: 300,
      height: 50,
      content: 'New Text (Double click to edit)',
      style: {
        fontSize: 16,
        color: '#000000',
        fontFamily: 'Inter',
      }
    };
    addElement(newElement);
  };

  const handleAddMask = () => {
     const newElement: EditorElement = {
      id: crypto.randomUUID(),
      type: ElementType.RECTANGLE,
      x: 100,
      y: 100,
      width: 200,
      height: 50,
      style: {
        backgroundColor: '#FFFFFF',
      }
    };
    addElement(newElement);
  };

  const handleAddImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
        const url = await readFileAsDataURL(file);
        const newElement: EditorElement = {
            id: crypto.randomUUID(),
            type: ElementType.IMAGE,
            x: 100,
            y: 100,
            width: 200,
            height: 200,
            content: url
        };
        addElement(newElement);
    } catch(err) {
        console.error("Image load fail", err);
    }
  };

  const addElement = (el: EditorElement) => {
    setElementsByPage(prev => ({
      ...prev,
      [currentPageNum]: [...(prev[currentPageNum] || []), el]
    }));
    setSelectedId(el.id);
  };

  const updateElement = (id: string, updates: Partial<EditorElement>) => {
    setElementsByPage(prev => ({
      ...prev,
      [currentPageNum]: (prev[currentPageNum] || []).map(el => 
        el.id === id ? { ...el, ...updates } : el
      )
    }));
  };

  const deleteElement = (id: string) => {
    setElementsByPage(prev => ({
      ...prev,
      [currentPageNum]: (prev[currentPageNum] || []).filter(el => el.id !== id)
    }));
    setSelectedId(null);
  };

  // Clone element to all other pages
  const handleCloneToAllPages = (elementId: string) => {
    const elementToClone = elementsByPage[currentPageNum]?.find(e => e.id === elementId);
    if (!elementToClone) return;

    const currentP = pages.find(p => p.pageNumber === currentPageNum);
    if (!currentP) return;

    if (!confirm("This will copy this element to ALL pages in the document. Continue?")) return;

    setElementsByPage(prev => {
        const next = { ...prev };
        pages.forEach(p => {
            if (p.pageNumber === currentPageNum) return; // Skip current
            
            // Calculate scale ratio relative to current page
            const ratioW = p.width / currentP.width;
            const ratioH = p.height / currentP.height;

            const newEl: EditorElement = {
                ...elementToClone,
                id: crypto.randomUUID(),
                x: elementToClone.x * ratioW,
                y: elementToClone.y * ratioH,
                width: elementToClone.width * ratioW,
                height: elementToClone.height * ratioH
            };

            next[p.pageNumber] = [...(next[p.pageNumber] || []), newEl];
        });
        return next;
    });
    alert(`Element copied to ${pages.length - 1} other pages.`);
  };

  // --- AI Actions ---

  const handleAiAnalysis = async () => {
    const currentPage = pages[currentPageNum - 1];
    if (!currentPage) return;
    
    setAiPanelOpen(true);
    setIsAiProcessing(true);
    setAiMessages(prev => [...prev, { role: 'user', content: 'Analyze this page.' }]);

    try {
      const result = await processAiCommand(currentPage.imageUrl, "Analyze this page. Summarize key points and suggest improvements.");
      setAiMessages(prev => [...prev, { role: 'ai', content: result.text }]);
    } catch (error) {
      setAiMessages(prev => [...prev, { role: 'ai', content: "Sorry, I couldn't analyze the page due to an error." }]);
    } finally {
      setIsAiProcessing(false);
    }
  };

  const handleAiChatSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!aiInput.trim()) return;

      const userMsg = aiInput;
      setAiInput('');
      setAiMessages(prev => [...prev, { role: 'user', content: userMsg }]);
      setIsAiProcessing(true);

      // Check context: Are we rewriting selected text?
      if (selectedId) {
          const elements = elementsByPage[currentPageNum] || [];
          const selectedEl = elements.find(e => e.id === selectedId);
          if (selectedEl && selectedEl.type === ElementType.TEXT) {
              try {
                  const rewritten = await rewriteText(selectedEl.content || '', userMsg);
                  updateElement(selectedEl.id, { content: rewritten });
                  setAiMessages(prev => [...prev, { role: 'ai', content: "I've updated the selected text." }]);
                  setIsAiProcessing(false);
                  return;
              } catch (error) {
                  // Fallthrough to general command
              }
          }
      }

      // General Command / Visual Processing
      try {
          const currentPage = pages[currentPageNum - 1];
          if (!currentPage) {
               setAiMessages(prev => [...prev, { role: 'ai', content: "Please upload a PDF first." }]);
               setIsAiProcessing(false);
               return;
          }

          const result = await processAiCommand(currentPage.imageUrl, userMsg);

          if (result.action === 'mask' && result.box2d) {
               const [ymin, xmin, ymax, xmax] = result.box2d;
               
               // Calculate pixel coordinates (0-1000 scale)
               const currentW = currentPage.width;
               const currentH = currentPage.height;

               const x = (xmin / 1000) * currentW;
               const y = (ymin / 1000) * currentH;
               const w = ((xmax - xmin) / 1000) * currentW;
               const h = ((ymax - ymin) / 1000) * currentH;

               if (result.scope === 'document') {
                   // Apply to all pages
                   setElementsByPage(prev => {
                       const next = { ...prev };
                       pages.forEach(p => {
                           // Scale mask proportionally if page sizes differ
                           const pX = x * (p.width / currentW);
                           const pY = y * (p.height / currentH);
                           const pW = w * (p.width / currentW);
                           const pH = h * (p.height / currentH);

                           const mask: EditorElement = {
                               id: crypto.randomUUID(),
                               type: ElementType.RECTANGLE,
                               x: pX, y: pY, width: pW, height: pH,
                               style: { backgroundColor: '#FFFFFF' }
                           };
                           next[p.pageNumber] = [...(next[p.pageNumber] || []), mask];
                       });
                       return next;
                   });
                   setAiMessages(prev => [...prev, { role: 'ai', content: result.text || "I've removed that element from all pages." }]);
               } else {
                   // Apply to current page
                   const mask: EditorElement = {
                       id: crypto.randomUUID(),
                       type: ElementType.RECTANGLE,
                       x, y, width: w, height: h,
                       style: { backgroundColor: '#FFFFFF' }
                   };
                   addElement(mask);
                   setAiMessages(prev => [...prev, { role: 'ai', content: result.text || "I've removed that element from this page." }]);
               }
          } else {
               // Chat response
               setAiMessages(prev => [...prev, { role: 'ai', content: result.text }]);
          }
      } catch (err) {
          console.error(err);
          setAiMessages(prev => [...prev, { role: 'ai', content: "Something went wrong processing your request." }]);
      } finally {
          setIsAiProcessing(false);
      }
  };

  // --- Rendering ---

  const currentPageData = pages[currentPageNum - 1];
  const currentElements = elementsByPage[currentPageNum] || [];

  const handleTextDoubleClick = (id: string, currentContent: string) => {
      const newContent = prompt("Edit text:", currentContent);
      if (newContent !== null) {
          updateElement(id, { content: newContent });
      }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-950 text-white">
      <Toolbar 
        onAddText={handleAddText}
        onAddMask={handleAddMask}
        onAddImage={handleAddImage}
        onSave={() => generateAndSavePdf(pages, elementsByPage, 'docugenius-edit.pdf')}
        onUpload={handlePdfUpload}
        onUrlUpload={handleUrlUpload}
        onAiAnalysis={handleAiAnalysis}
        scale={scale}
        setScale={setScale}
        currentPage={currentPageNum}
        totalPages={pages.length}
        setPage={setCurrentPageNum}
      />

      <div className="flex flex-1 overflow-hidden relative">
        {/* Main Canvas Area */}
        <div className="flex-1 bg-gray-900 overflow-auto flex justify-center p-8 relative">
          
          {status === AppStatus.IDLE && (
             <div className="flex flex-col items-center justify-center text-gray-400 mt-20">
                <Upload size={48} className="mb-4 opacity-50" />
                <h2 className="text-xl font-semibold mb-2">No PDF Loaded</h2>
                <p>Upload a PDF via the top bar to start editing.</p>
             </div>
          )}

          {status === AppStatus.LOADING_PDF && (
              <div className="flex flex-col items-center justify-center text-blue-400 mt-20 animate-pulse">
                <Loader2 size={48} className="animate-spin mb-4" />
                <p>Processing Document...</p>
              </div>
          )}

          {status === AppStatus.ERROR && (
              <div className="flex flex-col items-center justify-center text-red-400 mt-20">
                <AlertCircle size={48} className="mb-4" />
                <p>Failed to load PDF. Please try another file.</p>
              </div>
          )}

          {status === AppStatus.READY && currentPageData && (
            <div 
                className="relative shadow-2xl transition-transform duration-200 ease-out"
                style={{
                    width: currentPageData.width * scale,
                    height: currentPageData.height * scale,
                    backgroundImage: `url(${currentPageData.imageUrl})`,
                    backgroundSize: 'contain',
                    backgroundRepeat: 'no-repeat'
                }}
                onClick={() => setSelectedId(null)}
            >
               {/* Render Elements */}
               {currentElements.map(el => (
                 <div key={el.id} onDoubleClick={() => el.type === ElementType.TEXT && handleTextDoubleClick(el.id, el.content || '')}>
                     <DraggableElement 
                        element={el}
                        isSelected={selectedId === el.id}
                        scale={scale}
                        onSelect={setSelectedId}
                        onUpdate={updateElement}
                        onDelete={deleteElement}
                        onClone={handleCloneToAllPages}
                     />
                 </div>
               ))}
            </div>
          )}
        </div>

        {/* AI Sidebar */}
        <div className={`w-80 border-l border-gray-800 bg-gray-900 flex flex-col transition-all duration-300 absolute right-0 top-0 bottom-0 z-30 ${aiPanelOpen ? 'translate-x-0' : 'translate-x-full'} shadow-2xl`}>
            <div className="h-14 border-b border-gray-800 flex items-center justify-between px-4 bg-gray-850">
                <div className="flex items-center gap-2 text-indigo-400 font-semibold">
                    <Sparkles size={18} />
                    <span>AI Assistant</span>
                </div>
                <button onClick={() => setAiPanelOpen(false)} className="text-gray-400 hover:text-white">Close</button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {aiMessages.map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] p-3 rounded-lg text-sm ${msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-200 border border-gray-700'}`}>
                            {msg.content}
                        </div>
                    </div>
                ))}
                {isAiProcessing && (
                    <div className="flex justify-start">
                        <div className="bg-gray-800 p-3 rounded-lg flex items-center gap-2 border border-gray-700">
                             <Loader2 size={14} className="animate-spin text-indigo-400" />
                             <span className="text-xs text-gray-400">Thinking...</span>
                        </div>
                    </div>
                )}
            </div>

            <form onSubmit={handleAiChatSubmit} className="p-4 border-t border-gray-800 bg-gray-850">
                <div className="relative">
                    <input 
                        type="text" 
                        value={aiInput}
                        onChange={(e) => setAiInput(e.target.value)}
                        placeholder="Ask AI or select text to rewrite..."
                        className="w-full bg-gray-900 border border-gray-700 rounded-lg pl-3 pr-10 py-2.5 text-sm focus:outline-none focus:border-indigo-500 text-white placeholder-gray-500"
                    />
                    <button type="submit" disabled={isAiProcessing} className="absolute right-2 top-2 text-indigo-400 hover:text-indigo-300 disabled:opacity-50">
                        <Send size={18} />
                    </button>
                </div>
                {selectedId && elementsByPage[currentPageNum]?.find(e => e.id === selectedId)?.type === ElementType.TEXT && (
                   <div className="mt-2 text-xs text-indigo-400 flex items-center gap-1">
                       <AlertCircle size={10} />
                       <span>Text selected. AI will rewrite this.</span>
                   </div>
                )}
            </form>
        </div>

        {/* Toggle AI Sidebar Button (Visible when closed) */}
        {!aiPanelOpen && (
            <button 
                onClick={() => setAiPanelOpen(true)}
                className="absolute right-6 bottom-6 w-12 h-12 bg-indigo-600 hover:bg-indigo-500 rounded-full flex items-center justify-center shadow-lg shadow-indigo-500/30 z-20 transition-transform hover:scale-105"
            >
                <MessageSquare size={24} />
            </button>
        )}

      </div>
    </div>
  );
}
