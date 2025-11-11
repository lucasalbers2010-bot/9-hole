import { useState } from 'react';

export interface DragDropHandlers {
  onDragStart: (e: React.DragEvent, data: any) => void;
  onDragEnd: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent, onDropCallback: (data: any) => void) => void;
  isDragging: boolean;
}

export const useDragDrop = (): DragDropHandlers => {
  const [isDragging, setIsDragging] = useState(false);
  const [dragData, setDragData] = useState<any>(null);

  const onDragStart = (e: React.DragEvent, data: any) => {
    setIsDragging(true);
    setDragData(data);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('application/json', JSON.stringify(data));
    
    // Add visual feedback
    if (e.currentTarget instanceof HTMLElement) {
      e.currentTarget.style.opacity = '0.5';
    }
  };

  const onDragEnd = (e: React.DragEvent) => {
    setIsDragging(false);
    setDragData(null);
    
    // Reset visual feedback
    if (e.currentTarget instanceof HTMLElement) {
      e.currentTarget.style.opacity = '1';
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const onDrop = (e: React.DragEvent, onDropCallback: (data: any) => void) => {
    e.preventDefault();
    const data = e.dataTransfer.getData('application/json');
    
    if (data) {
      try {
        const parsedData = JSON.parse(data);
        onDropCallback(parsedData);
      } catch (error) {
        console.error('Failed to parse drag data:', error);
      }
    }
  };

  return {
    onDragStart,
    onDragEnd,
    onDragOver,
    onDrop,
    isDragging,
  };
};
