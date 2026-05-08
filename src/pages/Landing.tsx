import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { PawIcon, PawPrintPattern } from "@/components/icons/PawIcon";
import {
  Heart,
  Calendar,
  MessageCircle,
  Activity,
  Shield,
  Sparkles,
  ArrowRight,
  Check,
} from "lucide-react";
import kizunaDog from "@/assets/kizuna-dog.png";

const features = [
  {
    icon: Heart,
    title: "Pet Profiles",
    description: "Create detailed profiles for all your furry, feathered, or scaly friends.",
    color: "text-coral",
    bg: "bg-coral-light",
  },
  {
    icon: Activity,
    title: "Health Tracking",
    description: "Keep vaccination records, vet visits, and medication schedules organized.",
    color: "text-mint",
    bg: "bg-mint-light",
  },
  {
    icon: Calendar,
    title: "Smart Reminders",
    description: "Never miss feeding times, walks, grooming, or medication schedules.",
    color: "text-lavender",
    bg: "bg-lavender-light",
  },
  {
    icon: MessageCircle,
    title: "AI Assistant",
    description: "Get instant answers about diet, behavior, and care from our AI pet expert.",
    color: "text-sky",
    bg: "bg-sky-light",
  },
  {
    icon: Shield,
    title: "Emergency Ready",
    description: "Quick access to emergency contacts, nearby vets, and poison control.",
    color: "text-destructive",
    bg: "bg-destructive/10",
  },
  {
    icon: Sparkles,
    title: "Mood Tracking",
    description: "Log daily moods and activities to spot patterns and ensure happiness.",
    color: "text-primary",
    bg: "bg-coral-light",
  },
];

const benefits = [
  "Track multiple pets in one place",
  "Never miss important health dates",
  "AI-powered care recommendations",
  "Secure cloud backup of all records",
  "Mobile-friendly design",
  "Free to get started",
];

export default function Landing() {
  return (
    <div className="min-h-screen overflow-hidden">
      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center justify-center px-4 py-20">
        {/* Background */}
        <div className="absolute inset-0 gradient-hero opacity-5" />
        <PawPrintPattern className="text-primary" />
        
        {/* Decorative blobs */}
        <div className="absolute top-20 left-[10%] w-72 h-72 bg-coral-light rounded-full blur-3xl opacity-60 animate-float" />
        <div className="absolute bottom-20 right-[10%] w-96 h-96 bg-mint-light rounded-full blur-3xl opacity-60 animate-float" style={{ animationDelay: "1s" }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-lavender-light rounded-full blur-3xl opacity-30" />

        <div className="container relative z-10 text-center max-w-4xl">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-8 animate-fade-in-up">
            <PawIcon size={16} />
            <span>Your complete pet companion app</span>
          </div>

          {/* Main Heading */}
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold font-quicksand mb-6 animate-fade-in-up stagger-1">
            Care for Your Pets
            <br />
            <span className="text-gradient">Like Never Before</span>
          </h1>

          {/* Subtitle */}
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 animate-fade-in-up stagger-2">
            KIZUNA helps you manage your pets' health, happiness, and daily care with smart reminders, AI assistance, and beautiful tracking tools.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in-up stagger-3">
            <Button variant="hero" size="xl" asChild>
              <Link to="/auth?mode=signup" className="gap-2">
                Get Started Free
                <ArrowRight size={20} />
              </Link>
            </Button>
            <Button variant="outline" size="xl" asChild>
              <Link to="/auth">Sign In</Link>
            </Button>
          </div>

          {/* Trust indicators */}
          <div className="flex flex-wrap items-center justify-center gap-6 mt-12 text-sm text-muted-foreground animate-fade-in-up stagger-4">
            {["No credit card required", "Free tier available", "Secure & private"].map((item) => (
              <div key={item} className="flex items-center gap-2">
                <Check size={16} className="text-mint" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-4 bg-muted/30 relative">
        <div className="container max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold font-quicksand mb-4">
              Everything Your Pet Needs
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              From daily care to health emergencies, KIZUNA has you covered with powerful features designed for pet parents.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <div
                key={feature.title}
                className="group p-6 rounded-2xl bg-card border border-border/50 shadow-soft hover:shadow-card transition-all duration-300 hover:-translate-y-1 animate-fade-in-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className={`w-12 h-12 rounded-xl ${feature.bg} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  <feature.icon className={feature.color} size={24} />
                </div>
                <h3 className="text-lg font-bold font-quicksand mb-2">{feature.title}</h3>
                <p className="text-muted-foreground text-sm">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-24 px-4 relative overflow-hidden">
        <div className="absolute inset-0 gradient-mint opacity-20" />
        <div className="container max-w-4xl relative z-10">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold font-quicksand mb-6">
                Why Pet Parents Love KIZUNA
              </h2>
              <ul className="space-y-4">
                {benefits.map((benefit) => (
                  <li key={benefit} className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Check size={14} className="text-primary" />
                    </div>
                    <span className="text-foreground">{benefit}</span>
                  </li>
                ))}
              </ul>
              <Button variant="hero" size="lg" className="mt-8" asChild>
                <Link to="/auth?mode=signup" className="gap-2">
                  Start Your Journey
                  <ArrowRight size={18} />
                </Link>
              </Button>
            </div>
            <div className="relative">
              <div className="aspect-square rounded-3xl gradient-hero p-8 flex items-center justify-center shadow-glow overflow-hidden">
                <img 
                  src={kizunaDog} 
                  alt="KIZUNA friendly dog mascot" 
                  className="w-full h-full object-contain animate-float"
                />
              </div>
              <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-mint rounded-2xl flex items-center justify-center shadow-card">
                <Heart className="text-secondary-foreground" size={48} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-4 bg-muted/30">
        <div className="container max-w-3xl text-center">
          <div className="p-8 md:p-12 rounded-3xl gradient-hero shadow-glow">
            <h2 className="text-3xl md:text-4xl font-bold font-quicksand text-primary-foreground mb-4">
              Ready to Be the Best Pet Parent?
            </h2>
            <p className="text-primary-foreground/80 text-lg mb-8">
              Join thousands of pet parents who trust KIZUNA for their companions' care.
            </p>
            <Button variant="secondary" size="xl" asChild>
              <Link to="/auth?mode=signup" className="gap-2">
                Get Started Now — It's Free
                <ArrowRight size={20} />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 border-t border-border/50">
        <div className="container max-w-6xl">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <PawIcon className="text-primary" size={24} />
              <span className="font-quicksand font-bold text-lg">
                Paw<span className="text-primary">Pal</span>
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              © 2024 KIZUNA. Made with ❤️ for pet lovers everywhere.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
