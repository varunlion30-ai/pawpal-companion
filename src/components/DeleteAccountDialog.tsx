import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Trash2, Loader2, AlertTriangle } from "lucide-react";

export function DeleteAccountDialog() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleDeleteAccount = async () => {
    if (confirmation !== "DELETE") {
      toast.error(t('deleteAccount.typeConfirm'));
      return;
    }

    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        toast.error(t('deleteAccount.mustBeLoggedIn'));
        return;
      }

      const response = await supabase.functions.invoke("delete-user-account", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (response.error) {
        throw new Error(response.error.message || t('deleteAccount.failedDelete'));
      }

      toast.success(t('deleteAccount.success'));
      await supabase.auth.signOut();
      navigate("/");
    } catch (error: any) {
      console.error("Error deleting account:", error);
      toast.error(error.message || t('deleteAccount.failedDelete'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive">
          <Trash2 size={16} />
          {t('deleteAccount.button')}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle size={20} />
            {t('deleteAccount.title')}
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-3">
            <p>
              {t('deleteAccount.warning')}{' '}
              {t('deleteAccount.dataDeleted')}
            </p>
            <ul className="list-disc list-inside text-sm space-y-1">
              <li>{t('deleteAccount.profileSettings')}</li>
              <li>{t('deleteAccount.allPets')}</li>
              <li>{t('deleteAccount.healthRecords')}</li>
              <li>{t('deleteAccount.remindersNutrition')}</li>
              <li>{t('deleteAccount.aiHistory')}</li>
              <li>{t('deleteAccount.uploadedPhotos')}</li>
            </ul>
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-2 py-4">
          <Label htmlFor="confirm-delete" className="text-sm font-medium">
            {t('deleteAccount.typeDelete').replace('<strong>', '').replace('</strong>', '')}
          </Label>
          <Input
            id="confirm-delete"
            placeholder={t('deleteAccount.typePlaceholder')}
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            className="border-destructive/50 focus:border-destructive"
          />
        </div>

        <AlertDialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              setOpen(false);
              setConfirmation("");
            }}
            disabled={loading}
          >
            {t('common.cancel')}
          </Button>
          <Button
            variant="destructive"
            onClick={handleDeleteAccount}
            disabled={loading || confirmation !== "DELETE"}
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={16} />
                {t('deleteAccount.deleting')}
              </>
            ) : (
              <>
                <Trash2 size={16} />
                {t('deleteAccount.permanentlyDelete')}
              </>
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}