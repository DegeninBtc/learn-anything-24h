async function request(path, options = {}) {
  const response = await fetch(path, options);
  if (!response.ok) {
    let message = `请求失败（${response.status}）`;
    try {
      const body = await response.json();
      message = body.detail || message;
    } catch {
      message = (await response.text()) || message;
    }
    throw new Error(message);
  }
  if (response.status === 204) return null;
  return response.json();
}

export const api = {
  health: () => request("/api/health"),
  tutorStatus: () => request("/api/tutor/status"),
  library: () => request("/api/library"),
  material: (id) => request(`/api/library/${encodeURIComponent(id)}`),
  remove: (id) =>
    request(`/api/library/${encodeURIComponent(id)}`, { method: "DELETE" }),
  generateFile(file, mode) {
    const body = new FormData();
    body.append("file", file);
    body.append("mode", mode);
    return request("/api/generate", { method: "POST", body });
  },
  generateUrl(url, mode) {
    return request("/api/generate-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, mode }),
    });
  },
  syncTutor: (id) =>
    request(`/api/library/${encodeURIComponent(id)}/tutor/sync`, {
      method: "POST",
    }),
  tutorSocketPath: (id) => `/api/tutor/ws/${encodeURIComponent(id)}`,
  exportUrl: (id) => `/api/export/${encodeURIComponent(id)}`,
};
