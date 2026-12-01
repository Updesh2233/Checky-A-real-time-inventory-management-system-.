const API_URL =
    import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV ? "http://localhost:5000/api" : `${window.location.origin}/api`);

export { API_URL };
