type FestivalImpact = {
  category: string;
  factor: number; // 1.0 = normal, 0.0 = no demand, 1.5 = 50% more demand
};

type Festival = {
  name: string;
  month: number; // 1-12
  day: number;
  duration: number; // days
  impacts: FestivalImpact[];
  note: string;
};

// Major Indian festivals with approximate dates (these shift yearly, but approximate month is stable)
const FESTIVALS: Festival[] = [
  {
    name: "Makar Sankranti",
    month: 1, day: 14, duration: 1,
    impacts: [
      { category: "Dairy", factor: 1.3 },
      { category: "Baking", factor: 1.4 },
    ],
    note: "Til-gur sweets, khichdi — more dairy and sweets demand",
  },
  {
    name: "Republic Day",
    month: 1, day: 26, duration: 1,
    impacts: [
      { category: "Protein", factor: 1.2 },
      { category: "Vegetables", factor: 1.2 },
    ],
    note: "Holiday dining — higher footfall expected",
  },
  {
    name: "Maha Shivaratri",
    month: 2, day: 26, duration: 1,
    impacts: [
      { category: "Protein", factor: 0.5 },
      { category: "Dairy", factor: 1.4 },
      { category: "Fruits", factor: 1.3 },
    ],
    note: "Fasting day — less meat, more milk and fruit",
  },
  {
    name: "Holi",
    month: 3, day: 14, duration: 2,
    impacts: [
      { category: "Dairy", factor: 1.5 },
      { category: "Baking", factor: 1.4 },
      { category: "Protein", factor: 0.8 },
    ],
    note: "Thandai, gujiya, sweets — heavy dairy and desserts",
  },
  {
    name: "Navratri (Chaitra)",
    month: 3, day: 22, duration: 9,
    impacts: [
      { category: "Protein", factor: 0.2 },
      { category: "Lentils", factor: 0.5 },
      { category: "Vegetables", factor: 1.4 },
      { category: "Dairy", factor: 1.5 },
      { category: "Fruits", factor: 1.3 },
    ],
    note: "9-day fasting — no meat/eggs/onion/garlic, more paneer and potato dishes",
  },
  {
    name: "Eid ul-Fitr",
    month: 4, day: 1, duration: 3,
    impacts: [
      { category: "Protein", factor: 1.6 },
      { category: "Dairy", factor: 1.3 },
      { category: "Baking", factor: 1.5 },
      { category: "Spices", factor: 1.3 },
    ],
    note: "Biryani, kebabs, seviyan — heavy meat and dessert demand",
  },
  {
    name: "Independence Day",
    month: 8, day: 15, duration: 1,
    impacts: [
      { category: "Protein", factor: 1.2 },
      { category: "Vegetables", factor: 1.2 },
    ],
    note: "Holiday dining — higher footfall expected",
  },
  {
    name: "Raksha Bandhan",
    month: 8, day: 19, duration: 1,
    impacts: [
      { category: "Baking", factor: 1.5 },
      { category: "Dairy", factor: 1.3 },
    ],
    note: "Family gatherings — more sweets and full meals",
  },
  {
    name: "Janmashtami",
    month: 8, day: 26, duration: 1,
    impacts: [
      { category: "Dairy", factor: 1.6 },
      { category: "Protein", factor: 0.4 },
      { category: "Fruits", factor: 1.3 },
    ],
    note: "Fasting day — heavy dairy (makhan, dahi), no meat",
  },
  {
    name: "Ganesh Chaturthi",
    month: 9, day: 7, duration: 10,
    impacts: [
      { category: "Dairy", factor: 1.4 },
      { category: "Baking", factor: 1.5 },
      { category: "Grains", factor: 1.2 },
    ],
    note: "Modak, sweets — more dairy and flour demand",
  },
  {
    name: "Navratri (Sharad)",
    month: 10, day: 3, duration: 9,
    impacts: [
      { category: "Protein", factor: 0.2 },
      { category: "Lentils", factor: 0.5 },
      { category: "Vegetables", factor: 1.4 },
      { category: "Dairy", factor: 1.5 },
      { category: "Fruits", factor: 1.3 },
    ],
    note: "9-day fasting — no meat/eggs/onion/garlic, more paneer and potato dishes",
  },
  {
    name: "Dussehra",
    month: 10, day: 12, duration: 1,
    impacts: [
      { category: "Protein", factor: 1.4 },
      { category: "Vegetables", factor: 1.2 },
      { category: "Dairy", factor: 1.2 },
    ],
    note: "End of Navratri fasting — surge in non-veg orders",
  },
  {
    name: "Diwali",
    month: 10, day: 31, duration: 5,
    impacts: [
      { category: "Dairy", factor: 1.6 },
      { category: "Baking", factor: 1.8 },
      { category: "Protein", factor: 1.3 },
      { category: "Spices", factor: 1.3 },
      { category: "Oils", factor: 1.4 },
    ],
    note: "Peak season — sweets, snacks, full meals, catering orders",
  },
  {
    name: "Eid ul-Adha",
    month: 6, day: 17, duration: 3,
    impacts: [
      { category: "Protein", factor: 1.8 },
      { category: "Spices", factor: 1.4 },
      { category: "Grains", factor: 1.3 },
    ],
    note: "Bakra Eid — very high mutton/chicken demand, biryani peak",
  },
  {
    name: "Christmas",
    month: 12, day: 25, duration: 2,
    impacts: [
      { category: "Protein", factor: 1.3 },
      { category: "Baking", factor: 1.5 },
      { category: "Dairy", factor: 1.3 },
    ],
    note: "Cakes, roasts, holiday dining",
  },
  {
    name: "New Year",
    month: 12, day: 31, duration: 2,
    impacts: [
      { category: "Protein", factor: 1.5 },
      { category: "Dairy", factor: 1.3 },
      { category: "Vegetables", factor: 1.2 },
    ],
    note: "Peak dining — full house expected",
  },
];

export type UpcomingFestival = {
  name: string;
  date: Date;
  daysAway: number;
  duration: number;
  impacts: FestivalImpact[];
  note: string;
};

export function getUpcomingFestivals(withinDays = 45): UpcomingFestival[] {
  const now = new Date();
  const results: UpcomingFestival[] = [];

  for (const f of FESTIVALS) {
    // Check this year and next year
    for (const yearOffset of [0, 1]) {
      const festDate = new Date(now.getFullYear() + yearOffset, f.month - 1, f.day);
      const diff = Math.ceil((festDate.getTime() - now.getTime()) / 86400000);

      if (diff >= -f.duration && diff <= withinDays) {
        results.push({
          name: f.name,
          date: festDate,
          daysAway: Math.max(0, diff),
          duration: f.duration,
          impacts: f.impacts,
          note: f.note,
        });
      }
    }
  }

  return results.sort((a, b) => a.daysAway - b.daysAway);
}

export function getFestivalsInMonth(month: number): Festival[] {
  return FESTIVALS.filter((f) => {
    if (f.month === month) return true;
    // Festival that starts in previous month but spans into this month
    const endMonth = new Date(2027, f.month - 1, f.day + f.duration).getMonth() + 1;
    return endMonth === month;
  });
}

export function getMonthlyImpactFactors(month: number): Map<string, { factor: number; festivals: string[] }> {
  const festivals = getFestivalsInMonth(month);
  const factors = new Map<string, { factor: number; festivals: string[] }>();

  for (const f of festivals) {
    const festivalDaysInMonth = Math.min(f.duration, 5);
    const weight = festivalDaysInMonth / 30;

    for (const impact of f.impacts) {
      const existing = factors.get(impact.category) || { factor: 1.0, festivals: [] };
      existing.factor += (impact.factor - 1.0) * weight;
      if (!existing.festivals.includes(f.name)) {
        existing.festivals.push(f.name);
      }
      factors.set(impact.category, existing);
    }
  }

  return factors;
}
