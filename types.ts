export enum ElementType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  RECTANGLE = 'RECTANGLE', // For masking/redacting
}

export interface EditorElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  content?: string; // Text content or Image Data URL
  style?: {
    fontSize?: number;
    fontFamily?: string;
    color?: string;
    backgroundColor?: string;
    fontWeight?: string;
    opacity?: number;
  };
}

export interface PDFPage {
  pageNumber: number;
  imageUrl: string; // The rendered PDF page as an image
  width: number;
  height: number;
}

export interface AiSuggestion {
  type: 'rewrite' | 'analyze' | 'image';
  content: string;
}

export enum AppStatus {
  IDLE = 'IDLE',
  LOADING_PDF = 'LOADING_PDF',
  PROCESSING_AI = 'PROCESSING_AI',
  READY = 'READY',
  ERROR = 'ERROR',
}
