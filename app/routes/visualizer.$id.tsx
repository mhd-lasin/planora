import { Link, useLocation, useParams } from "react-router";
import { ArrowLeft, Box } from "lucide-react";
import { isHostedUrl } from "../../lib/utils";

const isDisplayableImageUrl = (value: unknown): value is string =>
  typeof value === "string" &&
  (isHostedUrl(value) || /^data:image\/(png|jpeg);base64,/i.test(value));

const VisualizerId = () => {
  const { id } = useParams();
  const location = useLocation();
  const { initialImage, name } =
    (location.state as VisualizerLocationState | null) || {};

  const safeInitialImage = isDisplayableImageUrl(initialImage)
    ? initialImage
    : null;

  return (
    <div className="visualizer">
      <header className="topbar">
        <Link to="/" className="brand" aria-label="Planora home">
          <Box className="logo" strokeWidth={1.75} />
          <span className="name">Planora</span>
        </Link>

        <Link to="/" className="btn btn--ghost btn--sm exit">
          <ArrowLeft className="icon" strokeWidth={1.75} />
          Back to Home
        </Link>
      </header>

      <div className="content">
        <section className="panel">
          <div className="panel-header">
            <div className="panel-meta">
              <p>Project · {id}</p>
              <h2>{name || "Untitled Project"}</h2>
              <p className="note">Source Image</p>
            </div>
          </div>

          <div className="render-area">
            {safeInitialImage ? (
              <div className="image-container w-full h-full">
                <img
                  src={safeInitialImage}
                  alt={name || "Source floor plan"}
                  className="render-img"
                />
              </div>
            ) : (
              <div className="render-placeholder p-10 text-center">
                <div>
                  <p className="text-sm text-ink-muted mb-4">
                    No floor plan is attached to this session. Upload a JPG or
                    PNG from the home page to visualize it here.
                  </p>
                  <Link to="/" className="btn btn--primary btn--sm">
                    Upload Floor Plan
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default VisualizerId;
