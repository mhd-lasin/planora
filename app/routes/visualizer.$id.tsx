import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import {
  AlertCircle,
  ArrowLeft,
  Box,
  Download,
  RefreshCcw,
  Share2,
} from "lucide-react";
import Button from "../../components/ui/Button";
import { generate3DView } from "../../lib/ai.action";
import { isHostedUrl } from "../../lib/utils";

const isDisplayableImageUrl = (value: unknown): value is string =>
  typeof value === "string" &&
  (isHostedUrl(value) || /^data:image\/(png|jpeg);base64,/i.test(value));

const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message) return message;
  }
  return "Could not generate 3D visualization. Please try again.";
};

const VisualizerId = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { initialImage, initialRender, name } =
    (location.state as VisualizerLocationState | null) || {};

  const safeInitialImage = isDisplayableImageUrl(initialImage)
    ? initialImage
    : null;
  const safeInitialRender = isDisplayableImageUrl(initialRender)
    ? initialRender
    : null;

  const hasInitialGenerated = useRef(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentImage, setCurrentImage] = useState<string | null>(
    safeInitialRender,
  );

  const handleBack = () => navigate("/");

  const runGeneration = async () => {
    if (!safeInitialImage) return;

    try {
      setErrorMessage(null);
      setIsProcessing(true);
      const result = await generate3DView({ sourceImage: safeInitialImage });

      if (result.renderedImage) {
        setCurrentImage(result.renderedImage);

        // Update the project with the rendered image.
      } else {
        setErrorMessage("The AI model returned an empty image. Try again.");
      }
    } catch (error) {
      console.error("Generation failed: ", error);
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsProcessing(false);
    }
  };

  useEffect(() => {
    if (!safeInitialImage || hasInitialGenerated.current) return;

    if (safeInitialRender) {
      setCurrentImage(safeInitialRender);
      hasInitialGenerated.current = true;
      return;
    }

    hasInitialGenerated.current = true;
    void runGeneration();
  }, [safeInitialImage, safeInitialRender]);

  return (
    <div className="visualizer">
      <nav className="topbar">
        <div
          className="brand"
          onClick={handleBack}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") handleBack();
          }}
        >
          <Box className="logo" strokeWidth={1.75} />
          <span className="name">Planora</span>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleBack}
          className="exit"
        >
          <ArrowLeft className="icon" strokeWidth={1.75} />
          Exit Editor
        </Button>
      </nav>

      <section className="content">
        <div className="panel">
          <div className="panel-header">
            <div className="panel-meta">
              <p>Project</p>
              <h2>{name || "Untitled Project"}</h2>
              <p className="note">Created by You</p>
            </div>

            <div className="panel-actions">
              {safeInitialImage && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void runGeneration()}
                  disabled={isProcessing}
                >
                  <RefreshCcw className="w-4 h-4 mr-2" />
                  {currentImage ? "Regenerate" : "Retry Render"}
                </Button>
              )}

              <Button
                size="sm"
                onClick={() => {}}
                className="export"
                disabled={!currentImage}
              >
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>

              <Button size="sm" onClick={() => {}} className="share">
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
            </div>
          </div>

          {errorMessage && !isProcessing && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 bg-primary-soft/60 border-b border-line text-sm text-foreground"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 text-primary shrink-0" />
                <span>3D render failed: {errorMessage}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void runGeneration()}
              >
                Try Again
              </Button>
            </div>
          )}

          <div className={`render-area ${isProcessing ? "is-processing" : ""}`}>
            {currentImage ? (
              <img
                src={currentImage}
                alt="AI Render"
                className="render-img"
              />
            ) : (
              <div className="render-placeholder">
                {safeInitialImage ? (
                  <img
                    src={safeInitialImage}
                    alt="Original"
                    className="render-fallback"
                  />
                ) : (
                  <div className="p-10 text-center">
                    <p className="text-sm text-ink-muted mb-4">
                      No floor plan is attached to this session. Upload a JPG or
                      PNG from the home page to generate a 3D visualization.
                    </p>
                    <Link to="/" className="btn btn--primary btn--sm">
                      Upload Floor Plan
                    </Link>
                  </div>
                )}
              </div>
            )}

            {isProcessing && (
              <div className="render-overlay">
                <div className="rendering-card">
                  <RefreshCcw className="spinner" />
                  <span className="title">Rendering ...</span>
                  <span className="subtitle">
                    Generating your 3D visualization
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default VisualizerId;
