const API_BASE_URL = "http://localhost:5260/api";

interface RequestOptions {
  method?: string;
  body?: any;
  headers?: Record<string, string>;
}

async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const token = localStorage.getItem("token");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const config: RequestInit = {
    method: options.method || "GET",
    headers,
  };

  if (options.body) {
    config.body = JSON.stringify(options.body);
  }

  const response = await fetch(url, config);

  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.dispatchEvent(new Event("auth-changed"));
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `API error: ${response.status}`);
  }

  if (response.status === 204) {
    return {} as T;
  }

  return response.json();
}

export const api = {
  auth: {
    login: async (credentials: any) => {
      const data = await request<any>("/auth/login", {
        method: "POST",
        body: credentials,
      });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      window.dispatchEvent(new Event("auth-changed"));
      return data;
    },
    register: (userData: any) => {
      return request<any>("/auth/register", {
        method: "POST",
        body: userData,
      });
    },
    logout: () => {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.dispatchEvent(new Event("auth-changed"));
    },
    getCurrentUser: () => {
      const userStr = localStorage.getItem("user");
      return userStr ? JSON.parse(userStr) : null;
    },
  },
  events: {
    getAll: () => request<any[]>("/events"),
    getById: (id: string) => request<any>(`/events/${id}`),
    create: (eventData: any) => request<any>("/events", { method: "POST", body: eventData }),
    update: (id: string, eventData: any) => request<any>(`/events/${id}`, { method: "PUT", body: eventData }),
    delete: (id: string) => request<any>(`/events/${id}`, { method: "DELETE" }),
    interact: (id: string, interactionType: "Interested" | "Attending") =>
      request<any>(`/events/${id}/interact`, { method: "POST", body: { interactionType } }),
  },
  retreats: {
    getAll: () => request<any[]>("/retreats"),
    getById: (id: string) => request<any>(`/retreats/${id}`),
    create: (retreatData: any) => request<any>("/retreats", { method: "POST", body: retreatData }),
    update: (id: string, retreatData: any) => request<any>(`/retreats/${id}`, { method: "PUT", body: retreatData }),
    delete: (id: string) => request<any>(`/retreats/${id}`, { method: "DELETE" }),
    getRegistrations: (retreatId: string) => request<any[]>(`/retreatRegistrations/retreats/${retreatId}/registrations`),
    getMembers: () => request<any[]>("/retreatRegistrations/members"),
    register: (retreatId: string, registrationData: any) =>
      request<any>(`/retreatRegistrations/retreats/${retreatId}/register`, { method: "POST", body: registrationData }),
    updateRegistrationStatus: (registrationId: string, status: string) =>
      request<any>(`/retreatRegistrations/registrations/${registrationId}/status`, { method: "PUT", body: { status } }),
    deleteRegistration: (registrationId: string) =>
      request<any>(`/retreatRegistrations/registrations/${registrationId}`, { method: "DELETE" }),
  },
  contents: {
    getAll: (type?: string, categoryId?: string, limit?: number, offset?: number) => {
      const params = new URLSearchParams();
      if (type) params.append("type", type);
      if (categoryId) params.append("categoryId", categoryId);
      if (limit) params.append("limit", limit.toString());
      if (offset) params.append("offset", offset.toString());
      const query = params.toString();
      return request<any[]>(`/contents${query ? `?${query}` : ""}`);
    },
    getById: (id: string) => request<any>(`/contents/${id}`),
    getBySlug: (slug: string) => request<any>(`/contents/slug/${slug}`),
    create: (contentData: any) => request<any>("/contents", { method: "POST", body: contentData }),
    update: (id: string, contentData: any) => request<any>(`/contents/${id}`, { method: "PUT", body: contentData }),
    delete: (id: string) => request<any>(`/contents/${id}`, { method: "DELETE" }),
  },
  categories: {
    getAll: () => request<any[]>("/categories"),
    getById: (id: string) => request<any>(`/categories/${id}`),
    getBySlug: (slug: string) => request<any>(`/categories/slug/${slug}`),
    create: (categoryData: any) => request<any>("/categories", { method: "POST", body: categoryData }),
    update: (id: string, categoryData: any) => request<any>(`/categories/${id}`, { method: "PUT", body: categoryData }),
    delete: (id: string) => request<any>(`/categories/${id}`, { method: "DELETE" }),
  },
  attendance: {
    getAll: (eventId?: string) => request<any[]>(`/attendance${eventId ? `?eventId=${eventId}` : ""}`),
    record: (attendanceData: any) => request<any>("/attendance", { method: "POST", body: attendanceData }),
    update: (id: string, updateData: any) => request<any>(`/attendance/${id}`, { method: "PUT", body: updateData }),
    delete: (id: string) => request<any>(`/attendance/${id}`, { method: "DELETE" }),
  },
  system: {
    getUsers: () => request<any[]>("/system/users"),
    getRoles: () => request<any[]>("/system/roles"),
    updateUserRoles: (userId: string, roleNames: string[]) => 
      request<any>(`/system/users/${userId}/roles`, { method: "POST", body: roleNames }),
    getPermissions: () => request<any[]>("/system/permissions"),
    getUserPermissions: (userId: string) => request<any[]>(`/system/users/${userId}/permissions`),
    updateUserPermissions: (userId: string, permissions: any[]) => 
      request<any>(`/system/users/${userId}/permissions`, { method: "POST", body: permissions }),
    createUser: (userData: any) => request<any>("/system/users", { method: "POST", body: userData }),
    updateUser: (userId: string, userData: any) => request<any>(`/system/users/${userId}`, { method: "PUT", body: userData }),
    deleteUser: (userId: string) => request<any>(`/system/users/${userId}`, { method: "DELETE" }),
  },
  media: {
    upload: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      
      const token = localStorage.getItem("token");
      const headers: Record<string, string> = {};
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
      
      const response = await fetch("http://localhost:5260/api/media/upload", {
        method: "POST",
        headers,
        body: formData
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `API error: ${response.status}`);
      }
      return response.json();
    },
    getAll: () => request<any[]>("/media"),
  },
  heroSettings: {
    getAll: () => request<any[]>("/heroSettings"),
    create: (data: any) => request<any>("/heroSettings", { method: "POST", body: data }),
    update: (id: string, data: any) => request<any>(`/heroSettings/${id}`, { method: "PUT", body: data }),
    delete: (id: string) => request<any>(`/heroSettings/${id}`, { method: "DELETE" }),
  },
  galleryImages: {
    getAll: () => request<any[]>("/galleryImages"),
    create: (data: any) => request<any>("/galleryImages", { method: "POST", body: data }),
    update: (id: string, data: any) => request<any>(`/galleryImages/${id}`, { method: "PUT", body: data }),
    delete: (id: string) => request<any>(`/galleryImages/${id}`, { method: "DELETE" }),
  },
  videoPlaylists: {
    getAll: () => request<any[]>("/videoPlaylists"),
    create: (data: any) => request<any>("/videoPlaylists", { method: "POST", body: data }),
    update: (id: string, data: any) => request<any>(`/videoPlaylists/${id}`, { method: "PUT", body: data }),
    delete: (id: string) => request<any>(`/videoPlaylists/${id}`, { method: "DELETE" }),
  },
  contentComments: {
    getByContent: (contentId: string) => request<any[]>(`/contentComments/${contentId}`),
    create: (data: { contentId: string; text: string; parentCommentId?: string }) => request<any>("/contentComments", { method: "POST", body: data }),
    delete: (id: string) => request<any>(`/contentComments/${id}`, { method: "DELETE" }),
  },
  contentReactions: {
    getByContent: (contentId: string) => request<any>(`/contentReactions/${contentId}`),
    toggle: (data: { contentId: string; type: string }) => request<any>("/contentReactions/toggle", { method: "POST", body: data }),
  },
  systemSettings: {
    getAll: () => request<Record<string, string>>("/systemSettings"),
    update: (settingsData: Record<string, string>) => request<any>("/systemSettings", { method: "PUT", body: settingsData }),
  },
};
