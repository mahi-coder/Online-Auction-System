import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, DollarSign, Gavel, Trophy, BarChart3, PieChart, Loader2, Package, Download } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart as RechartsPieChart, Pie, Cell, BarChart, Bar, Legend } from "recharts";
import { useUserAnalytics } from "@/hooks/useBids";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const Analytics = () => {
  const { user } = useAuth();
  const { analytics, loading } = useUserAnalytics();

  const formatCurrency = (value: number) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    }
    if (value >= 1000) {
      return `$${(value / 1000).toFixed(0)}K`;
    }
    return `$${value}`;
  };

  const exportToCSV = () => {
    // Prepare CSV content
    const headers = [
      "Analytics Summary",
      "Export Date",
      new Date().toLocaleString(),
      "",
      "Key Metrics",
      "Metric,Value",
      `Total Bids Placed,${analytics.totalBids}`,
      `Auctions Won,${analytics.auctionsWon}`,
      `Total Spending,$${analytics.totalSpending.toFixed(2)}`,
      `Win Rate,${analytics.winRate.toFixed(2)}%`,
      "",
      "Monthly Bidding Data",
      "Month,Bids,Wins,Spending",
      ...analytics.biddingData.map(d => `${d.month},${d.bids},${d.wins},$${d.spending}`),
      "",
      "Category Distribution",
      "Category,Percentage",
      ...analytics.categoryData.map(c => `${c.name},${c.value}%`),
    ];

    const csvContent = headers.join("\n");
    
    // Create blob and download
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    
    link.setAttribute("href", url);
    link.setAttribute("download", `auction-analytics-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = "hidden";
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const stats = [
    {
      label: "Total Bids Placed",
      value: loading ? "..." : analytics.totalBids.toString(),
      change: "+12%",
      trend: "up",
      icon: Gavel,
    },
    {
      label: "Auctions Won",
      value: loading ? "..." : analytics.auctionsWon.toString(),
      change: "+8%",
      trend: "up",
      icon: Trophy,
    },
    {
      label: "Total Spending",
      value: loading ? "..." : formatCurrency(analytics.totalSpending),
      change: "+23%",
      trend: "up",
      icon: DollarSign,
    },
    {
      label: "Win Rate",
      value: loading ? "..." : `${analytics.winRate.toFixed(1)}%`,
      change: analytics.winRate > 20 ? "+5%" : "-2%",
      trend: analytics.winRate > 20 ? "up" : "down",
      icon: TrendingUp,
    },
  ];

  // Not logged in
  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-20 text-center">
          <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-4">Sign In Required</h1>
          <p className="text-muted-foreground mb-8">
            Please sign in to view your analytics.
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
          className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <div>
            <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-2">
              Analytics Dashboard
            </h1>
            <p className="text-muted-foreground">Track your bidding performance and insights</p>
          </div>
          {!loading && !user ? null : (
            <Button 
              variant="outline" 
              onClick={exportToCSV}
              disabled={loading || analytics.totalBids === 0}
              className="flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
              Export to CSV
            </Button>
          )}
        </motion.div>

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-accent mb-4" />
            <p className="text-muted-foreground">Loading your analytics...</p>
          </div>
        )}

        {!loading && (
          <>
            {/* Stats Cards */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
            >
              {stats.map((stat, index) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-card rounded-xl p-6 shadow-card"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">{stat.label}</p>
                      <p className="text-2xl font-bold">{stat.value}</p>
                    </div>
                    <div className={`p-2 rounded-lg ${stat.trend === "up" ? "bg-success/10" : "bg-destructive/10"}`}>
                      <stat.icon className={`h-5 w-5 ${stat.trend === "up" ? "text-success" : "text-destructive"}`} />
                    </div>
                  </div>
                  <div className="flex items-center gap-1 mt-2">
                    {stat.trend === "up" ? (
                      <TrendingUp className="h-4 w-4 text-success" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-destructive" />
                    )}
                    <span className={`text-sm font-medium ${stat.trend === "up" ? "text-success" : "text-destructive"}`}>
                      {stat.change}
                    </span>
                    <span className="text-sm text-muted-foreground">vs last month</span>
                  </div>
                </motion.div>
              ))}
            </motion.div>

            {/* Charts */}
            <div className="grid lg:grid-cols-2 gap-8 mb-8">
              {/* Spending Over Time */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-card rounded-xl p-6 shadow-card"
              >
                <div className="flex items-center gap-2 mb-6">
                  <BarChart3 className="h-5 w-5 text-accent" />
                  <h3 className="font-semibold text-lg">Spending Over Time</h3>
                </div>
                <div className="h-80">
                  {analytics.biddingData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analytics.biddingData}>
                        <defs>
                          <linearGradient id="colorSpending" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(45, 93%, 47%)" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="hsl(45, 93%, 47%)" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                        <XAxis dataKey="month" className="text-muted-foreground" />
                        <YAxis tickFormatter={formatCurrency} className="text-muted-foreground" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "8px",
                          }}
                          formatter={(value: number) => [formatCurrency(value), "Spending"]}
                        />
                        <Area
                          type="monotone"
                          dataKey="spending"
                          stroke="hsl(45, 93%, 47%)"
                          strokeWidth={2}
                          fillOpacity={1}
                          fill="url(#colorSpending)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground">
                      No spending data yet
                    </div>
                  )}
                </div>
              </motion.div>

              {/* Category Distribution */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-card rounded-xl p-6 shadow-card"
              >
                <div className="flex items-center gap-2 mb-6">
                  <PieChart className="h-5 w-5 text-accent" />
                  <h3 className="font-semibold text-lg">Bids by Category</h3>
                </div>
                <div className="h-80">
                  {analytics.categoryData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPieChart>
                        <Pie
                          data={analytics.categoryData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {analytics.categoryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "8px",
                          }}
                          formatter={(value: number) => [`${value}%`, "Share"]}
                        />
                        <Legend />
                      </RechartsPieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground">
                      No category data yet
                    </div>
                  )}
                </div>
              </motion.div>
            </div>

            {/* Bids vs Wins */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-card rounded-xl p-6 shadow-card"
            >
              <div className="flex items-center gap-2 mb-6">
                <Trophy className="h-5 w-5 text-accent" />
                <h3 className="font-semibold text-lg">Bids vs Wins</h3>
              </div>
              <div className="h-80">
                {analytics.biddingData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.biddingData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis dataKey="month" className="text-muted-foreground" />
                      <YAxis className="text-muted-foreground" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                        }}
                      />
                      <Legend />
                      <Bar dataKey="bids" fill="hsl(222, 47%, 25%)" name="Total Bids" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="wins" fill="hsl(45, 93%, 47%)" name="Wins" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    No bidding data yet. Start bidding to see your stats!
                  </div>
                )}
              </div>
            </motion.div>

            {/* Empty State Call to Action */}
            {analytics.totalBids === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="text-center py-8"
              >
                <p className="text-muted-foreground mb-4">
                  Start bidding on auctions to see your analytics here!
                </p>
                <Link to="/">
                  <Button variant="gold">Browse Auctions</Button>
                </Link>
              </motion.div>
            )}
          </>
        )}
      </div>

      <Footer />
    </div>
  );
};

export default Analytics;
