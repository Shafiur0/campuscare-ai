export type FormKind = "lab-pc" | "maintenance" | "lost-found";

export const CAMPUS_CONFIG = {
  brand: "CampusCare AI",
  campusName: "Daffodil Smart City Campus",
  tagline: "Intelligent Campus Operations & Instant Issue Resolution",
  subtitle:
    "Report lab PC faults, hostel maintenance issues, or lost items in seconds. AI triages urgency, detects duplicate incidents, matches lost & found items, and keeps the entire campus updated live.",
  forms: {
    "lab-pc": {
      kind: "lab-pc" as const,
      id:
        process.env.EZYFORM_FORM_LAB_ID ||
        "87997ee1-e51b-495f-bb30-907a8844e456",
      publicUrl:
        process.env.NEXT_PUBLIC_FORM_LAB_URL ||
        "https://ezyform.app/87997ee1-e51b-495f-bb30-907a8844e456",
      title: "Lab PC & IT Support",
      shortTitle: "Lab PC / IT",
      description:
        "Broken monitors, OS crashes, slow Wi-Fi, projector faults, or lab hardware issues.",
      accent: "cyan",
      sla: "< 2 hrs for active classes",
      quickTips: [
        "Black monitor? Check if the power LED is amber and firmly reseat the HDMI/VGA cable.",
        "No campus Wi-Fi? Forget the SSID, toggle airplane mode for 10 seconds, and reconnect.",
        "PC frozen? Hold power for 5 seconds, wait 10 seconds, and reboot before logging a ticket.",
      ],
    },
    maintenance: {
      kind: "maintenance" as const,
      id:
        process.env.EZYFORM_FORM_MAINT_ID ||
        "942095e5-9055-493b-87b8-27a02c02210e",
      publicUrl:
        process.env.NEXT_PUBLIC_FORM_MAINT_URL ||
        "https://ezyform.app/942095e5-9055-493b-87b8-27a02c02210e",
      title: "Hostel & Campus Maintenance",
      shortTitle: "Maintenance",
      description:
        "Electrical hazards, AC leaks, plumbing issues, broken furniture, or hostel room repairs.",
      accent: "emerald",
      sla: "Immediate for electrical/safety hazards",
      quickTips: [
        "Smell burning plastic or see electrical sparks? Stay back and include 'SPARK / HAZARD' so AI flags it URGENT.",
        "AC leaking or not cooling? Include exact building and room number so technicians arrive prepared.",
        "Attach a quick photo when safe — it cuts technician repair time in half.",
      ],
    },
    "lost-found": {
      kind: "lost-found" as const,
      id:
        process.env.EZYFORM_FORM_LOST_ID ||
        "04c27d70-8adf-4490-ab93-7c0aa92d3580",
      publicUrl:
        process.env.NEXT_PUBLIC_FORM_LOST_URL ||
        "https://ezyform.app/04c27d70-8adf-4490-ab93-7c0aa92d3580",
      title: "Campus Lost & Found",
      shortTitle: "Lost & Found",
      description:
        "Report missing ID cards, chargers, wallets, or log found items — AI matches them automatically.",
      accent: "amber",
      sla: "AI auto-scans matches continuously",
      quickTips: [
        "Include brand, color, stickers, or unique scratches — AI uses these clues to score Lost ↔ Found matches.",
        "Found someone's ID card or electronics? Log it here and drop it off at the Central Security Desk.",
        "Mention the exact floor or landmark (e.g., Central Library 3rd Floor window desk).",
      ],
    },
  },
} as const;

export const LAB_FIELDS = {
  reporterName: "f6f2b42d-5e72-4108-be0c-0ed20be85fd5",
  email: "0af29369-a6c6-4bba-9b47-262ced3925b6",
  studentId: "22969b6b-77a6-48e0-b311-ffe1f17b3602",
  location: "76325861-ff87-4743-929a-661bd28c1e78",
  device: "7ec10ee9-04f0-4057-8b53-09580f189939",
  category: "0be9aa5f-b16c-49b3-9e42-109c845230ff",
  title: "327aeb47-2e1b-42de-bea8-8b004ca6a321",
  description: "e3798f73-9096-4caf-8925-13d3f371969b",
  photo: "2f15932e-47af-4fa2-8271-963610832a3e",
} as const;

export const MAINT_FIELDS = {
  reporterName: "373741b0-5c79-49d4-9215-f7c4b0e8c57b",
  email: "a2117c40-4c21-45d2-b9c9-22600e46b20e",
  phone: "8baceb11-ee5d-4208-9285-838f14401a71",
  building: "f9a41610-f960-42ea-836f-086a93c328c3",
  room: "086a0219-8bc5-4b93-9c45-f142212d207c",
  category: "758da848-bbaf-4af8-896e-a1f83948a95b",
  title: "9fb6aa26-9cdf-442c-a7fd-d11255f0006a",
  description: "40c8a994-983f-4e67-a927-e4f71fc941e1",
  photo: "b81045f3-4d1d-40e3-8388-4998d14eb86f",
} as const;

export const LOST_FIELDS = {
  reportType: "a3e889b5-5574-4d19-b612-734632c6a579",
  itemName: "6fbac5d9-ddbe-4733-becc-f3dfea11556e",
  category: "c5ac1dc3-d349-4e2b-87fe-0bbc754a3fa2",
  description: "53ac138b-e286-4d49-a219-a29168f87a9d",
  location: "d636b6b3-2217-481e-b0a3-16f949067894",
  date: "2bb401b8-c4e5-4428-8cfc-1d560a859a37",
  photo: "439556cf-3010-4914-81d2-e39d55396660",
  reporterName: "5a6c853e-c251-41d0-97d0-e9c3cb405061",
  email: "26f057fe-230e-4263-abdc-756472e68b91",
  phone: "1c8e9e02-e1ef-4507-9056-3468dc54e326",
} as const;
