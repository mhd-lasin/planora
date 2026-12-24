export const DEMO_PROJECTS: DesignItem[] = [
  {
    id: "demo-courtyard-villa",
    name: "Courtyard Villa",
    sourceImage: "/demos/courtyard-villa-2d.jpg",
    renderedImage: "/demos/courtyard-villa-3d.jpg",
    timestamp: Date.UTC(2026, 11, 1),
    isPublic: true,
    sharedBy: "Planora Studio",
  },
];

export const getDemoProjectById = (id?: string): DesignItem | null => {
  if (!id) return null;
  return DEMO_PROJECTS.find((item) => item.id === id) ?? null;
};

export const isDemoProjectId = (id?: string): boolean =>
  Boolean(getDemoProjectById(id));
