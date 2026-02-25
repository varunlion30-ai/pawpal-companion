import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { PawIcon, PawPrintPattern } from "@/components/icons/PawIcon";
import {
  Heart, Calendar, MessageCircle, Activity, Shield, Sparkles, ArrowRight, Check,
} from "lucide-react";
import pawpalDog from "@/assets/pawpal-dog.png";

export default function Landing() {
  const { t } = useTranslation();

  const features = [
    { icon: Heart, title: t('landing.petProfiles'), description: t('landing.petProfilesDesc'), color: "text-coral", bg: "bg-coral-light" },
    { icon: Activity, title: t('landing.healthTracking'), description: t('landing.healthTrackingDesc'), color: "text-mint", bg: "bg-mint-light" },
    { icon: Calendar, title: t('landing.smartReminders'), description: t('landing.smartRemindersDesc'), color: "text-lavender", bg: "bg-lavender-light" },
    { icon: MessageCircle, title: t('landing.aiAssistant'), description: t('landing.aiAssistantDesc'), color: "text-sky", bg: "bg-sky-light" },
    { icon: Shield, title: t('landing.emergencyReady'), description: t('landing.emergencyReadyDesc'), color: "text-destructive", bg: "bg-destructive/10" },
    { icon: Sparkles, title: t('landing.moodTracking'), description: t('landing.moodTrackingDesc'), color: "text-primary", bg: "bg-coral-light" },
  ];

  const benefits = [
    t('landing.benefit1'), t('landing.benefit2'), t('landing.benefit3'),
    t('landing.benefit4'), t('landing.benefit5'), t('landing.benefit6'),
  ];

  const trustIndicators = [t('landing.noCreditCard'), t('landing.freeTier'), t('landing.securePrivate')];

  return (
    <div className="min-h-screen overflow-hidden">
      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center justify-center px-4 py-20">
        <div className="absolute inset-0 gradient-hero opacity-5" />
        <PawPrintPattern className="text-primary" />
        <div className="absolute top-20 left-[10%] w-72 h-72 bg-coral-light rounded-full blur-3xl opacity-60 animate-float" />
        <div className="absolute bottom-20 right-[10%] w-96 h-96 bg-mint-light rounded-full blur-3xl opacity-60 animate-float" style={{ animationDelay: "1s" }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-lavender-light rounded-full blur-3xl opacity-30" />

        <div className="container relative z-10 text-center max-w-4xl">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-8 animate-fade-in-up">
            <PawIcon size={16} />
            <span>{t('landing.badge')}</span>
          </div>

          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold font-quicksand mb-6 animate-fade-in-up stagger-1">
            {t('landing.headline1')}<br />
            <span className="text-gradient">{t('landing.headline2')}</span>
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 animate-fade-in-up stagger-2">
            {t('landing.description')}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in-up stagger-3">
            <Button variant="hero" size="xl" asChild>
              <Link to="/auth?mode=signup" className="gap-2">
                {t('landing.getStartedFree')}<ArrowRight size={20} />
              </Link>
            </Button>
            <Button variant="outline" size="xl" asChild>
              <Link to="/auth">{t('common.signIn')}</Link>
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 mt-12 text-sm text-muted-foreground animate-fade-in-up stagger-4">
            {trustIndicators.map((item) => (
              <div key={item} className="flex items-center gap-2">
                <Check size={16} className="text-mint" /><span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-4 bg-muted/30 relative">
        <div className="container max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold font-quicksand mb-4">{t('landing.everythingNeeds')}</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">{t('landing.everythingDesc')}</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <div key={feature.title} className="group p-6 rounded-2xl bg-card border border-border/50 shadow-soft hover:shadow-card transition-all duration-300 hover:-translate-y-1 animate-fade-in-up" style={{ animationDelay: `${index * 0.1}s` }}>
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
              <h2 className="text-3xl md:text-4xl font-bold font-quicksand mb-6">{t('landing.whyLove')}</h2>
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
                <Link to="/auth?mode=signup" className="gap-2">{t('landing.startJourney')}<ArrowRight size={18} /></Link>
              </Button>
            </div>
            <div className="relative">
              <div className="aspect-square rounded-3xl gradient-hero p-8 flex items-center justify-center shadow-glow overflow-hidden">
                <img src={pawpalDog} alt="PawPal friendly dog mascot" className="w-full h-full object-contain animate-float" />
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
            <h2 className="text-3xl md:text-4xl font-bold font-quicksand text-primary-foreground mb-4">{t('landing.readyBest')}</h2>
            <p className="text-primary-foreground/80 text-lg mb-8">{t('landing.joinThousands')}</p>
            <Button variant="secondary" size="xl" asChild>
              <Link to="/auth?mode=signup" className="gap-2">{t('landing.getStartedNow')}<ArrowRight size={20} /></Link>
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
              <span className="font-quicksand font-bold text-lg">Paw<span className="text-primary">Pal</span></span>
            </div>
            <p className="text-sm text-muted-foreground">{t('landing.copyright')}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}