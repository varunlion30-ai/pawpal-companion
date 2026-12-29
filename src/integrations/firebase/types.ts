export type Database = {
  public: {
    Enums: {
      pet_species: "dog" | "cat" | "bird" | "rabbit" | "fish" | "hamster" | "other";
      pet_gender: "male" | "female" | "unknown";
      reminder_type: "feeding" | "medication" | "vet_visit" | "grooming" | "exercise" | "walk" | "other";
    };
  };
};