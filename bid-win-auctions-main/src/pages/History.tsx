import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Search, Trophy, Clock, DollarSign, Package, Loader2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "react-router-dom";
import { useUserBidHistory } from "@/hooks/useBids";
import { useAuth } from "@/hooks/useAuth";

const History = () => {
  const { user } = useAuth();
  const { history, loading, error } = useUserBidHistory();
  const [filter, setFilter] = useState<"all" | "won" | "lost">("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "won" && item.status === "won") ||
        (filter === "lost" && (item.status === "lost" || item.status === "active"));
      const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [history, filter, searchQuery]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "won":
        return "bg-success/10 text-success";
      case "lost":
        return "bg-destructive/10 text-destructive";
      case "active":
        return "bg-accent/10 text-accent";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const stats = useMemo(() => ({
    totalWon: history.filter((i) => i.status === "won").length,
    totalSpent: history
      .filter((i) => i.status === "won")
      .reduce((acc, i) => acc + i.finalBid, 0),
    totalBids: history.length,
  }), [history]);

  // Not logged in
  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-20 text-center">
          <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-4">Sign In Required</h1>
          <p className="text-muted-foreground mb-8">
            Please sign in to view your auction history.
          </p>
          <Link to="/auth">
            <Button variant="gold">Sign In</Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-2">
            Auction History
          </h1>
          <p className="text-muted-foreground">Track your bidding activity and wins</p>
        </motion.div>

        {/* Stats Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8"
        >
          <div className="bg-card rounded-xl p-6 shadow-card">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-success/10 rounded-lg">
                <Trophy className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Auctions Won</p>
                <p className="text-2xl font-bold">{loading ? "..." : stats.totalWon}</p>
              </div>
            </div>
          </div>
          <div className="bg-card rounded-xl p-6 shadow-card">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-accent/10 rounded-lg">
                <DollarSign className="h-6 w-6 text-accent" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Spent</p>
                <p className="text-2xl font-bold text-gradient-gold">
                  {loading ? "..." : formatCurrency(stats.totalSpent)}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-card rounded-xl p-6 shadow-card">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-primary/10 rounded-lg">
                <Package className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Bids</p>
                <p className="text-2xl font-bold">{loading ? "..." : stats.totalBids}</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="flex flex-col sm:flex-row gap-4 mb-8"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search history..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2">
            <Button
              variant={filter === "all" ? "default" : "secondary"}
              size="sm"
              onClick={() => setFilter("all")}
            >
              All
            </Button>
            <Button
              variant={filter === "won" ? "default" : "secondary"}
              size="sm"
              onClick={() => setFilter("won")}
            >
              Won
            </Button>
            <Button
              variant={filter === "lost" ? "default" : "secondary"}
              size="sm"
              onClick={() => setFilter("lost")}
            >
              Lost
            </Button>
          </div>
        </motion.div>

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-accent mb-4" />
            <p className="text-muted-foreground">Loading your bid history...</p>
          </div>
        )}

        {/* History List */}
        {!loading && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="space-y-4"
          >
            {filteredHistory.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-card rounded-xl p-4 shadow-card hover:shadow-elevated transition-shadow"
              >
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="w-full sm:w-32 h-32 rounded-lg overflow-hidden bg-muted shrink-0">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span
                          className={`inline-block px-2 py-1 rounded-full text-xs font-medium mb-2 ${getStatusColor(
                            item.status
                          )}`}
                        >
                          {item.status === "won" && "🏆 Won"}
                          {item.status === "lost" && "Lost"}
                          {item.status === "active" && "Active"}
                        </span>
                        <h3 className="font-semibold text-lg">{item.title}</h3>
                        <p className="text-sm text-muted-foreground">{item.category}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Final Price</p>
                        <p className="text-xl font-bold text-gradient-gold">
                          {formatCurrency(item.finalBid)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          <span>{formatDate(item.endDate)}</span>
                        </div>
                        <div>
                          Your bid: <span className="font-medium text-foreground">{formatCurrency(item.myBid)}</span>
                        </div>
                      </div>
                      {item.status === "won" && (
                        <Link to={`/payment?auction=${item.auctionId}`}>
                          <Button variant="gold" size="sm">
                            Complete Payment
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}

            {filteredHistory.length === 0 && !loading && (
              <div className="text-center py-16">
                <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground text-lg">
                  {searchQuery || filter !== "all"
                    ? "No auction history found matching your criteria"
                    : "No auction history yet. Start bidding to see your history!"}
                </p>
                {history.length === 0 && (
                  <Link to="/" className="mt-4 inline-block">
                    <Button variant="gold">Browse Auctions</Button>
                  </Link>
                )}
              </div>
            )}
          </motion.div>
        )}
      </div>

      <Footer />
    </div>
  );
};

export default History;
