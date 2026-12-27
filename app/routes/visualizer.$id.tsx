import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import {
  AlertCircle,
  ArrowLeft,
  Box,
  Download,
  RefreshCcw,
  Share2,
} from "lucide-react";
import {
  ReactCompareSlider,
  ReactCompareSliderImage,
} from "react-compare-slider";
import Button from "../../components/ui/Button";
import { generate3DView } from "../../lib/ai.action";
import {
  DEMO_PROJECTS,
  getDemoProjectById,
  isDemoProjectId,
} from "../../lib/demos";
import { createProject, getProjectById } from "../../lib/puter.actions";
import { fetchBlobFromUrl } from "../../lib/utils";

const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message) return message;
  }
  return "Could not generate 3D visualization. Please try again.";
};

const VisualizerId = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { userId } = useOutletContext<AuthContext>();

  const hasInitialGenerated = useRef(false);

  const [project, setProject] = useState<DesignItem | null>(null);
  const [isProjectLoading, setIsProjectLoading] = useState(true);

  const [isProcessing, setIsProcessing] = useState(false);
  const [renderQuality, setRenderQuality] = useState<RenderQuality>("512");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentImage, setCurrentImage] = useState<string | null>(null);

  const handleBack = () => navigate("/");

  const handleExport = async () => {
    if (!currentImage) return;

    const baseName = (project?.name || `planora-${id || "render"}`)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const fileName = `${baseName || "planora-render"}.png`;

    const link = document.createElement("a");
    let objectUrl: string | null = null;

    if (currentImage.startsWith("data:")) {
      link.href = currentImage;
    } else {
      const resolved = await fetchBlobFromUrl(currentImage);
      if (resolved?.blob) {
        objectUrl = URL.createObjectURL(resolved.blob);
        link.href = objectUrl;
      } else {
        link.href = currentImage;
      }
    }

    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();

    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  };

  const runGeneration = async (
    item: DesignItem,
    quality: RenderQuality = renderQuality,
  ) => {
    if (!id || !item.sourceImage) return;

    try {
      setErrorMessage(null);
      setIsProcessing(true);
      const result = await generate3DView({
        sourceImage: item.sourceImage,
        quality,
      });

      if (result.renderedImage) {
        setCurrentImage(result.renderedImage);

        const updatedItem: DesignItem = {
          ...item,
          renderedImage: result.renderedImage,
          renderedPath: result.renderedPath,
          timestamp: Date.now(),
          ownerId: item.ownerId ?? userId ?? null,
          isPublic: item.isPublic ?? false,
        };

        const saved = await createProject({
          item: updatedItem,
          visibility: "private",
        });

        if (saved) {
          setProject(saved);
          setCurrentImage(saved.renderedImage || result.renderedImage);
        }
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

  const isDemo = isDemoProjectId(id);

  useEffect(() => {
    let isMounted = true;

    const loadProject = async () => {
      if (!id) {
        setIsProjectLoading(false);
        return;
      }

      const demoProject = getDemoProjectById(id);
      if (demoProject) {
        setProject(demoProject);
        setCurrentImage(demoProject.renderedImage || null);
        setIsProjectLoading(false);
        hasInitialGenerated.current = true;
        return;
      }

      setIsProjectLoading(true);

      const fetchedProject = await getProjectById({ id });

      if (!isMounted) return;

      setProject(fetchedProject);
      setCurrentImage(fetchedProject?.renderedImage || null);
      setIsProjectLoading(false);
      hasInitialGenerated.current = false;
    };

    void loadProject();

    return () => {
      isMounted = false;
    };
  }, [id]);

  useEffect(() => {
    if (
      isProjectLoading ||
      hasInitialGenerated.current ||
      !project?.sourceImage
    ) {
      return;
    }

    if (project.renderedImage) {
      setCurrentImage(project.renderedImage);
      hasInitialGenerated.current = true;
      return;
    }

    hasInitialGenerated.current = true;
    void runGeneration(project);
  }, [project, isProjectLoading]);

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
              <p>{isDemo ? "Interactive Demo" : "Project"}</p>
              <h2>{project?.name || `Residence ${id}`}</h2>
              <p className="note">
                {isDemo
                  ? `Showcase by ${project?.sharedBy || "Planora Studio"}`
                  : "Created by You"}
              </p>
            </div>

            <div className="panel-actions">
              {project?.sourceImage && !isDemo && (
                <>
                  <div
                    className="quality-toggle"
                    role="group"
                    aria-label="Render quality"
                  >
                    <button
                      type="button"
                      className={renderQuality === "512" ? "is-active" : ""}
                      onClick={() => setRenderQuality("512")}
                      disabled={isProcessing}
                      aria-pressed={renderQuality === "512"}
                    >
                      Draft · 512
                    </button>
                    <button
                      type="button"
                      className={renderQuality === "1K" ? "is-active" : ""}
                      onClick={() => setRenderQuality("1K")}
                      disabled={isProcessing}
                      aria-pressed={renderQuality === "1K"}
                    >
                      HD · 1K
                    </button>
                  </div>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void runGeneration(project, renderQuality)}
                    disabled={isProcessing}
                  >
                    <RefreshCcw className="w-4 h-4 mr-2" />
                    {currentImage ? "Regenerate" : "Retry Render"}
                  </Button>
                </>
              )}

              <Button
                size="sm"
                onClick={() => void handleExport()}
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
              <div className="flex items-center gap-2">
                {DEMO_PROJECTS[0] && (
                  <Link
                    to={`/visualizer/${DEMO_PROJECTS[0].id}`}
                    className="btn btn--secondary btn--sm"
                  >
                    View Interactive Demo
                  </Link>
                )}
                {project && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void runGeneration(project)}
                  >
                    Try Again
                  </Button>
                )}
              </div>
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
                {isProjectLoading ? (
                  <div className="p-10 text-center text-xs font-mono uppercase tracking-[0.14em] text-ink-subtle">
                    Loading project ...
                  </div>
                ) : project?.sourceImage ? (
                  <img
                    src={project.sourceImage}
                    alt="Original"
                    className="render-fallback"
                  />
                ) : (
                  <div className="p-10 text-center">
                    <p className="text-sm text-ink-muted mb-4">
                      Project not found. Upload a JPG or PNG floor plan from the
                      home page to generate a 3D visualization.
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
                    Generating your 3D visualization (
                    {renderQuality === "512" ? "Draft · 512" : "HD · 1K"})
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="panel compare">
          <div className="panel-header">
            <div className="panel-meta">
              <p>Comparison</p>
              <h3>Before and After</h3>
            </div>
            <div className="hint">Drag to compare</div>
          </div>

          <div className="compare-stage">
            {project?.sourceImage && currentImage ? (
              <ReactCompareSlider
                defaultValue={50}
                style={{ width: "100%", height: "auto" }}
                itemOne={
                  <ReactCompareSliderImage
                    src={project.sourceImage}
                    alt="before"
                    className="compare-img"
                  />
                }
                itemTwo={
                  <ReactCompareSliderImage
                    src={currentImage || project.renderedImage || undefined}
                    alt="after"
                    className="compare-img"
                  />
                }
              />
            ) : (
              <div className="compare-fallback">
                {project?.sourceImage && (
                  <img
                    src={project.sourceImage}
                    alt="before"
                    className="compare-img"
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default VisualizerId;
