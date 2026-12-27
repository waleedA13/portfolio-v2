/** Text may use the same light markup as project text: **bold** and [links](/path). */
export const jobs = [
  {
    when: "Aug 2026 – now",
    title: "Research Engineer",
    where: "UC San Diego",
    text: "A Mixture-of-Experts model sends each token to a few \"experts,\" and you don't know which ones until the router picks them. If those weights aren't loaded yet, the GPU stalls. We're testing whether we can predict those choices early enough to prefetch the weights. We collect routing traces from Qwen1.5-MoE-A2.7B, which picks 4 of 60 experts per token, on GSM8K and MBPP prompts. I built the seeded data collection loop and the Parquet storage for those traces, which keeps every expert's probability for the predictor phase. An early result: if batch-to-batch noise were the only error, predicting the top 4 experts would already catch 99.5% of the experts the model uses, and 99.98% with 2 extra.",
    tools: "Python · PyTorch · PyArrow · Qwen1.5-MoE",
  },
  {
    when: "Aug – Sep 2026",
    title: "Course Tutor, CSE 6R",
    where: "UC San Diego",
    text: "I led weekly discussion sections for UCSD's intro Python course during Summer Session 2 and wrote the materials for each one. I also held office hours and covered for course staff when they needed it. Most of my students were writing their first programs, so I spent a lot of that time sitting next to people while they debugged.",
    tools: "Python · Teaching",
  },
  {
    when: "Jan – Aug 2026",
    title: "Research Engineer, McNair Scholars Program",
    where: "UC San Diego",
    text: "We evaluated Qwen3-VL-30B's Mixture-of-Experts routing and spatial reasoning on the LEGO-Puzzles benchmark, logging all 6,144 experts across 48 layers. The errors come from all over the model, not a few layers. The long version is [in the write-up](/projects/lego-spatial-reasoning.html).",
    tools: "Python · Qwen3-VL · RunPod · NumPy · scikit-learn",
  },
  {
    when: "Jan 2023 – May 2025",
    title: "Tutor & Teaching Assistant",
    where: "City College of San Francisco",
    text: "I tutored 20+ students a week in physics and CS: data structures, algorithms, and OOP in Java and Python. I made reference materials we could reuse across semesters and checked with instructors so I taught what they taught. The students I worked with raised their average exam scores by about 15%, and 90% of my regulars stuck with it.",
    tools: "Physics · Java · Python",
  },
  {
    when: "Jun – Aug 2023",
    title: "Machine Learning Engineer Intern",
    where: "Lawrence Berkeley National Lab",
    text: "I built and deployed an mmWave radar processing pipeline with SVM and K-means classifiers on a Raspberry Pi for real-time edge monitoring of precipitation. It classifies a reading in under a second. [Read the write-up](/projects/radar-classifier.html).",
    tools: "Python · SVM · K-Means · Raspberry Pi · Linux",
  },
];
