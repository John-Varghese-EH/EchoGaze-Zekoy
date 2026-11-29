import {
  Droplets,
  Utensils,
  Pill,
  Bandage,
  Stethoscope,
  Moon,
  BedDouble,
  Bath,
  Thermometer,
  Lightbulb,
  Users,
  Heart,
  ThumbsUp,
  Tv,
  Brain,
  BellRing,
} from "lucide-react";

// Matches firmware/EchoGazeFirmware/data/index.html (4 columns x 4 items) 1:1
// so hardware single_click / double_click events align with the local ESP32 webserver.
export const PATIENT_GRID_COLUMNS = [
  {
    title: "Column 1: Essential Needs",
    speakTitle: "Column 1: Essential Needs",
    category: "Essential Needs",
    items: [
      { id: "water", label: "Water 💧", emoji: "💧", Icon: Droplets, phrase: "I need water to drink", keywords: ["water", "drink", "thirst"] },
      { id: "food", label: "Food 🍲", emoji: "🍲", Icon: Utensils, phrase: "I am hungry for food", keywords: ["food", "eat", "hungry"] },
      { id: "medicine", label: "Medicine 💊", emoji: "💊", Icon: Pill, phrase: "I need my medicine", keywords: ["medicine", "pill", "meds"] },
      { id: "washroom", label: "Washroom 🚾", emoji: "🚾", Icon: Bath, phrase: "Assist to washroom", keywords: ["washroom", "toilet", "bathroom"] },
    ],
  },
  {
    title: "Column 2: Health & Pain",
    speakTitle: "Column 2: Health and Pain",
    category: "Medical",
    items: [
      { id: "pain", label: "Pain Help 🩹", emoji: "🩹", Icon: Bandage, phrase: "I am experiencing pain", keywords: ["pain", "hurt", "ache"] },
      { id: "nurse", label: "Call Nurse 🩺", emoji: "🩺", Icon: Stethoscope, phrase: "Send nurse immediately", keywords: ["nurse", "doctor", "assistance"] },
      { id: "rest", label: "Rest / Sleep 😴", emoji: "😴", Icon: Moon, phrase: "I want to rest", keywords: ["sleep", "rest", "tired"] },
      { id: "headache", label: "Headache 🧠", emoji: "🧠", Icon: Brain, phrase: "Severe head pain", keywords: ["headache", "head pain", "migraine"] },
    ],
  },
  {
    title: "Column 3: Room Controls",
    speakTitle: "Column 3: Room Controls",
    category: "Room Controls",
    items: [
      { id: "bed_adjust", label: "Adjust Bed 🛌", emoji: "🛌", Icon: BedDouble, phrase: "Raise / lower bed", keywords: ["raise bed", "bed up", "lower bed", "bed"] },
      { id: "temperature", label: "Temperature 🌡️", emoji: "🌡️", Icon: Thermometer, phrase: "Adjust room temp", keywords: ["temperature", "temp", "fan", "warm", "cool"] },
      { id: "light_toggle", label: "Light Toggle 💡", emoji: "💡", Icon: Lightbulb, phrase: "Toggle room lights", keywords: ["light", "lights", "lamp"] },
      { id: "tv_toggle", label: "Television 📺", emoji: "📺", Icon: Tv, phrase: "Turn on TV", keywords: ["tv", "television", "channel"] },
    ],
  },
  {
    title: "Column 4: Social & SOS",
    speakTitle: "Column 4: Social and Emergency SOS",
    category: "Social",
    items: [
      { id: "family", label: "Call Family 👨‍👩‍👧‍👦", emoji: "👨‍👩‍👧‍👦", Icon: Users, phrase: "Contact family", keywords: ["family", "call family", "parents"] },
      { id: "yes", label: "Yes / Agree 👍", emoji: "👍", Icon: ThumbsUp, phrase: "Yes, I agree", keywords: ["yes", "agree", "correct"] },
      { id: "thanks", label: "Thank You 🙏", emoji: "🙏", Icon: Heart, phrase: "Thank you so much", keywords: ["thanks", "thank you", "grateful"] },
      { id: "emergency", label: "EMERGENCY SOS 🚨", emoji: "🚨", Icon: BellRing, phrase: "Immediate help needed!", keywords: ["emergency", "sos", "help"] },
    ],
  },
];
