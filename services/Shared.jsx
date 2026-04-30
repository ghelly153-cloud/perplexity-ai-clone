export const AIModelsOption = [
  {
    id: 1,
    name: "Llama 3.1 8B",
    desc: "Fast & efficient",
    modelApi: "llama-3.1-8b-instant",
  },
  {
    id: 2,
    name: "Llama 3.3 70B",
    desc: "Smart & detailed",
    modelApi: "llama-3.3-70b-versatile",
  },
  {
    id: 3,
    name: "GPT OSS 120B",
    desc: "Most powerful",
    modelApi: "openai/gpt-oss-120b",
  },
  {
    id: 4,
    name: "GPT OSS 20B",
    desc: "Fast OpenAI model",
    modelApi: "openai/gpt-oss-20b",
  },
];

export const WebOptions = [
  { name: "On", desc: "Search the internet", value: "on" },
  { name: "Off", desc: "Use model knowledge", value: "off" },
  { name: "Academic", desc: "Research papers only", value: "academic" },
];

export const AttachOptions = [
  { name: "Image", desc: "JPG, PNG, WEBP", accept: "image/*" },
  { name: "Document", desc: "PDF, DOCX, TXT", accept: ".pdf,.docx,.txt" },
  {
    name: "Code file",
    desc: "JS, PY, CSV...",
    accept: ".js,.py,.csv,.ts,.jsx,.tsx",
  },
];

export const VoiceOptions = [
  { name: "English", desc: "Default language" },
  { name: "Hindi", desc: "हिन्दी" },
  { name: "Gujarati", desc: "ગુજરાતી" },
  { name: "Auto detect", desc: "Any language" },
];
