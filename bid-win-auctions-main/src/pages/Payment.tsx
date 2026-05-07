import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { CreditCard, Lock, CheckCircle, AlertCircle, ArrowLeft, Shield, Loader2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useAuction } from "@/hooks/useAuctions";
import { supabase } from "@/integrations/supabase/client";
import { lkhSecurity } from "@/lib/lkh-security";

const Payment = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const auctionId = searchParams.get("auction");
  
  const { auction, loading: auctionLoading } = useAuction(auctionId || undefined);
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentComplete, setPaymentComplete] = useState(false);
  const [transactionId, setTransactionId] = useState("");
  
  const [formData, setFormData] = useState({
    cardNumber: "",
    cardHolder: "",
    expiry: "",
    cvv: "",
  });

  // Calculate order details based on auction
  const orderDetails = auction ? {
    itemTitle: auction.title,
    imageUrl: auction.imageUrl,
    winningBid: auction.currentBid,
    buyersPremium: Math.round(auction.currentBid * 0.1),
    shipping: 150,
    total: Math.round(auction.currentBid * 1.1) + 150,
  } : null;

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || "";
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    return parts.length ? parts.join(" ") : v;
  };

  const formatExpiry = (value: string) => {
    const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
    if (v.length >= 2) {
      return v.substring(0, 2) + "/" + v.substring(2, 4);
    }
    return v;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user || !orderDetails || !auctionId) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Missing required information. Please try again.",
      });
      return;
    }

    setIsProcessing(true);

    try {
      // Generate secure transaction token using LKH security
      const sessionToken = await lkhSecurity.generateSessionToken(user.id);
      const txnId = `TXN-${Date.now()}-${sessionToken.slice(0, 8).toUpperCase()}`;
      
      console.log("Processing secure payment with LKH protection:", {
        transactionId: txnId,
        securityToken: sessionToken.slice(0, 16) + "...",
      });

      // Simulate payment processing delay
      await new Promise((resolve) => setTimeout(resolve, 2500));

      // Record payment in database
      const { error: paymentError } = await supabase
        .from("payments")
        .insert({
          user_id: user.id,
          auction_id: auctionId,
          amount: orderDetails.total,
          status: "completed",
          transaction_id: txnId,
        });

      if (paymentError) throw paymentError;

      setTransactionId(txnId);
      setIsProcessing(false);
      setPaymentComplete(true);

      toast({
        title: "Payment Successful!",
        description: "Your payment has been processed securely.",
      });
    } catch (err: any) {
      setIsProcessing(false);
      toast({
        variant: "destructive",
        title: "Payment Failed",
        description: err.message || "Failed to process payment. Please try again.",
      });
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Not logged in
  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-20 text-center">
          <CreditCard className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-4">Sign In Required</h1>
          <p className="text-muted-foreground mb-8">
            Please sign in to complete your payment.
          </p>
          <Link to="/auth">
            <Button variant="gold">Sign In</Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  // No auction specified
  if (!auctionId) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-20 text-center">
          <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-4">No Auction Selected</h1>
          <p className="text-muted-foreground mb-8">
            Please select an auction to complete payment.
          </p>
          <Link to="/history">
            <Button variant="gold">View Won Auctions</Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  // Loading auction
  if (auctionLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center py-32">
          <Loader2 className="h-8 w-8 animate-spin text-accent" />
        </div>
        <Footer />
      </div>
    );
  }

  if (paymentComplete && orderDetails) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-20">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-lg mx-auto text-center"
          >
            <div className="w-20 h-20 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="h-10 w-10 text-success" />
            </div>
            <h1 className="font-display text-3xl font-bold text-foreground mb-4">
              Payment Successful!
            </h1>
            <p className="text-muted-foreground mb-8">
              Congratulations! Your payment has been processed securely. You will receive a confirmation email shortly with shipping details.
            </p>
            <div className="bg-card rounded-2xl p-6 shadow-card mb-8 text-left">
              <h3 className="font-semibold mb-4">Order Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Item</span>
                  <span>{orderDetails.itemTitle}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Amount Paid</span>
                  <span className="font-bold text-gradient-gold">
                    {formatCurrency(orderDetails.total)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Transaction ID</span>
                  <span className="font-mono">{transactionId}</span>
                </div>
              </div>
            </div>
            <div className="flex gap-4">
              <Link to="/" className="flex-1">
                <Button variant="outline" className="w-full">
                  Back to Auctions
                </Button>
              </Link>
              <Link to="/history" className="flex-1">
                <Button variant="gold" className="w-full">
                  View History
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!orderDetails) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-20 text-center">
          <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-4">Auction Not Found</h1>
          <p className="text-muted-foreground mb-8">
            The auction you're trying to pay for doesn't exist.
          </p>
          <Link to="/history">
            <Button variant="gold">View Won Auctions</Button>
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
        <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Back to Auctions
        </Link>

        <div className="grid lg:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {/* Payment Form */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <div className="bg-card rounded-2xl p-8 shadow-elevated">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-gradient-gold rounded-lg">
                  <CreditCard className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-bold">Secure Payment</h2>
                  <p className="text-sm text-muted-foreground">Complete your purchase</p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Card Number</label>
                  <div className="relative">
                    <Input
                      placeholder="4242 4242 4242 4242"
                      value={formData.cardNumber}
                      onChange={(e) =>
                        setFormData({ ...formData, cardNumber: formatCardNumber(e.target.value) })
                      }
                      maxLength={19}
                      className="h-12"
                      required
                    />
                    <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Cardholder Name</label>
                  <Input
                    placeholder="John Doe"
                    value={formData.cardHolder}
                    onChange={(e) => setFormData({ ...formData, cardHolder: e.target.value })}
                    className="h-12"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Expiry Date</label>
                    <Input
                      placeholder="MM/YY"
                      value={formData.expiry}
                      onChange={(e) =>
                        setFormData({ ...formData, expiry: formatExpiry(e.target.value) })
                      }
                      maxLength={5}
                      className="h-12"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">CVV</label>
                    <Input
                      type="password"
                      placeholder="•••"
                      value={formData.cvv}
                      onChange={(e) =>
                        setFormData({ ...formData, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) })
                      }
                      maxLength={4}
                      className="h-12"
                      required
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 p-3 bg-muted rounded-lg text-sm">
                  <Shield className="h-4 w-4 text-success" />
                  <span className="text-muted-foreground">
                    Your payment is secured with LKH encryption and 256-bit SSL
                  </span>
                </div>

                <Button
                  type="submit"
                  variant="gold"
                  size="lg"
                  className="w-full"
                  disabled={isProcessing}
                >
                  {isProcessing ? (
                    <span className="flex items-center gap-2">
                      <span className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
                      Processing...
                    </span>
                  ) : (
                    `Pay ${formatCurrency(orderDetails.total)}`
                  )}
                </Button>
              </form>

              <div className="mt-6 flex items-center justify-center gap-4 text-xs text-muted-foreground">
                <span>Accepted Cards:</span>
                <div className="flex gap-2">
                  {["Visa", "MC", "Amex"].map((card) => (
                    <span key={card} className="px-2 py-1 bg-muted rounded font-medium">
                      {card}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Order Summary */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <div className="bg-card rounded-2xl p-8 shadow-card sticky top-24">
              <h3 className="font-display text-xl font-bold mb-6">Order Summary</h3>
              
              <div className="flex gap-4 pb-6 border-b border-border">
                <div className="w-24 h-24 rounded-lg overflow-hidden bg-muted">
                  <img
                    src={orderDetails.imageUrl}
                    alt={orderDetails.itemTitle}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <h4 className="font-semibold">{orderDetails.itemTitle}</h4>
                  <p className="text-sm text-muted-foreground">Auction Winner</p>
                  <p className="text-sm font-medium text-success mt-1">✓ Payment Protected</p>
                </div>
              </div>

              <div className="space-y-3 py-6 border-b border-border">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Winning Bid</span>
                  <span>{formatCurrency(orderDetails.winningBid)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Buyer's Premium (10%)</span>
                  <span>{formatCurrency(orderDetails.buyersPremium)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Shipping & Handling</span>
                  <span>{formatCurrency(orderDetails.shipping)}</span>
                </div>
              </div>

              <div className="flex justify-between pt-6">
                <span className="font-semibold text-lg">Total</span>
                <span className="font-bold text-2xl text-gradient-gold">
                  {formatCurrency(orderDetails.total)}
                </span>
              </div>

              <div className="mt-6 p-4 bg-accent/10 rounded-lg">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-accent shrink-0 mt-0.5" />
                  <p className="text-sm text-muted-foreground">
                    This is a demo payment page. No real transactions will be processed.
                    Use test card number <span className="font-mono">4242 4242 4242 4242</span>.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Payment;
