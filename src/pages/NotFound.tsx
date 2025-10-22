import { useLocation } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-evening-navy via-background to-fairway-green/20">
      <div className="text-center">
        <h1 className="mb-4 text-4xl font-bold elegant-text">404</h1>
        <p className="mb-4 text-xl text-vintage-green-dark">Oops! Page not found</p>
        <a href="/" className="text-clubhouse-gold underline hover:text-vintage-green">
          Return to Home
        </a>
      </div>
    </div>
  );
};

export default NotFound;
