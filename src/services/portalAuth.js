import axios from "axios";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000/api";
const LANDING = import.meta.env.VITE_LANDING_URL || "http://localhost:5173";
const STUDENT_PORTAL = import.meta.env.VITE_STUDENT_PORTAL_URL || "http://localhost:5174";
const TRAINER_PORTAL = import.meta.env.VITE_TRAINER_PORTAL_URL || "http://localhost:5175";

export async function validatePortalSession(expectedRole) {
  const url = new URL(window.location.href);
  const queryToken = url.searchParams.get("token");
  if (queryToken) {
    localStorage.setItem("avenqori_token", queryToken);
    url.searchParams.delete("token");
    window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
  }

  const token = localStorage.getItem("avenqori_token");
  if (!token) {
    window.location.replace(`${LANDING}/?logout=1`);
    return null;
  }

  try {
    const response = await axios.get(`${API}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      timeout: 15000,
    });
    const user = response.data?.user;
    const role = user?.role === "tutor" ? "trainer" : user?.role;
    if (!user || role !== expectedRole) {
      if (user) {
        localStorage.setItem("avenqori-user", JSON.stringify(user));
        const destination = role === "trainer" ? TRAINER_PORTAL : STUDENT_PORTAL;
        window.location.replace(`${destination}/?token=${encodeURIComponent(token)}`);
      } else {
        localStorage.removeItem("avenqori_token");
        localStorage.removeItem("avenqori-user");
        window.location.replace(`${LANDING}/?logout=1`);
      }
      return null;
    }
    localStorage.setItem("avenqori-user", JSON.stringify(user));
    return user;
  } catch (error) {
    localStorage.removeItem("avenqori_token");
    localStorage.removeItem("avenqori-user");
    window.location.replace(`${LANDING}/login?logout=1`);
    return null;
  }
}

export function logoutPortal() {
  localStorage.removeItem("avenqori_token");
  localStorage.removeItem("avenqori-user");
  window.location.replace(`${LANDING}/?logout=1`);
}
