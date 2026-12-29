
import {
  createContext,
  useContext,
  useState,
} from "react";

const AuthContext = createContext(null);

const USER_KEY = "restaurantos.user";
const TOKEN_KEY = "restaurantos.token";

function restoreSession() {
  try {
    const user = localStorage.getItem(USER_KEY);
    const token = localStorage.getItem(TOKEN_KEY);

    if (!user || !token) {
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(TOKEN_KEY);

      return {
        user: null,
        token: null,
      };
    }

    const parsedUser = JSON.parse(user);

    if (!parsedUser || !parsedUser.role) {
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(TOKEN_KEY);

      return {
        user: null,
        token: null,
      };
    }

    return {
      user: parsedUser,
      token,
    };
  } catch (error) {
    console.error("Session restoration error:", error);

    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);

    return {
      user: null,
      token: null,
    };
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(restoreSession);

  // ========================================
  // LOGIN
  // ========================================

  const login = (userData, token) => {
    if (!token || !userData?.role) {
      throw new Error("Invalid login response from server.");
    }

    const normalizedUser = {
      ...userData,
      role: userData.role,
    };

    localStorage.setItem(
      TOKEN_KEY,
      token
    );

    localStorage.setItem(
      USER_KEY,
      JSON.stringify(normalizedUser)
    );

    setSession({
      user: normalizedUser,
      token,
    });

    return normalizedUser;
  };

  // ========================================
  // LOGOUT
  // ========================================

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);

    localStorage.removeItem("restaurantos.demoUser");

    setSession({
      user: null,
      token: null,
    });

    window.location.href = "/login";
  };

  // ========================================
  // AUTH CONTEXT
  // ========================================

  const value = {
    user: session.user,
    token: session.token,

    loading: false,

    login,
    logout,

    isAuthenticated: Boolean(
      session.user && session.token
    ),

    isSuperAdmin:
      session.user?.role === "super_admin",

    isSubAdmin:
      session.user?.role === "sub_admin",
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider."
    );
  }

  return context;
}
