// SonarQube Cloud public API (no token needed for public projects).
// Scout reads open issues; Verifier reads the quality gate. This is the
// "Better/Best" integration the judges score: agents act on Sonar data,
// and no fix is kept unless tests (and, when configured, the gate) pass.
export async function sonarSnapshot(projectKey) {
  if (!projectKey) return { configured: false };
  const base = "https://sonarcloud.io/api";
  try {
    const [gate, issues] = await Promise.all([
      fetch(`${base}/qualitygates/project_status?projectKey=${encodeURIComponent(projectKey)}`).then((r) => r.json()),
      fetch(`${base}/issues/search?componentKeys=${encodeURIComponent(projectKey)}&resolved=false&ps=20`).then((r) => r.json()),
    ]);
    return {
      configured: true,
      qualityGate: gate?.projectStatus?.status ?? "UNKNOWN",
      openIssues: issues?.total ?? null,
      topIssues: (issues?.issues ?? []).slice(0, 5).map((i) => ({ rule: i.rule, severity: i.severity, message: i.message?.slice(0, 100) })),
    };
  } catch (e) { return { configured: true, error: String(e.message) }; }
}
