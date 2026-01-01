// Breed-specific information for different pet species

export interface BreedInfo {
  temperament: string[];
  size: string;
  lifespan: string;
  exerciseNeeds: string;
  groomingNeeds: string;
  goodWith: string[];
  specialNotes?: string;
}

export const dogBreeds: Record<string, BreedInfo> = {
  "golden retriever": {
    temperament: ["Friendly", "Intelligent", "Devoted"],
    size: "Large (55-75 lbs)",
    lifespan: "10-12 years",
    exerciseNeeds: "High",
    groomingNeeds: "Moderate",
    goodWith: ["Children", "Other dogs", "Cats"],
    specialNotes: "Excellent family dog, loves water and fetching"
  },
  "labrador retriever": {
    temperament: ["Outgoing", "Active", "Gentle"],
    size: "Large (55-80 lbs)",
    lifespan: "10-14 years",
    exerciseNeeds: "High",
    groomingNeeds: "Low",
    goodWith: ["Children", "Other dogs", "Everyone"],
    specialNotes: "Most popular dog breed, eager to please"
  },
  "german shepherd": {
    temperament: ["Loyal", "Confident", "Courageous"],
    size: "Large (50-90 lbs)",
    lifespan: "9-13 years",
    exerciseNeeds: "High",
    groomingNeeds: "Moderate",
    goodWith: ["Family", "Active owners"],
    specialNotes: "Excellent guard dog, needs mental stimulation"
  },
  "french bulldog": {
    temperament: ["Playful", "Adaptable", "Smart"],
    size: "Small (under 28 lbs)",
    lifespan: "10-12 years",
    exerciseNeeds: "Low",
    groomingNeeds: "Low",
    goodWith: ["Apartments", "Children", "Seniors"],
    specialNotes: "Great for city living, sensitive to heat"
  },
  "beagle": {
    temperament: ["Curious", "Merry", "Friendly"],
    size: "Small-Medium (20-30 lbs)",
    lifespan: "10-15 years",
    exerciseNeeds: "Moderate-High",
    groomingNeeds: "Low",
    goodWith: ["Children", "Other dogs"],
    specialNotes: "Strong nose, may follow scents"
  },
  "poodle": {
    temperament: ["Intelligent", "Active", "Alert"],
    size: "Varies (4-70 lbs)",
    lifespan: "12-15 years",
    exerciseNeeds: "Moderate-High",
    groomingNeeds: "High",
    goodWith: ["Families", "Allergy sufferers"],
    specialNotes: "Hypoallergenic coat, highly trainable"
  },
  "bulldog": {
    temperament: ["Calm", "Courageous", "Friendly"],
    size: "Medium (40-50 lbs)",
    lifespan: "8-10 years",
    exerciseNeeds: "Low",
    groomingNeeds: "Low",
    goodWith: ["Children", "Apartments"],
    specialNotes: "Low-energy, prone to overheating"
  },
  "rottweiler": {
    temperament: ["Loyal", "Confident", "Protective"],
    size: "Large (80-135 lbs)",
    lifespan: "9-10 years",
    exerciseNeeds: "Moderate-High",
    groomingNeeds: "Low",
    goodWith: ["Experienced owners", "Families"],
    specialNotes: "Needs early socialization and training"
  },
};

export const catBreeds: Record<string, BreedInfo> = {
  "persian": {
    temperament: ["Calm", "Sweet", "Quiet"],
    size: "Medium-Large (7-12 lbs)",
    lifespan: "12-17 years",
    exerciseNeeds: "Low",
    groomingNeeds: "High",
    goodWith: ["Quiet homes", "Seniors"],
    specialNotes: "Daily brushing required, flat face needs care"
  },
  "maine coon": {
    temperament: ["Gentle", "Playful", "Social"],
    size: "Large (10-25 lbs)",
    lifespan: "12-15 years",
    exerciseNeeds: "Moderate",
    groomingNeeds: "Moderate",
    goodWith: ["Children", "Dogs", "Other cats"],
    specialNotes: "One of the largest cat breeds, dog-like personality"
  },
  "siamese": {
    temperament: ["Vocal", "Social", "Intelligent"],
    size: "Medium (6-14 lbs)",
    lifespan: "15-20 years",
    exerciseNeeds: "Moderate",
    groomingNeeds: "Low",
    goodWith: ["Active families", "Other pets"],
    specialNotes: "Very talkative, needs attention"
  },
  "british shorthair": {
    temperament: ["Easygoing", "Calm", "Affectionate"],
    size: "Medium-Large (9-18 lbs)",
    lifespan: "12-20 years",
    exerciseNeeds: "Low-Moderate",
    groomingNeeds: "Low",
    goodWith: ["Families", "Other pets", "Children"],
    specialNotes: "Independent but loving, round face"
  },
  "ragdoll": {
    temperament: ["Docile", "Affectionate", "Relaxed"],
    size: "Large (10-20 lbs)",
    lifespan: "12-17 years",
    exerciseNeeds: "Low",
    groomingNeeds: "Moderate",
    goodWith: ["Children", "Dogs", "Indoor living"],
    specialNotes: "Goes limp when picked up, follows owners"
  },
  "bengal": {
    temperament: ["Energetic", "Curious", "Playful"],
    size: "Medium-Large (8-15 lbs)",
    lifespan: "12-16 years",
    exerciseNeeds: "High",
    groomingNeeds: "Low",
    goodWith: ["Active owners", "Experienced cat owners"],
    specialNotes: "Wild appearance, needs lots of stimulation"
  },
};

export const birdBreeds: Record<string, BreedInfo> = {
  "parakeet": {
    temperament: ["Social", "Playful", "Vocal"],
    size: "Small (1 oz)",
    lifespan: "5-10 years",
    exerciseNeeds: "Moderate",
    groomingNeeds: "Low",
    goodWith: ["Beginners", "Families", "Other parakeets"],
    specialNotes: "Can learn to talk, needs daily interaction"
  },
  "cockatiel": {
    temperament: ["Affectionate", "Gentle", "Whistler"],
    size: "Small (2-4 oz)",
    lifespan: "15-25 years",
    exerciseNeeds: "Moderate",
    groomingNeeds: "Low",
    goodWith: ["Families", "Beginners"],
    specialNotes: "Males whistle and mimic, crest shows mood"
  },
  "african grey": {
    temperament: ["Intelligent", "Sensitive", "Talkative"],
    size: "Medium (14-18 oz)",
    lifespan: "40-60 years",
    exerciseNeeds: "High",
    groomingNeeds: "Low",
    goodWith: ["Experienced owners"],
    specialNotes: "One of the smartest birds, needs mental stimulation"
  },
  "canary": {
    temperament: ["Cheerful", "Independent", "Melodious"],
    size: "Small (0.5-1 oz)",
    lifespan: "10-15 years",
    exerciseNeeds: "Low",
    groomingNeeds: "Low",
    goodWith: ["Beginners", "Small spaces"],
    specialNotes: "Males sing beautifully, prefer not to be handled"
  },
};

export const rabbitBreeds: Record<string, BreedInfo> = {
  "holland lop": {
    temperament: ["Sweet", "Calm", "Friendly"],
    size: "Small (2-4 lbs)",
    lifespan: "7-10 years",
    exerciseNeeds: "Moderate",
    groomingNeeds: "Moderate",
    goodWith: ["Children", "First-time owners"],
    specialNotes: "Floppy ears, compact body"
  },
  "mini rex": {
    temperament: ["Curious", "Playful", "Social"],
    size: "Small (3-4.5 lbs)",
    lifespan: "7-10 years",
    exerciseNeeds: "Moderate",
    groomingNeeds: "Low",
    goodWith: ["Families", "Other rabbits"],
    specialNotes: "Velvety soft fur, active personality"
  },
  "flemish giant": {
    temperament: ["Gentle", "Docile", "Patient"],
    size: "Giant (15-22 lbs)",
    lifespan: "5-8 years",
    exerciseNeeds: "Moderate",
    groomingNeeds: "Moderate",
    goodWith: ["Experienced owners", "Families"],
    specialNotes: "One of the largest rabbit breeds"
  },
};

export const hamsterBreeds: Record<string, BreedInfo> = {
  "syrian": {
    temperament: ["Solitary", "Friendly", "Curious"],
    size: "Medium (5-7 inches)",
    lifespan: "2-3 years",
    exerciseNeeds: "High",
    groomingNeeds: "Low",
    goodWith: ["Children", "Beginners"],
    specialNotes: "Must live alone, nocturnal"
  },
  "dwarf": {
    temperament: ["Active", "Social", "Quick"],
    size: "Small (2-4 inches)",
    lifespan: "1.5-2 years",
    exerciseNeeds: "High",
    groomingNeeds: "Low",
    goodWith: ["Experienced owners"],
    specialNotes: "Very fast, can live in pairs if same sex"
  },
};

export const fishTypes: Record<string, BreedInfo> = {
  "betta": {
    temperament: ["Territorial", "Curious", "Active"],
    size: "Small (2-3 inches)",
    lifespan: "3-5 years",
    exerciseNeeds: "Low",
    groomingNeeds: "Tank maintenance",
    goodWith: ["Solo tanks", "Some tankmates"],
    specialNotes: "Males must be kept alone, beautiful fins"
  },
  "goldfish": {
    temperament: ["Social", "Peaceful", "Hardy"],
    size: "Varies (2-14 inches)",
    lifespan: "10-15 years",
    exerciseNeeds: "Low",
    groomingNeeds: "Tank maintenance",
    goodWith: ["Other goldfish", "Beginners"],
    specialNotes: "Needs larger tank than most think, cold water"
  },
  "guppy": {
    temperament: ["Peaceful", "Active", "Social"],
    size: "Small (1-2 inches)",
    lifespan: "2-3 years",
    exerciseNeeds: "Low",
    groomingNeeds: "Tank maintenance",
    goodWith: ["Community tanks", "Beginners"],
    specialNotes: "Colorful, breeds easily"
  },
};

export function getBreedInfo(species: string, breed: string | null): BreedInfo | null {
  if (!breed) return null;
  
  const normalizedBreed = breed.toLowerCase().trim();
  
  switch (species.toLowerCase()) {
    case "dog":
      return dogBreeds[normalizedBreed] || null;
    case "cat":
      return catBreeds[normalizedBreed] || null;
    case "bird":
      return birdBreeds[normalizedBreed] || null;
    case "rabbit":
      return rabbitBreeds[normalizedBreed] || null;
    case "hamster":
      return hamsterBreeds[normalizedBreed] || null;
    case "fish":
      return fishTypes[normalizedBreed] || null;
    default:
      return null;
  }
}
