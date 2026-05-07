import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { motion } from "framer-motion";
import { Gavel, Home, Search, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full text-center"
      >
        {/* Logo */}
        <Link to="/" className="inline-flex items-center gap-2 mb-8">
          <div className="p-2 bg-gradient-gold rounded-lg shadow-gold">
            <Gavel className="h-5 w-5 text-primary" />
          </div>
          <span className="font-display text-xl font-bold text-foreground">
            Bid <span className="text-gradient-gold">&</span> Win
          </span>
        </Link>

        {/* 404 Display */}
        <motion.div
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <h1 className="font-display text-8xl font-bold text-gradient-gold mb-2">404</h1>
          <div className="h-1 w-24 bg-gradient-gold rounded-full mx-auto" />
        </motion.div>

        {/* Message */}
        <h2 className="font-display text-2xl font-bold text-foreground mb-3">
          Page Not Found
        </h2>
        <p className="text-muted-foreground mb-8">
          The page you're looking for doesn't exist or has been moved. 
          Let's get you back to the live auctions!
        </p>

        {/* Attempted Path */}
        <div className="bg-muted rounded-lg p-3 mb-8">
          <p className="text-sm text-muted-foreground">
            Requested path: <code className="font-mono text-foreground">{location.pathname}</code>
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => window.history.back()}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go Back
          </Button>
          <Link to="/" className="flex-1">
            <Button variant="gold" className="w-full">
              <Home className="h-4 w-4 mr-2" />
              Back to Auctions
            </Button>
          </Link>
        </div>

        {/* Search Suggestion */}
        <div className="mt-8 pt-8 border-t border-border">
          <p className="text-sm text-muted-foreground flex items-center justify-center gap-2">
            <Search className="h-4 w-4" />
            Try searching for auctions on the home page
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default NotFound;
