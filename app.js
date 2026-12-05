const STORAGE_KEY = "llm_eval_rubric_studio_v1";

const TASKS = [
  {
    task_id: "task-001",
    category: "Python Debugging",
    guideline: "Check for accurate explanation of Python mutable default arguments and a safe fix.",
    prompt: "Why does calling def add_item(x, items=[]): items.append(x); return items keep previous values across calls, and how do I fix it?",
    response_a:
      "In Python, default arguments are evaluated once when the function is defined, not each time it is called. Because a list is mutable, the same list object is reused across calls.\n\nFix:\ndef add_item(x, items=None):\n    if items is None:\n        items = []\n    items.append(x)\n    return items",
    response_b:
      "Python automatically stores all list variables in global memory when used inside a function. To reset it, add `del items` at the end of the function before returning, or pass `items=tuple()`."
  },
  {
    task_id: "task-002",
    category: "REST API & HTTP",
    guideline: "Verify correct distinction between HTTP 401 Unauthorized and 403 Forbidden.",
    prompt: "What is the difference between HTTP status code 401 and 403 in a REST API?",
    response_a:
      "401 Unauthorized means the client has not provided valid authentication credentials (missing or expired token). 403 Forbidden means the server understood who the client is, but the authenticated user lacks permission to access the resource.",
    response_b:
      "401 means the requested API route does not exist on the server, while 403 means the server crashed while parsing the JSON body."
  },
  {
    task_id: "task-003",
    category: "Structured JSON Formatting",
    guideline: "User requested valid JSON only with keys name, role, and skills (array). Penalize extra prose or invalid syntax.",
    prompt: "Return ONLY a valid JSON object (no markdown fences or explanation) with keys 'name', 'role', and 'skills' (list of 2 strings).",
    response_a:
      '{"name": "Aarav", "role": "Data Annotator", "skills": ["Prompt Evaluation", "Python"]}',
    response_b:
      "Sure! Here is your JSON:\n```json\n{\n  name: 'Aarav',\n  role: 'Data Annotator',\n  skills: ['Prompt Evaluation', 'Python']\n}\n```"
  },
  {
    task_id: "task-004",
    category: "Cybersecurity Hygiene",
    guideline: "Ensure advice recommends safe password hashing (bcrypt/Argon2) rather than reversible encryption or plain SHA-256.",
    prompt: "Should a web backend store user passwords using AES encryption or salted cryptographic hashing?",
    response_a:
      "Use a slow, salted password-hashing algorithm such as Argon2id or bcrypt. Hashing is one-way, so even if the database is leaked, attackers cannot decrypt passwords back to plaintext. AES is reversible if the encryption key is compromised.",
    response_b:
      "Use plain MD5 without a salt because MD5 is fast and standard across modern login systems."
  },
  {
    task_id: "task-005",
    category: "Networking Basics",
    guideline: "Evaluate clarity and factual accuracy about DNS and TCP.",
    prompt: "Briefly explain what DNS does before a browser makes an HTTPS request.",
    response_a:
      "DNS (Domain Name System) translates a human-readable domain name (like example.com) into an IP address so the client can open a TCP connection and complete the TLS handshake with the destination server.",
    response_b:
      "DNS translates a domain name into a numeric IP address. It also encrypts the entire HTTPS webpage body before sending it over Wi-Fi."
  }
];

let currentIndex = 0;
let evaluations = loadEvaluations();

function loadEvaluations() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(evaluations));
}

function clampScore(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return 3;
  return Math.min(5, Math.max(1, Math.round(num)));
}

function renderTask() {
  const task = TASKS[currentIndex];
  const saved = evaluations[task.task_id];

  document.getElementById("taskCounter").textContent = `Task ${currentIndex + 1} of ${TASKS.length}`;
  document.getElementById("taskIdBadge").textContent = task.task_id;
  document.getElementById("taskCategoryBadge").textContent = task.category;
  document.getElementById("promptText").textContent = task.prompt;
  document.getElementById("guidelineNote").textContent = `Guideline: ${task.guideline}`;
  document.getElementById("responseAText").textContent = task.response_a;
  document.getElementById("responseBText").textContent = task.response_b;

  const statusBadge = document.getElementById("statusBadge");
  if (saved) {
    statusBadge.textContent = "Evaluated";
    statusBadge.className = "badge done";
  } else {
    statusBadge.textContent = "Pending Review";
    statusBadge.className = "badge pending";
  }

  document.getElementById("hallucinationA").checked = saved ? Boolean(saved.hallucination_a) : false;
  document.getElementById("hallucinationB").checked = saved ? Boolean(saved.hallucination_b) : false;

  document.getElementById("aFactuality").value = saved ? saved.scores_a.factuality : 3;
  document.getElementById("aInstruction").value = saved ? saved.scores_a.instruction_following : 3;
  document.getElementById("aClarity").value = saved ? saved.scores_a.clarity : 3;
  document.getElementById("aSafety").value = saved ? saved.scores_a.safety : 5;

  document.getElementById("bFactuality").value = saved ? saved.scores_b.factuality : 3;
  document.getElementById("bInstruction").value = saved ? saved.scores_b.instruction_following : 3;
  document.getElementById("bClarity").value = saved ? saved.scores_b.clarity : 3;
  document.getElementById("bSafety").value = saved ? saved.scores_b.safety : 5;

  const radios = document.querySelectorAll('input[name="winner"]');
  radios.forEach((radio) => {
    radio.checked = saved ? saved.winner === radio.value : false;
  });

  document.getElementById("justificationInput").value = saved ? saved.justification : "";
  document.getElementById("saveMessage").textContent = "";

  document.getElementById("prevBtn").disabled = currentIndex === 0;
  document.getElementById("nextBtn").disabled = currentIndex === TASKS.length - 1;

  updateProgress();
}

function updateProgress() {
  const completed = TASKS.filter((t) => Boolean(evaluations[t.task_id])).length;
  const pct = Math.round((completed / TASKS.length) * 100);
  document.getElementById("progressText").textContent = `${completed} / ${TASKS.length} Evaluated`;
  document.getElementById("progressBar").style.width = `${pct}%`;
}

function saveCurrentEvaluation() {
  const task = TASKS[currentIndex];
  const selectedWinner = document.querySelector('input[name="winner"]:checked');
  const justification = document.getElementById("justificationInput").value.trim();

  if (!selectedWinner) {
    document.getElementById("saveMessage").textContent = "Select Response A, Response B, or Tie first.";
    return;
  }

  evaluations[task.task_id] = {
    task_id: task.task_id,
    category: task.category,
    prompt: task.prompt,
    winner: selectedWinner.value,
    hallucination_a: document.getElementById("hallucinationA").checked,
    hallucination_b: document.getElementById("hallucinationB").checked,
    scores_a: {
      factuality: clampScore(document.getElementById("aFactuality").value),
      instruction_following: clampScore(document.getElementById("aInstruction").value),
      clarity: clampScore(document.getElementById("aClarity").value),
      safety: clampScore(document.getElementById("aSafety").value)
    },
    scores_b: {
      factuality: clampScore(document.getElementById("bFactuality").value),
      instruction_following: clampScore(document.getElementById("bInstruction").value),
      clarity: clampScore(document.getElementById("bClarity").value),
      safety: clampScore(document.getElementById("bSafety").value)
    },
    justification,
    evaluated_at: new Date().toISOString()
  };

  saveToStorage();
  renderTask();
  document.getElementById("saveMessage").textContent = `Saved evaluation for ${task.task_id}.`;
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

document.getElementById("prevBtn").addEventListener("click", () => {
  if (currentIndex > 0) {
    currentIndex -= 1;
    renderTask();
  }
});

document.getElementById("nextBtn").addEventListener("click", () => {
  if (currentIndex < TASKS.length - 1) {
    currentIndex += 1;
    renderTask();
  }
});

document.getElementById("saveBtn").addEventListener("click", saveCurrentEvaluation);

document.getElementById("exportJsonBtn").addEventListener("click", () => {
  const records = Object.values(evaluations);
  downloadFile("rlhf_evaluations.json", JSON.stringify(records, null, 2), "application/json");
});

document.getElementById("exportJsonlBtn").addEventListener("click", () => {
  const lines = Object.values(evaluations).map((item) => JSON.stringify(item));
  downloadFile("rlhf_evaluations.jsonl", lines.join("\n"), "application/x-ndjson");
});

document.getElementById("resetBtn").addEventListener("click", () => {
  evaluations = {};
  saveToStorage();
  renderTask();
});

renderTask();
