export type CulturalStyle = "arabic" | "slavic" | "western" | "east-asian" | "default";

export interface NamePool {
  first: readonly string[];
  last: readonly string[];
}

export const NAME_POOLS: Record<CulturalStyle, NamePool> = {
  arabic: {
    first: ["Yusuf", "Ahmed", "Omar", "Hassan", "Layla", "Fatima", "Zahra", "Karim", "Sami", "Amina", "Saleh", "Khalid"],
    last: ["Al Rashid", "Al Fayed", "Al Saud", "Hassan", "Khalil", "Al Amin", "Nasser", "Al Qasim"],
  },
  slavic: {
    first: ["Ivan", "Dmitri", "Mikhail", "Nikolai", "Olga", "Anastasia", "Yuri", "Vera", "Aleksandr", "Natalia"],
    last: ["Petrov", "Sokolov", "Volkov", "Gorbachev", "Ivanova", "Kuznetsov", "Popov"],
  },
  western: {
    first: ["James", "Emily", "Michael", "Sarah", "Thomas", "Charlotte", "Henry", "Grace", "William", "Olivia"],
    last: ["Bennett", "Carter", "Ellis", "Foster", "Hayes", "Whitfield", "Turner"],
  },
  "east-asian": {
    first: ["Wei", "Mei", "Haruto", "Yuki", "Jin", "Sooah", "Hana", "Kenji", "Ling", "Ren"],
    last: ["Chen", "Tanaka", "Kim", "Wong", "Sato", "Park", "Nakamura"],
  },
  default: {
    first: ["Alex", "Jordan", "Taylor", "Morgan", "Riley", "Casey", "Avery", "Quinn"],
    last: ["Reed", "Brooks", "Hale", "Price", "Stone", "Wells"],
  },
};

export const KNOWN_PARTICLES = ["al", "ibn", "bin", "el", "bint"] as const;

export const STYLE_KEYWORDS: Record<Exclude<CulturalStyle, "default">, readonly string[]> = {
  arabic: ["arabic", "arab", "middle eastern", "islamic"],
  slavic: ["slavic", "russian", "eastern european"],
  western: ["western", "english", "american", "british"],
  "east-asian": ["east asian", "chinese", "japanese", "korean"],
};
