export interface Place {
  title: string;
  /** A few words under the title, such as who the work was for. */
  note?: string;
  href: string;
  skills: string[];
}

/** Positions of the places that list this skill. */
export const placesUsing = (skill: string, places: Pick<Place, 'skills'>[]): number[] => places.flatMap((place, i) => (place.skills.includes(skill) ? [i] : []));
