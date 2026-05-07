import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Card, CardHeader, CardTitle, CardContent, CardFooter, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export default function UserProfile() {
    const [showPassword, setShowPassword] = useState(false);
  const { user, loading: authLoading } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (user) {
      setName(user.user_metadata?.name || "");
      setEmail(user.email || "");
      setPhone(user.user_metadata?.phone || "");
      setAddress(user.user_metadata?.address || "");
      setCity(user.user_metadata?.city || "");
      setState(user.user_metadata?.state || "");
      setPincode(user.user_metadata?.pincode || "");
    }
  }, [user]);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      // Prepare metadata with all fields
      const metadata = {
        name: name || null,
        phone: phone || null,
        address: address || null,
        city: city || null,
        state: state || null,
        pincode: pincode || null,
      };

      // Update all metadata fields together
      const { error: metadataError } = await supabase.auth.updateUser({
        data: metadata,
      });
      if (metadataError) throw metadataError;

      // Update email if changed
      if (email !== user.email) {
        const { error: emailError } = await supabase.auth.updateUser({
          email,
        });
        if (emailError) throw emailError;
      }

      // Update password if provided
      if (password) {
        const { error: passwordError } = await supabase.auth.updateUser({ password });
        if (passwordError) throw passwordError;
      }

      setMessage("Profile updated successfully!");
      setPassword("");
    } catch (err: any) {
      console.error("Profile update error:", err);
      setMessage(err.message || "Update failed.");
    } finally {
      setLoading(false);
    }
  }

  if (!user) {
    if (authLoading) {
      return (
        <div className="min-h-screen bg-background">
          <Navbar />
          <div className="flex items-center justify-center py-32">
            <p>Loading profile...</p>
          </div>
          <Footer />
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center py-32">
          <p>Please log in to view your profile.</p>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="py-16 lg:py-24"
      >
        <div className="container mx-auto px-4 flex flex-col items-center">
          <Card className="w-full max-w-lg mx-auto">
            <CardHeader>
              <CardTitle className="font-display text-3xl md:text-4xl font-bold text-foreground">User Profile</CardTitle>
              <CardDescription>View and update your account details below.</CardDescription>
            </CardHeader>
            <form onSubmit={handleUpdate}>
              <CardContent className="space-y-6">
                <div className="flex justify-end">
                  <a href="/MyAuctions">
                    <Button type="button" variant="secondary">My Auctions</Button>
                  </a>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" value={name} onChange={e => setName(e.target.value)} disabled={loading} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" value={email} onChange={e => setEmail(e.target.value)} disabled={loading} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input id="phone" type="tel" value={phone} onChange={e => setPhone(e.target.value)} disabled={loading} placeholder="+1 (555) 000-0000" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Input id="address" value={address} onChange={e => setAddress(e.target.value)} disabled={loading} placeholder="Street address" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <Input id="city" value={city} onChange={e => setCity(e.target.value)} disabled={loading} placeholder="City" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="state">State</Label>
                    <Input id="state" value={state} onChange={e => setState(e.target.value)} disabled={loading} placeholder="State" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pincode">PIN Code</Label>
                  <Input id="pincode" value={pincode} onChange={e => setPincode(e.target.value)} disabled={loading} placeholder="12345" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="user-id">User ID</Label>
                  <Input id="user-id" value={user?.id || ""} disabled readOnly />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="created-at">Joined</Label>
                  <Input id="created-at" value={user?.created_at ? new Date(user.created_at).toLocaleString() : ""} disabled readOnly />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Change Password</Label>
                  <Button type="button" variant="outline" size="sm" onClick={() => setShowPassword((v) => !v)}>
                    {showPassword ? "Cancel" : "Update Password"}
                  </Button>
                  {showPassword && (
                    <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} disabled={loading} placeholder="Enter new password" />
                  )}
                </div>
                {message && (
                  <div className={`text-sm ${message.includes("success") ? "text-green-600" : "text-red-600"}`}>{message}</div>
                )}
              </CardContent>
              <CardFooter>
                <Button type="submit" disabled={loading} className="w-full">Update Profile</Button>
              </CardFooter>
            </form>
          </Card>
        </div>
      </motion.section>
      <Footer />
    </div>
  );
}
