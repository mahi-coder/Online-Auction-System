import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Upload, Clock, DollarSign, Package, Eye } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { useCategories } from "@/hooks/useAuctions";
import { useCreateAuction } from "@/hooks/useCreateAuction";
import { toast } from "@/hooks/use-toast";

const CreateAuction = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { categories } = useCategories();
  const { createAuction, loading: createLoading, error: createError } = useCreateAuction();

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    imageFile: null as File | null,
    categoryId: "",
    startingBid: "",
    durationHours: "24",
    bidIncrement: "10",
    isUpcoming: false,
  });

  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      toast({
        title: "Authentication Required",
        description: "You must be logged in to create an auction.",
        variant: "destructive",
      });
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = "Auction title is required";
    } else if (formData.title.length < 5) {
      newErrors.title = "Title must be at least 5 characters";
    }

    if (!formData.categoryId) {
      newErrors.categoryId = "Category is required";
    }

    if (!formData.startingBid) {
      newErrors.startingBid = "Starting bid is required";
    } else if (isNaN(Number(formData.startingBid)) || Number(formData.startingBid) < 0) {
      newErrors.startingBid = "Starting bid must be a valid number";
    }

    // Duration is only required if NOT an upcoming auction
    if (!formData.isUpcoming) {
      if (!formData.durationHours) {
        newErrors.durationHours = "Duration is required";
      } else if (isNaN(Number(formData.durationHours)) || Number(formData.durationHours) <= 0) {
        newErrors.durationHours = "Duration must be greater than 0";
      }
    }

    // Validate image file only if provided
    if (formData.imageFile) {
      if (!formData.imageFile.type.startsWith("image/")) {
        newErrors.imageFile = "Please select a valid image file";
      } else if (formData.imageFile.size > 5 * 1024 * 1024) {
        newErrors.imageFile = "Image file must be less than 5MB";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);

    if (!validateForm()) {
      toast({
        title: "Validation Error",
        description: "Please fix the errors in the form",
        variant: "destructive",
      });
      return;
    }

    try {
      let endTime = new Date();
      
      if (formData.isUpcoming) {
        // For upcoming auctions, set end time to 30 days from now (will be updated when made live)
        endTime.setDate(endTime.getDate() + 30);
      } else {
        // For regular auctions, set end time based on duration
        endTime.setHours(endTime.getHours() + Number(formData.durationHours));
      }

      const newAuction = await createAuction({
        title: formData.title,
        description: formData.description,
        imageFile: formData.imageFile || undefined,
        categoryId: formData.categoryId,
        startingBid: Number(formData.startingBid),
        endTime,
        bidIncrement: Number(formData.bidIncrement),
        isUpcoming: formData.isUpcoming,
      });

      toast({
        title: "Success",
        description: "Your auction has been created successfully!",
      });

      // Redirect to auction detail page
      navigate(`/auction/${newAuction.id}`);
    } catch (err) {
      const error = err as Error;
      toast({
        title: "Error",
        description: error.message || "Failed to create auction",
        variant: "destructive",
      });
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData((prev) => ({
        ...prev,
        imageFile: file,
      }));
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);

      // Clear error
      if (errors.imageFile) {
        setErrors((prev) => ({
          ...prev,
          imageFile: "",
        }));
      }
    }
  };

  const handleSelectChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      categoryId: value,
    }));
    if (errors.categoryId) {
      setErrors((prev) => ({
        ...prev,
        categoryId: "",
      }));
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-12 flex items-center justify-center">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <section className="py-12 lg:py-20">
        <div className="container mx-auto px-4 max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="mb-8">
              <h1 className="font-display text-4xl font-bold text-foreground mb-2">
                Create New Auction
              </h1>
              <p className="text-muted-foreground">
                List your item and start receiving bids from our community
              </p>
            </div>

            <Card className="border-border">
              <CardHeader>
                <CardTitle>Auction Details</CardTitle>
                <CardDescription>
                  Fill in the information about the item you want to auction
                </CardDescription>
              </CardHeader>

              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Title */}
                  <div className="space-y-2">
                    <Label htmlFor="title" className="text-foreground font-medium">
                      Auction Title *
                    </Label>
                    <Input
                      id="title"
                      name="title"
                      placeholder="e.g., Vintage Camera Collection"
                      value={formData.title}
                      onChange={handleInputChange}
                      className={`border-border ${errors.title ? "border-destructive" : ""}`}
                      disabled={createLoading}
                    />
                    {errors.title && (
                      <p className="text-sm text-destructive">{errors.title}</p>
                    )}
                  </div>

                  {/* Description */}
                  <div className="space-y-2">
                    <Label htmlFor="description" className="text-foreground font-medium">
                      Description
                    </Label>
                    <Textarea
                      id="description"
                      name="description"
                      placeholder="Describe your item in detail (condition, features, etc.)"
                      value={formData.description}
                      onChange={handleInputChange}
                      rows={4}
                      className="border-border"
                      disabled={createLoading}
                    />
                    <p className="text-xs text-muted-foreground">
                      {formData.description.length}/500 characters
                    </p>
                  </div>

                  {/* Image Upload */}
                  <div className="space-y-2">
                    <Label htmlFor="imageFile" className="text-foreground font-medium">
                      Auction Image (Optional)
                    </Label>
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <input
                          id="imageFile"
                          name="imageFile"
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          className={`hidden`}
                        />
                        <label
                          htmlFor="imageFile"
                          className={`flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
                            errors.imageFile
                              ? "border-destructive bg-destructive/5"
                              : "border-border hover:border-primary/50 bg-card"
                          }`}
                        >
                          <Upload className="h-5 w-5 text-muted-foreground" />
                          <div className="text-center">
                            <p className="text-sm font-medium text-foreground">
                              {formData.imageFile ? formData.imageFile.name : "Click to upload or drag and drop"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              PNG, JPG, GIF up to 5MB
                            </p>
                          </div>
                        </label>
                      </div>
                    </div>
                    {errors.imageFile && (
                      <p className="text-sm text-destructive">{errors.imageFile}</p>
                    )}
                    {imagePreview && !errors.imageFile && (
                      <div className="mt-3 rounded-lg border border-border overflow-hidden">
                        <img
                          src={imagePreview}
                          alt="Preview"
                          className="w-full h-40 object-cover"
                        />
                      </div>
                    )}
                    {!formData.imageFile && (
                      <p className="text-xs text-muted-foreground">
                        If no image is provided, a default image will be used.
                      </p>
                    )}
                  </div>

                  {/* Category */}
                  <div className="space-y-2">
                    <Label htmlFor="category" className="text-foreground font-medium">
                      Category *
                    </Label>
                    <Select value={formData.categoryId} onValueChange={handleSelectChange}>
                      <SelectTrigger
                        id="category"
                        className={`border-border ${errors.categoryId ? "border-destructive" : ""}`}
                        disabled={createLoading}
                      >
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((category) => (
                          <SelectItem key={category.id} value={category.id}>
                            <div className="flex items-center gap-2">
                              <Package className="h-4 w-4" />
                              {category.name}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.categoryId && (
                      <p className="text-sm text-destructive">{errors.categoryId}</p>
                    )}
                  </div>

                  {/* Pricing Section */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Starting Bid */}
                    <div className="space-y-2">
                      <Label htmlFor="startingBid" className="text-foreground font-medium">
                        Starting Bid ($) *
                      </Label>
                      <div className="flex gap-2">
                        <DollarSign className="h-4 w-4 text-muted-foreground mt-3" />
                        <Input
                          id="startingBid"
                          name="startingBid"
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={formData.startingBid}
                          onChange={handleInputChange}
                          className={`border-border ${errors.startingBid ? "border-destructive" : ""}`}
                          disabled={createLoading}
                        />
                      </div>
                      {errors.startingBid && (
                        <p className="text-sm text-destructive">{errors.startingBid}</p>
                      )}
                    </div>

                    {/* Bid Increment */}
                    <div className="space-y-2">
                      <Label htmlFor="bidIncrement" className="text-foreground font-medium">
                        Bid Increment ($)
                      </Label>
                      <Input
                        id="bidIncrement"
                        name="bidIncrement"
                        type="number"
                        step="0.01"
                        value={formData.bidIncrement}
                        onChange={handleInputChange}
                        className="border-border"
                        disabled={createLoading}
                      />
                    </div>
                  </div>

                  {/* Upcoming Auction Option */}
                  <div className="flex items-center gap-2 p-4 bg-muted/30 rounded-lg border border-border">
                    <input
                      id="isUpcoming"
                      name="isUpcoming"
                      type="checkbox"
                      checked={formData.isUpcoming}
                      onChange={(e) => {
                        setFormData((prev) => ({
                          ...prev,
                          isUpcoming: e.target.checked,
                        }));
                        // Clear duration error when toggling
                        if (errors.durationHours) {
                          setErrors((prev) => ({
                            ...prev,
                            durationHours: "",
                          }));
                        }
                      }}
                      disabled={createLoading}
                      className="w-4 h-4 cursor-pointer"
                    />
                    <Label htmlFor="isUpcoming" className="text-foreground font-medium cursor-pointer flex-1">
                      Create as Upcoming Auction (Optional)
                    </Label>
                    <span className="text-xs text-muted-foreground">
                      Set auction to go live later
                    </span>
                  </div>

                  {/* Duration - Only shown if not upcoming */}
                  {!formData.isUpcoming && (
                  <div className="space-y-2">
                    <Label htmlFor="duration" className="text-foreground font-medium">
                      Auction Duration *
                    </Label>
                    <div className="flex gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground mt-3" />
                      <Select
                        value={formData.durationHours}
                        onValueChange={(value) => {
                          setFormData((prev) => ({
                            ...prev,
                            durationHours: value,
                          }));
                          if (errors.durationHours) {
                            setErrors((prev) => ({
                              ...prev,
                              durationHours: "",
                            }));
                          }
                        }}
                      >
                        <SelectTrigger
                          id="duration"
                          className={`border-border ${errors.durationHours ? "border-destructive" : ""}`}
                          disabled={createLoading}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="0.083">5 minutes</SelectItem>
                          <SelectItem value="1">1 hour</SelectItem>
                          <SelectItem value="6">6 hours</SelectItem>
                          <SelectItem value="12">12 hours</SelectItem>
                          <SelectItem value="24">24 hours</SelectItem>
                          <SelectItem value="48">48 hours</SelectItem>
                          <SelectItem value="72">72 hours</SelectItem>
                          <SelectItem value="168">7 days</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {errors.durationHours && (
                      <p className="text-sm text-destructive">{errors.durationHours}</p>
                    )}
                  </div>
                  )}

                  {/* Info text for upcoming auctions */}
                  {formData.isUpcoming && (
                    <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
                      <p className="text-sm text-blue-600">
                        This auction will be created in upcoming status. You can activate it and set the duration when you're ready to go live.
                      </p>
                    </div>
                  )}

                  {/* Error Message */}
                  {createError && (
                    <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20">
                      <p className="text-sm text-destructive">{createError.message}</p>
                    </div>
                  )}

                  {/* Submit Button */}
                  <div className="flex gap-3 pt-6">
                    <Button
                      type="button"
                      variant="outline"
                      className="border-border"
                      onClick={() => navigate("/")}
                      disabled={createLoading}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      className="flex-1"
                      onClick={() => {
                        if (validateForm()) {
                          setShowPreview(true);
                        }
                      }}
                      disabled={createLoading}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      Preview
                    </Button>
                    <Button
                      type="submit"
                      variant="gold"
                      className="flex-1"
                      disabled={createLoading}
                    >
                      {createLoading ? "Creating Auction..." : "Create Auction"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Info Card */}
            <Card className="mt-8 border-border bg-card/50">
              <CardHeader>
                <CardTitle className="text-base">Tips for a Successful Auction</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p>✓ Use a clear, descriptive title that includes key details</p>
                <p>✓ Provide high-quality images of your item from multiple angles</p>
                <p>✓ Be honest about the condition and any defects</p>
                <p>✓ Set a reasonable starting bid to attract bidders</p>
                <p>✓ Choose an appropriate auction duration (typically 24-48 hours)</p>
              </CardContent>
            </Card>

            {/* Preview Modal */}
            <Dialog open={showPreview} onOpenChange={setShowPreview}>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Auction Preview</DialogTitle>
                </DialogHeader>

                <div className="space-y-6">
                  {/* Preview Image */}
                  {imagePreview && (
                    <div className="rounded-lg overflow-hidden border border-border">
                      <img
                        src={imagePreview}
                        alt="Auction preview"
                        className="w-full h-64 object-cover"
                      />
                    </div>
                  )}
                  {!imagePreview && (
                    <div className="rounded-lg overflow-hidden border border-border bg-muted h-64 flex items-center justify-center">
                      <p className="text-muted-foreground">No image uploaded - default image will be used</p>
                    </div>
                  )}

                  {/* Title */}
                  <div>
                    <h2 className="text-2xl font-bold text-foreground mb-2">
                      {formData.title || "Auction Title"}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      Category: {categories.find(c => c.id === formData.categoryId)?.name || "Not selected"}
                    </p>
                  </div>

                  {/* Bidding Info */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-muted/50 rounded-lg border border-border">
                      <p className="text-sm text-muted-foreground">Starting Bid</p>
                      <p className="text-xl font-bold text-foreground">
                        ${Number(formData.startingBid || 0).toFixed(2)}
                      </p>
                    </div>
                    <div className="p-4 bg-muted/50 rounded-lg border border-border">
                      <p className="text-sm text-muted-foreground">Bid Increment</p>
                      <p className="text-xl font-bold text-foreground">
                        ${Number(formData.bidIncrement || 0).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  {/* Duration Info */}
                  {!formData.isUpcoming && (
                    <div className="p-4 bg-muted/50 rounded-lg border border-border">
                      <p className="text-sm text-muted-foreground mb-2">Auction Duration</p>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-gold" />
                        <p className="text-foreground">
                          {formData.durationHours === "0.083"
                            ? "5 minutes"
                            : formData.durationHours === "1"
                            ? "1 hour"
                            : formData.durationHours === "6"
                            ? "6 hours"
                            : formData.durationHours === "12"
                            ? "12 hours"
                            : formData.durationHours === "24"
                            ? "24 hours"
                            : formData.durationHours === "48"
                            ? "48 hours"
                            : formData.durationHours === "72"
                            ? "72 hours"
                            : "7 days"}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Upcoming Auction Badge */}
                  {formData.isUpcoming && (
                    <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
                      <p className="text-sm font-semibold text-blue-600">
                        🔵 This is an Upcoming Auction
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        It will not accept bids until you activate it and set the duration.
                      </p>
                    </div>
                  )}

                  {/* Description */}
                  {formData.description && (
                    <div>
                      <h3 className="font-semibold text-foreground mb-2">Description</h3>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                        {formData.description}
                      </p>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex gap-3 pt-4">
                    <DialogClose asChild>
                      <Button variant="outline" className="flex-1">
                        Back to Edit
                      </Button>
                    </DialogClose>
                    <Button
                      variant="gold"
                      className="flex-1"
                      onClick={() => {
                        setShowPreview(false);
                        // Trigger the form submit
                        document.querySelector('form')?.dispatchEvent(new Event('submit', { bubbles: true }));
                      }}
                    >
                      {createLoading ? "Creating..." : "Create This Auction"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default CreateAuction;
