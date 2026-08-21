export interface Developer {
  id: string;
  name: string;
  email: string;
  title: string;
  location: string;
  yearsExperience: number;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  status: string;
  domain: string;
}

export interface MatchScore {
  score: number;
  matchedSkills: string[];
}

// ---- API response shapes (safe, no secrets) ----

export interface DeveloperSummary {
  id: string;
  name: string;
  title: string;
  location: string;
  yearsExperience: number;
}

export interface DeveloperDetail extends DeveloperSummary {
  email: string;
  skills: { name: string; category: string; level: number }[];
  projects: { id: string; name: string; role: string; status: string }[];
  coWorkers: { id: string; name: string }[];
}

export interface ProjectSummary {
  id: string;
  name: string;
  status: string;
  domain: string;
  description: string;
}

export interface ProjectDetail extends ProjectSummary {
  requiredSkills: { name: string; category: string; importance: number }[];
  team: { id: string; name: string; role: string }[];
}

export interface SkillSummary {
  id: string;
  name: string;
  category: string;
}

export interface SkillDetail extends SkillSummary {
  developers: { id: string; name: string; level: number }[];
  relatedSkills: { id: string; name: string; category: string }[];
  projects: { id: string; name: string }[];
}

export interface RecommendProject {
  id: string;
  name: string;
  domain: string;
  matchScore: number;
}

export interface MatchDeveloper {
  id: string;
  name: string;
  matched: number;
  required: number;
  coveragePct: number;
}

export interface Neighborhood {
  node: { id: string; name: string; label: string };
  neighbors: { rel: string; dir: string; label: string; id: string; name: string }[];
}

export interface Stats {
  developers: number;
  projects: number;
  skills: number;
  relationships: number;
  activeProjects: number;
}
