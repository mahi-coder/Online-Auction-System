import { useAuctions } from "@/hooks/useAuctions";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AuctionCard } from "@/components/AuctionCard";

export default function MyAuctions() {
  const { user } = useAuth();
  const { auctions, loading, error } = useAuctions({ sellerId: user?.id });

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto py-12 px-4">
        <h1 className="text-3xl font-bold mb-6">My Auctions</h1>
        {loading && <p>Loading...</p>}
        {error && <p className="text-red-600">{error.message}</p>}
        {!loading && auctions?.length === 0 && <p>No auctions found.</p>}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {auctions?.map((auction: any) => (
            <AuctionCard key={auction.id} auction={auction} />
          ))}
        </div>
      </div>
      <Footer />
    </div>
  );
}
