import React, { useRef, useState, useEffect } from 'react';
import { EditorElement, ElementType } from '../types';
import { X, Move, Type, Image as ImageIcon, Copy } from 'lucide-react';

interface DraggableElementProps {
  element: EditorElement;
  isSelected: boolean;
  scale: number;
  onSelect: (id: string) => void;
  onUpdate: (id: string, updates: Partial<EditorElement>) => void;
  onDelete: (id: string) => void;
  onClone?: (id: string) => void;
}

const DraggableElement: React.FC<DraggableElementProps> = ({
  element,
  isSelected,
  scale,
  onSelect,
  onUpdate,
  onDelete,
  onClone
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const elementRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect(element.id);
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - element.x * scale,
      y: e.clientY - element.y * scale
    });
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      
      const newX = (e.clientX - dragOffset.x) / scale;
      const newY = (e.clientY - dragOffset.y) / scale;

      onUpdate(element.id, { x: newX, y: newY });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset, scale, element.id, onUpdate]);

  // Styles based on type
  const getStyles = (): React.CSSProperties => {
    const base: React.CSSProperties = {
      position: 'absolute',
      left: `${element.x * scale}px`,
      top: `${element.y * scale}px`,
      width: `${element.width * scale}px`,
      height: `${element.height * scale}px`,
      cursor: isDragging ? 'grabbing' : 'grab',
      border: isSelected ? '2px solid #3b82f6' : '1px dashed transparent',
      zIndex: isSelected ? 50 : 10,
    };

    if (element.type === ElementType.RECTANGLE) {
      return {
        ...base,
        backgroundColor: element.style?.backgroundColor || 'white',
        opacity: 1,
      };
    }
    
    if (element.type === ElementType.TEXT) {
      return {
        ...base,
        fontSize: `${(element.style?.fontSize || 16) * scale}px`,
        fontFamily: element.style?.fontFamily || 'Inter, sans-serif',
        color: element.style?.color || 'black',
        whiteSpace: 'pre-wrap',
        overflow: 'hidden',
        border: isSelected ? '2px solid #3b82f6' : '1px dashed rgba(0,0,0,0.1)',
      };
    }

    if (element.type === ElementType.IMAGE) {
      return {
        ...base,
        backgroundImage: `url(${element.content})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    }

    return base;
  };

  return (
    <div 
      ref={elementRef}
      style={getStyles()}
      onMouseDown={handleMouseDown}
      className={`group ${element.type === ElementType.TEXT ? 'sinhala-text' : ''}`}
    >
      {isSelected && (
        <>
          <div className="absolute -top-9 left-0 bg-blue-600 text-white p-1 rounded flex gap-1 shadow-lg z-50 items-center">
             <Move size={14} className="mx-1" />
             
             {onClone && (
                 <button 
                   onClick={(e) => { e.stopPropagation(); onClone(element.id); }}
                   className="hover:text-blue-200 mx-1 border-l border-blue-500 pl-2"
                   title="Copy to all pages"
                 >
                   <Copy size={14} />
                 </button>
             )}

             <button 
                onClick={(e) => { e.stopPropagation(); onDelete(element.id); }}
                className="hover:text-red-300 mx-1 border-l border-blue-500 pl-2"
                title="Delete"
             >
               <X size={14} />
             </button>
          </div>
          {/* Resize handle simplified */}
          <div className="absolute bottom-0 right-0 w-4 h-4 bg-blue-600 cursor-nwse-resize rounded-tl" />
        </>
      )}

      {element.type === ElementType.TEXT && (
        <div className="w-full h-full p-1 pointer-events-none">
          {element.content || "Double click to edit"}
        </div>
      )}
    </div>
  );
};

export default DraggableElement;
