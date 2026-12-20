import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { useOutletContext } from "react-router";
import { CheckCircle2, ImageIcon, UploadIcon } from "lucide-react";
import {
  PROGRESS_INCREMENT,
  PROGRESS_INTERVAL_MS,
  REDIRECT_DELAY_MS,
} from "../lib/constants";

const MAX_UPLOAD_SIZE_MB = 50;
const MAX_UPLOAD_SIZE_BYTES = MAX_UPLOAD_SIZE_MB * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png"] as const;
const ACCEPTED_IMAGE_EXTENSIONS = ".jpg,.jpeg,.png";

interface UploadProps {
  onComplete?: (base64: string) => void;
}

const Upload = ({ onComplete }: UploadProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragCounterRef = useRef(0);

  const { isSignedIn } = useOutletContext<AuthContext>();

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const processFile = (selected: File) => {
    if (!isSignedIn) return;

    const isAllowedType =
      ACCEPTED_IMAGE_TYPES.includes(
        selected.type as (typeof ACCEPTED_IMAGE_TYPES)[number],
      ) || /\.(jpe?g|png)$/i.test(selected.name);

    if (!isAllowedType) {
      setError("Only JPG and PNG files are supported.");
      return;
    }

    if (selected.size > MAX_UPLOAD_SIZE_BYTES) {
      setError(`File is too large. Maximum size is ${MAX_UPLOAD_SIZE_MB} MB.`);
      return;
    }

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    setError(null);
    setFile(selected);
    setProgress(0);

    const reader = new FileReader();

    reader.onerror = () => {
      setError("Could not read the file. Please try again.");
      setFile(null);
    };

    reader.onload = () => {
      const base64 = reader.result as string;
      let current = 0;

      intervalRef.current = setInterval(() => {
        current = Math.min(current + PROGRESS_INCREMENT, 100);
        setProgress(current);

        if (current === 100) {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }

          timeoutRef.current = setTimeout(() => {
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
    if (selected) processFile(selected);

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
    if (dropped) processFile(dropped);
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
          <input
            type="file"
            className="drop-input"
            accept={ACCEPTED_IMAGE_EXTENSIONS}
            disabled={!isSignedIn}
            onChange={handleChange}
          />

          <div className="drop-content">
            <div className="drop-icon">
              <UploadIcon size={20} />
            </div>

            <p>
              {!isSignedIn
                ? "Sign in or sign up with Puter to upload"
                : isDragging
                  ? "Drop your floor plan to upload"
                  : "Click to upload or just drag and drop"}
            </p>
            <p className="help">
              {error ?? `Maximum file size ${MAX_UPLOAD_SIZE_MB} MB.`}
            </p>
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
