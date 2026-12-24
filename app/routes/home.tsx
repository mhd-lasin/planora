import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Clock, Layers } from "lucide-react";
import { useNavigate } from "react-router";
import type { Route } from "./+types/home";
import Navbar from "../../components/Navbar";
import Button from "../../components/ui/Button";
import Upload from "../../components/Upload";
import { MAX_UPLOAD_SIZE_MB } from "../../lib/constants";
import { DEMO_PROJECTS, isDemoProjectId } from "../../lib/demos";
import { createProject, getProjects } from "../../lib/puter.actions";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Planora — Architectural Floor Plan Visualizer" },
    {
      name: "description",
      content:
        "Transform 2D floor plans into photorealistic architectural visualizations with Planora.",
    },
  ];
}

export default function Home() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<DesignItem[]>([]);
  const isCreatingProjectRef = useRef(false);

  const handleUploadComplete = async (base64Image: string) => {
    if (isCreatingProjectRef.current) return false;
    isCreatingProjectRef.current = true;

    try {
      const newId = Date.now().toString();
      const name = `Residence ${newId}`;

      const newItem: DesignItem = {
        id: newId,
        name,
        sourceImage: base64Image,
        renderedImage: undefined,
        timestamp: Date.now(),
      };

      const saved = await createProject({
        item: newItem,
        visibility: "private",
      });

      if (!saved) {
        console.error("Failed to create project");
        return false;
      }

      setProjects((prev) => [saved, ...prev]);

      navigate(`/visualizer/${newId}`, {
        state: {
          initialImage: saved.sourceImage,
          initialRender: saved.renderedImage || null,
          name,
        } satisfies VisualizerLocationState,
      });

      return true;
    } finally {
      isCreatingProjectRef.current = false;
    }
  };

  useEffect(() => {
    const fetchProjects = async () => {
      const items = await getProjects();
      setProjects(items);
    };

    void fetchProjects();
  }, []);

  const displayedProjects = [...projects, ...DEMO_PROJECTS];
  const primaryDemoId = DEMO_PROJECTS[0]?.id;

  return (
    <div className="home">
      <Navbar />

      <section className="hero">
        <p className="announce">
          <span className="eyebrow-rule" aria-hidden="true" />
          <span>Release 2.0 — Now Available</span>
          <span className="eyebrow-rule" aria-hidden="true" />
        </p>

        <h1>Turn rough floor plans into spaces worth building</h1>

        <p className="subtitle">
          Planora is an architectural design workspace that transforms 2D drafts
          into photoreal renders so you can iterate, review, and deliver
          projects faster.
        </p>

        <div className="actions">
          <a href="#upload" className="cta">
            Start Building
            <ArrowRight className="icon" strokeWidth={1.75} />
          </a>

          <Button
            variant="outline"
            size="lg"
            className="demo"
            onClick={() => {
              if (primaryDemoId) navigate(`/visualizer/${primaryDemoId}`);
            }}
          >
            Watch Demo
          </Button>
        </div>

        <div id="upload" className="upload-shell">
          <div className="grid-overlay" aria-hidden="true" />

          <div className="upload-card">
            <div className="upload-head">
              <div className="upload-icon" aria-hidden="true">
                <Layers className="icon" strokeWidth={1.75} />
              </div>
              <h3>Upload your floor plan</h3>
              <p>Supports JPG, PNG formats up to {MAX_UPLOAD_SIZE_MB} MB</p>
            </div>

            <Upload onComplete={handleUploadComplete} />
          </div>
        </div>
      </section>

      <section className="projects" id="projects">
        <div className="section-inner">
          <div className="section-head">
            <div className="copy">
              <h2>Projects</h2>
              <p>
                Your latest work and shared community projects, all in one
                place.
              </p>
            </div>
          </div>

          <div className="projects-grid">
            {displayedProjects.map(
              ({
                id,
                name,
                renderedImage,
                sourceImage,
                timestamp,
                sharedBy,
              }) => {
                const isDemo = isDemoProjectId(id);

                return (
                  <article
                    key={id}
                    className="project-card group"
                    onClick={() =>
                      navigate(`/visualizer/${id}`, {
                        state: {
                          initialImage: sourceImage,
                          initialRender: renderedImage || null,
                          name,
                        } satisfies VisualizerLocationState,
                      })
                    }
                  >
                    <div className="preview">
                      <img
                        src={renderedImage || sourceImage}
                        alt={name || "Project"}
                      />

                      <div className="badge">
                        <span>{isDemo ? "Demo" : "Community"}</span>
                      </div>
                    </div>

                    <div className="card-body">
                      <div>
                        <h3>{name || "Untitled Project"}</h3>

                        <div className="meta">
                          <Clock size={12} strokeWidth={1.75} />
                          <span>
                            {new Date(timestamp).toLocaleDateString("en-US", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                              timeZone: "UTC",
                            })}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>By {sharedBy || "Planora"}</span>
                        </div>
                      </div>

                      <div className="arrow" aria-hidden="true">
                        <ArrowUpRight size={18} strokeWidth={1.75} />
                      </div>
                    </div>
                  </article>
                );
              },
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
