import { useState, useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import { Search, TrendingUp, Clock, Flame, ArrowUpDown, Zap } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { HeroSection } from "@/components/HeroSection";
import { AuctionCard } from "@/components/AuctionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useLiveAuctions, useCategories, useUpcomingAuctions } from "@/hooks/useAuctions";
import { useEndedAuctions } from "@/hooks/useEndedAuctions";
import { AuctionGridSkeleton } from "@/components/AuctionCardSkeleton";
import { NoAuctionsFound } from "@/components/EmptyState";

const Index = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortBy, setSortBy] = useState<"ending" | "trending" | "price">("ending");
  
  const { auctions, loading: auctionsLoading } = useLiveAuctions();
  const { auctions: upcomingAuctions, loading: upcomingLoading } = useUpcomingAuctions();
  const { categories, loading: categoriesLoading } = useCategories();
  const { auctions: endedAuctions, loading: endedLoading } = useEndedAuctions();

  const categoryNames = useMemo(() => {
    return ["All", ...categories.map(c => c.name)];
  }, [categories]);

  const hasFilters = searchQuery.length > 0 || selectedCategory !== "All";

  const clearFilters = useCallback(() => {
    setSearchQuery("");
    setSelectedCategory("All");
  }, []);

  const filteredAuctions = useMemo(() => {
    return auctions.filter((auction) => {
      const matchesSearch = auction.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === "All" || auction.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [auctions, searchQuery, selectedCategory]);

  const sortedAuctions = useMemo(() => {
    return [...filteredAuctions].sort((a, b) => {
      switch (sortBy) {
        case "ending":
          return a.endTime.getTime() - b.endTime.getTime();
        case "trending":
          return b.bidCount - a.bidCount;
        case "price":
          return b.currentBid - a.currentBid;
        default:
          return 0;
      }
    });
  }, [filteredAuctions, sortBy]);

  const auctionCards = sortedAuctions.map((auction) => ({
    id: auction.id,
    title: auction.title,
    description: auction.description || "",
    imageUrl: auction.imageUrl,
    currentBid: auction.currentBid,
    startingBid: auction.startingBid,
    bidCount: auction.bidCount,
    endTime: auction.endTime,
    isLive: auction.isLive,
    category: auction.category,
    watchCount: auction.watchCount,
  }));

  const filteredUpcomingAuctions = useMemo(() => {
    return upcomingAuctions.filter((auction) => {
      const matchesSearch = auction.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === "All" || auction.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [upcomingAuctions, searchQuery, selectedCategory]);

  const upcomingAuctionCards = filteredUpcomingAuctions.map((auction) => ({
    id: auction.id,
    title: auction.title,
    description: auction.description || "",
    imageUrl: auction.imageUrl,
    currentBid: auction.currentBid,
    startingBid: auction.startingBid,
    bidCount: auction.bidCount,
    endTime: auction.endTime,
    isLive: auction.isLive,
    category: auction.category,
    watchCount: auction.watchCount,
  }));

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <HeroSection />

      {/* Upcoming Auctions Section */}
      {filteredUpcomingAuctions.length > 0 && (
        <section className="py-16 lg:py-24 bg-blue-50 dark:bg-slate-900/50">
          <div className="container mx-auto px-4">
            {/* Section Header */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12"
            >
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Zap className="h-6 w-6 text-blue-500" />
                  <span className="text-sm font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                    Coming Soon
                  </span>
                </div>
                <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground">
                  Upcoming Auctions
                </h2>
                <p className="text-muted-foreground mt-2">
                  {upcomingLoading
                    ? "Loading..."
                    : `${filteredUpcomingAuctions.length} auction${filteredUpcomingAuctions.length === 1 ? "" : "s"} coming soon`}
                </p>
              </div>
            </motion.div>

            {/* Loading State with Skeleton */}
            {upcomingLoading && <AuctionGridSkeleton count={3} />}

            {/* Upcoming Auction Grid */}
            {!upcomingLoading && upcomingAuctionCards.length > 0 && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {upcomingAuctionCards.map((auction, index) => (
                  <AuctionCard key={auction.id} auction={auction} index={index} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Live Auctions Section */}
      <section id="live-auctions" className="py-16 lg:py-24">
        <div className="container mx-auto px-4">
          {/* Section Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12"
          >
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Flame className="h-6 w-6 text-destructive" />
                <span className="text-sm font-semibold text-destructive uppercase tracking-wider">
                  Live Now
                </span>
              </div>
              <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground">
                Active Auctions
              </h2>
              <p className="text-muted-foreground mt-2">
                {auctionsLoading
                  ? "Loading..."
                  : `${sortedAuctions.length} auction${sortedAuctions.length === 1 ? "" : "s"} happening right now`}
              </p>
            </div>

            {/* Search & Filter */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  placeholder="Search auctions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-full sm:w-64"
                />
              </div>
            </div>
          </motion.div>

          {/* Categories */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex flex-wrap gap-2 mb-8"
          >
            {categoriesLoading ? (
              <div className="flex gap-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-8 w-20" />
                ))}
              </div>
            ) : (
              categoryNames.map((category) => (
                <Button
                  key={category}
                  variant={selectedCategory === category ? "gold" : "secondary"}
                  size="sm"
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                </Button>
              ))
            )}
          </motion.div>

          {/* Sort Options */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex items-center gap-4 mb-8"
          >
            <span className="text-sm text-muted-foreground">Sort by:</span>
            <div className="flex gap-2">
              <Button
                variant={sortBy === "ending" ? "default" : "ghost"}
                size="sm"
                onClick={() => setSortBy("ending")}
              >
                <Clock className="h-4 w-4 mr-1" />
                Ending Soon
              </Button>
              <Button
                variant={sortBy === "trending" ? "default" : "ghost"}
                size="sm"
                onClick={() => setSortBy("trending")}
              >
                <TrendingUp className="h-4 w-4 mr-1" />
                Most Bids
              </Button>
              <Button
                variant={sortBy === "price" ? "default" : "ghost"}
                size="sm"
                onClick={() => setSortBy("price")}
              >
                <ArrowUpDown className="h-4 w-4 mr-1" />
                Highest Price
              </Button>
            </div>
          </motion.div>

          {/* Loading State with Skeleton */}
          {auctionsLoading && <AuctionGridSkeleton count={6} />}

          {/* Auction Grid */}
          {!auctionsLoading && auctionCards.length > 0 && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {auctionCards.map((auction, index) => (
                <AuctionCard key={auction.id} auction={auction} index={index} />
              ))}
            </div>
          )}

          {/* Empty State */}
          {!auctionsLoading && sortedAuctions.length === 0 && (
            <NoAuctionsFound hasFilters={hasFilters} />
          )}
          
          {/* Clear filters button when no results with filters */}
          {!auctionsLoading && sortedAuctions.length === 0 && hasFilters && (
            <div className="text-center mt-4">
              <Button variant="outline" onClick={clearFilters}>
                Clear All Filters
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Ended Auctions Section */}
      <section className="py-16 lg:py-24 bg-gray-50 dark:bg-slate-800/50">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12"
          >
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Clock className="h-6 w-6 text-muted-foreground" />
                <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                  Ended Auctions
                </span>
              </div>
              <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground">
                Ended Auctions
              </h2>
              <p className="text-muted-foreground mt-2">
                {endedLoading
                  ? "Loading..."
                  : `${endedAuctions.length} auction${endedAuctions.length === 1 ? "" : "s"} ended recently`}
              </p>
            </div>
          </motion.div>

          {/* Loading State with Skeleton */}
          {endedLoading && <AuctionGridSkeleton count={3} />}

          {/* Ended Auction Grid */}
          {!endedLoading && endedAuctions.length > 0 && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {endedAuctions.map((auction: any, index: number) => (
                <AuctionCard key={auction.id} auction={auction} index={index} />
              ))}
            </div>
          )}

          {/* Empty State */}
          {!endedLoading && endedAuctions.length === 0 && (
            <NoAuctionsFound hasFilters={false} />
          )}
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-muted/50">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
              Why Choose Bid & Win?
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Enterprise-grade security and real-time bidding technology
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                title: "MFA Security",
                description: "Multi-factor authentication protects every transaction with email OTP verification.",
                icon: "🔐",
              },
              {
                title: "LKH Key Management",
                description: "Forward and backward secrecy with one-way hashing for maximum security.",
                icon: "🔑",
              },
              {
                title: "Real-time Bidding",
                description: "Instant bid updates and notifications powered by realtime subscriptions.",
                icon: "⚡",
              },
            ].map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="bg-card rounded-2xl p-8 shadow-card text-center"
              >
                <div className="text-5xl mb-4">{feature.icon}</div>
                <h3 className="font-display text-xl font-bold text-foreground mb-2">
                  {feature.title}
                </h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Index;
