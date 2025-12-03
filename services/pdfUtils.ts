import * as pdfjsLib from 'pdfjs-dist';
import { jsPDF } from 'jspdf';
import { PDFPage } from '../types';

// Set worker source to unpkg matching the version in importmap
// This avoids the "dynamically imported module" error by ensuring version compatibility
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@4.8.69/build/pdf.worker.min.mjs`;

export const loadPdfFromUrl = async (url: string): Promise<PDFPage[]> => {
  try {
    const loadingTask = pdfjsLib.getDocument(url);
    const pdf = await loadingTask.promise;
    const pages: PDFPage[] = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      
      // Use a higher scale for better editing quality
      const scale = 2.0; 
      const viewport = page.getViewport({ scale });
      
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      
      if (!context) continue;

      canvas.height = viewport.height;
      canvas.width = viewport.width;

      await page.render({
        canvasContext: context,
        viewport: viewport
      }).promise;

      pages.push({
        pageNumber: i,
        imageUrl: canvas.toDataURL('image/jpeg', 0.8),
        width: viewport.width / scale, // Store intrinsic "point" size
        height: viewport.height / scale 
      });
    }

    return pages;
  } catch (error) {
    console.error("Error loading PDF:", error);
    throw new Error("Failed to load PDF. Possible CORS issue or invalid URL.");
  }
};

export const readFileAsDataURL = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const generateAndSavePdf = (pages: PDFPage[], elementsByPage: Record<number, any[]>, filename: string) => {
  if (pages.length === 0) return;

  const firstPage = pages[0];
  // Determine orientation based on the first page
  const orientation = firstPage.width > firstPage.height ? 'l' : 'p';
  
  const doc = new jsPDF({
    orientation,
    unit: 'pt',
    format: [firstPage.width, firstPage.height]
  });

  pages.forEach((page, index) => {
    if (index > 0) {
      doc.addPage([page.width, page.height], page.width > page.height ? 'l' : 'p');
    }

    // 1. Add the background image
    doc.addImage(page.imageUrl, 'JPEG', 0, 0, page.width, page.height);

    // 2. Add elements
    const pageElements = elementsByPage[page.pageNumber] || [];
    
    pageElements.forEach(el => {
      if (el.type === 'RECTANGLE') {
        doc.setFillColor(el.style?.backgroundColor || '#FFFFFF');
        doc.rect(el.x, el.y, el.width, el.height, 'F');
      } else if (el.type === 'TEXT') {
         const fontSize = el.style?.fontSize || 16;
         doc.setFontSize(fontSize);
         doc.setTextColor(el.style?.color || '#000000');
         doc.text(el.content || '', el.x, el.y + fontSize); 
      } else if (el.type === 'IMAGE' && el.content) {
          doc.addImage(el.content, 'PNG', el.x, el.y, el.width, el.height);
      }
    });
  });

  doc.save(filename || 'edited-document.pdf');
};
