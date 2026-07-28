import React, { createContext, useContext, useState, useEffect } from "react";
import { api } from "@/services/api";

export interface Permission {
  permissionName: string;
  canCreate: boolean;
  canRead: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}

export interface User {
  id: string;
  username: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
  roles: string[];
  permissions?: Permission[];
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (credentials: any) => Promise<void>;
  logout: () => void;
  loading: boolean;
  hasPermission: (permissionName: string, action: 'read' | 'create' | 'update' | 'delete') => boolean;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const syncAuth = () => {
    const storedUser = localStorage.getItem("user");
    const storedToken = localStorage.getItem("token");
    if (storedUser && storedToken) {
      setUser(JSON.parse(storedUser));
      setToken(storedToken);
    } else {
      setUser(null);
      setToken(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    syncAuth();
    window.addEventListener("auth-changed", syncAuth);
    return () => {
      window.removeEventListener("auth-changed", syncAuth);
    };
  }, []);

  const login = async (credentials: any) => {
    setLoading(true);
    try {
      await api.auth.login(credentials);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    api.auth.logout();
  };

  const isAdmin = user?.roles.some(r => r.toLowerCase() === "admin") ?? false;
  const isAuthenticated = !!token;

  const hasPermission = (permissionName: string, action: 'read' | 'create' | 'update' | 'delete'): boolean => {
    if (!user) return false;
    // If the user has "Admin" role, should they bypass? No, let's keep it based on their user.permissions if they exist.
    // If they have admin role, usually they have all permissions anyway, but checking the permission list ensures consistency.
    const perm = user.permissions?.find(p => p.permissionName.toLowerCase() === permissionName.toLowerCase());
    if (!perm) return false;
    switch (action) {
      case 'read': return perm.canRead;
      case 'create': return perm.canCreate;
      case 'update': return perm.canUpdate;
      case 'delete': return perm.canDelete;
      default: return false;
    }
  };

  const openAuthModal = () => setIsAuthModalOpen(true);
  const closeAuthModal = () => setIsAuthModalOpen(false);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isAdmin,
        login,
        logout,
        loading,
        hasPermission,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
