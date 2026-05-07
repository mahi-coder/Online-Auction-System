import { motion } from "framer-motion";
import { ArrowRight, Shield, Zap, Trophy } from "lucide-react";
import { Button } from "./ui/button";
import { Link } from "react-router-dom";
import { usePlatformStats } from "@/hooks/useAuctions";

export const HeroSection = () => {
  const { stats, loading } = usePlatformStats();

  const displayStats = [
    { 
      label: "Active Auctions", 
      value: loading ? "..." : stats.activeAuctions > 0 ? `${stats.activeAuctions}+` : "0" 
    },
    { 
      label: "Registered Bidders", 
      value: loading ? "..." : stats.totalBidders > 0 ? `${stats.totalBidders}+` : "0" 
    },
    { 
      label: "Total Sales", 
      value: loading ? "..." : stats.totalSales > 0 
        ? `$${(stats.totalSales / 1000000).toFixed(1)}M+` 
        : "$0" 
    },
  ];

  const features = [
    { icon: Shield, label: "Secure Bidding" },
    { icon: Zap, label: "Real-time Updates" },
    { icon: Trophy, label: "Instant Winners" },
  ];

  return (
    <section className="relative overflow-hidden bg-gradient-hero py-20 lg:py-32">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
          backgroundSize: "40px 40px"
        }} />
      </div>

      {/* Floating Elements */}
      <motion.div
        className="absolute top-20 right-10 w-64 h-64 bg-accent/10 rounded-full blur-3xl"
        animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
        transition={{ duration: 5, repeat: Infinity }}
      />
      <motion.div
        className="absolute bottom-10 left-10 w-48 h-48 bg-accent/5 rounded-full blur-3xl"
        animate={{ scale: [1.2, 1, 1.2], opacity: [0.2, 0.4, 0.2] }}
        transition={{ duration: 4, repeat: Infinity }}
      />

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 bg-accent/10 border border-accent/20 rounded-full px-4 py-2 mb-8"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-accent"></span>
            </span>
            <span className="text-accent text-sm font-medium">Live Auctions Happening Now</span>
          </motion.div>

          {/* Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="font-display text-4xl md:text-6xl lg:text-7xl font-bold text-primary-foreground mb-6 leading-tight"
          >
            Win Exclusive Items at{" "}
            <span className="text-gradient-gold">Unbeatable Prices</span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-lg md:text-xl text-primary-foreground/70 mb-8 max-w-2xl mx-auto"
          >
            Join thousands of bidders in real-time auctions. Secure bidding with LKH key management, 
            MFA authentication, and automatic winner declaration.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12"
          >
            <Link to="/auth?mode=signup">
              <Button variant="hero" size="xl" className="group">
                Start Bidding Now
                <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
            <a href="#live-auctions">
              <Button 
                variant="outline" 
                size="xl" 
                className="border-primary-foreground/20 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
              >
                View Live Auctions
              </Button>
            </a>
          </motion.div>

          {/* Features */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="flex flex-wrap items-center justify-center gap-6 mb-16"
          >
            {features.map((feature, i) => (
              <div key={i} className="flex items-center gap-2 text-primary-foreground/60">
                <feature.icon className="h-5 w-5 text-accent" />
                <span className="text-sm font-medium">{feature.label}</span>
              </div>
            ))}
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="grid grid-cols-3 gap-8 max-w-lg mx-auto"
          >
            {displayStats.map((stat, i) => (
              <div key={i} className="text-center">
                <p className="text-2xl md:text-3xl font-bold text-gradient-gold">{stat.value}</p>
                <p className="text-xs md:text-sm text-primary-foreground/50 mt-1">{stat.label}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
};
