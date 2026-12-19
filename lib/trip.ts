export type Partner = {
  name: string;
  vehicle: string;
  plate: string;
  verifiedLabel: string;
};

export type TripStatus = "picked_up" | "on_the_way" | "arrived" | "handed_over";

export type TripStep = {
  status: TripStatus;
  label: string;
  done: boolean;
};

export type Trip = {
  childName: string;
  school: string;
  destination: string;
  partner: Partner;
  steps: TripStep[];
  handoverCode: string;
};

export const SAMPLE_TRIP: Trip = {
  childName: "Anak contoh",
  school: "Sekolah Contoh",
  destination: "Rumah (contoh)",
  partner: {
    name: "Maya Lestari",
    vehicle: "Skuter contoh",
    plate: "B 4821 XYZ",
    verifiedLabel: "Contoh data",
  },
  steps: [
    { status: "picked_up", label: "Dijemput dari sekolah", done: true },
    { status: "on_the_way", label: "Dalam perjalanan", done: true },
    { status: "arrived", label: "Tiba di rumah", done: false },
    { status: "handed_over", label: "Diserahkan", done: false },
  ],
  handoverCode: "4821",
};