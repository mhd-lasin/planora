import { ArrowRight, ArrowUpRight, Clock, Layers } from "lucide-react";
import { useNavigate } from "react-router";
import type { Route } from "./+types/home";
import Navbar from "../../components/Navbar";
import Button from "../../components/ui/Button";
import Upload from "../../components/Upload";
import { MAX_UPLOAD_SIZE_MB } from "../../lib/constants";

export function meta({ }: Route.MetaArgs) {
  return [
    { title: "Planora — Architectural Floor Plan Visualizer" },
    {
      name: "description",
      content:
        "Transform 2D floor plans into photorealistic architectural visualizations with Planora.",
    },
  ];
}

const FEATURED_PROJECTS = [
  {
    id: "project-manhattan",
    title: "Project Manhattan",
    badge: "Community",
    date: "Jan 1, 2027",
    author: "By Planora",
    // Replace with your rendered image URL when ready
    image:
      "https://roomify-mlhuk267-dfwu1i.puter.site/projects/1770803585402/rendered.png" as string | null,
  },
];

function FloorPlanPreview() {
  return (
    <svg
      viewBox="0 0 400 300"
      className="w-full h-full object-cover"
      aria-hidden="true"
    >
      <rect width="400" height="300" fill="#e8ecea" />
      <defs>
        <pattern
          id="draft-grid"
          width="24"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 24 0 L 0 0 0 24"
            fill="none"
            stroke="#1e3a5f"
            strokeOpacity="0.09"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <rect width="400" height="300" fill="url(#draft-grid)" />

      {/* Outer architectural walls */}
      <g
        fill="#f2f4f3"
        stroke="#101916"
        strokeWidth="2.5"
        strokeLinejoin="round"
      >
        <rect x="64" y="54" width="272" height="192" />
      </g>

      {/* Interior room partitions */}
      <g fill="none" stroke="#101916" strokeWidth="1.75">
        <line x1="200" y1="54" x2="200" y2="178" />
        <line x1="64" y1="178" x2="256" y2="178" />
        <line x1="256" y1="138" x2="336" y2="138" />
        <line x1="256" y1="138" x2="256" y2="246" />
      </g>

      {/* Door swing arcs */}
      <g fill="none" stroke="#0f766e" strokeWidth="1.25" strokeDasharray="3 3">
        <path d="M 200 178 A 28 28 0 0 0 172 150" />
        <path d="M 256 178 A 24 24 0 0 1 280 202" />
      </g>

      {/* Subtle room labels */}
      <g
        fill="#52605b"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        fontSize="9"
        letterSpacing="1.4"
      >
        <text x="132" y="120" textAnchor="middle">
          LIVING
        </text>
        <text x="268" y="99" textAnchor="middle">
          STUDIO
        </text>
        <text x="160" y="216" textAnchor="middle">
          KITCHEN
        </text>
        <text x="296" y="196" textAnchor="middle">
          SUITE
        </text>
      </g>

      {/* Dimension marks */}
      <g
        stroke="#7d8c86"
        strokeWidth="1"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        fontSize="8"
        fill="#7d8c86"
      >
        <line x1="64" y1="264" x2="336" y2="264" />
        <line x1="64" y1="259" x2="64" y2="269" />
        <line x1="336" y1="259" x2="336" y2="269" />
        <text x="200" y="278" textAnchor="middle" stroke="none">
          12.4 m
        </text>
      </g>
    </svg>
  );
}

export default function Home() {
  const navigate = useNavigate();

  const handleUploadComplete = async (base64Image: string) => {
    const newId = Date.now().toString();

    navigate(`/visualizer/${newId}`, {
      state: { sourceImage: base64Image },
    });

    return true;
  };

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

          <Button variant="outline" size="lg" className="demo">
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
            {FEATURED_PROJECTS.map((project) => (
              <article key={project.id} className="project-card group">
                <div className="preview">
                  {project.image ? (
                    <img src={project.image} alt={project.title} />
                  ) : (
                    <FloorPlanPreview />
                  )}

                  <div className="badge">
                    <span>{project.badge}</span>
                  </div>
                </div>

                <div className="card-body">
                  <div>
                    <h3>{project.title}</h3>

                    <div className="meta">
                      <Clock size={12} strokeWidth={1.75} />
                      <span>{project.date}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.author}</span>
                    </div>
                  </div>

                  <div className="arrow" aria-hidden="true">
                    <ArrowUpRight size={18} strokeWidth={1.75} />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
