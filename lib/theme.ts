// Shared graph palette: dark enough to distinguish nodes on the white-first canvas.
export const graphColors = {
  "concept": "#66882E",
  "source": "#467D9C",
  "contribution": "#997032",
  "question": "#805DA1",
  "perspective": "#AA596C",
  "research": "#397D69",
  "publication": "#626C67"
} as const;
export const graphLegend = [
 ['Concept',graphColors.concept],['Source',graphColors.source],['Contribution',graphColors.contribution],
 ['Question',graphColors.question],['Perspective',graphColors.perspective],['Research',graphColors.research],['Publication',graphColors.publication]
] as const;
export const graphInk = {label:'#2A2E2B',edge:'#6E756F',selected:'#111111'} as const;
