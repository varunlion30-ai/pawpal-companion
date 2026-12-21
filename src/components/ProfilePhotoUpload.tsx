import { useState, useRef } from "react";
import { firebaseService } from "@/integrations/firebase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Camera, Upload, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface ProfilePhotoUploadProps {
  currentUrl: string | null;
  fallbackText: string;
  userId: string;
  onUploadComplete: (url: string) => void;
  onDelete?: () => void;
}

export function ProfilePhotoUpload({
  currentUrl,
  fallbackText,
  userId,
  onUploadComplete,
  onDelete,
}: ProfilePhotoUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be less than 5MB");
      return;
    }

    setUploading(true);
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${userId}-${Date.now()}.${fileExt}`;
      const filePath = `${userId}/avatars/${fileName}`;

      const { error: uploadError } = await firebaseService.storage
        .from("pet-photos")
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: urlData, error: urlError } = await firebaseService.storage
        .from("pet-photos")
        .getPublicUrl(filePath);
      if (urlError || !urlData.publicUrl) throw urlError || new Error("Could not retrieve uploaded photo URL.");

      onUploadComplete(urlData.publicUrl);
      toast.success("Photo uploaded successfully!");
    } catch (error: any) {
      console.error("Upload error:", error);
      toast.error("Failed to upload photo");
    } finally {
      setUploading(false);
    }
  };

  const handleDeletePhoto = async () => {
    if (!currentUrl) return;
    
    setDeleting(true);
    try {
      // Only delete objects hosted in this app's Firebase Storage bucket.
      const photoUrl = new URL(currentUrl);
      if (photoUrl.hostname === "firebasestorage.googleapis.com") {
        const encodedObjectPath = photoUrl.pathname.split("/o/")[1];
        if (encodedObjectPath) {
          const fullObjectPath = decodeURIComponent(encodedObjectPath);
          const bucketPrefix = "pet-photos/";
          if (fullObjectPath.startsWith(bucketPrefix)) {
            const filePath = fullObjectPath.slice(bucketPrefix.length);
            const isCurrentUserPath = filePath.startsWith(`${userId}/`);
            const isLegacyUserAvatar = filePath.startsWith(`avatars/${userId}-`);
            if (!isCurrentUserPath && !isLegacyUserAvatar) throw new Error("Photo does not belong to this account.");
            const { error } = await firebaseService.storage.from("pet-photos").remove([filePath]);
            if (error) throw error;
          }
        }
      }
      
      onDelete?.();
      onUploadComplete("");
      toast.success("Profile photo removed");
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Failed to delete photo");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex items-center gap-6">
      <div className="relative group">
        <Avatar className="h-24 w-24 border-4 border-primary/20">
          <AvatarImage src={currentUrl || undefined} />
          <AvatarFallback className="bg-primary/10 text-primary text-2xl font-semibold">
            {fallbackText}
          </AvatarFallback>
        </Avatar>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer disabled:cursor-not-allowed"
        >
          {uploading ? (
            <Loader2 className="text-white animate-spin" size={24} />
          ) : (
            <Camera className="text-white" size={24} />
          )}
        </button>
      </div>
      <div className="space-y-2">
        <Label>Profile Photo</Label>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          className="hidden"
        />
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? (
              <>
                <Loader2 className="animate-spin" size={16} />
                Uploading...
              </>
            ) : (
              <>
                <Upload size={16} />
                Upload Photo
              </>
            )}
          </Button>
          {currentUrl && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  disabled={deleting}
                >
                  {deleting ? (
                    <Loader2 className="animate-spin" size={16} />
                  ) : (
                    <Trash2 size={16} />
                  )}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Remove profile photo?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will remove your current profile photo.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    onClick={handleDeletePhoto}
                  >
                    Remove
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          JPG, PNG or GIF. Max 5MB.
        </p>
      </div>
    </div>
  );
}
