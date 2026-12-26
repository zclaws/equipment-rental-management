import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import AuthContext from "./AuthContext";

import {
    login as loginRequest,
    getCurrentUser,
} from "../services/authApi";

import {
    AUTH_UNAUTHORIZED_EVENT,
} from "../services/apiClient";

import {
    getAccessToken,
    setAccessToken,
    removeAccessToken,
} from "../utils/tokenStorage";

export default function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [sessionMessage, setSessionMessage] = useState("");
    const [sessionMessageType, setSessionMessageType] =
        useState("error");

    const authVersion = useRef(0);

    // Clear the current authentication session
    const clearSession = useCallback(
        (message = "", type = "error") => {
            authVersion.current += 1;

            removeAccessToken();
            setUser(null);
            setSessionMessage(message);
            setSessionMessageType(type);
            setLoading(false);
        },
        []
    );

    // Handle unauthorized API requests
    useEffect(() => {
        function handleUnauthorized() {
            clearSession(
                "Your session is invalid or has expired. Please log in again.",
                "warning"
            );
        }

        window.addEventListener(
            AUTH_UNAUTHORIZED_EVENT,
            handleUnauthorized
        );

        return () => {
            window.removeEventListener(
                AUTH_UNAUTHORIZED_EVENT,
                handleUnauthorized
            );
        };
    }, [clearSession]);

    // Restore authentication after a page refresh
    useEffect(() => {
        let cancelled = false;

        const version = authVersion.current;

        async function restoreSession() {
            const token = getAccessToken();

            if (!token) {
                setLoading(false);
                return;
            }

            try {
                const currentUser = await getCurrentUser();

                if (
                    !cancelled &&
                    authVersion.current === version
                ) {
                    setUser(currentUser);
                }
            } catch (error) {
                if (
                    !cancelled &&
                    authVersion.current === version
                ) {
                    clearSession(
                        error.status === 401
                            ? "Your session has expired. Please log in again."
                            : "Unable to verify your session. Please log in again.",
                        error.status === 401 ? "warning" : "error"
                    );
                }
            } finally {
                if (
                    !cancelled &&
                    authVersion.current === version
                ) {
                    setLoading(false);
                }
            }
        }

        restoreSession();

        return () => {
            cancelled = true;
        };
    }, [clearSession]);

    // Authenticate a user
    const login = useCallback(async (username, password) => {
        const version = ++authVersion.current;

        setSessionMessage("");
        setSessionMessageType("error");

        const response = await loginRequest(username, password);

        if (authVersion.current !== version) {
            throw new Error(
                "The authentication request was cancelled."
            );
        }

        if (
            typeof response?.accessToken !== "string" ||
            !response.accessToken ||
            !response.user
        ) {
            throw new Error(
                "Invalid authentication response."
            );
        }

        setAccessToken(response.accessToken);
        setUser(response.user);
        setLoading(false);

        return response.user;
    }, []);

    // Refresh the authenticated user's profile
    const refreshUser = useCallback(async () => {
        const version = authVersion.current;
        const token = getAccessToken();

        if (!token) {
            return null;
        }

        const currentUser = await getCurrentUser();

        if (
            authVersion.current !== version ||
            getAccessToken() !== token
        ) {
            return null;
        }

        setUser(currentUser);

        return currentUser;
    }, []);

    // Refresh the current user's profile when returning to the application
    useEffect(() => {
        if (!user?.id) {
            return;
        }

        let refreshing = false;

        async function handleWindowFocus() {
            if (refreshing || !getAccessToken()) {
                return;
            }

            refreshing = true;

            try {
                await refreshUser();
            } catch (error) {
                // Unauthorized requests are handled by apiClient.
                if (error.status !== 401) {
                    console.warn(
                        "Unable to refresh the current user profile.",
                        error.message
                    );
                }
            } finally {
                refreshing = false;
            }
        }

        window.addEventListener("focus", handleWindowFocus);

        return () => {
            window.removeEventListener(
                "focus",
                handleWindowFocus
            );
        };
    }, [user?.id, refreshUser]);

    // End the local authentication session
    const logout = useCallback(
        (message = "", type = "error") => {
            clearSession(message, type);
        },
        [clearSession]
    );

    // Clear session notification
    const clearSessionMessage = useCallback(() => {
        setSessionMessage("");
        setSessionMessageType("error");
    }, []);

    const value = useMemo(
        () => ({
            user,
            loading,
            isAuthenticated: Boolean(user),
            isAdmin: user?.role === "Admin",
            sessionMessage,
            sessionMessageType,
            login,
            logout,
            refreshUser,
            clearSessionMessage,
        }),
        [
            user,
            loading,
            sessionMessage,
            sessionMessageType,
            login,
            logout,
            refreshUser,
            clearSessionMessage,
        ]
    );

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}