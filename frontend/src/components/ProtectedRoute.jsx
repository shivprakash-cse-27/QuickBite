import React from 'react';
import { useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';

const ProtectedRoute = ({ children }) => {
  const { userData } = useSelector((state) => state.user);
  const location = useLocation();

  if (!userData) {
    const currentPath = location.pathname + location.search;
    return <Navigate to={`/signin?redirect=${encodeURIComponent(currentPath)}`} replace />;
  }

  return children;
};

export default ProtectedRoute;
