CREATE TABLE skills (
  id TEXT PRIMARY KEY,
  position INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  primary_use TEXT NOT NULL,
  confidence INTEGER NOT NULL,
  icon_slug TEXT NOT NULL,
  has_certifications INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE skill_categories (
  skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  category TEXT NOT NULL,
  PRIMARY KEY (skill_id, position)
);

CREATE TABLE skill_keywords (
  skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  keyword TEXT NOT NULL,
  PRIMARY KEY (skill_id, position)
);

CREATE TABLE skill_certifications (
  skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  citation_icon TEXT,
  has_metadata INTEGER NOT NULL DEFAULT 0,
  metadata_id TEXT,
  metadata_name TEXT,
  metadata_completed_at TEXT,
  PRIMARY KEY (skill_id, position)
);

CREATE TABLE skill_certification_skills (
  skill_id TEXT NOT NULL,
  certification_position INTEGER NOT NULL,
  position INTEGER NOT NULL,
  skill TEXT NOT NULL,
  PRIMARY KEY (skill_id, certification_position, position),
  FOREIGN KEY (skill_id, certification_position)
    REFERENCES skill_certifications(skill_id, position) ON DELETE CASCADE
);

CREATE TABLE highlighted_skills (
  skill_id TEXT PRIMARY KEY REFERENCES skills(id),
  position INTEGER NOT NULL
);

CREATE TABLE certifications (
  id TEXT PRIMARY KEY,
  position INTEGER NOT NULL,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  citation_icon TEXT,
  has_metadata INTEGER NOT NULL DEFAULT 0,
  metadata_id TEXT,
  metadata_name TEXT,
  metadata_completed_at TEXT
);

CREATE TABLE certification_skills (
  certification_id TEXT NOT NULL REFERENCES certifications(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  skill TEXT NOT NULL,
  PRIMARY KEY (certification_id, position)
);

CREATE TABLE experiences (
  id TEXT PRIMARY KEY,
  position INTEGER NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  role TEXT,
  period_started_at TEXT,
  period_ended_at TEXT,
  has_environments INTEGER NOT NULL DEFAULT 0,
  has_supporting_evidence_ids INTEGER NOT NULL DEFAULT 0,
  proof_url TEXT,
  is_public INTEGER NOT NULL,
  is_sensitive INTEGER
);

CREATE TABLE experience_narratives (
  experience_id TEXT NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  text TEXT NOT NULL,
  PRIMARY KEY (experience_id, position)
);

CREATE TABLE experience_environments (
  experience_id TEXT NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  label TEXT NOT NULL,
  PRIMARY KEY (experience_id, position)
);

CREATE TABLE experience_skills (
  experience_id TEXT NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  skill_id TEXT NOT NULL REFERENCES skills(id),
  PRIMARY KEY (experience_id, position)
);

CREATE TABLE experience_projects (
  experience_id TEXT NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  project_id TEXT NOT NULL REFERENCES projects(id),
  PRIMARY KEY (experience_id, position)
);

CREATE TABLE experience_capabilities (
  experience_id TEXT NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  capability_key TEXT NOT NULL REFERENCES capabilities(key),
  PRIMARY KEY (experience_id, position)
);

CREATE TABLE experience_technologies (
  experience_id TEXT NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  technology TEXT NOT NULL,
  PRIMARY KEY (experience_id, position)
);

CREATE TABLE experience_supporting_evidence (
  experience_id TEXT NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  evidence_id TEXT NOT NULL REFERENCES evidence(id),
  PRIMARY KEY (experience_id, position)
);

CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  position INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  github_url TEXT NOT NULL,
  has_evidence_ids INTEGER NOT NULL DEFAULT 0,
  has_capability_keys INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE project_skills (
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  label TEXT NOT NULL,
  brand_label TEXT,
  PRIMARY KEY (project_id, position)
);

CREATE TABLE project_evidence (
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  evidence_id TEXT NOT NULL REFERENCES evidence(id),
  PRIMARY KEY (project_id, position)
);

CREATE TABLE project_capabilities (
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  capability_key TEXT NOT NULL REFERENCES capabilities(key),
  PRIMARY KEY (project_id, position)
);

CREATE TABLE skill_details (
  skill_id TEXT PRIMARY KEY REFERENCES skills(id),
  position INTEGER NOT NULL
);

CREATE TABLE skill_detail_experiences (
  skill_id TEXT NOT NULL REFERENCES skill_details(skill_id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  experience_id TEXT NOT NULL REFERENCES experiences(id),
  PRIMARY KEY (skill_id, position)
);

CREATE TABLE skill_detail_experience_evidence (
  skill_id TEXT NOT NULL REFERENCES skill_details(skill_id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  evidence_id TEXT NOT NULL REFERENCES evidence(id),
  PRIMARY KEY (skill_id, position)
);

CREATE TABLE skill_detail_projects (
  skill_id TEXT NOT NULL REFERENCES skill_details(skill_id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  project_id TEXT NOT NULL REFERENCES projects(id),
  PRIMARY KEY (skill_id, position)
);

CREATE TABLE initiatives (
  id TEXT PRIMARY KEY,
  position INTEGER NOT NULL,
  label TEXT NOT NULL
);

CREATE TABLE capabilities (
  key TEXT PRIMARY KEY,
  position INTEGER NOT NULL,
  label TEXT NOT NULL,
  short_label TEXT NOT NULL,
  description TEXT NOT NULL
);

CREATE TABLE evidence (
  id TEXT PRIMARY KEY,
  position INTEGER NOT NULL,
  title TEXT NOT NULL,
  label TEXT,
  type TEXT NOT NULL,
  date TEXT,
  end_date TEXT,
  citation_icon TEXT,
  issuer TEXT,
  organization TEXT,
  summary TEXT NOT NULL,
  has_certification_metadata INTEGER NOT NULL DEFAULT 0,
  certification_metadata_id TEXT,
  certification_metadata_name TEXT,
  certification_metadata_completed_at TEXT,
  has_details INTEGER NOT NULL DEFAULT 0,
  details_initiative_id TEXT REFERENCES initiatives(id),
  details_initiative_label TEXT,
  details_period_started_at TEXT,
  details_period_ended_at TEXT,
  has_technologies INTEGER NOT NULL DEFAULT 0,
  learning_kind TEXT,
  has_supporting_evidence_ids INTEGER NOT NULL DEFAULT 0,
  is_public INTEGER NOT NULL,
  is_sensitive INTEGER,
  strength TEXT NOT NULL
);

CREATE TABLE evidence_capabilities (
  evidence_id TEXT NOT NULL REFERENCES evidence(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  capability_key TEXT NOT NULL REFERENCES capabilities(key),
  PRIMARY KEY (evidence_id, position)
);

CREATE TABLE evidence_technologies (
  evidence_id TEXT NOT NULL REFERENCES evidence(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  technology TEXT NOT NULL,
  PRIMARY KEY (evidence_id, position)
);

CREATE TABLE evidence_metrics (
  evidence_id TEXT NOT NULL REFERENCES evidence(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  label TEXT NOT NULL,
  value REAL NOT NULL,
  unit TEXT NOT NULL,
  measured_at TEXT NOT NULL,
  denominator REAL,
  PRIMARY KEY (evidence_id, position)
);

CREATE TABLE evidence_facts (
  evidence_id TEXT NOT NULL REFERENCES evidence(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  fact TEXT NOT NULL,
  PRIMARY KEY (evidence_id, position)
);

CREATE TABLE evidence_supporting_evidence (
  evidence_id TEXT NOT NULL REFERENCES evidence(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  supporting_evidence_id TEXT NOT NULL REFERENCES evidence(id),
  PRIMARY KEY (evidence_id, position)
);

CREATE TABLE capability_projections (
  capability_key TEXT PRIMARY KEY REFERENCES capabilities(key),
  position INTEGER NOT NULL,
  label TEXT NOT NULL,
  evidence_summary TEXT
);

CREATE TABLE capability_projection_evidence (
  capability_key TEXT NOT NULL REFERENCES capability_projections(capability_key) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  evidence_id TEXT NOT NULL REFERENCES evidence(id),
  PRIMARY KEY (capability_key, position)
);

CREATE TABLE roadmap_nodes (
  id TEXT PRIMARY KEY,
  position INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  has_skills INTEGER NOT NULL DEFAULT 0,
  has_certifications INTEGER NOT NULL DEFAULT 0,
  has_evidence_skill_tokens INTEGER NOT NULL DEFAULT 0,
  has_covered_roadmap_concepts INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE roadmap_node_skills (
  node_id TEXT NOT NULL REFERENCES roadmap_nodes(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  skill TEXT NOT NULL,
  PRIMARY KEY (node_id, position)
);

CREATE TABLE roadmap_node_certifications (
  node_id TEXT NOT NULL REFERENCES roadmap_nodes(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  certification_id TEXT NOT NULL REFERENCES certifications(id),
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  citation_icon TEXT,
  has_metadata INTEGER NOT NULL DEFAULT 0,
  metadata_id TEXT,
  metadata_name TEXT,
  metadata_completed_at TEXT,
  PRIMARY KEY (node_id, position)
);

CREATE TABLE roadmap_node_certification_skills (
  node_id TEXT NOT NULL,
  certification_position INTEGER NOT NULL,
  position INTEGER NOT NULL,
  skill TEXT NOT NULL,
  PRIMARY KEY (node_id, certification_position, position),
  FOREIGN KEY (node_id, certification_position)
    REFERENCES roadmap_node_certifications(node_id, position) ON DELETE CASCADE
);

CREATE TABLE roadmap_node_evidence_skill_tokens (
  node_id TEXT NOT NULL REFERENCES roadmap_nodes(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  token TEXT NOT NULL,
  PRIMARY KEY (node_id, position)
);

CREATE TABLE roadmap_node_covered_concepts (
  node_id TEXT NOT NULL REFERENCES roadmap_nodes(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  concept TEXT NOT NULL,
  PRIMARY KEY (node_id, position)
);

CREATE TABLE roadmap_gaps (
  node_id TEXT PRIMARY KEY REFERENCES roadmap_nodes(id),
  position INTEGER NOT NULL
);

CREATE TABLE roadmap_gap_recommended_items (
  node_id TEXT NOT NULL REFERENCES roadmap_gaps(node_id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  item TEXT NOT NULL,
  PRIMARY KEY (node_id, position)
);

CREATE TABLE snapshots (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  version INTEGER NOT NULL,
  etag TEXT NOT NULL,
  data TEXT NOT NULL
);

CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  time TEXT NOT NULL,
  github_login TEXT NOT NULL,
  tool TEXT NOT NULL,
  collection TEXT NOT NULL,
  record_id TEXT NOT NULL,
  record_before TEXT,
  record_after TEXT
);
