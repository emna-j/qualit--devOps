// Jeu de données de test pour le scan ZAP local.
// À exécuter uniquement contre une API locale et une base jetable.
// Usage : node scripts/seed-scan.mjs
// Écrit le jeton dans /tmp/pfe-scan-token (jamais dans le dépôt).

import fs from "node:fs";

const BASE = process.env.SCAN_BASE_URL || "http://127.0.0.1:5000";
const PASSWORD = "ScanTest123!";
const TOKEN_FILE = "/tmp/pfe-scan-token";

const log = (...a) => console.log(...a);

async function api(path, { method = "GET", token, body, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers["Content-Type"] = "application/json";
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: form ? form : body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text.slice(0, 200);
  }
  return { status: res.status, data };
}

async function signupAndSignin(email, role) {
  const su = await api("/api/auth/signup", {
    method: "POST",
    body: { email, password: PASSWORD, role },
  });
  log(`signup ${role}: ${su.status}`);
  const si = await api("/api/auth/signin", {
    method: "POST",
    body: { email, password: PASSWORD },
  });
  if (si.status !== 200 || !si.data.token) {
    throw new Error(`signin ${role} échoué (${si.status}): ${JSON.stringify(si.data)}`);
  }
  log(`signin ${role}: 200 (userId=${si.data.userId})`);
  return { token: si.data.token, userId: si.data.userId };
}

function minimalPdf() {
  const body = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj
trailer<</Root 1 0 R>>
%%EOF`;
  return Buffer.from(body, "utf8");
}

const results = { steps: [], errors: [] };

try {
  const student = await signupAndSignin("scan.student@example.com", "student");
  const uni = await signupAndSignin("scan.uni@example.com", "university_supervisor");
  const company = await signupAndSignin("scan.company@example.com", "company_supervisor");
  const studentToken = student.token;

  const project = await api("/api/project", {
    method: "POST",
    token: studentToken,
    body: {
      title: "Projet de scan ZAP",
      description: "Projet jetable utilisé pour le scan dynamique local.",
      startDate: "2026-01-05",
      endDate: "2026-06-30",
      universitySupervisor: uni.userId,
      companySupervisor: company.userId,
    },
  });
  log(`projet: ${project.status}`);
  results.steps.push({ step: "project", status: project.status });
  const projectId = project.data?.data?.project?._id;
  if (!projectId) throw new Error(`projectId absent: ${JSON.stringify(project.data)}`);

  const sprint = await api(`/api/project/${projectId}/sprint`, {
    method: "POST",
    token: studentToken,
    body: {
      title: "Sprint de scan",
      description: "Sprint jetable pour le scan",
      startDate: "2026-01-10",
      endDate: "2026-02-10",
    },
  });
  log(`sprint: ${sprint.status}`);
  results.steps.push({ step: "sprint", status: sprint.status });
  const sprintId = sprint.data?.sprint?._id;
  if (!sprintId) throw new Error(`sprintId absent: ${JSON.stringify(sprint.data)}`);

  const story = await api(`/api/project/${projectId}/sprint/${sprintId}/userstory`, {
    method: "POST",
    token: studentToken,
    body: {
      nom: "User story de scan",
      description: "Créer un élément de test pour le scan dynamique.",
      priorite: 3,
    },
  });
  log(`userstory: ${story.status}`);
  results.steps.push({ step: "userstory", status: story.status });
  const storyId = story.data?.data?.id;
  if (!storyId) throw new Error(`storyId absent: ${JSON.stringify(story.data)}`);

  const task = await api(`/tasks/userstory/${storyId}`, {
    method: "POST",
    token: studentToken,
    body: {
      title: "Tâche de scan",
      description: "Tâche jetable pour le scan dynamique.",
      status: "ToDo",
      estimatedHours: 2,
      actualHours: 0,
    },
  });
  log(`task: ${task.status}`);
  results.steps.push({ step: "task", status: task.status });

  const meeting = await api("/meetings", {
    method: "POST",
    token: studentToken,
    body: {
      title: "Réunion de scan",
      agenda: "Vérifier le comportement de l'API pendant le scan.",
      datePlanned: "2026-01-20T10:00:00.000Z",
    },
  });
  log(`meeting: ${meeting.status}`);
  results.steps.push({ step: "meeting", status: meeting.status });

  // Upload d'un PDF minimal pour couvrir /reports/upload
  const form = new FormData();
  form.append("projectId", projectId);
  form.append("version", "v-scan");
  form.append("notes", "PDF jetable pour le scan");
  form.append("file", new Blob([minimalPdf()], { type: "application/pdf" }), "scan.pdf");
  const upload = await api("/reports/upload", {
    method: "POST",
    token: studentToken,
    form,
  });
  log(`upload: ${upload.status}`);
  results.steps.push({ step: "upload", status: upload.status });

  const sprintReport = await api(`/reports/html/sprint/${sprintId}`, {
    method: "POST",
    token: studentToken,
    body: { projectId },
  });
  log(`rapport sprint: ${sprintReport.status}`);
  results.steps.push({ step: "sprintReport", status: sprintReport.status });

  fs.writeFileSync(TOKEN_FILE, studentToken, { mode: 0o600 });
  log("jeton de scan écrit hors du dépôt");
} catch (err) {
  results.errors.push(String(err.message || err));
  console.error("ERREUR:", err.message || err);
} finally {
  fs.writeFileSync(
    "/tmp/pfe-seed-results.json",
    JSON.stringify({ base: BASE, ...results }, null, 2)
  );
}

if (results.errors.length) process.exitCode = 1;
