import { useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  ChevronDown,
  Clock,
  Cloud,
  Compass,
  Download,
  Layers,
  SplitSquareHorizontal,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router";
import type { Route } from "./+types/home";
import Navbar from "../../components/Navbar";
import Button from "../../components/ui/Button";
import Upload from "../../components/Upload";
import { MAX_UPLOAD_SIZE_MB } from "../../lib/constants";
import { DEMO_PROJECTS, isDemoProjectId } from "../../lib/demos";
import {
  createProject,
  deleteProject,
  getProjects,
} from "../../lib/puter.actions";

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

const FEATURES = [
  {
    index: "01",
    icon: Compass,
    title: "Exact Geometry Lock",
    description:
      "Walls, openings, and room proportions stay true to your original 2D draft while labels and dimensions are cleanly removed.",
  },
  {
    index: "02",
    icon: SplitSquareHorizontal,
    title: "Before & After Slider",
    description:
      "Inspect structural alignment in real time by scrubbing smoothly between your source floor plan and its 3D orthographic render.",
  },
  {
    index: "03",
    icon: Cloud,
    title: "Private Cloud Workspace",
    description:
      "Projects and hosted assets persist to your personal Puter storage so you can revisit, regenerate, or clean up concepts anytime.",
  },
  {
    index: "04",
    icon: Download,
    title: "Studio-Ready Exports",
    description:
      "Download crisp, watermark-free PNG renders ready for client decks, design reviews, and architectural proposals.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "Step 01",
    title: "Upload a 2D Draft",
    description:
      "Drop any JPG or PNG floor plan up to 10 MB. Planora validates the image header and hosts a clean working copy.",
  },
  {
    step: "Step 02",
    title: "Orthographic 3D Extrusion",
    description:
      "Our rendering pipeline extrudes walls, doors, windows, and room furnishings into a balanced top-down architectural render.",
  },
  {
    step: "Step 03",
    title: "Compare & Deliver",
    description:
      "Verify every partition with the interactive Before & After slider, regenerate variations if needed, and export high-res PNGs.",
  },
];

const FAQ_ITEMS = [
  {
    question: "Can I explore Planora without creating an account?",
    answer:
      "Yes. Click Watch Demo or open the Courtyard Villa showcase under Projects to inspect a real 2D-to-3D render, drag the Before & After compare slider, and test PNG export with zero sign-in.",
  },
  {
    question: "Why do I sign in with Puter to generate my own renders?",
    answer:
      "Planora runs on Puter's User-Pays architecture — each user signs in with their own free Puter account and uses their own monthly allowance for cloud storage and AI rendering, with no subscriptions or credit cards required.",
  },
  {
    question: "What floor plan file formats and sizes are supported?",
    answer: `Planora accepts JPG and PNG floor plans up to ${MAX_UPLOAD_SIZE_MB} MB. Clean black-and-white CAD exports or high-contrast architectural drawings produce the sharpest 3D extrusions.`,
  },
  {
    question: "Where are my uploaded projects stored, and can I delete them?",
    answer:
      "Uploaded plans and renders are saved privately to your own Puter account. You can open any saved project from the Projects grid or remove it permanently using the delete button on the card.",
  },
];

export default function Home() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<DesignItem[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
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

  const handleDeleteProject = async (
    e: MouseEvent<HTMLButtonElement>,
    id: string,
  ) => {
    e.stopPropagation();
    if (deletingId) return;

    setDeletingId(id);
    try {
      const ok = await deleteProject({ id });
      if (ok) {
        setProjects((prev) => prev.filter((item) => item.id !== id));
      }
    } finally {
      setDeletingId(null);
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

        <div id="upload" className="upload-shell scroll-mt-24">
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

      <section className="projects scroll-mt-16" id="projects">
        <div className="section-inner">
          <div className="section-head">
            <div className="copy">
              <h2>Projects</h2>
              <p>
                Your latest work and interactive studio showcases, all in one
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
                const isDeleting = deletingId === id;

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
                        <span>{isDemo ? "Demo" : "Saved"}</span>
                      </div>

                      {!isDemo && (
                        <button
                          type="button"
                          className="delete-btn"
                          aria-label={`Delete ${name || "project"}`}
                          disabled={isDeleting}
                          onClick={(e) => void handleDeleteProject(e, id)}
                        >
                          <Trash2 size={14} strokeWidth={1.75} />
                        </button>
                      )}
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

      <section className="studio-section scroll-mt-16" id="features">
        <div className="section-inner">
          <div className="section-head">
            <div className="copy">
              <p className="eyebrow">Capabilities</p>
              <h2>Designed for architectural precision</h2>
              <p>
                Every step respects your original blueprint geometry — built for
                rapid concept reviews rather than generic image filters.
              </p>
            </div>
          </div>

          <div className="features-grid">
            {FEATURES.map(({ index, icon: Icon, title, description }) => (
              <div key={index} className="feature-card">
                <div className="feature-top">
                  <span className="feature-index">{index}</span>
                  <span className="feature-icon" aria-hidden="true">
                    <Icon size={18} strokeWidth={1.75} />
                  </span>
                </div>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="workflow-section scroll-mt-16" id="workflow">
        <div className="section-inner">
          <div className="section-head">
            <div className="copy">
              <p className="eyebrow">Workflow</p>
              <h2>From 2D drawing to 3D render in three steps</h2>
              <p>
                No complex CAD plugins or manual lighting setups — bring a clean
                floor plan and review a finished visualization in seconds.
              </p>
            </div>
            <div className="workflow-cta">
              <a href="#upload" className="btn btn--primary btn--sm">
                Upload a Plan
              </a>
            </div>
          </div>

          <div className="workflow-grid">
            {WORKFLOW_STEPS.map(({ step, title, description }) => (
              <div key={step} className="workflow-step">
                <span className="step-tag">{step}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="faq-section scroll-mt-16" id="faq">
        <div className="section-inner">
          <div className="faq-layout">
            <div className="faq-intro">
              <p className="eyebrow">Questions</p>
              <h2>Common questions</h2>
              <p>
                Everything you need to know about formats, Puter sign-in, and
                exploring Planora without an account.
              </p>
            </div>

            <div className="faq-list">
              {FAQ_ITEMS.map(({ question, answer }, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={question}
                    className={`faq-item ${isOpen ? "is-open" : ""}`}
                  >
                    <button
                      type="button"
                      className="faq-trigger"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    >
                      <span>{question}</span>
                      <ChevronDown
                        size={16}
                        strokeWidth={1.75}
                        className="faq-chevron"
                      />
                    </button>
                    {isOpen && <p className="faq-answer">{answer}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <span className="logo-mark" aria-hidden="true">
              <Box className="w-4 h-4" strokeWidth={1.75} />
            </span>
            <div>
              <span className="name">Planora</span>
              <p className="tagline">
                Architectural 2D-to-3D floor plan visualizer.
              </p>
            </div>
          </div>

          <nav className="footer-links" aria-label="Footer navigation">
            <a href="#projects">Projects</a>
            <a href="#features">Features</a>
            <a href="#workflow">Workflow</a>
            <a href="#faq">FAQ</a>
          </nav>

          <p className="footer-meta">Powered by Puter · Planora Studio</p>
        </div>
      </footer>
    </div>
  );
}
