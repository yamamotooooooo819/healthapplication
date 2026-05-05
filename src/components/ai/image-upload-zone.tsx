'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE } from '@/lib/constants';

interface ImageUploadZoneProps {
  onSelect: (file: File) => void;
  disabled?: boolean;
}

export function ImageUploadZone({ onSelect, disabled = false }: ImageUploadZoneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const validateAndUse = useCallback(
    (file: File) => {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        setError('JPEG / PNG / WebP のみ対応しています');
        return;
      }
      if (file.size > MAX_IMAGE_SIZE) {
        setError('画像サイズは 5MB 以下にしてください');
        return;
      }
      setError(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(file));
      onSelect(file);
    },
    [onSelect, previewUrl]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) validateAndUse(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndUse(file);
  };

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        accept={ALLOWED_IMAGE_TYPES.join(',')}
        onChange={handleFileChange}
        disabled={disabled}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        disabled={disabled}
        className="hidden"
      />

      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 transition-colors ${
          disabled
            ? 'cursor-not-allowed border-gray-200 bg-gray-50'
            : isDragging
              ? 'cursor-pointer border-blue-500 bg-blue-50'
              : 'cursor-pointer border-gray-300 hover:border-blue-400 hover:bg-blue-50/50'
        }`}
      >
        {previewUrl ? (
          <div className="relative w-full">
            <Image
              src={previewUrl}
              alt="プレビュー"
              width={640}
              height={480}
              unoptimized
              className="mx-auto max-h-72 w-auto rounded-md object-contain"
            />
            <p className="mt-2 text-center text-xs text-gray-500">
              画像を変更するにはクリック / ドロップ
            </p>
          </div>
        ) : (
          <div className="text-center">
            <p className="text-sm font-medium text-gray-700">
              食事の画像をアップロード
            </p>
            <p className="mt-1 text-xs text-gray-500">
              クリック・ドラッグ&ドロップ、または下のカメラボタンから
            </p>
            <p className="mt-1 text-xs text-gray-400">
              JPEG / PNG / WebP・最大 5MB
            </p>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => cameraInputRef.current?.click()}
        disabled={disabled}
        className="w-full rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
      >
        📷 カメラで撮影
      </button>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
