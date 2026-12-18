// Plain-language definitions adapted from the AAO glossary and treatment guides.
export const glossary = [
  { term: "Class II elastics", definition: "Small rubber bands attached in a pattern chosen by the orthodontist to help change how the upper and lower teeth meet." },
  { term: "Anterior crowding", definition: "Front teeth overlap or rotate because there is limited room for them." },
  { term: "Archwire", definition: "The curved wire that runs through the braces and helps guide tooth movement." },
  { term: "Bracket", definition: "A small piece attached to a tooth that holds the archwire in place." },
  { term: "Occlusion", definition: "The way your upper and lower teeth meet when you close your mouth." },
  { term: "Overbite", definition: "The vertical overlap of your upper and lower front teeth." },
  { term: "Overjet", definition: "How far ahead your upper front teeth sit horizontally compared with your lower front teeth." },
  { term: "Elastics", definition: "Small rubber bands that pull in a direction chosen by the orthodontist to guide tooth or bite changes." },
  { term: "Retainer", definition: "An appliance that helps hold teeth in their new positions after active treatment." },
  { term: "Digital impressions", definition: "Scans that make a three-dimensional model of your teeth." },
  { term: "Cephalometric X-ray", definition: "A side-view X-ray used to see the relationship between the teeth and jaws." },
  { term: "Panoramic X-ray", definition: "A wide-view X-ray that shows the upper and lower teeth and surrounding structures in one image." },
] as const;

const termsPattern = glossary.map(({ term }) => term + (term.endsWith("s") ? "" : "s?")).join("|");

const definitions = new Map<string, string>(
  glossary.flatMap(({ term, definition }) => {
    const word = term.toLowerCase();
    return term.endsWith("s") ? [[word, definition]] : [[word, definition], [word + "s", definition]];
  }),
);

export function noteSegments(notes: string) {
  return notes.split(new RegExp(`(\\b(?:${termsPattern})\\b)`, "gi")).map((text, index) => ({
    text,
    index,
    definition: definitions.get(text.toLowerCase()),
  }));
}
