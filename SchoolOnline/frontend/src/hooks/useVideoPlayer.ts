'use client';

import { useState, useCallback, useRef } from 'react';
import { videoApi } from '@/services/api';

interface UseVideoProgressOptions {
  videoId: number;
  autoSave?: boolean;
  saveInterval?: number;
}

interface UseVideoProgressReturn {
  lastPosition: number;
  progress: number;
  isCompleted: boolean;
  updateProgress: (position: number, duration: number) => void;
  saveProgress: () => Promise<void>;
  markAsCompleted: () => Promise<void>;
}

export function useVideoProgress({
  videoId,
  autoSave = true,
  saveInterval = 10000,
}: UseVideoProgressOptions): UseVideoProgressReturn {
  const [lastPosition, setLastPosition] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastSaveRef = useRef<number>(0);

  const saveProgress = useCallback(async () => {
    try {
      const result = await videoApi.updateVideoProgress(videoId, {
        progress,
        last_position: lastPosition,
        is_completed: isCompleted,
      });
      setProgress(result.progress);
      setLastPosition(result.last_position);
      setIsCompleted(result.is_completed);
      lastSaveRef.current = Date.now();
    } catch (error) {
      console.error('保存进度失败:', error);
    }
  }, [videoId, progress, lastPosition, isCompleted]);

  const updateProgress = useCallback(
    (position: number, duration: number) => {
      if (duration === 0) return;

      const newProgress = (position / duration) * 100;
      setLastPosition(Math.floor(position));
      setProgress(newProgress);

      if (newProgress >= 80) {
        setIsCompleted(true);
      }

      if (autoSave && Date.now() - lastSaveRef.current >= saveInterval) {
        if (saveTimeoutRef.current) {
          clearTimeout(saveTimeoutRef.current);
        }
        saveTimeoutRef.current = setTimeout(() => {
          saveProgress();
        }, 1000);
      }
    },
    [autoSave, saveInterval, saveProgress]
  );

  const markAsCompleted = useCallback(async () => {
    setIsCompleted(true);
    setProgress(100);
    await saveProgress();
  }, [saveProgress]);

  return {
    lastPosition,
    progress,
    isCompleted,
    updateProgress,
    saveProgress,
    markAsCompleted,
  };
}
