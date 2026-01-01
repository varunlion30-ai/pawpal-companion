import { BreedInfo, getBreedInfo } from "@/data/breedInfo";
import { Badge } from "@/components/ui/badge";
import { 
  Heart, 
  Ruler, 
  Clock, 
  Dumbbell, 
  Scissors, 
  Users, 
  Info 
} from "lucide-react";

interface BreedInfoCardProps {
  species: string;
  breed: string | null;
}

export function BreedInfoCard({ species, breed }: BreedInfoCardProps) {
  const breedInfo = getBreedInfo(species, breed);
  
  if (!breedInfo) return null;
  
  return (
    <div className="space-y-3 p-4 rounded-xl bg-muted/50">
      <h4 className="font-semibold flex items-center gap-2 text-sm">
        <Info size={14} className="text-primary" />
        Breed Information
      </h4>
      
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="flex items-start gap-2">
          <Heart size={14} className="text-primary mt-0.5 shrink-0" />
          <div>
            <p className="text-muted-foreground text-xs">Temperament</p>
            <div className="flex flex-wrap gap-1 mt-1">
              {breedInfo.temperament.map((trait) => (
                <Badge key={trait} variant="outline" className="text-xs py-0">
                  {trait}
                </Badge>
              ))}
            </div>
          </div>
        </div>
        
        <div className="flex items-start gap-2">
          <Ruler size={14} className="text-mint mt-0.5 shrink-0" />
          <div>
            <p className="text-muted-foreground text-xs">Size</p>
            <p className="font-medium">{breedInfo.size}</p>
          </div>
        </div>
        
        <div className="flex items-start gap-2">
          <Clock size={14} className="text-lavender mt-0.5 shrink-0" />
          <div>
            <p className="text-muted-foreground text-xs">Lifespan</p>
            <p className="font-medium">{breedInfo.lifespan}</p>
          </div>
        </div>
        
        <div className="flex items-start gap-2">
          <Dumbbell size={14} className="text-sky mt-0.5 shrink-0" />
          <div>
            <p className="text-muted-foreground text-xs">Exercise</p>
            <p className="font-medium">{breedInfo.exerciseNeeds}</p>
          </div>
        </div>
        
        <div className="flex items-start gap-2">
          <Scissors size={14} className="text-secondary-foreground mt-0.5 shrink-0" />
          <div>
            <p className="text-muted-foreground text-xs">Grooming</p>
            <p className="font-medium">{breedInfo.groomingNeeds}</p>
          </div>
        </div>
        
        <div className="flex items-start gap-2">
          <Users size={14} className="text-primary mt-0.5 shrink-0" />
          <div>
            <p className="text-muted-foreground text-xs">Good With</p>
            <p className="font-medium text-xs">{breedInfo.goodWith.join(", ")}</p>
          </div>
        </div>
      </div>
      
      {breedInfo.specialNotes && (
        <p className="text-xs text-muted-foreground italic border-t pt-2">
          💡 {breedInfo.specialNotes}
        </p>
      )}
    </div>
  );
}
