import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Navbar } from "@/components/layout/Navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PawIcon } from "@/components/icons/PawIcon";
import { useToast } from "@/hooks/use-toast";
import {
  Phone,
  Plus,
  MapPin,
  Stethoscope,
  Store,
  Scissors,
  Heart,
  MoreHorizontal,
  Trash2,
  Edit,
  AlertTriangle,
  Clock,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  contact_type: string;
  address: string | null;
  notes: string | null;
}

const contactTypeConfig: Record<string, { icon: typeof Phone; label: string; color: string; bg: string }> = {
  emergency_vet: { icon: AlertTriangle, label: "Emergency Vet", color: "text-destructive", bg: "bg-destructive/10" },
  vet: { icon: Stethoscope, label: "Veterinarian", color: "text-mint", bg: "bg-mint-light" },
  pet_store: { icon: Store, label: "Pet Store", color: "text-primary", bg: "bg-coral-light" },
  groomer: { icon: Scissors, label: "Groomer", color: "text-lavender", bg: "bg-lavender-light" },
  pet_sitter: { icon: Heart, label: "Pet Sitter", color: "text-sky", bg: "bg-sky-light" },
  other: { icon: Phone, label: "Other", color: "text-muted-foreground", bg: "bg-muted" },
};

// Sample nearby services data
const nearbyServices = [
  {
    id: "1",
    name: "City Animal Hospital",
    type: "emergency_vet",
    address: "123 Main St",
    phone: "(555) 123-4567",
    hours: "24/7 Emergency",
  },
  {
    id: "2",
    name: "PetCare Clinic",
    type: "vet",
    address: "456 Oak Ave",
    phone: "(555) 234-5678",
    hours: "Mon-Sat 8AM-6PM",
  },
  {
    id: "3",
    name: "Happy Tails Pet Shop",
    type: "pet_store",
    address: "789 Elm Blvd",
    phone: "(555) 345-6789",
    hours: "Daily 9AM-9PM",
  },
  {
    id: "4",
    name: "Pampered Paws Grooming",
    type: "groomer",
    address: "321 Pine St",
    phone: "(555) 456-7890",
    hours: "Tue-Sun 10AM-7PM",
  },
];

export default function Emergency() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<EmergencyContact | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    contact_type: "vet",
    address: "",
    notes: "",
  });

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) {
      fetchContacts();
    }
  }, [user]);

  const fetchContacts = async () => {
    try {
      const { data, error } = await supabase
        .from("emergency_contacts")
        .select("*")
        .order("contact_type");

      if (error) throw error;
      if (data) setContacts(data);
    } catch (error) {
      console.error("Error fetching contacts:", error);
    } finally {
      setDataLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      phone: "",
      contact_type: "vet",
      address: "",
      notes: "",
    });
    setEditingContact(null);
  };

  const openEditDialog = (contact: EmergencyContact) => {
    setEditingContact(contact);
    setFormData({
      name: contact.name,
      phone: contact.phone,
      contact_type: contact.contact_type,
      address: contact.address || "",
      notes: contact.notes || "",
    });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.phone) {
      toast({ title: "Please fill in all required fields", variant: "destructive" });
      return;
    }

    try {
      if (editingContact) {
        const { error } = await supabase
          .from("emergency_contacts")
          .update({
            name: formData.name,
            phone: formData.phone,
            contact_type: formData.contact_type,
            address: formData.address || null,
            notes: formData.notes || null,
          })
          .eq("id", editingContact.id);

        if (error) throw error;
        toast({ title: "Contact updated! 📞" });
      } else {
        const { error } = await supabase.from("emergency_contacts").insert({
          name: formData.name,
          phone: formData.phone,
          contact_type: formData.contact_type,
          address: formData.address || null,
          notes: formData.notes || null,
          user_id: user!.id,
        });

        if (error) throw error;
        toast({ title: "Contact added! 📞" });
      }

      setDialogOpen(false);
      resetForm();
      fetchContacts();
    } catch (error) {
      console.error("Error saving contact:", error);
      toast({ title: "Failed to save contact", variant: "destructive" });
    }
  };

  const deleteContact = async (id: string) => {
    try {
      const { error } = await supabase.from("emergency_contacts").delete().eq("id", id);
      if (error) throw error;
      toast({ title: "Contact deleted" });
      fetchContacts();
    } catch (error) {
      console.error("Error deleting contact:", error);
      toast({ title: "Failed to delete contact", variant: "destructive" });
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <PawIcon className="text-primary animate-paw-bounce mx-auto mb-4" size={48} />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold font-quicksand flex items-center gap-2">
              <Phone className="text-primary" size={28} />
              Emergency & Services
            </h1>
            <p className="text-muted-foreground text-sm">
              Your emergency contacts and nearby pet services
            </p>
          </div>

          <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button variant="hero">
                <Plus size={18} />
                Add Contact
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>
                  {editingContact ? "Edit Contact" : "Add Emergency Contact"}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-4 mt-4">
                <div>
                  <Label htmlFor="type">Type *</Label>
                  <Select
                    value={formData.contact_type}
                    onValueChange={(v) => setFormData((p) => ({ ...p, contact_type: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(contactTypeConfig).map(([key, config]) => (
                        <SelectItem key={key} value={key}>
                          <div className="flex items-center gap-2">
                            <config.icon size={16} />
                            {config.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="name">Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g., City Animal Hospital"
                  />
                </div>

                <div>
                  <Label htmlFor="phone">Phone *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="(555) 123-4567"
                  />
                </div>

                <div>
                  <Label htmlFor="address">Address (optional)</Label>
                  <Input
                    id="address"
                    value={formData.address}
                    onChange={(e) => setFormData((p) => ({ ...p, address: e.target.value }))}
                    placeholder="123 Main St, City"
                  />
                </div>

                <div>
                  <Label htmlFor="notes">Notes (optional)</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData((p) => ({ ...p, notes: e.target.value }))}
                    placeholder="Any additional notes..."
                  />
                </div>

                <Button onClick={handleSubmit} className="w-full">
                  {editingContact ? "Update Contact" : "Add Contact"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Emergency Banner */}
        <Card className="mb-6 border-destructive/50 bg-destructive/5">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="text-destructive" size={24} />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-destructive">Pet Emergency?</h3>
              <p className="text-sm text-muted-foreground">
                If your pet needs immediate medical attention, contact your nearest emergency vet clinic right away.
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* My Contacts */}
          <div>
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Heart className="text-primary" size={20} />
              My Contacts
            </h2>

            {dataLoading ? (
              <div className="flex items-center justify-center py-12">
                <PawIcon className="text-primary animate-paw-bounce" size={32} />
              </div>
            ) : contacts.length === 0 ? (
              <Card className="text-center py-8">
                <CardContent>
                  <Phone className="text-muted-foreground/50 mx-auto mb-4" size={40} />
                  <p className="text-muted-foreground text-sm mb-4">
                    No emergency contacts saved yet
                  </p>
                  <Button variant="soft" onClick={() => setDialogOpen(true)}>
                    <Plus size={16} />
                    Add Your First Contact
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {contacts.map((contact) => {
                  const config = contactTypeConfig[contact.contact_type] || contactTypeConfig.other;
                  const Icon = config.icon;
                  return (
                    <Card key={contact.id}>
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className={`w-10 h-10 rounded-lg ${config.bg} flex items-center justify-center shrink-0`}>
                            <Icon className={config.color} size={20} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="font-semibold truncate">{contact.name}</h3>
                                <a
                                  href={`tel:${contact.phone}`}
                                  className="text-sm text-primary hover:underline"
                                >
                                  {contact.phone}
                                </a>
                              </div>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8">
                                    <MoreHorizontal size={16} />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => openEditDialog(contact)}>
                                    <Edit size={14} className="mr-2" />
                                    Edit
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => deleteContact(contact.id)}
                                    className="text-destructive"
                                  >
                                    <Trash2 size={14} className="mr-2" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                            {contact.address && (
                              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                                <MapPin size={12} />
                                {contact.address}
                              </p>
                            )}
                            {contact.notes && (
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                                {contact.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {/* Nearby Services */}
          <div>
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <MapPin className="text-mint" size={20} />
              Nearby Services
            </h2>

            {/* Map Placeholder */}
            <Card className="mb-4 overflow-hidden">
              <div className="relative h-48 bg-gradient-to-br from-mint-light to-sky-light flex items-center justify-center">
                <div className="absolute inset-0 opacity-20">
                  <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                    <defs>
                      <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                        <path d="M 10 0 L 0 0 0 10" fill="none" stroke="currentColor" strokeWidth="0.5"/>
                      </pattern>
                    </defs>
                    <rect width="100" height="100" fill="url(#grid)" />
                  </svg>
                </div>
                <div className="text-center z-10">
                  <MapPin className="mx-auto mb-2 text-primary" size={40} />
                  <p className="font-semibold text-foreground">Map Coming Soon! 🗺️</p>
                  <p className="text-sm text-muted-foreground">
                    Add a Mapbox API key to enable the interactive map
                  </p>
                </div>
              </div>
            </Card>

            <div className="space-y-3">
              {nearbyServices.map((service) => {
                const config = contactTypeConfig[service.type] || contactTypeConfig.other;
                const Icon = config.icon;
                return (
                  <Card key={service.id}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className={`w-10 h-10 rounded-lg ${config.bg} flex items-center justify-center shrink-0`}>
                          <Icon className={config.color} size={20} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold truncate">{service.name}</h3>
                          <a
                            href={`tel:${service.phone}`}
                            className="text-sm text-primary hover:underline"
                          >
                            {service.phone}
                          </a>
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                            <MapPin size={12} />
                            {service.address}
                          </p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock size={12} />
                            {service.hours}
                          </p>
                        </div>
                        <Button variant="outline" size="sm" asChild>
                          <a href={`tel:${service.phone}`}>Call</a>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <p className="text-xs text-muted-foreground text-center mt-4">
              📍 Location-based services require map integration
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
