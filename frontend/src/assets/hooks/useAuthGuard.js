import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";

export const useAuthGuard = () => {
  const { userData } = useSelector((state) => state.user);
  const navigate = useNavigate();
  const location = useLocation();

  const requireAuth = (callback) => {
    if (!userData) {
      const currentPath = location.pathname + location.search;
      navigate(`/signin?redirect=${encodeURIComponent(currentPath)}`);
      return false;
    }
    if (typeof callback === "function") {
      callback();
    }
    return true;
  };

  return { requireAuth, isAuthenticated: !!userData, userData };
};

export default useAuthGuard;
