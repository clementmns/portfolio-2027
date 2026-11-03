import type { Locale } from "@/i18n";

export type Text = string | Record<Locale, string>;

type DiagramNode = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: Text;
  sub?: Text;
  // "stack": several boxes behind each other, "external": dashed box
  kind?: "stack" | "external";
};

type DiagramEdge = {
  from: string;
  to: string;
  label?: Text;
  // Curve around the right side by this many px (for edges going back up)
  bend?: number;
};

export type Diagram = {
  height: number;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  // Node ids a dot travels through, in order, along existing edges (either direction)
  flow?: string[];
};

export const diagrams: Record<string, Diagram> = {
  pathpipe: {
    height: 376,
    nodes: [
      {
        id: "web",
        x: 110,
        y: 8,
        w: 140,
        h: 40,
        label: { en: "Next.js frontend", fr: "Frontend Next.js" },
        sub: { en: "Server Actions only", fr: "Server Actions uniquement" },
      },
      {
        id: "api",
        x: 110,
        y: 92,
        w: 140,
        h: 40,
        label: "NestJS API",
        sub: { en: "single source of truth", fr: "source de vérité unique" },
      },
      {
        id: "db",
        x: 16,
        y: 178,
        w: 116,
        h: 36,
        label: "PostgreSQL",
        sub: "TypeORM",
      },
      {
        id: "q",
        x: 228,
        y: 178,
        w: 116,
        h: 36,
        label: "Redis",
        sub: { en: "BullMQ queues", fr: "files BullMQ" },
      },
      {
        id: "wk",
        x: 206,
        y: 262,
        w: 150,
        h: 40,
        label: { en: "Ingestion workers", fr: "Workers d’ingestion" },
        sub: { en: "public APIs only", fr: "API publiques uniquement" },
      },
      {
        id: "ml",
        x: 16,
        y: 266,
        w: 116,
        h: 32,
        label: { en: "Email alerts", fr: "Alertes email" },
      },
      {
        id: "cp",
        x: 222,
        y: 340,
        w: 120,
        h: 30,
        label: { en: "8 ATS APIs", fr: "API de 8 ATS" },
        kind: "external",
      },
    ],
    edges: [
      { from: "web", to: "api" },
      { from: "api", to: "db" },
      { from: "api", to: "q", label: "jobs" },
      { from: "q", to: "wk" },
      {
        from: "wk",
        to: "ml",
        label: { en: "new postings", fr: "nouvelles offres" },
      },
      { from: "wk", to: "cp", label: "JSON" },
    ],
    // A posting: fetched from an ATS, picked up by a worker, sent as an alert
    flow: ["cp", "wk", "ml"],
  },
  breezy: {
    height: 340,
    nodes: [
      {
        id: "cl",
        x: 90,
        y: 8,
        w: 150,
        h: 38,
        label: { en: "Web client", fr: "Client web" },
        sub: "Next.js",
      },
      {
        id: "gw",
        x: 100,
        y: 92,
        w: 130,
        h: 36,
        label: { en: "Nginx gateway", fr: "Passerelle Nginx" },
      },
      {
        id: "sv",
        x: 66,
        y: 176,
        w: 188,
        h: 46,
        label: { en: "Six services", fr: "Six services" },
        sub: {
          en: "gRPC between them, one DB each",
          fr: "gRPC entre eux, une base chacun",
        },
        kind: "stack",
      },
      {
        id: "mq",
        x: 6,
        y: 280,
        w: 130,
        h: 40,
        label: "RabbitMQ",
        sub: { en: "events", fr: "événements" },
      },
      {
        id: "ob",
        x: 168,
        y: 280,
        w: 188,
        h: 40,
        label: { en: "Observability", fr: "Observabilité" },
        sub: "Prometheus, Grafana, Loki, Jaeger",
      },
    ],
    edges: [
      { from: "cl", to: "gw", label: "HTTP" },
      { from: "gw", to: "sv" },
      { from: "sv", to: "mq", label: "publish" },
      {
        from: "sv",
        to: "ob",
        label: { en: "metrics, logs, traces", fr: "métriques, logs, traces" },
      },
      { from: "sv", to: "cl", label: "WebSocket, SSE, Web Push", bend: 52 },
    ],
    // A request: in through the gateway, handled by a service, pushed back live
    flow: ["cl", "gw", "sv", "cl"],
  },
  easysave: {
    height: 320,
    flow: ["gui", "core", "sch", "log"],
    nodes: [
      {
        id: "gui",
        x: 16,
        y: 8,
        w: 140,
        h: 36,
        label: { en: "Desktop app", fr: "App de bureau" },
        sub: "Avalonia",
      },
      {
        id: "cli",
        x: 204,
        y: 8,
        w: 140,
        h: 36,
        label: { en: "Terminal UI", fr: "Interface terminal" },
        sub: "CLI",
      },
      {
        id: "core",
        x: 94,
        y: 94,
        w: 172,
        h: 42,
        label: { en: "Shared core", fr: "Cœur partagé" },
        sub: {
          en: "full and differential jobs",
          fr: "sauvegardes complètes et différentielles",
        },
      },
      {
        id: "sch",
        x: 12,
        y: 186,
        w: 152,
        h: 40,
        label: { en: "Parallel scheduler", fr: "Ordonnanceur parallèle" },
        sub: { en: "priority-based", fr: "par priorité" },
      },
      {
        id: "enc",
        x: 196,
        y: 186,
        w: 160,
        h: 40,
        label: { en: "Encryption process", fr: "Processus de chiffrement" },
        sub: {
          en: "AES-256, RSA-authenticated",
          fr: "AES-256, authentifié par RSA",
        },
      },
      {
        id: "log",
        x: 110,
        y: 276,
        w: 140,
        h: 38,
        label: { en: "Log server", fr: "Serveur de logs" },
        sub: { en: "Docker, over TCP", fr: "Docker, via TCP" },
      },
    ],
    edges: [
      { from: "gui", to: "core" },
      { from: "cli", to: "core" },
      { from: "core", to: "sch", label: "jobs" },
      { from: "core", to: "enc", label: { en: "files", fr: "fichiers" } },
      { from: "sch", to: "log", label: "logs" },
    ],
  },
  "tsp-resolver": {
    height: 320,
    flow: ["gen", "sol", "run", "st"],
    nodes: [
      {
        id: "gen",
        x: 70,
        y: 8,
        w: 220,
        h: 42,
        label: { en: "Graph generator", fr: "Générateur de graphes" },
        sub: {
          en: "blocked roads, precedence, tolls",
          fr: "routes interdites, précédences, péages",
        },
      },
      {
        id: "sol",
        x: 24,
        y: 100,
        w: 306,
        h: 46,
        label: { en: "Eight algorithms", fr: "Huit algorithmes" },
        sub: {
          en: "greedy, ant colony, genetic, annealing, tabu…",
          fr: "glouton, fourmis, génétique, recuit, tabou…",
        },
        kind: "stack",
      },
      {
        id: "run",
        x: 100,
        y: 198,
        w: 160,
        h: 36,
        label: { en: "25 sizes × 5 seeds", fr: "25 tailles × 5 graines" },
      },
      {
        id: "st",
        x: 100,
        y: 276,
        w: 160,
        h: 40,
        label: { en: "Gap and runtime", fr: "Gap et temps" },
        sub: "Pandas, Matplotlib",
      },
    ],
    edges: [
      { from: "gen", to: "sol", label: "instances" },
      { from: "sol", to: "run" },
      { from: "run", to: "st", label: { en: "results", fr: "résultats" } },
    ],
  },
  "alm-vote-manager": {
    height: 330,
    flow: ["qr", "fan", "app", "db"],
    nodes: [
      {
        id: "qr",
        x: 110,
        y: 8,
        w: 140,
        h: 38,
        label: { en: "QR code", fr: "QR code" },
        sub: {
          en: "on a screen at the venue",
          fr: "sur un écran dans la salle",
        },
        kind: "external",
      },
      {
        id: "fan",
        x: 16,
        y: 96,
        w: 140,
        h: 40,
        label: { en: "Spectators", fr: "Spectateurs" },
        sub: { en: "register, then vote", fr: "inscription, puis vote" },
      },
      {
        id: "adm",
        x: 204,
        y: 96,
        w: 140,
        h: 40,
        label: { en: "Admin dashboard", fr: "Tableau de bord admin" },
        sub: { en: "Lucia sessions", fr: "sessions Lucia" },
      },
      {
        id: "app",
        x: 80,
        y: 186,
        w: 200,
        h: 44,
        label: { en: "Next.js app", fr: "App Next.js" },
        sub: {
          en: "App Router, JWT for spectators",
          fr: "App Router, JWT spectateurs",
        },
      },
      {
        id: "db",
        x: 100,
        y: 282,
        w: 160,
        h: 40,
        label: "MySQL",
        sub: {
          en: "Drizzle, PII in AES-256",
          fr: "Drizzle, données perso en AES-256",
        },
      },
    ],
    edges: [
      { from: "qr", to: "fan", label: "scan" },
      {
        from: "fan",
        to: "app",
        label: { en: "one vote per match", fr: "un vote par match" },
      },
      {
        from: "adm",
        to: "app",
        label: { en: "open, close", fr: "ouvre, clôt" },
      },
      { from: "app", to: "db" },
    ],
  },
  "xanadu-si": {
    height: 330,
    flow: ["net", "fw", "dmz", "lan"],
    nodes: [
      {
        id: "net",
        x: 110,
        y: 8,
        w: 140,
        h: 32,
        label: "Internet",
        kind: "external",
      },
      {
        id: "fw",
        x: 100,
        y: 84,
        w: 160,
        h: 40,
        label: "pfSense",
        sub: { en: "default-deny firewall", fr: "pare-feu, refus par défaut" },
      },
      {
        id: "dmz",
        x: 8,
        y: 172,
        w: 130,
        h: 40,
        label: "DMZ",
        sub: { en: "ERP front and back", fr: "front et back de l’ERP" },
      },
      {
        id: "lan",
        x: 184,
        y: 168,
        w: 168,
        h: 48,
        label: { en: "Six VLANs", fr: "Six VLAN" },
        sub: {
          en: "users, sales, servers, backup…",
          fr: "utilisateurs, ventes, serveurs…",
        },
        kind: "stack",
      },
      {
        id: "nas",
        x: 16,
        y: 282,
        w: 150,
        h: 40,
        label: { en: "Backup NAS", fr: "NAS de sauvegarde" },
        sub: { en: "isolated VLAN, 3-2-1", fr: "VLAN isolé, 3-2-1" },
      },
      {
        id: "spr",
        x: 196,
        y: 282,
        w: 150,
        h: 40,
        label: { en: "Springfield lab", fr: "Labo Springfield" },
        sub: { en: "RODC, same VLAN model", fr: "RODC, même découpage" },
      },
    ],
    edges: [
      { from: "net", to: "fw" },
      { from: "fw", to: "dmz", label: "ERP" },
      {
        from: "fw",
        to: "lan",
        label: { en: "allow rules", fr: "règles explicites" },
      },
      {
        from: "dmz",
        to: "lan",
        label: { en: "DB port only", fr: "port BDD seul" },
      },
      {
        from: "lan",
        to: "nas",
        label: { en: "backup only", fr: "sauvegarde seule" },
      },
      { from: "lan", to: "spr", label: "MPLS" },
    ],
  },
};
