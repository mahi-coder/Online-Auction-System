import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Gavel, Mail, Lock, Eye, EyeOff, ArrowRight, Shield, KeyRound, Loader2, Chrome } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

const emailSchema = z.string().trim().email("Please enter a valid email address").max(255, "Email is too long");
const passwordSchema = z.string().min(8, "Password must be at least 8 characters").max(72, "Password is too long");

const Auth = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { signIn, signUp, sendOtp, verifyOtp, signInWithGoogle, user, loading: authLoading } = useAuth();
  const { toast } = useToast();

  const [mode, setMode] = useState<"signin" | "signup" | "otp">(
    searchParams.get("mode") === "signup" ? "signup" : "signin"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [awaitingOtp, setAwaitingOtp] = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    if (user && !authLoading) {
      navigate("/", { replace: true });
    }
  }, [user, authLoading, navigate]);

  // Show loading while checking auth
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-hero flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  // Show loading while redirecting logged-in user
  if (user) {
    return (
      <div className="min-h-screen bg-gradient-hero flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-accent mx-auto mb-4" />
          <p className="text-primary-foreground/70">Redirecting...</p>
        </div>
      </div>
    );
  }

  const validateInputs = () => {
    try {
      emailSchema.parse(email);
      if (mode !== "otp") {
        passwordSchema.parse(password);
      }
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          variant: "destructive",
          title: "Validation Error",
          description: error.errors[0].message,
        });
      }
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateInputs()) return;

    setLoading(true);

    try {
      if (mode === "signup") {
        const { error } = await signUp(email, password);
        if (error) throw error;
        
        toast({
          title: "Account created!",
          description: "Check your email for verification or proceed to MFA.",
        });
        
        // After signup, trigger OTP for MFA
        const { error: otpError } = await sendOtp(email);
        if (!otpError) {
          setAwaitingOtp(true);
          setMode("otp");
        }
      } else if (mode === "signin") {
        const { error } = await signIn(email, password);
        if (error) throw error;
        
        // After successful password auth, trigger OTP for MFA
        toast({
          title: "Password verified!",
          description: "Please enter the verification code sent to your email.",
        });
        
        const { error: otpError } = await sendOtp(email);
        if (!otpError) {
          setAwaitingOtp(true);
          setMode("otp");
        } else {
          // If OTP fails, just complete signin
          navigate("/");
        }
      } else if (mode === "otp") {
        const { error } = await verifyOtp(email, otp);
        if (error) throw error;
        
        toast({
          title: "Verification successful!",
          description: "Welcome to Bid & Win.",
        });
        navigate("/");
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Something went wrong. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-hero flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-center items-center p-12 relative overflow-hidden">
        <motion.div
          className="absolute top-20 right-10 w-64 h-64 bg-accent/10 rounded-full blur-3xl"
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 5, repeat: Infinity }}
        />
        
        <div className="relative z-10 max-w-md text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-center gap-3 mb-8"
          >
            <div className="p-3 bg-gradient-gold rounded-xl shadow-gold">
              <Gavel className="h-8 w-8 text-primary" />
            </div>
            <span className="font-display text-3xl font-bold text-primary-foreground">
              Bid <span className="text-accent">&</span> Win
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="font-display text-4xl font-bold text-primary-foreground mb-4"
          >
            Secure Bidding with MFA
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-primary-foreground/70 mb-8"
          >
            Protected by multi-factor authentication and LKH key management for enterprise-grade security.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex items-center justify-center gap-6"
          >
            <div className="flex items-center gap-2 text-primary-foreground/60">
              <Shield className="h-5 w-5 text-accent" />
              <span className="text-sm">256-bit Encryption</span>
            </div>
            <div className="flex items-center gap-2 text-primary-foreground/60">
              <KeyRound className="h-5 w-5 text-accent" />
              <span className="text-sm">MFA Protected</span>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-card rounded-2xl shadow-elevated p-8"
        >
          <div className="lg:hidden flex items-center justify-center gap-2 mb-8">
            <div className="p-2 bg-gradient-gold rounded-lg shadow-gold">
              <Gavel className="h-5 w-5 text-primary" />
            </div>
            <span className="font-display text-xl font-bold">
              Bid <span className="text-gradient-gold">&</span> Win
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <h2 className="text-2xl font-display font-bold text-foreground mb-2">
                {mode === "signin" && "Welcome Back"}
                {mode === "signup" && "Create Account"}
                {mode === "otp" && "Verify Your Identity"}
              </h2>
              <p className="text-muted-foreground mb-8">
                {mode === "signin" && "Sign in to continue bidding"}
                {mode === "signup" && "Join thousands of bidders today"}
                {mode === "otp" && "Enter the 6-digit code sent to your email"}
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode !== "otp" && (
                  <>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                      <Input
                        type="email"
                        placeholder="Email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="pl-10 h-12"
                        required
                      />
                    </div>

                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pl-10 pr-10 h-12"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </>
                )}

                {mode === "otp" && (
                  <div className="space-y-4">
                    <p className="text-sm text-center text-muted-foreground">
                      Code sent to <span className="font-medium text-foreground">{email}</span>
                    </p>
                    <Input
                      type="text"
                      placeholder="Enter 6-digit code"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      className="h-14 text-center text-2xl tracking-[0.5em] font-mono"
                      maxLength={6}
                      required
                    />
                  </div>
                )}

                <Button
                  type="submit"
                  variant="gold"
                  size="lg"
                  className="w-full"
                  disabled={loading}
                >
                  {loading ? (
                    <span className="animate-pulse">Processing...</span>
                  ) : (
                    <>
                      {mode === "signin" && "Sign In"}
                      {mode === "signup" && "Create Account"}
                      {mode === "otp" && "Verify Code"}
                      <ArrowRight className="h-5 w-5" />
                    </>
                  )}
                </Button>

                {mode !== "otp" && (
                  <>
                    <div className="relative my-6">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-border" />
                      </div>
                      <div className="relative flex justify-center text-sm">
                        <span className="px-2 bg-card text-muted-foreground">Or continue with</span>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      className="w-full"
                      onClick={async () => {
                        setGoogleLoading(true);
                        try {
                          const { error } = await signInWithGoogle();
                          if (error) throw error;
                        } catch (err: any) {
                          toast({
                            variant: "destructive",
                            title: "Error",
                            description: err.message || "Failed to sign in with Google",
                          });
                          setGoogleLoading(false);
                        }
                      }}
                      disabled={googleLoading}
                    >
                      {googleLoading ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <>
                          <Chrome className="h-5 w-5 mr-2" />
                          Google
                        </>
                      )}
                    </Button>
                  </>
                )}
              </form>

              {mode !== "otp" && (
                <p className="mt-6 text-center text-sm text-muted-foreground">
                  {mode === "signin" ? "Don't have an account?" : "Already have an account?"}{" "}
                  <button
                    onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
                    className="text-accent font-medium hover:underline"
                  >
                    {mode === "signin" ? "Sign up" : "Sign in"}
                  </button>
                </p>
              )}

              {mode === "otp" && (
                <button
                  onClick={() => {
                    setMode("signin");
                    setAwaitingOtp(false);
                    setOtp("");
                  }}
                  className="mt-4 w-full text-center text-sm text-muted-foreground hover:text-foreground"
                >
                  ← Back to sign in
                </button>
              )}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
};

export default Auth;
