import { Link, useLocation, useParams } from "react-router";
import { ArrowLeft, Box } from "lucide-react";

interface VisualizerLocationState {
  sourceImage?: string;
}

const VisualizerId = () => {
  const { id } = useParams();
  const location = useLocation();
  const state = location.state as VisualizerLocationState | null;
  const rawSourceImage = state?.sourceImage;
  const sourceImage =
    typeof rawSourceImage === "string" &&
    /^data:image\/(png|jpeg);base64,/i.test(rawSourceImage)
      ? rawSourceImage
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
              <p>Preview Session · {id}</p>
              <h2>Floor Plan Preview</h2>
              <p className="note">
                This preview is held in memory for this session only and is not
                persisted on refresh.
              </p>
            </div>
          </div>

          <div className="render-area">
            {sourceImage ? (
              <img
                src={sourceImage}
                alt="Uploaded floor plan preview"
                className="render-img"
              />
            ) : (
              <div className="render-placeholder p-10 text-center">
                <div>
                  <p className="text-sm text-ink-muted mb-4">
                    No floor plan is attached to this session. Upload a JPG or
                    PNG from the home page to preview it here.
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
