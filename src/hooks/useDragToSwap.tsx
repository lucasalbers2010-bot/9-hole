import { useState, useRef, useCallback } from 'react';

interface DragToSwapOptions {
  onSwap: (draggedIndex: number, targetIndex: number) => void;
  onCardDragStart?: (index: number) => void;
  onCardDragEnd?: () => void;
  disabled?: boolean;
}

export const useDragToSwap = ({ 
  onSwap, 
  onCardDragStart, 
  onCardDragEnd,
  disabled = false 
}: DragToSwapOptions) => {
  const [draggedCardIndex, setDraggedCardIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const touchStartPos = useRef<{ x: number; y: number } | null>(null);
  const isDragging = useRef(false);

  const handleDragStart = useCallback((index: number) => (e: React.DragEvent | React.TouchEvent) => {
    if (disabled) return;
    
    e.stopPropagation();
    setDraggedCardIndex(index);
    isDragging.current = true;
    
    if ('dataTransfer' in e) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/html', index.toString());
    } else {
      // Touch event
      touchStartPos.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY
      };
    }
    
    onCardDragStart?.(index);
  }, [disabled, onCardDragStart]);

  const handleDragOver = useCallback((index: number) => (e: React.DragEvent | React.TouchEvent) => {
    if (disabled || !isDragging.current) return;
    
    e.preventDefault();
    e.stopPropagation();
    
    if ('dataTransfer' in e) {
      e.dataTransfer.dropEffect = 'move';
    }
    
    setDragOverIndex(index);
  }, [disabled]);

  const handleDrop = useCallback((targetIndex: number) => (e: React.DragEvent | React.TouchEvent) => {
    if (disabled || draggedCardIndex === null) return;
    
    e.preventDefault();
    e.stopPropagation();
    
    if (draggedCardIndex !== targetIndex) {
      onSwap(draggedCardIndex, targetIndex);
    }
    
    setDraggedCardIndex(null);
    setDragOverIndex(null);
    isDragging.current = false;
    touchStartPos.current = null;
    onCardDragEnd?.();
  }, [disabled, draggedCardIndex, onSwap, onCardDragEnd]);

  const handleDragEnd = useCallback(() => {
    setDraggedCardIndex(null);
    setDragOverIndex(null);
    isDragging.current = false;
    touchStartPos.current = null;
    onCardDragEnd?.();
  }, [onCardDragEnd]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (disabled || !isDragging.current || !touchStartPos.current) return;
    
    const touch = e.touches[0];
    const deltaX = Math.abs(touch.clientX - touchStartPos.current.x);
    const deltaY = Math.abs(touch.clientY - touchStartPos.current.y);
    
    // Prevent scrolling when dragging
    if (deltaX > 5 || deltaY > 5) {
      e.preventDefault();
    }
  }, [disabled]);

  return {
    draggedCardIndex,
    dragOverIndex,
    handleDragStart,
    handleDragOver,
    handleDrop,
    handleDragEnd,
    handleTouchMove,
  };
};
