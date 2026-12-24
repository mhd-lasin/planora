import { useEffect, useId, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { useOutletContext } from "react-router";
import { CheckCircle2, ImageIcon, LogIn, UploadIcon } from "lucide-react";
import Button from "./ui/Button";
import {
  ACCEPTED_IMAGE_EXTENSIONS,
  MAX_UPLOAD_SIZE_BYTES,
  MAX_UPLOAD_SIZE_MB,
  PROGRESS_INCREMENT,
  PROGRESS_INTERVAL_MS,
  REDIRECT_DELAY_MS,
} from "../lib/constants";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];

async function hasSupportedImageSignature(file: File): Promise<boolean> {
  try {
    const buffer = await file.slice(0, 8).arrayBuffer();
    const bytes = new Uint8Array(buffer);

    const isPng =
      bytes.length >= PNG_SIGNATURE.length &&
      PNG_SIGNATURE.every((byte, i) => bytes[i] === byte);
    const isJpeg =
      bytes.length >= JPEG_SIGNATURE.length &&
      JPEG_SIGNATURE.every((byte, i) => bytes[i] === byte);

    return isPng || isJpeg;
  } catch {
    return false;
  }
}

interface UploadProps {
  onComplete?: (base64: string) => void;
}

const Upload = ({ onComplete }: UploadProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const promptId = useId();
  const helpId = useId();

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const readerRef = useRef<FileReader | null>(null);
  const mountedRef = useRef(true);
  const operationIdRef = useRef(0);
  const dragCounterRef = useRef(0);

  const { isSignedIn, signIn } = useOutletContext<AuthContext>();
  const isSignedInRef = useRef(isSignedIn);
  isSignedInRef.current = isSignedIn;

  const handleSignIn = async () => {
    try {
      await signIn();
    } catch (e) {
      console.error("Puter sign in failed:", e);
    }
  };

  const cancelActiveUpload = () => {
    operationIdRef.current += 1;

    if (readerRef.current) {
      const activeReader = readerRef.current;
      readerRef.current = null;
      activeReader.onload = null;
      activeReader.onerror = null;
      if (activeReader.readyState === FileReader.LOADING) {
        activeReader.abort();
      }
    }

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cancelActiveUpload();
    };
  }, []);

  useEffect(() => {
    if (!isSignedIn) {
      cancelActiveUpload();
      dragCounterRef.current = 0;
      setIsDragging(false);
      setFile(null);
      setProgress(0);
      setError(null);
    }
  }, [isSignedIn]);

  const processFile = async (selected: File) => {
    if (!isSignedInRef.current) return;

    cancelActiveUpload();
    const opId = operationIdRef.current;
    const isCurrent = () =>
      mountedRef.current &&
      isSignedInRef.current &&
      operationIdRef.current === opId;

    if (selected.size > MAX_UPLOAD_SIZE_BYTES) {
      setError(`File is too large. Maximum size is ${MAX_UPLOAD_SIZE_MB} MB.`);
      return;
    }

    const isValidImage = await hasSupportedImageSignature(selected);
    if (!isCurrent()) return;

    if (!isValidImage) {
      setError("Only valid JPG and PNG image files are supported.");
      return;
    }

    setError(null);
    setFile(selected);
    setProgress(0);

    const reader = new FileReader();
    readerRef.current = reader;

    reader.onerror = () => {
      if (!isCurrent()) return;
      readerRef.current = null;
      setError("Could not read the file. Please try again.");
      setFile(null);
    };

    reader.onload = () => {
      if (!isCurrent()) return;
      readerRef.current = null;

      const base64 = reader.result as string;
      let current = 0;

      intervalRef.current = setInterval(() => {
        if (!isCurrent()) {
          cancelActiveUpload();
          return;
        }

        current = Math.min(current + PROGRESS_INCREMENT, 100);
        setProgress(current);

        if (current === 100) {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }

          timeoutRef.current = setTimeout(() => {
            timeoutRef.current = null;
            if (!isCurrent()) return;
            onComplete?.(base64);
          }, REDIRECT_DELAY_MS);
        }
      }, PROGRESS_INTERVAL_MS);
    };

    reader.readAsDataURL(selected);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (!isSignedIn) return;

    const selected = e.target.files?.[0];
    if (selected) void processFile(selected);

    // Allow selecting the same file again
    e.target.value = "";
  };

  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isSignedIn) return;

    dragCounterRef.current += 1;
    setIsDragging(true);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isSignedIn) return;

    if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
    if (dragCounterRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    dragCounterRef.current = 0;
    setIsDragging(false);

    if (!isSignedIn) return;

    const dropped = e.dataTransfer.files?.[0];
    if (dropped) void processFile(dropped);
  };

  return (
    <div className="upload">
      {!file ? (
        <div
          className={`dropzone ${isDragging ? "is-dragging" : ""}`}
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          aria-disabled={!isSignedIn}
        >
          {isSignedIn && (
            <input
              type="file"
              className="drop-input"
              accept={ACCEPTED_IMAGE_EXTENSIONS}
              aria-labelledby={promptId}
              aria-describedby={helpId}
              onChange={handleChange}
            />
          )}

          <div className="drop-content">
            <div className="drop-icon">
              <UploadIcon size={20} />
            </div>

            <p id={promptId}>
              {!isSignedIn
                ? "Sign in with Puter to upload your floor plan"
                : isDragging
                  ? "Drop your floor plan to upload"
                  : "Click to upload or just drag and drop"}
            </p>
            <p id={helpId} className="help" aria-live="polite">
              {!isSignedIn
                ? "Free Puter account required for AI 3D renders — or try the demo below."
                : (error ?? `Maximum file size ${MAX_UPLOAD_SIZE_MB} MB.`)}
            </p>

            {!isSignedIn && (
              <div className="mt-4 pointer-events-auto">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleSignIn()}
                >
                  <LogIn className="w-3.5 h-3.5 mr-2" />
                  Sign in with Puter
                </Button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="upload-status">
          <div className="status-content">
            <div className="status-icon">
              {progress === 100 ? (
                <CheckCircle2 className="check" />
              ) : (
                <ImageIcon className="image" />
              )}
            </div>

            <h3>{file.name}</h3>

            <div className="progress">
              <div className="bar" style={{ width: `${progress}%` }} />
            </div>

            <p className="status-text">
              {progress < 100 ? "Analyzing Floor Plan ..." : "Redirecting ..."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Upload;
